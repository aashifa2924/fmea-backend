const swaggerJsdoc = require("swagger-jsdoc");

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "FMEA Backend API",
      version: "2.0.0",
      description: "FMEA API Contract v2"
    },
    servers: [
      {
        url: "http://localhost:3001"
      }
    ],
    paths: {
      "/api/health": {
        get: {
          summary: "Health check",
          responses: {
            200: {
              description: "Backend health status"
            }
          }
        }
      },
      "/api/fmea": {
        get: {
          summary: "Get FMEA records",
          parameters: [
            { name: "page", in: "query", schema: { type: "integer" } },
            { name: "page_size", in: "query", schema: { type: "integer" } },
            { name: "search", in: "query", schema: { type: "string" } },
            { name: "failure_type", in: "query", schema: { type: "string" } },
            { name: "signal", in: "query", schema: { type: "string" } },
            { name: "sort_by", in: "query", schema: { type: "string" } },
            { name: "sort_dir", in: "query", schema: { type: "string", enum: ["asc", "desc"] } }
          ],
          responses: {
            200: { description: "Paginated FMEA records" }
          }
        }
      },
      "/api/fmea/{case_id}": {
        get: {
          summary: "Get FMEA record by case ID",
          parameters: [
            { name: "case_id", in: "path", required: true, schema: { type: "string" } }
          ],
          responses: {
            200: { description: "FMEA record detail" },
            404: { description: "Record not found" }
          }
        }
      },
      "/api/fmea/{case_id}/history": {
        get: {
          summary: "Get FMEA case mutation history",
          parameters: [
            { name: "case_id", in: "path", required: true, schema: { type: "string" } }
          ],
          responses: {
            200: { description: "Case mutation history" }
          }
        }
      },
      "/api/fmea/{case_id}/versions/{version}": {
        get: {
          summary: "Get FMEA case version snapshot",
          parameters: [
            { name: "case_id", in: "path", required: true, schema: { type: "string" } },
            { name: "version", in: "path", required: true, schema: { type: "integer" } }
          ],
          responses: {
            200: { description: "Version snapshot" },
            404: { description: "Version not found" }
          }
        }
      },
      "/api/fmea/{case_id}/rollback": {
        post: {
          summary: "Rollback FMEA case to selected version",
          parameters: [
            { name: "case_id", in: "path", required: true, schema: { type: "string" } }
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    version: { type: "integer" },
                    rolled_back_by: { type: "string" }
                  },
                  required: ["version"]
                }
              }
            }
          },
          responses: {
            200: { description: "Rollback successful" },
            404: { description: "Record or version not found" }
          }
        }
      },
      "/api/fmea/stats/summary": {
        get: {
          summary: "Get FMEA dashboard summary statistics",
          responses: {
            200: { description: "FMEA summary statistics" }
          }
        }
      },
      "/api/fmea/scoring/score": {
        post: {
          summary: "Compute deterministic FMEA score",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    observed_mttd_hours: { type: "number" },
                    fos_uphold_pct: { type: "number" },
                    repair_count: { type: "integer" },
                    repair_tolerance: { type: "integer" },
                    condition_name: { type: "string" },
                    modifiers: { type: "object" }
                  },
                  required: [
                    "observed_mttd_hours",
                    "fos_uphold_pct",
                    "condition_name"
                  ]
                }
              }
            }
          },
          responses: {
            200: { description: "Computed score with proof chain" },
            400: { description: "Scoring failed" }
          }
        }
      },
      "/api/fmea/config/{table_name}": {
        get: {
          summary: "Get config table rows",
          parameters: [
            { name: "table_name", in: "path", required: true, schema: { type: "string" } }
          ],
          responses: {
            200: { description: "Config table rows" }
          }
        }
      },
      "/api/fmea/config/{table_name}/{rule_id}": {
        get: {
          summary: "Get config row by ID",
          parameters: [
            { name: "table_name", in: "path", required: true, schema: { type: "string" } },
            { name: "rule_id", in: "path", required: true, schema: { type: "string" } }
          ],
          responses: {
            200: { description: "Config row detail" },
            404: { description: "Record not found" }
          }
        },
        put: {
          summary: "Update config row as draft",
          parameters: [
            { name: "table_name", in: "path", required: true, schema: { type: "string" } },
            { name: "rule_id", in: "path", required: true, schema: { type: "string" } }
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { type: "object" }
              }
            }
          },
          responses: {
            200: { description: "Saved as draft" },
            404: { description: "Record not found" }
          }
        }
      },
      "/api/fmea/config/{table_name}/{rule_id}/approve": {
        post: {
          summary: "Approve config row",
          parameters: [
            { name: "table_name", in: "path", required: true, schema: { type: "string" } },
            { name: "rule_id", in: "path", required: true, schema: { type: "string" } }
          ],
          responses: {
            200: { description: "Approved config row" },
            404: { description: "Record not found" }
          }
        }
      },
      "/api/fmea/config/{table_name}/{rule_id}/history": {
        get: {
          summary: "Get config row audit history",
          parameters: [
            { name: "table_name", in: "path", required: true, schema: { type: "string" } },
            { name: "rule_id", in: "path", required: true, schema: { type: "string" } }
          ],
          responses: {
            200: { description: "Config audit history" }
          }
        }
      }
    }
  },
  apis: []
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;