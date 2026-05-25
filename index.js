const express = require("express");
const cors = require("cors");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./swagger");
require("dotenv").config();

const fmeaRoutes = require("./routes/fmeaRoutes");
const configRoutes = require("./routes/configRoutes");
const scoringRoutes = require("./routes/scoringRoutes");

const app = express();

app.use(cors({
  origin: ["http://localhost:8080", "http://localhost:5173"],
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type"]
}));

app.use(express.json());

app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "FMEA Backend",
    contract: "FMEA-API-CONTRACT-v2"
  });
});

app.use("/api/fmea/config", configRoutes);
app.use("/api/fmea/scoring", scoringRoutes);
app.use("/api/fmea", fmeaRoutes);

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`FMEA backend running on port ${PORT}`);
});