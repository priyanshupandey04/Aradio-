// ============================================================
// CONTROLLER — request validate karta hai, service call karta hai, response bhejta hai.
// ============================================================
import { spawn } from "node:child_process";
import {
  isValidVideoId,
  getVideoTitle,
  createAudioProcess,
} from "./download.service.js";

// mp3 ke liye ffmpeg chahiye. PATH me ho to "ffmpeg", warna .env me FFMPEG_PATH do
// (ya `npm i ffmpeg-static` karke uska path do).
const FFMPEG = process.env.FFMPEG_PATH || "ffmpeg";

const FORMATS = {
  m4a: { mime: "audio/mp4", ext: "m4a" },
  mp3: { mime: "audio/mpeg", ext: "mp3" },
};

// Title me se aisa kuch hata do jo filename / header tod de
const toSafeFileName = (title) =>
  title.replace(/[\\/:*?"<>|\r\n]/g, "").trim().slice(0, 120) || "song";

export const downloadSong = async (req, res) => {
  const { id } = req.params;

  if (!isValidVideoId(id)) {
    return res.status(400).json({ success: false, message: "Invalid video id" });
  }

  const format = req.query.format === "mp3" ? "mp3" : "m4a";
  const { mime, ext } = FORMATS[format];

  try {
    // Frontend ?title=... bhejde to yt-dlp se title mangwane ki zarurat nahi,
    // download turant shuru ho jaata hai. Na aaye to purana tareeka (thoda slow).
    const requestedTitle =
      typeof req.query.title === "string" ? req.query.title.trim() : "";
    const title = requestedTitle || (await getVideoTitle(id));
    const fileName = toSafeFileName(title);

    // Non-English title ke liye `filename*` (UTF-8), purane clients ke liye ascii fallback
    const asciiName = fileName.replace(/[^\x20-\x7E]/g, "_");
    res.setHeader("Content-Type", mime);
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${asciiName}.${ext}"; filename*=UTF-8''${encodeURIComponent(fileName)}.${ext}`,
    );
    res.setHeader("Cache-Control", "no-store");

    // Headers abhi bhej do: browser ko isi pal pata chal jaata hai ki ye download hai,
    // Ctrl+J me entry turant aa jaati hai.
    res.flushHeaders();

    const proc = createAudioProcess(id, format);

    // youtube-dl-exec ka process ek Promise bhi hota hai; kill / non-zero exit par
    // reject hota hai, bina catch ke Node crash ho sakta hai.
    proc.catch(() => {});

    let ffmpeg = null;

    if (format === "mp3") {
      // yt-dlp ka audio -> ffmpeg (stdin) -> mp3 -> browser. Disk par kuch save nahi hota.
      ffmpeg = spawn(
        FFMPEG,
        [
          "-hide_banner",
          "-loglevel", "error",
          "-i", "pipe:0",
          "-vn",
          "-c:a", "libmp3lame",
          "-b:a", "192k",
          "-f", "mp3",
          "pipe:1",
        ],
        { stdio: ["pipe", "pipe", "ignore"] },
      );

      ffmpeg.stdin.on("error", () => {}); // cancel par EPIPE aata hai, ignore
      ffmpeg.on("error", (err) => {
        console.error("ffmpeg error:", err.message);
        proc.kill();
        if (!res.destroyed) res.destroy();
      });
      ffmpeg.on("close", (code) => {
        if (code !== 0 && !res.writableEnded && !res.destroyed) res.destroy();
      });

      proc.stdout.pipe(ffmpeg.stdin);
      ffmpeg.stdout.pipe(res);
    } else {
      proc.stdout.pipe(res);
    }

    // User ne download cancel kiya / tab band kiya => dono process band karo
    res.on("close", () => {
      if (!proc.killed) proc.kill();
      if (ffmpeg && !ffmpeg.killed) ffmpeg.kill();
    });

    // yt-dlp beech me fail hua => connection tod do, taaki browser me "Failed" dikhe
    proc.on("close", (code) => {
      if (code !== 0 && !res.writableEnded && !res.destroyed) res.destroy();
    });

    proc.on("error", (err) => {
      console.error("yt-dlp error:", err.message);
      if (!res.destroyed) res.destroy();
    });
  } catch (err) {
    console.error("Download failed:", err.message);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: "Download failed" });
    }
  }
};