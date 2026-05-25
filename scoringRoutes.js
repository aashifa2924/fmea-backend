const express = require("express");
const router = express.Router();

const { computeScores } = require("../services/scoringEngine");

router.post("/score", (req, res) => {
  try {
    const result = computeScores(req.body);
    res.json(result);
  } catch (error) {
    res.status(400).json({
      scoring_status: "FAILED",
      error: error.message
    });
  }
});

module.exports = router;