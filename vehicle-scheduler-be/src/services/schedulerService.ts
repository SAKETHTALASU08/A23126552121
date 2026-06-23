import axios from "axios";
import { Log } from "../../../logging-middleware/middleware/logger";

const AUTH_API = "http://4.224.186.213/evaluation-service/auth";
const DEPOTS_API = "http://4.224.186.213/evaluation-service/depots";
const VEHICLES_API = "http://4.224.186.213/evaluation-service/vehicles";

const CREDENTIALS = {
  email: "talasusaketh.23.csm@anits.edu.in",
  name: "talasu saketh",
  rollNo: "a23126552121",
  accessCode: "MTqxar",
  clientID: "73476d3f-35e4-4f99-bbc5-72c4230a1e43",
  clientSecret: "qYUQUEZBxGtFHfdw",
};

export interface Vehicle {
  TaskID: string;
  Duration: number;
  Impact: number;
}

export interface Depot {
  ID: number;
  MechanicHours: number;
}

export interface DepotSchedule {
  depotId: number;
  mechanicHoursLimit: number;
  totalDuration: number;
  totalImpact: number;
  vehicles: Vehicle[];
}

let cachedToken: string | null = null;
let tokenExpiry: number = 0; // Epoch timestamp in seconds

async function getOrRefreshToken(): Promise<string> {
  const currentTime = Math.floor(Date.now() / 1000);
  if (cachedToken && tokenExpiry > currentTime + 300) {
    return cachedToken;
  }

  try {
    const response = await axios.post(AUTH_API, CREDENTIALS, {
      headers: { "Content-Type": "application/json" },
    });
    cachedToken = response.data.access_token;
    tokenExpiry = response.data.expires_in;
    return cachedToken!;
  } catch (error: any) {
    const errorDetail = error.response?.data || error.message;
    await Log("backend", "error", "config", `API Auth Token retrieval failed: ${error.message}`);
    throw new Error(`Authentication Failed: ${JSON.stringify(errorDetail)}`);
  }
}

function solveKnapsack(vehicles: Vehicle[], capacity: number): { totalDuration: number; totalImpact: number; selectedVehicles: Vehicle[] } {
  const n = vehicles.length;
  // dp[i][w] represents the max impact using the first i vehicles with a duration limit of w
  const dp: number[][] = Array.from({ length: n + 1 }, () => Array(capacity + 1).fill(0));

  for (let i = 1; i <= n; i++) {
    const vehicle = vehicles[i - 1];
    const wt = vehicle.Duration;
    const val = vehicle.Impact;

    for (let w = 0; w <= capacity; w++) {
      if (wt <= w) {
        dp[i][w] = Math.max(dp[i - 1][w], dp[i - 1][w - wt] + val);
      } else {
        dp[i][w] = dp[i - 1][w];
      }
    }
  }

  const totalImpact = dp[n][capacity];
  const selectedVehicles: Vehicle[] = [];
  let w = capacity;

  for (let i = n; i > 0; i--) {
    const vehicle = vehicles[i - 1];
    if (dp[i][w] !== dp[i - 1][w]) {
      selectedVehicles.push(vehicle);
      w -= vehicle.Duration;
    }
  }

  selectedVehicles.reverse();
  const totalDuration = selectedVehicles.reduce((sum, v) => sum + v.Duration, 0);

  return {
    totalDuration,
    totalImpact,
    selectedVehicles,
  };
}

export async function fetchDepots(): Promise<Depot[]> {
  await Log("backend", "info", "service", "Fetching depots from external API");
  try {
    const token = await getOrRefreshToken();
    const response = await axios.get(DEPOTS_API, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const depots = response.data.depots || [];
    await Log("backend", "info", "service", `Successfully fetched ${depots.length} depots from API`);
    return depots;
  } catch (error: any) {
    const errorMsg = error.response?.data || error.message;
    await Log("backend", "error", "service", `Failed to fetch depots: ${error.message}`);
    throw error;
  }
}

export async function fetchVehicles(): Promise<Vehicle[]> {
  await Log("backend", "info", "service", "Fetching vehicles from external API");
  try {
    const token = await getOrRefreshToken();
    const response = await axios.get(VEHICLES_API, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const vehicles = response.data.vehicles || [];
    await Log("backend", "info", "service", `Successfully fetched ${vehicles.length} vehicles from API`);
    return vehicles;
  } catch (error: any) {
    const errorMsg = error.response?.data || error.message;
    await Log("backend", "error", "service", `Failed to fetch vehicles: ${error.message}`);
    throw error;
  }
}

export async function getScheduleForDepot(depotId: number): Promise<DepotSchedule> {
  await Log("backend", "info", "service", `Scheduling started for Depot ID: ${depotId}`);
  try {
    const depots = await fetchDepots();
    const depot = depots.find((d) => d.ID === depotId);
    if (!depot) {
      const errorMsg = `Depot with ID ${depotId} not found`;
      await Log("backend", "error", "service", errorMsg);
      throw new Error(errorMsg);
    }

    const vehicles = await fetchVehicles();
    await Log("backend", "info", "service", `Running optimization for Depot ${depotId} with ${depot.MechanicHours} hours capacity`);
    
    const { totalDuration, totalImpact, selectedVehicles } = solveKnapsack(vehicles, depot.MechanicHours);
    
    await Log(
      "backend",
      "info",
      "service",
      `Depot ${depotId} optimization complete. Selected ${selectedVehicles.length}/${vehicles.length} vehicles. Total Impact: ${totalImpact}, Hours Used: ${totalDuration}/${depot.MechanicHours}`
    );

    return {
      depotId: depot.ID,
      mechanicHoursLimit: depot.MechanicHours,
      totalDuration,
      totalImpact,
      vehicles: selectedVehicles,
    };
  } catch (error: any) {
    await Log("backend", "error", "service", `Error during scheduling for Depot ${depotId}: ${error.message}`);
    throw error;
  }
}

export async function getAllSchedules(): Promise<DepotSchedule[]> {
  await Log("backend", "info", "service", "Scheduling started for all depots");
  try {
    const depots = await fetchDepots();
    const vehicles = await fetchVehicles();
    const schedules: DepotSchedule[] = [];

    for (const depot of depots) {
      await Log("backend", "info", "service", `Optimizing schedule for Depot ID ${depot.ID} (${depot.MechanicHours} hours capacity)`);
      const { totalDuration, totalImpact, selectedVehicles } = solveKnapsack(vehicles, depot.MechanicHours);
      
      await Log(
        "backend",
        "info",
        "service",
        `Depot ID ${depot.ID} optimized. Selected ${selectedVehicles.length} vehicles. Total Impact: ${totalImpact}, Hours Used: ${totalDuration}/${depot.MechanicHours}`
      );

      schedules.push({
        depotId: depot.ID,
        mechanicHoursLimit: depot.MechanicHours,
        totalDuration,
        totalImpact,
        vehicles: selectedVehicles,
      });
    }

    await Log("backend", "info", "service", `Successfully generated schedules for all ${depots.length} depots`);
    return schedules;
  } catch (error: any) {
    await Log("backend", "error", "service", `Failed to generate all schedules: ${error.message}`);
    throw error;
  }
}
