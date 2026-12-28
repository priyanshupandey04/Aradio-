import React, { useEffect, useRef, useState } from "react";
import { motion, MotionConfig } from "framer-motion";
import {
  Check,
  Disc3,
  Download,
  FileAudio,
  HardDriveDownload,
  Headphones,
  WifiOff,
} from "lucide-react";
import API_URL from "../../../../config/api";

/* ------------------------------------------------------------------ */
/* Config                                                              */
/* ------------------------------------------------------------------ */
// Backend ka address (phone se test karna ho to yahan laptop ka IP daalo)
const BACKEND_URL = `${API_URL}`;

const GOLD = "#DEC35F";
const IVORY = "#FFF8EB";
const EASE = [0.22, 1, 0.36, 1];
const DEFAULT_ACCENT = [222, 195, 95];

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DEC35F]/70";

const FORMATS = [
  {
    value: "mp3",
    label: "MP3",
    hint: "Plays on every device",
    detail: "192 kbps",
    kbps: 192,
  },
  {
    value: "m4a",
    label: "M4A",
    hint: "Original quality, fastest",
    detail: "≈128 kbps",
    kbps: 128,
  },
];

const FEATURES = [
  {
    icon: WifiOff,
    title: "Listen offline",
    text: "No internet, no buffering. Metro, flight or village, it plays.",
  },
  {
    icon: HardDriveDownload,
    title: "Saved on your device",
    text: "The file goes to your own storage and stays there.",
  },
  {
    icon: Headphones,
    title: "Plays anywhere",
    text: "Phone, laptop, car stereo or any music player you like.",
  },
];

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
const rgba = (c, a) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;

// Same rule as the backend, so the preview matches the real file name.
const toSafeFileName = (title = "") =>
  title.replace(/[\\/:*?"<>|\r\n]/g, "").trim().slice(0, 120) || "song";

// Accepts seconds (number / "305") or "m:ss" / "h:mm:ss". Returns seconds or 0.
const toSeconds = (value) => {
  if (value == null || value === "") return 0;

  if (typeof value === "string" && value.includes(":")) {
    return value
      .split(":")
      .map(Number)
      .reduce((total, part) => total * 60 + (Number.isFinite(part) ? part : 0), 0);
  }

  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

const formatSize = (seconds, kbps) => {
  if (!seconds) return null;

  const mb = (seconds * kbps * 1000) / 8 / 1024 / 1024;
  return `≈ ${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
};

// The download opens inside a hidden iframe, so the page itself never
// navigates or reloads (the playing song and all state stay untouched).
const getDownloadFrame = () => {
  let frame = document.getElementById("download-frame");

  if (!frame) {
    frame = document.createElement("iframe");
    frame.id = "download-frame";
    frame.title = "download";
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    frame.style.cssText =
      "position:fixed;width:0;height:0;border:0;opacity:0;pointer-events:none;";
    document.body.appendChild(frame);
  }

  return frame;
};

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */
/**
 * Props
 *  songId     YouTube video id (required)
 *  title      song title (used for the file name; also makes the download start instantly)
 *  artist     main artist name (display only)
 *  thumbnail  artwork url (display only)
 *  duration   seconds or "m:ss" (only used to estimate the file size)
 *  accent     [r, g, b] from the page's colour extraction (optional)
 */
const DownloadSong = ({
  songId,
  title = "",
  artist = "",
  thumbnail,
  duration,
  accent = DEFAULT_ACCENT,
}) => {
  const [format, setFormat] = useState("mp3");
  const [phase, setPhase] = useState("idle"); // "idle" | "started"
  const timerRef = useRef(null);

  const active = FORMATS.find((f) => f.value === format) || FORMATS[0];
  const fileName = `${toSafeFileName(title)}.${active.value}`;
  const size = formatSize(toSeconds(duration), active.kbps);
  const disabled = !songId;
  const started = phase === "started";

  // New song => clear the "started" state.
  useEffect(() => {
    clearTimeout(timerRef.current);
    setPhase("idle");
  }, [songId]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const handleDownload = () => {
    if (disabled || started) return;

    const params = new URLSearchParams({ format });
    if (title) params.set("title", title);

    getDownloadFrame().src = `${BACKEND_URL}/api/v1/download/${songId}?${params}`;

    setPhase("started");
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setPhase("idle"), 4500);
  };

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-labelledby="download-heading"
        className="mt-14 lg:px-20"
      >
        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.5, ease: EASE }}
          className="mb-6 border-b border-white/10 pb-5 text-center sm:text-left"
        >
          <p
            className="mb-2 flex items-center justify-center gap-3 text-xs font-bold uppercase tracking-[0.2em] sm:justify-start"
            style={{ color: GOLD }}
          >
            <span className="h-px w-6" style={{ backgroundColor: GOLD }} />
            Take it with you
          </p>

          <h2
            id="download-heading"
            className="text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl"
            style={{ color: IVORY }}
          >
            Download for offline
          </h2>

          <p className="mt-2 text-sm text-white/50">
            Save this song on your own device and listen without internet.
          </p>
        </motion.header>

        {/* Card */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.55, ease: EASE }}
          className="relative overflow-hidden rounded-[26px] border border-white/10 bg-black/25 p-4 sm:p-6"
        >
          {/* glow from the artwork colours + gold hairline */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(ellipse 70% 100% at 0% 0%, ${rgba(accent, 0.22)}, transparent 65%)`,
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[#DEC35F]/50 to-transparent"
          />
          <Download
            aria-hidden="true"
            strokeWidth={1}
            className="pointer-events-none absolute -bottom-10 -right-8 h-56 w-56 text-white opacity-[0.04]"
          />

          <div className="relative grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:gap-10">
            {/* ---------- Left: what you are saving ---------- */}
            <div className="flex min-w-0 flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
              <span className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl bg-[#181818] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)] ring-1 ring-white/10 sm:h-32 sm:w-32">
                {thumbnail ? (
                  <img
                    src={thumbnail}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center">
                    <Disc3 size={36} className="text-white/25" />
                  </span>
                )}
              </span>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-white/45">You are saving</p>

                <p
                  className="mt-1 line-clamp-2 break-words text-xl font-extrabold leading-snug tracking-[-0.02em] sm:text-2xl"
                  style={{ color: IVORY }}
                >
                  {title || "Current track"}
                </p>

                {artist && (
                  <p className="mt-0.5 truncate text-sm text-white/55">{artist}</p>
                )}

                <p className="mt-3 inline-flex max-w-full items-center gap-2 rounded-full border border-white/10 bg-black/30 px-3 py-1.5 text-xs text-white/70">
                  <FileAudio size={14} className="shrink-0" style={{ color: GOLD }} />
                  <span className="truncate font-mono">{fileName}</span>
                </p>
              </div>
            </div>

            {/* ---------- Right: format + button ---------- */}
            <div className="flex min-w-0 flex-col justify-center gap-4">
              <div
                role="radiogroup"
                aria-label="Download format"
                className="grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1"
              >
                {FORMATS.map((f) => {
                  const selected = f.value === format;

                  return (
                    <button
                      key={f.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setFormat(f.value)}
                      className={`relative cursor-pointer rounded-xl px-3 py-3 text-left transition-colors duration-200 ${FOCUS_RING} ${
                        selected ? "text-[#17120B]" : "text-white/65 hover:text-white"
                      }`}
                    >
                      {selected && (
                        <motion.span
                          layoutId="download-format-pill"
                          transition={{ type: "spring", stiffness: 420, damping: 34 }}
                          className="absolute inset-0 rounded-xl"
                          style={{ backgroundColor: GOLD }}
                        />
                      )}

                      <span className="relative block">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="text-[15px] font-extrabold">{f.label}</span>
                          <span
                            className={`text-[11px] font-semibold tabular-nums ${
                              selected ? "text-[#17120B]/70" : "text-white/40"
                            }`}
                          >
                            {f.detail}
                          </span>
                        </span>
                        <span
                          className={`mt-0.5 block text-xs ${
                            selected ? "text-[#17120B]/70" : "text-white/40"
                          }`}
                        >
                          {f.hint}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <motion.button
                type="button"
                onClick={handleDownload}
                disabled={disabled}
                whileHover={disabled || started ? undefined : { scale: 1.015 }}
                whileTap={disabled || started ? undefined : { scale: 0.98 }}
                transition={{ type: "spring", stiffness: 420, damping: 24 }}
                className={`flex h-14 w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl px-6 text-[15px] font-extrabold text-[#17120B] shadow-[0_14px_36px_-10px_rgba(222,195,95,0.6)] transition-[filter,opacity] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_RING}`}
                style={{
                  background:
                    "linear-gradient(135deg, #F3E3A0 0%, #DEC35F 48%, #B89A3A 100%)",
                }}
              >
                {started ? (
                  <>
                    <Check size={20} strokeWidth={2.6} />
                    Download started
                  </>
                ) : (
                  <>
                    <Download size={20} strokeWidth={2.4} />
                    Download {active.label}
                    {size && (
                      <span className="text-[13px] font-bold text-[#17120B]/60">
                        · {size}
                      </span>
                    )}
                  </>
                )}
              </motion.button>

              <p
                aria-live="polite"
                className="min-h-[1.25rem] text-center text-xs text-white/45"
              >
                {started
                  ? "Check your browser’s downloads (Ctrl + J). It saves to your Downloads folder."
                  : "For personal offline listening."}
              </p>
            </div>
          </div>

          {/* ---------- Why download ---------- */}
          <ul className="relative mt-6 grid gap-3 border-t border-white/10 pt-6 sm:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title: t, text }) => (
              <li
                key={t}
                className="flex min-w-0 items-start gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4"
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{ color: GOLD, backgroundColor: "rgba(222,195,95,0.12)" }}
                >
                  <Icon size={19} />
                </span>

                <span className="min-w-0">
                  <span className="block text-[14px] font-bold text-white/90">{t}</span>
                  <span className="mt-0.5 block text-[13px] leading-relaxed text-white/45">
                    {text}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </motion.div>
      </section>
    </MotionConfig>
  );
};

export default DownloadSong;