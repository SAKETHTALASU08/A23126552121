import cors from "cors";
import express from "express";
import { Log } from "../../logging-middleware/middleware/logger";
import { getDepotScheduleHandler, getSchedulesHandler } from "./controllers/schedulerController";

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json());

// Routes
app.get("/schedule", getSchedulesHandler);
app.get("/schedule/:depotId", getDepotScheduleHandler);

// Basic health check
app.get("/health", async (req, res) => {
  await Log("backend", "debug", "route", "GET /health - Health check hit");
  res.status(200).json({ status: "OK" });
});

async function startServer() {
  await Log("backend", "info", "route", "Initializing vehicle scheduler microservice bootstrap process");
  try {
    app.listen(PORT, async () => {
      await Log("backend", "info", "route", `Vehicle scheduler microservice successfully started. Listening on port ${PORT}`);
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err: any) {
    await Log("backend", "fatal", "route", `Bootstrap process failed: ${err.message}`);
    console.error("Failed to start server:", err);
    process.exit(1);
  }
}

startServer();
