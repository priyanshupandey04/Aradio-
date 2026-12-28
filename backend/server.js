import "dotenv/config";

import app from "./src/app.js";
import { getYouTubeClient } from "./src/config/youtube.js";

const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", async () => {
  try {
    await getYouTubeClient();

    console.log(
      `🚀 Server running in ${process.env.NODE_ENV || "development"} mode on port ${PORT}`
    );
  } catch (error) {
    console.error("YouTube client initialization failed:", error);
  }
});