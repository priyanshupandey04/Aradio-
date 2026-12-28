import React, { useContext, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  AudioLines,
  ArrowUpRight,
  Disc3,
  Loader2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { PlayerFunctionsContext } from "../contexts/playerFunctions";
import { SongDetailsContext } from "../contexts/songDetailsContext";
import { QueueContext } from "../contexts/queueContext";
import { SongActionContext } from "../contexts/songActionContext";

const GOLD = "#DEC35F";
const DURATION_RE = /^\d{1,2}:\d{2}$/;

/* -------------------------------------------------------------------------- */
/*  Marquee: scrolls only when the content is wider than its container.        */
/*  Pauses at both ends, glides back and forth, fades the edges.               */
/* -------------------------------------------------------------------------- */
const Marquee = ({ children, className = "", speed = 32, pause = 1.6 }) => {
  const wrapRef = useRef(null);
  const innerRef = useRef(null);
  const [overflow, setOverflow] = useState(0);
  const reduceMotion = useReducedMotion();

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const inner = innerRef.current;
    if (!wrap || !inner) return undefined;

    const measure = () => {
      const diff = inner.offsetWidth - wrap.clientWidth;
      setOverflow(diff > 2 ? Math.ceil(diff) + 12 : 0);
    };

    measure();

    const ro = new ResizeObserver(measure);
    ro.observe(wrap);
    ro.observe(inner);

    return () => ro.disconnect();
  }, []);

  const shouldScroll = overflow > 0 && !reduceMotion;
  const travel = overflow / speed;
  const total = travel * 2 + pause * 2;

  const animate = shouldScroll
    ? { x: [0, 0, -overflow, -overflow, 0] }
    : { x: 0 };

  const transition = shouldScroll
    ? {
        duration: total,
        ease: "linear",
        repeat: Infinity,
        times: [
          0,
          pause / total,
          (pause + travel) / total,
          (pause + travel + pause) / total,
          1,
        ],
      }
    : { duration: 0 };

  return (
    <div
      ref={wrapRef}
      className={`relative min-w-0 overflow-hidden ${className}`}
      style={
        overflow > 0
          ? {
              WebkitMaskImage:
                "linear-gradient(90deg, transparent 0, #000 10px, #000 calc(100% - 14px), transparent 100%)",
              maskImage:
                "linear-gradient(90deg, transparent 0, #000 10px, #000 calc(100% - 14px), transparent 100%)",
            }
          : undefined
      }
    >
      <motion.div
        key={shouldScroll ? `scroll-${overflow}` : "static"}
        ref={innerRef}
        className="inline-flex w-max items-center whitespace-nowrap will-change-transform"
        animate={animate}
        transition={transition}
      >
        {children}
      </motion.div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                    */
/* -------------------------------------------------------------------------- */

// Smallest thumbnail that is at least `min` px wide.
const pickThumbnail = (thumbnails, min = 120) => {
  if (!Array.isArray(thumbnails) || thumbnails.length === 0) return null;

  const sorted = [...thumbnails]
    .filter((t) => t?.url)
    .sort((a, b) => (a.width || 0) - (b.width || 0));

  return (
    (sorted.find((t) => (t.width || 0) >= min) || sorted.at(-1))?.url || null
  );
};

/**
 * Artists from either shape:
 *  1. flexColumn / fixedColumns present -> use them
 *  2. otherwise -> song.artists[] / song.author / song.artist
 * Returns [{ name, id | null }]
 */
const getArtists = (song) => {
  const flexColumn = Array.isArray(song?.flexColumn) ? song.flexColumn : [];

  if (flexColumn.length > 0) {
    const fromBrowseType = flexColumn
      .filter(
        (e) => e?.browseType === "MUSIC_PAGE_TYPE_ARTIST" && e?.title?.trim(),
      )
      .map((e) => ({ name: e.title.trim(), id: e.endPoint || null }));

    if (fromBrowseType.length > 0) return fromBrowseType;

    const plain = flexColumn.find((e) => {
      const t = e?.title?.trim() || "";
      return (
        t &&
        !/^[,&·|]+$/.test(t) &&
        !DURATION_RE.test(t) &&
        !t.toLowerCase().includes("plays")
      );
    });

    if (plain)
      return [{ name: plain.title.trim(), id: plain.endPoint || null }];
  }

  if (Array.isArray(song?.artists) && song.artists.length > 0) {
    return song.artists
      .filter((a) => a?.name)
      .map((a) => ({ name: a.name, id: a.id || null }));
  }

  const fallback = song?.author || song?.artist;
  return fallback ? [{ name: fallback, id: null }] : [];
};

const getAlbum = (song) => {
  const flexColumn = Array.isArray(song?.flexColumn) ? song.flexColumn : [];

  const fromFlex = flexColumn.find(
    (e) => e?.browseType === "MUSIC_PAGE_TYPE_ALBUM" && e?.title?.trim(),
  );

  if (fromFlex)
    return { name: fromFlex.title.trim(), id: fromFlex.endPoint || null };

  if (song?.album?.name)
    return { name: song.album.name, id: song.album.id || null };

  return null;
};

const getFallbackDuration = (song) => {
  const raw =
    song?.fixedColumns?.[0]?.title ||
    (typeof song?.duration === "string" ? song.duration : "");

  if (!DURATION_RE.test(raw?.trim?.() || "")) return 0;

  const [m, s] = raw.trim().split(":").map(Number);
  return m * 60 + s;
};

const showTime = (time) => {
  const t = Number(time);
  if (!Number.isFinite(t) || t < 0) return "0:00";

  return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
};

const linkHover =
  "rounded-sm underline-offset-4 transition-colors duration-150 hover:text-[#DEC35F] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DEC35F]/70";

// Little equalizer shown on the artwork while playing.
const Equalizer = () => (
  <span aria-hidden="true" className="flex h-3.5 items-end gap-[2.5px]">
    {[0, 1, 2, 3].map((i) => (
      <motion.span
        key={i}
        className="w-[2.5px] origin-bottom rounded-full"
        style={{ height: "100%", backgroundColor: GOLD }}
        animate={{ scaleY: [0.25, 1, 0.45, 0.85, 0.25] }}
        transition={{
          duration: 0.9 + i * 0.13,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
    ))}
  </span>
);

const ghostBtn =
  "flex items-center justify-center rounded-full text-white/60 transition-all duration-200 hover:bg-white/[0.08] hover:text-white active:scale-90 disabled:pointer-events-none disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DEC35F]/70";

/* -------------------------------------------------------------------------- */
/*  Player                                                                     */
/* -------------------------------------------------------------------------- */
const MiniMusicPlayer = () => {
  const { duration, isPlaying, isBuffering, seek, togglePlay, currentTime } =
    useContext(PlayerFunctionsContext);

  const { songData } = useContext(SongDetailsContext);
  const { playNextSong, playPreviousSong } = useContext(QueueContext);
  const { currentPlayingVideoId } = useContext(SongActionContext);

  if (!currentPlayingVideoId) return null;

  const song = songData?.basicInfo || songData || {};
  const songId = song?.id || currentPlayingVideoId;
  const songLink = `/song?v=${songId}`;

  const thumbnail = pickThumbnail(song?.thumbnail);
  const artists = getArtists(song);
  const album = getAlbum(song);

  // Prefer the player's duration; use the data's until it loads.
  const totalDuration = duration > 0 ? duration : getFallbackDuration(song);
  const progress =
    totalDuration > 0
      ? Math.min(100, Math.max(0, ((currentTime || 0) / totalDuration) * 100))
      : 0;

  const statusText = isBuffering
    ? "Loading"
    : isPlaying
      ? "Now playing"
      : "Paused";

  return (
    <footer
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 px-2.5 sm:px-4 lg:px-5"
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 10px)" }}
    >
      <div className="pointer-events-auto relative w-full overflow-hidden rounded-2xl border border-white/10 bg-[#0b0b0b]/90 text-white shadow-[0_24px_60px_-16px_rgba(0,0,0,0.95),0_0_0_1px_rgba(222,195,95,0.07)] backdrop-blur-2xl">
        {/* Ambient colour from the artwork */}
        {thumbnail && (
          <img
            aria-hidden="true"
            src={thumbnail}
            alt=""
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full scale-[2] object-cover opacity-[0.16] blur-3xl saturate-150"
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-black/50"
        />

        {/* Mobile: thin progress line on the top edge */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[2px] bg-white/[0.06] sm:hidden"
        >
          <div
            className="h-full rounded-r-full"
            style={{ width: `${progress}%`, backgroundColor: GOLD }}
          />
        </div>

        <div className="relative grid h-[72px] grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 sm:h-[88px] sm:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)_minmax(0,1fr)] sm:gap-6 sm:px-5">
          {/* ---------------------------- LEFT: song ---------------------------- */}
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <Link
              to={songLink}
              aria-label="Open current song"
              className={`relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#181818] ring-1 transition-all duration-300 sm:h-[60px] sm:w-[60px] ${
                isPlaying ? "ring-[#DEC35F]/60" : "ring-white/10"
              }`}
              style={
                isPlaying
                  ? { boxShadow: "0 8px 28px -8px rgba(222,195,95,0.45)" }
                  : undefined
              }
            >
              {thumbnail ? (
                <img
                  src={thumbnail}
                  alt={song?.title || "Song artwork"}
                  className={`h-full w-full object-cover transition-transform duration-500 ${
                    isPlaying ? "scale-110" : "scale-100"
                  }`}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-white/30">
                  <Disc3 size={22} strokeWidth={1.5} />
                </span>
              )}

              {isPlaying && !isBuffering && (
                <span className="absolute inset-0 flex items-center justify-center bg-black/40">
                  <Equalizer />
                </span>
              )}
            </Link>

            <div className="min-w-0 flex-1">
              <span
                className="mb-0.5 hidden items-center gap-1.5 text-[9.5px] font-semibold uppercase tracking-[0.2em] sm:flex"
                style={{ color: GOLD }}
              >
                <AudioLines size={11} strokeWidth={2} />
                {statusText}
              </span>

              <Marquee>
                <Link
                  to={songLink}
                  title={song?.title || ""}
                  className="text-[14px] font-semibold leading-5 tracking-[-0.02em] text-[#f6f3e8] transition-colors hover:text-[#DEC35F] sm:text-[15.5px]"
                >
                  {song?.title || "Unknown song"}
                </Link>
              </Marquee>

              <Marquee className="mt-0.5">
                <span className="inline-flex items-center text-[12px] font-medium leading-[1.5] tracking-[-0.005em] text-white/55 sm:text-[12.5px]">
                  {artists.length > 0 ? (
                    artists.map((artist, i) => (
                      <React.Fragment key={`${artist.id || artist.name}-${i}`}>
                        {i > 0 && <span className="whitespace-pre">, </span>}
                        {artist.id ? (
                          <Link
                            to={`/artist/${artist.id}`}
                            className={linkHover}
                          >
                            {artist.name}
                          </Link>
                        ) : (
                          <span>{artist.name}</span>
                        )}
                      </React.Fragment>
                    ))
                  ) : (
                    <span>Unknown artist</span>
                  )}

                  {album && (
                    <>
                      <span className="mx-2 text-white/25" aria-hidden="true">
                        •
                      </span>
                      {album.id ? (
                        <Link
                          to={`/album/${album.id}`}
                          className={`${linkHover} text-white/40`}
                        >
                          {album.name}
                        </Link>
                      ) : (
                        <span className="text-white/40">{album.name}</span>
                      )}
                    </>
                  )}
                </span>
              </Marquee>
            </div>
          </div>

          {/* ------------------- CENTER: controls + seek bar ------------------- */}
          <div className="flex min-w-0 flex-col items-center justify-center gap-2">
            <div className="flex items-center justify-center gap-1.5 sm:gap-3">
              <button
                type="button"
                aria-label="Previous song"
                title="Previous song"
                onClick={() => playPreviousSong?.()}
                disabled={typeof playPreviousSong !== "function"}
                className={`${ghostBtn} hidden h-9 w-9 sm:flex`}
              >
                <SkipBack size={18} strokeWidth={2} fill="currentColor" />
              </button>

              <button
                type="button"
                aria-label={isPlaying ? "Pause" : "Play"}
                title={isPlaying ? "Pause" : "Play"}
                onClick={togglePlay}
                disabled={isBuffering}
                className="flex h-11 w-11 items-center justify-center rounded-full text-black shadow-[0_8px_24px_-6px_rgba(222,195,95,0.6)] transition-all duration-200 hover:scale-105 hover:brightness-110 active:scale-95 disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                style={{ backgroundColor: GOLD }}
              >
                {isBuffering ? (
                  <Loader2
                    size={19}
                    strokeWidth={2.4}
                    className="animate-spin"
                  />
                ) : isPlaying ? (
                  <Pause size={19} strokeWidth={2.2} fill="currentColor" />
                ) : (
                  <Play
                    size={19}
                    strokeWidth={2.2}
                    fill="currentColor"
                    className="ml-0.5"
                  />
                )}
              </button>

              <button
                type="button"
                aria-label="Next song"
                title="Next song"
                onClick={() => playNextSong?.()}
                className={`${ghostBtn} h-9 w-9`}
              >
                <SkipForward size={18} strokeWidth={2} fill="currentColor" />
              </button>
            </div>

            {/* Seek bar (desktop) — mobile uses the top progress line */}
            <div className="hidden w-full max-w-[760px] items-center gap-3 sm:flex">
              <span className="w-10 shrink-0 text-right font-mono text-[10.5px] tabular-nums tracking-tight text-white/50">
                {showTime(currentTime)}
              </span>

              <div className="group relative flex h-4 min-w-0 flex-1 items-center">
                <div className="h-[4px] w-full overflow-hidden rounded-full bg-white/[0.1] transition-all duration-200 group-hover:h-[6px]">
                  <div
                    className="h-full rounded-full transition-[width] duration-150"
                    style={{
                      width: `${progress}%`,
                      background: `linear-gradient(90deg, ${GOLD}80, ${GOLD})`,
                      boxShadow: `0 0 12px ${GOLD}66`,
                    }}
                  />
                </div>

                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 scale-0 rounded-full bg-white shadow-md transition-transform duration-150 group-hover:scale-100"
                  style={{ left: `${progress}%` }}
                />

                <input
                  type="range"
                  min="0"
                  max={totalDuration > 0 ? totalDuration : 1}
                  step="1"
                  value={Math.min(currentTime || 0, totalDuration || 1)}
                  onChange={(e) => seek(Number(e.target.value))}
                  aria-label="Seek song"
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </div>

              <span className="w-10 shrink-0 font-mono text-[10.5px] tabular-nums tracking-tight text-white/50">
                {showTime(totalDuration)}
              </span>
            </div>
          </div>

          {/* ------------------------ RIGHT: actions (PC) ----------------------- */}
          <div className="hidden min-w-0 items-center justify-end gap-3 sm:flex">
            <span className="hidden items-center gap-2 text-[11px] font-medium tracking-wide text-white/45 xl:flex">
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  isPlaying && !isBuffering ? "animate-pulse" : "opacity-40"
                }`}
                style={{ backgroundColor: GOLD }}
              />
              {showTime(currentTime)} / {showTime(totalDuration)}
            </span>

            <Link
              to={songLink}
              aria-label="Open song page"
              title="Open song page"
              className="group flex h-10 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] pl-4 pr-3 text-[12px] font-semibold tracking-wide text-white/75 transition-all duration-200 hover:border-[#DEC35F]/50 hover:bg-[#DEC35F]/10 hover:text-[#DEC35F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DEC35F]/70"
            >
              Open
              <ArrowUpRight
                size={15}
                strokeWidth={2.2}
                className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default MiniMusicPlayer;
