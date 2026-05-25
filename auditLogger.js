const fs = require("fs");
const path = require("path");

const AUDIT_FILE = path.join(__dirname, "../../data/audit-log.json");

function readAuditLog() {
  const rawData = fs.readFileSync(AUDIT_FILE, "utf-8");
  return JSON.parse(rawData);
}

function writeAuditLog(logs) {
  fs.writeFileSync(AUDIT_FILE, JSON.stringify(logs, null, 2));
}

function addAuditEntry(entry) {
  const logs = readAuditLog();

  const auditEntry = {
    audit_id: `AUD-${Date.now()}`,
    timestamp: new Date().toISOString(),
    ...entry
  };

  logs.push(auditEntry);
  writeAuditLog(logs);

  return auditEntry;
}

function getAuditHistory(tableName, ruleId) {
  const logs = readAuditLog();

  return logs.filter(
    (log) => log.table_name === tableName && log.rule_id === ruleId
  );
}

module.exports = {
  addAuditEntry,
  getAuditHistory
};