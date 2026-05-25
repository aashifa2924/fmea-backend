const express = require("express");
const router = express.Router();

const {
  getConfigRows,
  getConfigRowById,
  updateConfigRow,
  approveConfigRow,
  getConfigHistory
} = require("../services/configService");

// GET all rows from config table
// GET /api/fmea/config/:table_name
router.get("/:table_name", (req, res) => {
  try {
    const { table_name } = req.params;
    const result = getConfigRows(table_name);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// GET audit history for one row
// GET /api/fmea/config/:table_name/:rule_id/history
router.get("/:table_name/:rule_id/history", (req, res) => {
  try {
    const { table_name, rule_id } = req.params;
    const result = getConfigHistory(table_name, rule_id);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// GET single row
// GET /api/fmea/config/:table_name/:rule_id
router.get("/:table_name/:rule_id", (req, res) => {
  try {
    const { table_name, rule_id } = req.params;
    const row = getConfigRowById(table_name, rule_id);

    if (!row) {
      return res.status(404).json({
        error: "Record not found",
        id: rule_id
      });
    }

    res.json(row);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// PUT update row - saves as Draft
// PUT /api/fmea/config/:table_name/:rule_id
router.put("/:table_name/:rule_id", (req, res) => {
  try {
    const { table_name, rule_id } = req.params;
    const result = updateConfigRow(table_name, rule_id, req.body);

    if (!result) {
      return res.status(404).json({
        error: "Record not found",
        id: rule_id
      });
    }

    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// POST approve row
// POST /api/fmea/config/:table_name/:rule_id/approve
router.post("/:table_name/:rule_id/approve", (req, res) => {
  try {
    const { table_name, rule_id } = req.params;
    const approvedBy = req.body?.approved_by || "system";

    const result = approveConfigRow(table_name, rule_id, approvedBy);

    if (!result) {
      return res.status(404).json({
        error: "Record not found",
        id: rule_id
      });
    }

    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;