import express from "express";
import { Innertube, UniversalCache } from "youtubei.js";

const app = express();
const PORT = 3000;

app.use(express.json());

let yt;
async function initYoutube() {
  yt = await Innertube.create({
    cache: new UniversalCache(true),
    enable_session_cache: true,
  });
  console.log("⚡ YouTube Client Initialized Successfully");
}
initYoutube().catch(console.error);

const youtube = await Innertube.create();

app.get("/api/song-credits/:songId", async (req, res) => {
  try {
    const { songId } = req.params;

    if (!songId) {
      return res.status(400).json({ error: "Missing songId in request body" });
    }

    console.log(
      `🔍 Querying native /browse for structural credit nodes on ID: ${songId}`,
    );

    const response = await youtube.actions.execute("/next", {
      videoId: songId,
      client: "YTMUSIC",
    });



    return res.status(200).json({
      response : response,
    });
  } catch (error) {
    console.error("Fatal Credits Parsing Interruption:", error);
    return res
      .status(500)
      .json({
        error: "InnerTube structural parsing error",
        details: error.message,
      });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Clean platform wrapper active at http://localhost:${PORT}`);
});
