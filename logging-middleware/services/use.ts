import { Log } from "../middleware/logger";

export async function createUser(data) {
  await Log(
    "backend",
    "info",
    "service",
    "User creation started"
  );

  try {
    // DB logic

    await Log(
      "backend",
      "info",
      "service",
      "User created successfully"
    );
  } catch (err) {
    await Log(
      "backend",
      "error",
      "service",
      err.message
    );
  }
}

