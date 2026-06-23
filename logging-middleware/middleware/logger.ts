import axios from "axios";

const LOG_API = "http://4.224.186.213/evaluation-service/logs";
const AUTH_API = "http://4.224.186.213/evaluation-service/auth";

const CREDENTIALS = {
  email: "talasusaketh.23.csm@anits.edu.in",
  name: "talasu saketh",
  rollNo: "a23126552121",
  accessCode: "MTqxar",
  clientID: "73476d3f-35e4-4f99-bbc5-72c4230a1e43",
  clientSecret: "qYUQUEZBxGtFHfdw",
};

let cachedToken: string | null = null;
let tokenExpiry: number = 0; // Absolute epoch timestamp in seconds

async function getOrRefreshToken(): Promise<string> {
  const currentTime = Math.floor(Date.now() / 1000);
  
  // If we have a valid cached token that is not expired (using a 5-minute buffer)
  if (cachedToken && tokenExpiry > currentTime + 300) {
    return cachedToken;
  }

  try {
    const response = await axios.post(AUTH_API, CREDENTIALS, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    cachedToken = response.data.access_token;
    tokenExpiry = response.data.expires_in;
    return cachedToken!;
  } catch (error: any) {
    const errorDetail = error.response?.data || error.message;
    console.error("Token Authentication Failed:", errorDetail);
    throw new Error(`Authentication Failed: ${JSON.stringify(errorDetail)}`);
  }
}

const VALID_STACKS = ["backend", "frontend"];
const VALID_LEVELS = ["debug", "info", "warn", "error", "fatal"];
const SHARED_PACKAGES = ["auth", "config", "middleware", "utils"];
const BACKEND_PACKAGES = [
  "cache",
  "controller",
  "cron_job",
  "db",
  "domain",
  "handler",
  "repository",
  "route",
  "service",
  ...SHARED_PACKAGES
];
const FRONTEND_PACKAGES = [
  "api",
  "component",
  "hook",
  "page",
  "state",
  "style",
  ...SHARED_PACKAGES
];

export async function Log(
  stack: string,
  level: string,
  packageName: string,
  message: string
) {
  // Validate stack
  if (!VALID_STACKS.includes(stack)) {
    const errorMsg = `Invalid stack: "${stack}". Must be one of ${JSON.stringify(VALID_STACKS)}.`;
    console.error(errorMsg);
    throw new Error(errorMsg);
  }

  // Validate level
  if (!VALID_LEVELS.includes(level)) {
    const errorMsg = `Invalid level: "${level}". Must be one of ${JSON.stringify(VALID_LEVELS)}.`;
    console.error(errorMsg);
    throw new Error(errorMsg);
  }

  // Validate package based on stack
  if (stack === "backend") {
    if (!BACKEND_PACKAGES.includes(packageName)) {
      const errorMsg = `Invalid package: "${packageName}" for backend stack. Must be one of ${JSON.stringify(BACKEND_PACKAGES)}.`;
      console.error(errorMsg);
      throw new Error(errorMsg);
    }
  } else if (stack === "frontend") {
    if (!FRONTEND_PACKAGES.includes(packageName)) {
      const errorMsg = `Invalid package: "${packageName}" for frontend stack. Must be one of ${JSON.stringify(FRONTEND_PACKAGES)}.`;
      console.error(errorMsg);
      throw new Error(errorMsg);
    }
  }

  // Truncate message if it exceeds 48 characters (API constraint)
  let sanitizedMessage = message;
  if (sanitizedMessage.length > 48) {
    sanitizedMessage = sanitizedMessage.slice(0, 45) + "...";
  }

  try {
    const token = await getOrRefreshToken();

    const response = await axios.post(
      LOG_API,
      {
        stack,
        level,
        package: packageName,
        message: sanitizedMessage,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    return response.data;
  } catch (error: any) {
    console.error("Logging Failed:", error.response?.data || error.message);
    throw error;
  }
}