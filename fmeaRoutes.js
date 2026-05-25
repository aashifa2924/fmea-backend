const express = require("express");
const router = express.Router();

const {
  getAllFmeaRecords,
  getFmeaRecordByCaseId,
  getFmeaHistoryByCaseId,
  getFmeaVersionByCaseId,
  rollbackFmeaRecord,
  getFmeaStatsSummary
} = require("../services/fmeaRecordService");

// GET /api/fmea
// Supports: page, page_size, search, failure_type, signal, sort_by, sort_dir
router.get("/", (req, res) => {
  try {
    const result = getAllFmeaRecords(req.query);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// GET /api/fmea/stats/summary
router.get("/stats/summary", (req, res) => {
  try {
    const summary = getFmeaStatsSummary();
    res.json(summary);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// GET /api/fmea/:case_id/history
router.get("/:case_id/history", (req, res) => {
  try {
    const { case_id } = req.params;
    const history = getFmeaHistoryByCaseId(case_id);
    res.json(history);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// GET /api/fmea/:case_id/versions/:version
router.get("/:case_id/versions/:version", (req, res) => {
  try {
    const { case_id, version } = req.params;
    const record = getFmeaVersionByCaseId(case_id, version);

    if (!record) {
      return res.status(404).json({
        error: "Record not found",
        case_id
      });
    }

    res.json(record);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// POST /api/fmea/:case_id/rollback
router.post("/:case_id/rollback", (req, res) => {
  try {
    const { case_id } = req.params;
    const { version, rolled_back_by } = req.body;

    const record = rollbackFmeaRecord(case_id, version, rolled_back_by);

    if (!record) {
      return res.status(404).json({
        error: "Record not found",
        case_id
      });
    }

    res.json(record);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// GET /api/fmea/:case_id
router.get("/:case_id", (req, res) => {
  try {
    const { case_id } = req.params;
    const record = getFmeaRecordByCaseId(case_id);

    if (!record) {
      return res.status(404).json({
        error: "Record not found",
        case_id
      });
    }

    res.json(record);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;