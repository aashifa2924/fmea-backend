const fs = require("fs");
const path = require("path");
const { computeScores } = require("./scoringEngine");

const DATA_DIR = path.join(__dirname, "../../data");
const FMEA_FILE = path.join(DATA_DIR, "fmea-records.json");
const MUTATIONS_FILE = path.join(DATA_DIR, "mutations.json");
const VERSIONS_DIR = path.join(DATA_DIR, "versions");

function readJsonFile(filePath, fallback = []) {
  if (!fs.existsSync(filePath)) {
    return fallback;
  }

  const rawData = fs.readFileSync(filePath, "utf-8");

  if (!rawData.trim()) {
    return fallback;
  }

  return JSON.parse(rawData);
}

function writeJsonFile(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function readFmeaRecords() {
  return readJsonFile(FMEA_FILE, []);
}

function readMutations() {
  return readJsonFile(MUTATIONS_FILE, []);
}

function ensureVersionsDir() {
  if (!fs.existsSync(VERSIONS_DIR)) {
    fs.mkdirSync(VERSIONS_DIR, { recursive: true });
  }
}

function getVersionFilePath(caseId, version) {
  ensureVersionsDir();
  return path.join(VERSIONS_DIR, `${caseId}-v${version}.json`);
}

function saveVersionSnapshot(record) {
  ensureVersionsDir();
  const filePath = getVersionFilePath(record.case_id, record.version);
  writeJsonFile(filePath, record);
}

function enrichRecordWithScores(record) {
  const computedFmea = computeScores(record.scoring_inputs);

  return {
    ...record,
    fmea: {
      severity: computedFmea.severity,
      occurrence: computedFmea.occurrence,
      detectability: computedFmea.detectability,
      rpn: computedFmea.rpn,
      proof_chain: computedFmea.proof_chain
    }
  };
}

function applySearch(records, search) {
  if (!search) return records;

  const q = search.toLowerCase();

  return records.filter((record) =>
    record.case_id.toLowerCase().includes(q) ||
    record.failure_type.toLowerCase().includes(q) ||
    record.risk_statement.toLowerCase().includes(q)
  );
}

function applyFilters(records, query) {
  let result = records;

  if (query.failure_type) {
    const failureTypes = Array.isArray(query.failure_type)
      ? query.failure_type
      : [query.failure_type];

    result = result.filter((record) =>
      failureTypes.includes(record.failure_type)
    );
  }

  if (query.signal) {
    const signals = Array.isArray(query.signal)
      ? query.signal
      : [query.signal];

    result = result.filter((record) =>
      record.sld && signals.includes(record.sld.signal)
    );
  }

  return result;
}

function applySort(records, sort_by, sort_dir = "asc") {
  if (!sort_by) return records;

  const direction = sort_dir === "desc" ? -1 : 1;

  return [...records].sort((a, b) => {
    const aValue = sort_by === "rpn" ? a.fmea.rpn : a[sort_by];
    const bValue = sort_by === "rpn" ? b.fmea.rpn : b[sort_by];

    if (aValue < bValue) return -1 * direction;
    if (aValue > bValue) return 1 * direction;
    return 0;
  });
}

function applyPagination(records, page = 1, page_size = 20) {
  const pageNumber = Number(page) || 1;
  const pageSize = Number(page_size) || 20;
  const start = (pageNumber - 1) * pageSize;
  const end = start + pageSize;

  return {
    records: records.slice(start, end),
    total: records.length,
    page: pageNumber,
    page_size: pageSize,
    total_pages: Math.ceil(records.length / pageSize)
  };
}

function getAllFmeaRecords(query = {}) {
  let records = readFmeaRecords().map(enrichRecordWithScores);

  records = applySearch(records, query.search);
  records = applyFilters(records, query);
  records = applySort(records, query.sort_by, query.sort_dir);

  return applyPagination(records, query.page, query.page_size);
}

function getFmeaRecordByCaseId(caseId) {
  const records = readFmeaRecords();
  const record = records.find((r) => r.case_id === caseId);

  if (!record) {
    return null;
  }

  return enrichRecordWithScores(record);
}

function getFmeaHistoryByCaseId(caseId) {
  const mutations = readMutations();

  const entries = mutations
    .filter((mutation) => mutation.case_id === caseId)
    .map((mutation) => ({
      id: mutation.id,
      version: mutation.version,
      changed_by: mutation.changed_by,
      changed_at: mutation.changed_at,
      change_type: mutation.change_type,
      changes: mutation.changes
    }));

  return {
    case_id: caseId,
    entries
  };
}

function getFmeaVersionByCaseId(caseId, version) {
  const filePath = getVersionFilePath(caseId, version);

  if (!fs.existsSync(filePath)) {
    return null;
  }

  return enrichRecordWithScores(readJsonFile(filePath, null));
}

function rollbackFmeaRecord(caseId, version, rolledBackBy = "system") {
  const targetVersion = getFmeaVersionByCaseId(caseId, version);

  if (!targetVersion) {
    return null;
  }

  const records = readFmeaRecords();
  const index = records.findIndex((record) => record.case_id === caseId);

  if (index === -1) {
    return null;
  }

  const currentRecord = records[index];
  saveVersionSnapshot(currentRecord);

  const rollbackRecord = {
    ...targetVersion,
    version: currentRecord.version + 1,
    updated_at: new Date().toISOString()
  };

  records[index] = rollbackRecord;
  writeJsonFile(FMEA_FILE, records);
  saveVersionSnapshot(rollbackRecord);

  const mutations = readMutations();
  mutations.push({
    id: `audit-${Date.now()}`,
    case_id: caseId,
    version: rollbackRecord.version,
    changed_by: rolledBackBy,
    changed_at: new Date().toISOString(),
    change_type: "rollback",
    changes: {
      version: {
        before: currentRecord.version,
        after: Number(version)
      }
    }
  });
  writeJsonFile(MUTATIONS_FILE, mutations);

  return enrichRecordWithScores(rollbackRecord);
}

function getFmeaStatsSummary() {
  const records = getAllFmeaRecords({ page: 1, page_size: 10000 }).records;

  const summary = {
    total_records: records.length,
    rpn_distribution: {
      low: 0,
      moderate: 0,
      high: 0,
      critical: 0,
      catastrophic: 0
    },
    failure_type_counts: {},
    avg_rpn: 0,
    max_rpn: 0
  };

  let totalRpn = 0;

  records.forEach((record) => {
    const rpn = record.fmea.rpn;
    const failureType = record.failure_type;

    if (rpn >= 1 && rpn <= 99) summary.rpn_distribution.low += 1;
    else if (rpn >= 100 && rpn <= 299) summary.rpn_distribution.moderate += 1;
    else if (rpn >= 300 && rpn <= 499) summary.rpn_distribution.high += 1;
    else if (rpn >= 500 && rpn <= 749) summary.rpn_distribution.critical += 1;
    else if (rpn >= 750 && rpn <= 1000) summary.rpn_distribution.catastrophic += 1;

    summary.failure_type_counts[failureType] =
      (summary.failure_type_counts[failureType] || 0) + 1;

    totalRpn += rpn;
    summary.max_rpn = Math.max(summary.max_rpn, rpn);
  });

  summary.avg_rpn = records.length > 0 ? totalRpn / records.length : 0;

  return summary;
}

module.exports = {
  getAllFmeaRecords,
  getFmeaRecordByCaseId,
  getFmeaHistoryByCaseId,
  getFmeaVersionByCaseId,
  rollbackFmeaRecord,
  getFmeaStatsSummary
};