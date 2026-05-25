const { getAllRows } = require("./masterTableService");

function getApprovedRows(tableName) {
  return getAllRows(tableName).filter(
    (row) => row.active_flag === true && row.approval_status === "Approved"
  );
}

function computeDetectability(observed_mttd_hours) {
  const table = getApprovedRows("detectability");

  const row = table.find(
    (r) =>
      observed_mttd_hours >= r.mttd_min_hours &&
      (r.mttd_max_hours === null || observed_mttd_hours < r.mttd_max_hours)
  );

  if (!row) {
    throw new Error(`No detectability band found for MTTD: ${observed_mttd_hours}h`);
  }

  return {
    d_score: row.d_score,
    band: row.band_name,
    rule_id: row.detectability_rule_id
  };
}

function computeOccurrence(fos_uphold_pct, repair_count = 0, repair_tolerance = 2) {
  const table = getApprovedRows("occurrence");

  const row = table.find(
    (r) =>
      fos_uphold_pct >= r.failure_rate_min &&
      fos_uphold_pct < r.failure_rate_max
  );

  if (!row) {
    throw new Error(`No occurrence band found for FOS uphold: ${fos_uphold_pct}%`);
  }

  const excess_loops = Math.max(0, repair_count - repair_tolerance);
  const o_final = Math.min(10, row.o_score + Math.min(3, excess_loops));

  return {
    o_score: o_final,
    o_base: row.o_score,
    rework_delta: o_final - row.o_score,
    rule_id: row.occurrence_rule_id
  };
}

function computeSeverity(condition_name, modifiers = {}) {
  const table = getApprovedRows("severity");

  const row = table.find((r) => r.condition_name === condition_name);

  if (!row) {
    throw new Error(`No severity rule found for condition: ${condition_name}`);
  }

  let s = row.s_base;

  if (modifiers.vulnerable_customer) s += 1;
  if (modifiers.financial_harm) s += 2;
  if (modifiers.consumer_duty_breach) s = Math.max(s, 8);
  if (modifiers.fos_referral_received) s = Math.max(s, 9);
  if (modifiers.fos_uphold_pct >= 40) s = Math.max(s, 8);
  if (modifiers.criminal_liability) s = Math.max(s, 10);

  s = Math.min(10, s);

  return {
    s_score: s,
    s_base: row.s_base,
    rule_id: row.severity_rule_id,
    regulatory_reference: row.regulatory_reference
  };
}

function getRpnBand(rpn) {
  if (rpn >= 1 && rpn <= 99) return "Low";
  if (rpn >= 100 && rpn <= 299) return "Moderate";
  if (rpn >= 300 && rpn <= 499) return "High";
  if (rpn >= 500 && rpn <= 749) return "Critical";
  if (rpn >= 750 && rpn <= 1000) return "Catastrophic";
  return "Unclassified";
}

function computeScores(inputs) {
  const {
    observed_mttd_hours,
    fos_uphold_pct,
    repair_count,
    repair_tolerance,
    condition_name,
    modifiers = {}
  } = inputs;

  const d = computeDetectability(observed_mttd_hours);
  const o = computeOccurrence(fos_uphold_pct, repair_count, repair_tolerance);
  const s = computeSeverity(condition_name, {
    ...modifiers,
    fos_uphold_pct
  });

  const rpn = s.s_score * o.o_score * d.d_score;

  return {
    scoring_status: "SUCCESS",
    severity: s.s_score,
    occurrence: o.o_score,
    detectability: d.d_score,
    rpn,
    rpn_band: getRpnBand(rpn),
    proof_chain: {
      s,
      o,
      d
    }
  };
}

module.exports = {
  computeScores,
  computeDetectability,
  computeOccurrence,
  computeSeverity
};