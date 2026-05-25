const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "../../data");
const AUDIT_FILE = path.join(DATA_DIR, "config-audit-log.json");

const TABLE_FILES = {
  severity: "master-severity.json",
  occurrence: "master-occurrence.json",
  detectability: "master-detectability.json",
  "weighted-factor": "master-weighted-factor.json",
  "event-lineage": "master-event-lineage.json",
  archetype: "master-archetype.json",
  "sla-register": "master-sla-register.json"
};

const TABLE_ID_FIELDS = {
  severity: "severity_rule_id",
  occurrence: "occurrence_rule_id",
  detectability: "detectability_rule_id",
  "weighted-factor": "weighted_factor_id",
  "event-lineage": "event_lineage_id",
  archetype: "archetype_id",
  "sla-register": "sla_register_id"
};

function ensureValidTable(tableName) {
  if (!TABLE_FILES[tableName]) {
    throw new Error(`Invalid config table: ${tableName}`);
  }
}

function getTablePath(tableName) {
  ensureValidTable(tableName);
  return path.join(DATA_DIR, TABLE_FILES[tableName]);
}

function readJson(filePath, fallback = []) {
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, "utf-8"));
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function getConfigRows(tableName) {
  const filePath = getTablePath(tableName);
  return {
    table: tableName,
    rows: readJson(filePath)
  };
}

function getConfigRowById(tableName, ruleId) {
  const filePath = getTablePath(tableName);
  const rows = readJson(filePath);
  const idField = TABLE_ID_FIELDS[tableName];

  const row = rows.find((r) => r[idField] === ruleId);
  if (!row) return null;

  return row;
}

function appendAudit(entry) {
  const audit = readJson(AUDIT_FILE);
  audit.push(entry);
  writeJson(AUDIT_FILE, audit);
}

function updateConfigRow(tableName, ruleId, updates) {
  const filePath = getTablePath(tableName);
  const rows = readJson(filePath);
  const idField = TABLE_ID_FIELDS[tableName];

  const index = rows.findIndex((r) => r[idField] === ruleId);
  if (index === -1) return null;

  const before = rows[index];

  const updatedRow = {
    ...before,
    ...updates,
    approval_status: "Draft",
    version: Number(before.version || 1) + 1
  };

  rows[index] = updatedRow;
  writeJson(filePath, rows);

  appendAudit({
    audit_id: `AUD-${Date.now()}`,
    timestamp: new Date().toISOString(),
    table_name: tableName,
    rule_id: ruleId,
    action: "UPDATE_DRAFT",
    changed_by: updates.updated_by || "system",
    old_value: before,
    new_value: updatedRow
  });

  return {
    rule_id: ruleId,
    approval_status: "Draft",
    message: "Saved as draft. Pending governance approval before scoring engine update.",
    version: updatedRow.version,
    row: updatedRow
  };
}

function approveConfigRow(tableName, ruleId, approvedBy = "system") {
  const filePath = getTablePath(tableName);
  const rows = readJson(filePath);
  const idField = TABLE_ID_FIELDS[tableName];

  const index = rows.findIndex((r) => r[idField] === ruleId);
  if (index === -1) return null;

  const before = rows[index];

  const approvedRow = {
    ...before,
    approval_status: "Approved"
  };

  rows[index] = approvedRow;
  writeJson(filePath, rows);

  appendAudit({
    audit_id: `AUD-${Date.now()}`,
    timestamp: new Date().toISOString(),
    table_name: tableName,
    rule_id: ruleId,
    action: "APPROVE",
    changed_by: approvedBy,
    old_value: before,
    new_value: approvedRow
  });

  return {
    rule_id: ruleId,
    approval_status: "Approved",
    message: "Approved. Scoring engine can now use this row.",
    row: approvedRow
  };
}

function getConfigHistory(tableName, ruleId) {
  ensureValidTable(tableName);

  const audit = readJson(AUDIT_FILE);

  return {
    table: tableName,
    rule_id: ruleId,
    history: audit.filter(
      (entry) => entry.table_name === tableName && entry.rule_id === ruleId
    )
  };
}

module.exports = {
  getConfigRows,
  getConfigRowById,
  updateConfigRow,
  approveConfigRow,
  getConfigHistory
};