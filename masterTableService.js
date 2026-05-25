const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "../../data");

const tableFiles = {
  "sla-register": "master-sla-register.json",
  "severity": "master-severity.json",
  "occurrence": "master-occurrence.json",
  "detectability": "master-detectability.json",
  "weighted-factor": "master-weighted-factor.json",
  "event-lineage": "master-event-lineage.json",
  "archetype": "master-archetype.json"
};

const idFields = {
  "sla-register": "sla_register_id",
  "severity": "severity_rule_id",
  "occurrence": "occurrence_rule_id",
  "detectability": "detectability_rule_id",  
  "weighted-factor": "weighted_factor_id",
  "event-lineage": "event_lineage_id",
  "archetype": "archetype_id"
};

function getTableFilePath(tableName) {
  const fileName = tableFiles[tableName];

  if (!fileName) {
    throw new Error(`Unsupported config table: ${tableName}`);
  }

  return path.join(DATA_DIR, fileName);
}

function readTable(tableName) {
  const filePath = getTableFilePath(tableName);
  const rawData = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(rawData);
}

function writeTable(tableName, data) {
  const filePath = getTableFilePath(tableName);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function getIdField(tableName) {
  const idField = idFields[tableName];

  if (!idField) {
    throw new Error(`Missing ID field for table: ${tableName}`);
  }

  return idField;
}

function getAllRows(tableName) {
  return readTable(tableName);
}

function getRowById(tableName, rowId) {
  const data = readTable(tableName);
  const idField = getIdField(tableName);

  return data.find((row) => row[idField] === rowId);
}

function updateRow(tableName, rowId, updates) {
  const data = readTable(tableName);
  const idField = getIdField(tableName);

  const index = data.findIndex((row) => row[idField] === rowId);

  if (index === -1) {
    return null;
  }

  const existingRow = data[index];

  const updatedRow = {
    ...existingRow,
    ...updates,
    [idField]: existingRow[idField],
    approval_status: "Draft",
    version: Number(existingRow.version || 1) + 1
  };

  data[index] = updatedRow;
  writeTable(tableName, data);

  return updatedRow;
}

function approveRow(tableName, rowId) {
  const data = readTable(tableName);
  const idField = getIdField(tableName);

  const index = data.findIndex((row) => row[idField] === rowId);

  if (index === -1) {
    return null;
  }

  data[index] = {
    ...data[index],
    approval_status: "Approved"
  };

  writeTable(tableName, data);

  return data[index];
}

module.exports = {
  getAllRows,
  getRowById,
  updateRow,
  approveRow
};