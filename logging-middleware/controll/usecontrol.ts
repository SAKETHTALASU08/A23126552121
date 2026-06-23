import { Log } from "../middleware/logger";

export const getUser = async (req, res) => {
  try {
    await Log(
      "backend",
      "info",
      "controller",
      "Fetching user details"
    );

    res.status(200).json({
      success: true,
    });
  } catch (error) {
    await Log(
      "backend",
      "error",
      "controller",
      error.message
    );

    res.status(500).json({
      error: "Internal Server Error",
    });
  }
};