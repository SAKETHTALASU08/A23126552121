import { Request, Response } from "express";
import { Log } from "../../../logging-middleware/middleware/logger";
import { getAllSchedules, getScheduleForDepot } from "../services/schedulerService";

export const getSchedulesHandler = async (req: Request, res: Response): Promise<void> => {
  await Log("backend", "info", "controller", "GET /schedule - Request received for all depot schedules");
  try {
    const schedules = await getAllSchedules();
    await Log("backend", "info", "controller", `GET /schedule - Returning schedules for ${schedules.length} depots`);
    res.status(200).json({
      success: true,
      schedules,
    });
  } catch (error: any) {
    await Log("backend", "error", "controller", `GET /schedule - Handler failed: ${error.message}`);
    res.status(500).json({
      success: false,
      error: error.message || "Internal Server Error",
    });
  }
};

export const getDepotScheduleHandler = async (req: Request, res: Response): Promise<void> => {
  const depotIdStr = req.params.depotId;
  await Log("backend", "info", "controller", `GET /schedule/${depotIdStr} - Request received for specific depot`);
  
  const depotId = parseInt(depotIdStr, 10);
  if (isNaN(depotId)) {
    const errorMsg = `Invalid depot ID format: "${depotIdStr}"`;
    await Log("backend", "warn", "controller", `GET /schedule/${depotIdStr} - ${errorMsg}`);
    res.status(400).json({
      success: false,
      error: errorMsg,
    });
    return;
  }

  try {
    const schedule = await getScheduleForDepot(depotId);
    await Log("backend", "info", "controller", `GET /schedule/${depotId} - Returning optimal schedule with ${schedule.vehicles.length} vehicles`);
    res.status(200).json({
      success: true,
      schedule,
    });
  } catch (error: any) {
    await Log("backend", "error", "controller", `GET /schedule/${depotId} - Handler failed: ${error.message}`);
    const statusCode = error.message.includes("not found") ? 404 : 500;
    res.status(statusCode).json({
      success: false,
      error: error.message || "Internal Server Error",
    });
  }
};
