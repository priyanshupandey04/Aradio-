// ============================================================
// SERVICE — sirf yt-dlp se baat karta hai. Express (req/res) ka koi lena-dena nahi.
// ============================================================
import youtubedl from "youtube-dl-exec";

// YouTube video id hamesha 11 chars ki hoti hai (letters, numbers, _ , -)
const VIDEO_ID_REGEX = /^[\w-]{11}$/;

export const isValidVideoId = (id) => VIDEO_ID_REGEX.test(id || "");

const buildUrl = (id) => `https://www.youtube.com/watch?v=${id}`;

// Video ka title nikaalo (file ka naam banane ke kaam aata hai)
export const getVideoTitle = async (id) => {
  const info = await youtubedl(buildUrl(id), {
    dumpSingleJson: true,
    noWarnings: true,
    noCheckCertificates: true,
  });
  return info?.title || id;
};

// Audio ko stdout pe stream karne wala process return karta hai.
// File server pe save nahi hoti, seedha response me pipe hoti hai.
//   m4a: YouTube ka original m4a stream (koi conversion nahi, sabse tez)
//   mp3: sabse achhi audio (aksar webm/opus) uthata hai; mp3 me convert controller me ffmpeg karta hai
export const createAudioProcess = (id, format = "m4a") => {
  return youtubedl.exec(
    buildUrl(id),
    {
      format: format === "mp3" ? "bestaudio" : "bestaudio[ext=m4a]",
      output: "-",
      noWarnings: true,
      noCheckCertificates: true,
    },
    { stdio: ["ignore", "pipe", "ignore"] },
  );
};