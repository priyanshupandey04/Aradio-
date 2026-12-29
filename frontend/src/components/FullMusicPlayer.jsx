import React, { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  RotateCw,
  Music2,
  LoaderCircle,
  ChevronDown,
} from "lucide-react";

import { PlayerFunctionsContext } from "../contexts/playerFunctions";
import { SongActionContext } from "../contexts/songActionContext";
import { QueueContext } from "../contexts/queueContext";
import { SongDetailsContext } from "../contexts/songDetailsContext";
import { maxChar } from "@/utils/maxChar";

const goldenColor = "#DEC35F";
const EASE = [0.22, 1, 0.36, 1];

// Full-screen edge-to-edge on mobile (Spotify-style), floating card on tablet/desktop
const SHELL_CLASS =
  "relative z-10 mx-0 flex h-full w-full flex-col overflow-hidden rounded-none border-0 bg-[#100E09] text-white sm:mx-5 sm:h-[90%] sm:rounded-2xl sm:border sm:border-white/10 sm:shadow-[0_20px_70px_rgba(0,0,0,0.35)] lg:w-[70%] max-sm:rounded-[28px] max-sm:border max-sm:border-white/10 max-sm:shadow-[0_18px_40px_rgba(0,0,0,0.45)]";

const FONT_STYLE = {
  fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
};

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DEC35F]/70";

/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */

/* Tiny equalizer: bars dance while playing, rest when paused */
const Equalizer = ({ active }) => (
  <span aria-hidden="true" className="flex h-3.5 items-end gap-[3px]">
    {[0.55, 1, 0.7, 0.9].map((peak, i) => (
      <motion.span
        key={i}
        className="w-[3px] origin-bottom rounded-full"
        style={{ backgroundColor: goldenColor, height: "100%" }}
        animate={
          active
            ? { scaleY: [0.25, peak, 0.35, peak * 0.8, 0.25] }
            : { scaleY: 0.25 }
        }
        transition={
          active
            ? {
                duration: 1.1 + i * 0.12,
                repeat: Infinity,
                ease: "easeInOut",
                delay: i * 0.09,
              }
            : { duration: 0.3 }
        }
      />
    ))}
  </span>
);

/* Shared round icon button */
const IconButton = ({ onClick, disabled, label, children, className = "" }) => (
  <motion.button
    type="button"
    onClick={onClick}
    disabled={disabled}
    aria-label={label}
    title={label}
    whileHover={{ scale: 1.1 }}
    whileTap={{ scale: 0.9 }}
    transition={{ type: "spring", stiffness: 420, damping: 22 }}
    className={`relative flex h-12 w-12 sm:h-11 sm:w-11 cursor-pointer items-center justify-center rounded-full text-white/65 transition-colors duration-150 hover:bg-white/[0.07] hover:text-[#DEC35F] disabled:cursor-not-allowed disabled:opacity-30 ${FOCUS_RING} ${className}`}
  >
    {children}
  </motion.button>
);

/* Status card used for loading / error, same footprint as the player */
const StatusShell = ({ children, tone = "default" }) => (
  <div
    className={`${SHELL_CLASS} items-center justify-center`}
    style={FONT_STYLE}
  >
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_30%,rgba(222,195,95,0.10),transparent_70%)]"
    />
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: EASE }}
      className={`relative flex items-center gap-3 px-6 text-center text-sm font-medium ${
        tone === "error" ? "text-red-300" : "text-white/60"
      }`}
    >
      {children}
    </motion.div>
  </div>
);

/* ------------------------------------------------------------------ */
/* Player                                                              */
/* ------------------------------------------------------------------ */
const FullMusicPlayer = ({ songId, playListId }) => {
  const {
    isReady,
    duration,
    isPlaying,
    isBuffering,
    togglePlay,
    seek,
    skip,
    currentTime,
  } = useContext(PlayerFunctionsContext);

  const { songData, songLoading, songError, songErrorData } =
    useContext(SongDetailsContext);

  const { playNextSong, playPrevSong } = useContext(QueueContext);

  const { loadSong, currentPlayingVideoId } = useContext(SongActionContext);

  // maxresdefault does not exist for every video: fall back to hqdefault.
  const [thumbQuality, setThumbQuality] = useState("maxresdefault");

  useEffect(() => {
    setThumbQuality("maxresdefault");
  }, [currentPlayingVideoId]);

  // Load the selected song when the player is ready.
  useEffect(() => {
    if (!songId) return;
    if (currentPlayingVideoId === songId) return;
    if (!isReady) return;

    loadSong(songId, playListId);
  }, [songId, isReady]);

  const handleSeek = (e) => {
    if (!e.target.value) return;
    seek(e.target.value);
  };

  const showTime = (time) => {
    if (!time || Number.isNaN(Number(time))) {
      return "0:00";
    }

    const min = Math.floor(time / 60);
    const sec = Math.floor(time % 60);

    return `${min}:${sec.toString().padStart(2, "0")}`;
  };

  const progress = duration ? Math.min((currentTime / duration) * 100, 100) : 0;

  const thumbnail = currentPlayingVideoId
    ? `https://i.ytimg.com/vi/${currentPlayingVideoId}/${thumbQuality}.jpg`
    : "";
  const artists = songData?.artists || [];

  /* ---------------- states ---------------- */
  if (!isReady) {
    return (
      <StatusShell>
        <LoaderCircle
          size={18}
          className="animate-spin"
          style={{ color: goldenColor }}
        />
        Connecting to player...
      </StatusShell>
    );
  }

  if (songLoading) {
    return (
      <StatusShell>
        <LoaderCircle
          size={18}
          className="animate-spin"
          style={{ color: goldenColor }}
        />
        Loading song details...
      </StatusShell>
    );
  }

  if (songError) {
    return (
      <StatusShell tone="error">
        Error fetching song: {songErrorData}
      </StatusShell>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className={SHELL_CLASS} style={FONT_STYLE}>
        {/* Blurred artwork background (crossfades between songs) */}
        <AnimatePresence initial={false}>
          {thumbnail && (
            <motion.div
              key={`bg-${currentPlayingVideoId}`}
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8, ease: EASE }}
              className="pointer-events-none absolute inset-0 -z-10 scale-110 bg-cover bg-center blur-[36px] sm:blur-[30px]"
              style={{ backgroundImage: `url("${thumbnail}")` }}
            />
          )}
        </AnimatePresence>

        {/* Gold ambient light + top hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_70%_45%_at_50%_100%,rgba(222,195,95,0.16),transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 z-0 hidden h-px bg-gradient-to-r from-transparent via-[#DEC35F]/60 to-transparent sm:block"
        />

        {/* ---------------- Artwork ---------------- */}
        <div className="flex flex-1 sm:h-[60%] sm:flex-none w-full shrink-0 items-center justify-center overflow-hidden px-6 pt-10 pb-4 max-sm:min-h-0 max-sm:shrink max-sm:px-8 max-sm:pb-2 max-sm:pt-[max(1.25rem,env(safe-area-inset-top))] max-sm:[container-type:size] sm:px-3 sm:pt-3 sm:pb-0">
          <motion.div
            animate={{ scale: isPlaying ? 1 : 0.94 }}
            transition={{ type: "spring", stiffness: 160, damping: 20 }}
            className="relative aspect-square w-full max-w-[340px] sm:aspect-auto sm:h-[90%] sm:w-[60%] sm:max-w-none max-sm:w-[min(100cqw,100cqh)] max-sm:max-w-none"
          >
            {/* breathing glow while playing */}
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-5 rounded-[28px] blur-2xl"
              style={{ backgroundColor: "rgba(222,195,95,0.38)" }}
              animate={
                isPlaying
                  ? { opacity: [0.25, 0.55, 0.25] }
                  : { opacity: 0.12 }
              }
              transition={
                isPlaying
                  ? { duration: 3.2, repeat: Infinity, ease: "easeInOut" }
                  : { duration: 0.6 }
              }
            />

            <div className="relative h-full w-full overflow-hidden rounded-2xl sm:rounded-xl border border-white/10 bg-[#171510] shadow-[0_16px_48px_rgba(0,0,0,0.55)] sm:shadow-[0_12px_40px_rgba(0,0,0,0.5)]">
              <AnimatePresence initial={false}>
                {thumbnail ? (
                  <motion.img
                    key={thumbnail}
                    src={thumbnail}
                    alt={songData?.title || "Song artwork"}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    onError={() => {
                      if (thumbQuality !== "hqdefault")
                        setThumbQuality("hqdefault");
                    }}
                    initial={{ opacity: 0, scale: 1.06 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.7, ease: EASE }}
                    className={`absolute inset-0 h-full w-full object-cover object-center ${
                      thumbQuality === "hqdefault"
                        ? "max-sm:-top-[17%] max-sm:h-[134%]"
                        : ""
                    }`}
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-white/30">
                    <Music2 size={40} strokeWidth={1.3} />
                  </div>
                )}
              </AnimatePresence>

              {/* glossy sheen */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.12] via-transparent to-transparent"
              />
            </div>
          </motion.div>
        </div>

        {/* ---------------- Details + controls ---------------- */}
        <section className="relative flex min-h-0 flex-none sm:flex-1 flex-col justify-end sm:justify-start px-6 pb-10 sm:px-3 sm:pb-3 max-sm:pb-4">
          {/* Song title (re-animates on change) */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.h1
              key={`title-${currentPlayingVideoId}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3, ease: EASE }}
              className="mt-1.5 w-full shrink-0 break-words px-0 sm:px-1 text-center text-[22px] font-extrabold leading-snug tracking-[-0.02em] text-[#FFF8EB] sm:text-2xl max-sm:text-[21px]"
            >
              {maxChar(songData?.title, 30) || "Unknown track"}
            </motion.h1>
          </AnimatePresence>

          {/* Artists */}
          <div className="mt-1 shrink-0 text-center text-[13px] sm:text-sm font-medium leading-relaxed text-white/65 max-sm:text-sm">
            {artists.map((artist, index) => {
              const artistId = artist?.browseId || artist?.id;

              return (
                <React.Fragment key={artistId || artist?.name || index}>
                  {index > 0 && <span className="mx-1.5 text-white/30">·</span>}

                  {artistId ? (
                    <Link
                      to={`/artist/${encodeURIComponent(artistId)}`}
                      className={`rounded-sm transition-colors duration-200 hover:text-[#DEC35F] hover:underline hover:underline-offset-4 ${FOCUS_RING}`}
                      style={{ textDecorationColor: goldenColor }}
                    >
                      {artist?.name}
                    </Link>
                  ) : (
                    <span>{artist?.name}</span>
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* Progress bar with golden glow */}
          <div className="mt-4 sm:mt-3 shrink-0 px-0 sm:px-2">
            <input
              type="range"
              min="0"
              max={duration || 0}
              value={Math.min(currentTime || 0, duration || 0)}
              onChange={handleSeek}
              disabled={!isReady || !duration}
              aria-label="Seek song"
              className="music-progress w-full cursor-pointer appearance-none rounded-full disabled:cursor-not-allowed disabled:opacity-40"
              style={{
                "--progress-color": goldenColor,
                background: `linear-gradient(
                  to right,
                  ${goldenColor} 0%,
                  ${goldenColor} ${progress}%,
                  rgba(255,255,255,0.18) ${progress}%,
                  rgba(255,255,255,0.18) 100%
                )`,
              }}
            />

            <div className="mt-2 flex items-center justify-between text-[11px] font-semibold tabular-nums text-white/55">
              <span style={{ color: progress > 0 ? goldenColor : undefined }}>
                {showTime(currentTime)}
              </span>
              <span>{showTime(duration)}</span>
            </div>
          </div>

          {/* Playback controls */}
          <div className="mt-2 flex shrink-0 items-center justify-between sm:justify-center gap-1 pb-1 sm:gap-3">
            <IconButton
              onClick={() => playPrevSong()}
              disabled={!isReady || !duration}
              label="Play previous song"
            >
              <SkipBack size={22} className="sm:h-[19px] sm:w-[19px]" strokeWidth={1.8} />
            </IconButton>

            <IconButton
              onClick={() => skip(-10)}
              disabled={!isReady}
              label="Back 10 seconds"
            >
              <RotateCcw size={24} className="sm:h-[22px] sm:w-[22px]" strokeWidth={1.6} />
              <span className="pointer-events-none absolute text-[8px] font-extrabold leading-none">
                10
              </span>
            </IconButton>

            {/* Main play / pause */}
            <div className="relative mx-1">
              {isPlaying && !isBuffering && (
                <motion.span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full"
                  style={{ border: `1.5px solid ${goldenColor}` }}
                  animate={{ scale: [1, 1.5], opacity: [0.55, 0] }}
                  transition={{
                    duration: 1.8,
                    repeat: Infinity,
                    ease: "easeOut",
                  }}
                />
              )}

              <motion.button
                type="button"
                onClick={togglePlay}
                disabled={!isReady || !duration}
                aria-label={isPlaying ? "Pause" : "Play"}
                title={isPlaying ? "Pause" : "Play"}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                transition={{ type: "spring", stiffness: 420, damping: 22 }}
                className={`relative flex h-[68px] w-[68px] sm:h-16 sm:w-16 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#17140A] disabled:cursor-not-allowed disabled:opacity-40 ${FOCUS_RING}`}
                style={{
                  backgroundColor: goldenColor,
                  boxShadow: `0 0 12px ${goldenColor}40, 0 0 32px ${goldenColor}25`,
                }}
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={isBuffering ? "buffer" : isPlaying ? "pause" : "play"}
                    initial={{ opacity: 0, scale: 0.6, rotate: -20 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    exit={{ opacity: 0, scale: 0.6, rotate: 20 }}
                    transition={{ duration: 0.18 }}
                    className="flex items-center justify-center"
                  >
                    {isBuffering ? (
                      <LoaderCircle size={26} className="animate-spin sm:h-6 sm:w-6" />
                    ) : isPlaying ? (
                      <Pause size={27} fill="currentColor" strokeWidth={1.5} className="sm:h-[25px] sm:w-[25px]" />
                    ) : (
                      <Play
                        size={27}
                        fill="currentColor"
                        strokeWidth={1.5}
                        className="translate-x-[1px] sm:h-[25px] sm:w-[25px]"
                      />
                    )}
                  </motion.span>
                </AnimatePresence>
              </motion.button>
            </div>

            <IconButton
              onClick={() => skip(10)}
              disabled={!isReady}
              label="Forward 10 seconds"
            >
              <RotateCw size={24} className="sm:h-[22px] sm:w-[22px]" strokeWidth={1.6} />
              <span className="pointer-events-none absolute text-[8px] font-extrabold leading-none">
                10
              </span>
            </IconButton>

            <IconButton
              onClick={() => playNextSong()}
              disabled={!isReady || !duration}
              label="Play next song"
            >
              <SkipForward size={22} className="sm:h-[19px] sm:w-[19px]" strokeWidth={1.8} />
            </IconButton>
          </div>
          {/* Phone only: shows there is more below the player */}
          <div className="mt-2 flex shrink-0 flex-col items-center text-xs font-medium text-white/55 sm:hidden">
            <span>Scroll for lyrics and song info</span>
            <ChevronDown size={16} aria-hidden="true" className="animate-bounce" style={{ color: goldenColor }} />
          </div>
        </section>

        {/* Progress track and thumb styling */}
        <style>{`
          .music-progress {
            height: 5px;
            transition: box-shadow 180ms ease, height 180ms ease;
            box-shadow: 0 0 8px ${goldenColor}25;
          }

          .music-progress:hover:not(:disabled) {
            height: 7px;
          }

          .music-progress:focus-visible {
            outline: 2px solid ${goldenColor}99;
            outline-offset: 4px;
          }

          .music-progress::-webkit-slider-thumb {
            appearance: none;
            width: 14px;
            height: 14px;
            border-radius: 50%;
            background: ${goldenColor};
            border: 2px solid #fff8e4;
            box-shadow:
              0 0 5px ${goldenColor}CC,
              0 0 12px ${goldenColor}99,
              0 0 22px ${goldenColor}45;
            transition: box-shadow 180ms ease, transform 180ms ease;
          }

          @media (min-width: 640px) {
            .music-progress::-webkit-slider-thumb {
              width: 12px;
              height: 12px;
            }
          }

          .music-progress:hover::-webkit-slider-thumb {
            transform: scale(1.25);
            box-shadow:
              0 0 7px ${goldenColor},
              0 0 16px ${goldenColor}CC,
              0 0 28px ${goldenColor}66;
          }

          .music-progress::-moz-range-thumb {
            width: 14px;
            height: 14px;
            border-radius: 50%;
            background: ${goldenColor};
            border: 2px solid #fff8e4;
            box-shadow: 0 0 8px ${goldenColor}CC;
          }

          @media (min-width: 640px) {
            .music-progress::-moz-range-thumb {
              width: 12px;
              height: 12px;
            }
          }
        `}</style>
      </div>
    </MotionConfig>
  );
};

export default FullMusicPlayer;