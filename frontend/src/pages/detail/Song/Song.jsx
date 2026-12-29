import React, { useEffect, useMemo, useState, useContext } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { motion, MotionConfig } from "framer-motion";
import {
  ArrowUpRight,
  CalendarDays,
  Clock3,
  Disc3,
  Music2,
  Users,
} from "lucide-react";

import FullMusicPlayer from "../../../components/FullMusicPlayer";
import UpNext from "./UpNext";
import Lyrics from "@/components/Lyrics";

import { SongActionContext } from "../../../contexts/songActionContext";
import { QueueContext } from "../../../contexts/queueContext";
import { SongDetailsContext } from "@/contexts/songDetailsContext";

import { getColorSync, getPaletteSync } from "colorthief";
import DownloadSong from "./DownloadSong";
import MoreFromArtist from "./MoreFromArtist";

const GOLD = "#DEC35F";
const EASE = [0.22, 1, 0.36, 1];
const DEFAULT_RGB = [70, 56, 40];

const FONT_STYLE = {
  fontFamily:
    "'Plus Jakarta Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
};

const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DEC35F]/70";

const VIEW_ONCE = { once: true, margin: "-60px" };

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
// colorthief returns Color objects: normalise them to [r, g, b].
const toRgb = (color) => {
  if (!color) return null;
  if (typeof color.array === "function") return color.array();
  if (Array.isArray(color)) return color;
  if (color._r != null) return [color._r, color._g, color._b];
  return null;
};

const rgba = (c, a) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;

const initialsOf = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

/* ------------------------------------------------------------------ */
/* Motion variants                                                     */
/* ------------------------------------------------------------------ */
const listContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};

const listItem = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};

/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */
const SectionHeader = ({ eyebrow, title, subtitle }) => (
  <motion.header
    initial={{ opacity: 0, y: 14 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={VIEW_ONCE}
    transition={{ duration: 0.5, ease: EASE }}
    className="mb-6 border-b border-white/10 pb-5 text-center sm:text-left"
  >
    <p
      className="mb-2 flex items-center justify-center gap-3 text-[11px] sm:text-xs font-bold uppercase tracking-[0.2em] sm:justify-start"
      style={{ color: GOLD }}
    >
      <span className="h-px w-6" style={{ backgroundColor: GOLD }} />
      {eyebrow}
    </p>

    <h2 className="text-2xl font-extrabold tracking-[-0.03em] text-[#FFF8EB] sm:text-4xl">
      {title}
    </h2>

    {subtitle && <p className="mt-2 text-xs sm:text-sm text-white/50">{subtitle}</p>}
  </motion.header>
);

const Chip = ({ icon: Icon, children }) => (
  <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-white/10 bg-black/30 px-3 py-1 sm:px-3.5 sm:py-1.5 text-[11px] font-medium text-white/80 sm:text-[13px]">
    <Icon size={13} className="shrink-0 sm:h-[14px] sm:w-[14px]" style={{ color: GOLD }} />
    <span className="truncate">{children}</span>
  </span>
);

const ArtistCard = ({ artist, index }) => {
  const artistId = artist?.browseId || artist?.id;
  const image = artist?.thumbnail?.[0]?.url;
  const isMain = index === 0;

  const inner = (
    <>
      <span
        className="flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-extrabold ring-1 ring-white/10"
        style={{ color: GOLD, backgroundColor: "rgba(222,195,95,0.12)" }}
      >
        {image ? (
          <img
            src={image}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            draggable={false}
            className="h-full w-full object-cover"
          />
        ) : (
          initialsOf(artist?.name) || <Music2 size={18} />
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-[11px] sm:text-xs font-medium text-white/45">
          {isMain ? "Main artist" : "Contributor"}
        </span>
        <span className="mt-0.5 block break-words text-sm sm:text-[15px] font-semibold text-white/95">
          {artist?.name}
        </span>
      </span>

      {artistId && (
        <ArrowUpRight
          size={18}
          className="shrink-0 text-white/30 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#DEC35F]"
        />
      )}
    </>
  );

  const cardClass = `group flex min-w-0 items-center gap-3.5 sm:gap-4 rounded-2xl border border-white/10 bg-black/25 p-3.5 sm:p-4 transition-colors duration-200 hover:border-[#DEC35F]/40 hover:bg-white/[0.05] ${FOCUS_RING}`;

  return (
    <motion.div
      variants={listItem}
      whileHover={artistId ? { y: -3 } : undefined}
    >
      {artistId ? (
        <Link
          to={`/artist/${encodeURIComponent(artistId)}`}
          className={cardClass}
        >
          {inner}
        </Link>
      ) : (
        <div className={cardClass}>{inner}</div>
      )}
    </motion.div>
  );
};

const FactCell = ({ icon: Icon, value, label }) => (
  <div className="flex min-w-0 flex-col items-center justify-center gap-1 sm:gap-1.5 px-2 py-4 sm:py-5 text-center">
    <Icon size={16} className="sm:h-[18px] sm:w-[18px]" style={{ color: GOLD }} />
    <p className="text-lg font-extrabold tabular-nums tracking-tight text-[#FFF8EB] sm:text-2xl">
      {value}
    </p>
    <p className="text-[11px] sm:text-xs text-white/45">{label}</p>
  </div>
);

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
const Song = React.memo(() => {
  const { currentPlayingVideoId } = useContext(SongActionContext);
  const { playListId } = useContext(QueueContext);
  const { songData } = useContext(SongDetailsContext);

  const [searchParams] = useSearchParams();
  const [primaryRgb, setPrimaryRgb] = useState(null);
  const [palette, setPalette] = useState([]);

  const songId = searchParams.get("v") || "";
  const thumbnail = songData?.thumbnail?.[0]?.url;
  const artists = songData?.artists || [];
  const album = songData?.album?.[0];

  // Load the font once via <link> (shared with the other pages).
  useEffect(() => {
    const id = "pl-font-plus-jakarta";
    if (document.getElementById(id)) return;

    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = FONT_HREF;
    document.head.appendChild(link);
  }, []);

  // Keep existing URL synchronization.
  useEffect(() => {
    if (!currentPlayingVideoId) return;
    if (currentPlayingVideoId === songId) return;

    const url = new URL(window.location.href);
    url.searchParams.set("v", currentPlayingVideoId);

    if (playListId) {
      url.searchParams.set("p", playListId);
    } else {
      url.searchParams.delete("p");
    }

    window.history.replaceState(window.history.state, "", url);
  }, [currentPlayingVideoId, playListId, songId]);

  // Extract thumbnail colors (ColorThief).
  useEffect(() => {
    let cancelled = false;

    setPrimaryRgb(null);
    setPalette([]);

    if (!thumbnail) return undefined;

    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.referrerPolicy = "no-referrer";
    img.decoding = "async";

    img.onload = () => {
      if (cancelled) return;

      try {
        const dominant = toRgb(getColorSync(img));
        const colors = getPaletteSync(img, { colorCount: 6 });

        if (dominant) setPrimaryRgb(dominant);

        setPalette((colors || []).map(toRgb).filter(Boolean));
      } catch (error) {
        console.warn("Color extraction failed:", error);
      }
    };

    img.onerror = () => {
      if (!cancelled) console.warn("Thumbnail color extraction failed.");
    };

    img.src = thumbnail;

    return () => {
      cancelled = true;
      img.onload = null;
      img.onerror = null;
    };
  }, [thumbnail]);

  const base = primaryRgb || DEFAULT_RGB;
  const secondary = palette[1] || base;

  // Page background: tinted solid color + two soft glows. Plain CSS
  // gradients only (no grain, no blur), so scrolling stays cheap.
  const pageStyle = useMemo(() => {
    const mix = (c, t) => Math.round(10 + (c - 10) * t);
    const k = 0.35 * 0.65;

    return {
      ...FONT_STYLE,
      backgroundColor: `rgb(${mix(base[0], k)}, ${mix(base[1], k)}, ${mix(base[2], k)})`,
      backgroundImage: `
        radial-gradient(ellipse 80% 620px at 12% 0%, ${rgba(base, 0.34)}, transparent 70%),
        radial-gradient(ellipse 55% 520px at 92% 420px, ${rgba(secondary, 0.14)}, transparent 70%)
      `,
      backgroundRepeat: "no-repeat",
      transition: "background-color 600ms ease",
    };
  }, [base, secondary]);

  const duration = (() => {
    const value = songData?.duration;

    if (value == null || value === "") return null;
    if (typeof value === "string") return value;

    const seconds = Number(value);

    if (!Number.isFinite(seconds) || seconds <= 0) return null;

    return `${Math.floor(seconds / 60)}:${String(
      Math.floor(seconds % 60),
    ).padStart(2, "0")}`;
  })();

  const artistCountLabel = `${artists.length === 1 ? "Artist" : "Artists"}`;

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="song-page relative h-full min-h-screen overflow-x-hidden text-white antialiased selection:bg-[#DEC35F]/30 scrollbar-thin scrollbar-thumb-[#DEC35F]"
        style={pageStyle}
      >
        {/* Zero padding on mobile so the player is truly edge-to-edge */}
        {/* Phone-only font; tablet and laptop keep their fonts */}
        <style>{`
          @import url("https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap");

          @media (max-width: 639px) {
            .song-page,
            .song-page * {
              font-family: "Outfit", ui-sans-serif, system-ui, sans-serif !important;
            }
          }
        `}</style>

        <main className="relative z-10 p-0 sm:p-7">
          {/* ---------------- TOP: PLAYER + LYRICS ---------------- */}
          <section className="flex min-w-0 flex-col gap-6 max-sm:gap-3 lg:h-[85vh] lg:flex-row">
            {/* LEFT PLAYER: full screen height on mobile, unchanged on desktop */}
            <div className="flex h-[92svh] w-full shrink-0 items-center justify-center sm:h-[80vh] lg:h-full lg:w-[45%] max-sm:min-h-[520px] max-sm:p-1.5">
              <FullMusicPlayer songId={songId} playListId={playListId} />
            </div>

            {/* RIGHT: title + lyrics (side padding restored on mobile) */}
            <div className="flex min-w-0 flex-1 flex-col px-2 sm:px-0 lg:h-[95%] lg:pr-20">
              <header className="mb-4 shrink-0 border-b border-white/10 pb-5 text-center lg:text-left">
                <p
                  className="mb-3 flex items-center justify-center gap-3 text-[11px] sm:text-xs font-bold uppercase tracking-[0.2em] lg:justify-start"
                  style={{ color: GOLD }}
                >
                  <span
                    className="h-px w-6"
                    style={{ backgroundColor: GOLD }}
                  />
                  Follow the lyrics
                </p>

                <motion.h1
                  key={`title-${songData?.title || songId}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: EASE }}
                  className="line-clamp-2 break-words text-[22px] font-extrabold leading-[1.15] tracking-[-0.03em] text-[#FFF8EB] [text-wrap:balance] sm:text-3xl xl:text-4xl"
                >
                  {songData?.title || "Current track"}
                </motion.h1>

                {artists.length > 0 && (
                  <p className="mt-2 text-sm sm:text-base text-white/65">
                    {artists.map((artist, i) => {
                      const id = artist?.browseId || artist?.id;

                      return (
                        <React.Fragment key={id || artist?.name || i}>
                          {i > 0 && ", "}
                          {id ? (
                            <Link
                              to={`/artist/${encodeURIComponent(id)}`}
                              className="rounded font-medium text-white/80 underline-offset-4 transition-colors hover:text-[#DEC35F] hover:underline"
                            >
                              {artist?.name}
                            </Link>
                          ) : (
                            artist?.name
                          )}
                        </React.Fragment>
                      );
                    })}
                  </p>
                )}

                {(songData?.year || duration || album?.text) && (
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2 lg:justify-start">
                    {songData?.year && (
                      <Chip icon={CalendarDays}>{songData.year}</Chip>
                    )}
                    {duration && <Chip icon={Clock3}>{duration}</Chip>}
                    {album?.text &&
                      (album?.id ? (
                        <Link
                          to={`/album/${encodeURIComponent(album.id)}`}
                          className="max-w-full rounded-full transition-opacity hover:opacity-85"
                        >
                          <Chip icon={Disc3}>{album.text}</Chip>
                        </Link>
                      ) : (
                        <Chip icon={Disc3}>{album.text}</Chip>
                      ))}
                  </div>
                )}
              </header>

              <div className="relative min-h-[340px] flex-1 overflow-hidden rounded-2xl sm:rounded-[26px] border border-white/10 bg-black/30 p-3.5 sm:p-6 lg:min-h-0">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: `radial-gradient(ellipse at 15% 0%, ${rgba(base, 0.22)}, transparent 65%)`,
                  }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[#DEC35F]/50 to-transparent"
                />

                <div className="relative z-10 h-96 min-h-0 lg:h-full max-sm:text-center max-sm:[&_*]:!text-center">
                  <Lyrics
                    title={songData?.title}
                    artist={artists[0]?.name}
                    lyrics={songData?.lyrics}
                    palette={palette}
                  />
                </div>
              </div>
            </div>
          </section>

          <div className="px-2 sm:px-0">
            <MoreFromArtist
              artistId={artists[0]?.id}
              artistName={artists[0]?.name}
              currentSongId={songId}
              accent={base}
            />
          </div>

          {/* ---------------- TRACK INFORMATION ---------------- */}
          <section className="mt-12 px-2 sm:px-0 lg:px-20">
            <SectionHeader
              eyebrow="Credits & discovery"
              title="Behind the track"
              subtitle="The artists, album and details behind this song."
            />

            {/* Artists */}
            {artists.length > 0 ? (
              <motion.div
                variants={listContainer}
                initial="hidden"
                whileInView="show"
                viewport={VIEW_ONCE}
                className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
              >
                {artists.map((artist, index) => (
                  <ArtistCard
                    key={
                      artist?.browseId || artist?.id || artist?.name || index
                    }
                    artist={artist}
                    index={index}
                  />
                ))}
              </motion.div>
            ) : (
              <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-black/25 p-5">
                <Music2
                  size={24}
                  className="shrink-0"
                  style={{ color: GOLD }}
                />
                <div>
                  <h3 className="font-semibold">Credits unavailable</h3>
                  <p className="mt-1 text-sm text-white/45">
                    Artist and contributor details are not available.
                  </p>
                </div>
              </div>
            )}

            {/* Album + facts */}
            <motion.div
              variants={listContainer}
              initial="hidden"
              whileInView="show"
              viewport={VIEW_ONCE}
              className="mt-4 grid gap-4 lg:grid-cols-[1.3fr_1fr]"
            >
              {/* Album */}
              <motion.div variants={listItem}>
                {(() => {
                  const body = (
                    <>
                      <span className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#181818] ring-1 ring-white/10 sm:h-28 sm:w-28">
                        {thumbnail ? (
                          <img
                            src={thumbnail}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            draggable={false}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center">
                            <Disc3 size={32} className="text-white/25" />
                          </span>
                        )}
                      </span>

                      <span className="min-w-0 flex-1 text-center sm:text-left">
                        <span className="block text-[11px] sm:text-xs font-medium text-white/45">
                          From the album
                        </span>
                        <span className="mt-1 block break-words text-base sm:text-lg font-bold leading-snug text-[#FFF8EB]">
                          {album?.text || "Not available"}
                        </span>
                        <span className="mt-1 block text-xs sm:text-sm text-white/45">
                          {songData?.year
                            ? `Released in ${songData.year}`
                            : "Album information"}
                        </span>
                      </span>

                      {album?.id && (
                        <ArrowUpRight
                          size={20}
                          className="hidden shrink-0 text-white/30 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#DEC35F] sm:block"
                        />
                      )}
                    </>
                  );

                  const cls = `group relative flex h-full min-w-0 flex-col items-center gap-4 overflow-hidden rounded-2xl border border-white/10 bg-black/25 p-4 transition-colors duration-200 sm:flex-row sm:p-5 ${
                    album?.id
                      ? "hover:border-[#DEC35F]/40 hover:bg-white/[0.05]"
                      : ""
                  } ${FOCUS_RING}`;

                  return album?.id ? (
                    <Link
                      to={`/album/${encodeURIComponent(album.id)}`}
                      className={cls}
                    >
                      {body}
                    </Link>
                  ) : (
                    <div className={cls}>{body}</div>
                  );
                })()}
              </motion.div>

              {/* Facts */}
              <motion.div
                variants={listItem}
                className="grid grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 bg-black/25"
              >
                <FactCell
                  icon={CalendarDays}
                  value={songData?.year || "—"}
                  label="Released"
                />
                <FactCell
                  icon={Clock3}
                  value={duration || "—"}
                  label="Duration"
                />
                <FactCell
                  icon={Users}
                  value={artists.length}
                  label={artistCountLabel}
                />
              </motion.div>
            </motion.div>
          </section>

          <div className="px-2 sm:px-0">
            <DownloadSong
              songId={songId}
              title={songData?.title}
              artist={artists[0]?.name}
              thumbnail={thumbnail}
              duration={songData?.duration}
              accent={base}
            />
          </div>

          {/* ---------------- CURATED QUEUE ---------------- */}
          <section className="mb-6 mt-14 px-2 sm:px-0 lg:px-20">
            <SectionHeader
              eyebrow="Up next"
              title="Curated Queue"
              subtitle="Songs that follow this one."
            />

            <div className="relative overflow-hidden rounded-2xl sm:rounded-[24px] border border-white/10 bg-black/25 p-3.5 sm:p-6 max-sm:rounded-none max-sm:border-0 max-sm:bg-transparent max-sm:p-0">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background: `radial-gradient(ellipse at 50% 0%, ${rgba(base, 0.16)}, transparent 70%)`,
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[#DEC35F]/50 to-transparent"
              />

              <div className="relative z-10 min-w-0">
                <UpNext id={songId} />
              </div>
            </div>
          </section>
        </main>
      </div>
    </MotionConfig>
  );
});

Song.displayName = "Song";

export default Song;