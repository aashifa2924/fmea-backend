const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "../data");
const FMEA_FILE = path.join(DATA_DIR, "fmea-records.json");
const VERSIONS_DIR = path.join(DATA_DIR, "versions");

if (!fs.existsSync(VERSIONS_DIR)) {
  fs.mkdirSync(VERSIONS_DIR, { recursive: true });
}

const records = JSON.parse(fs.readFileSync(FMEA_FILE, "utf-8"));

records.forEach((record) => {
  const version = record.version || 1;
  const filePath = path.join(
    VERSIONS_DIR,
    `${record.case_id}-v${version}.json`
  );

  fs.writeFileSync(filePath, JSON.stringify(record, null, 2));
  console.log(`Created version snapshot: ${filePath}`);
});

console.log("Initial FMEA version snapshots created successfully.");