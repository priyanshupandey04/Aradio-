import React, {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import {
  motion,
  MotionConfig,
  useInView,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { getColorSync, getPaletteSync } from "colorthief";
import {
  ArrowUp,
  ArrowUpRight,
  CalendarDays,
  Clock,
  Crown,
  Disc3,
  Flame,
  Headphones,
  ListOrdered,
  Music2,
  Play,
  RefreshCw,
  Shuffle,
  Timer,
  TrendingUp,
} from "lucide-react";
import { QueueContext } from "../../../contexts/queueContext";
import { SongActionContext } from "../../../contexts/songActionContext";
import API_URL from "../../../../config/api";

const GOLD = "#DEC35F";
const EASE = [0.22, 1, 0.36, 1];
const DEFAULT_RGB = [70, 56, 40];
const ARTIST_TYPE = "MUSIC_PAGE_TYPE_ARTIST";

const FONT_STYLE = {
  fontFamily:
    "'Plus Jakarta Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
};

const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DEC35F]/70";

/* ------------------------------------------------------------------ */
/* Data helpers                                                        */
/* ------------------------------------------------------------------ */
const splitMeta = (s) =>
  String(s || "")
    .split(/[•·|]/)
    .map((t) => t.trim())
    .filter(Boolean);

// "389M plays" / "1.2B plays" -> number
const parsePlays = (s) => {
  const m = String(s || "").match(/([\d.,]+)\s*([KMB])?/i);
  if (!m) return 0;
  const n = parseFloat(m[1].replace(/,/g, ""));
  if (Number.isNaN(n)) return 0;
  const mult = { K: 1e3, M: 1e6, B: 1e9 }[(m[2] || "").toUpperCase()] || 1;
  return n * mult;
};

const fmtPlays = (n) => {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1).replace(/\.0$/, "")}B`;
  if (n >= 1e6) return `${Math.round(n / 1e6)}M`;
  if (n >= 1e3) return `${Math.round(n / 1e3)}K`;
  return String(n);
};

// "4:14" -> 254
const toSeconds = (s) => {
  const parts = String(s || "")
    .split(":")
    .map((p) => parseInt(p, 10));
  if (!parts.length || parts.some(Number.isNaN)) return 0;
  return parts.reduce((acc, p) => acc * 60 + p, 0);
};

const fmtDuration = (sec) => {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/**
 * Backend contract (trusted):
 *  - flexColumn: [...credit runs, playsRun]
 *      credit run  -> { title, endPoint, browseType: MUSIC_PAGE_TYPE_ARTIST }
 *      separator   -> { title: ", " | " & " }
 *      LAST item   -> { title: "334M plays" }   (always the play count)
 *  - fixedColumns[0].title -> duration, always present
 */
const parseTrack = (song) => {
  const cols = Array.isArray(song?.flexColumn) ? song.flexColumn : [];
  const playsRun = cols[cols.length - 1];
  const credits = cols.slice(0, -1);

  const plays = playsRun?.title || "";
  const duration = song?.fixedColumns?.[0]?.title || "";

  const segments = credits.map((c, idx) => ({
    key: `${idx}-${c?.endPoint || "sep"}`,
    text: c?.title || "",
    artistId: c?.endPoint && c?.browseType === ARTIST_TYPE ? c.endPoint : null,
  }));

  return {
    plays,
    playsNum: parsePlays(plays),
    playsLabel: plays.replace(/\s*plays$/i, ""),
    duration,
    seconds: toSeconds(duration),
    segments,
    artistText: credits.map((c) => c?.title || "").join(""),
  };
};

const metaIcon = (text) => {
  if (/^\d{4}$/.test(text)) return CalendarDays;
  if (/plays/i.test(text)) return Headphones;
  if (/hour|hr|min|sec/i.test(text)) return Clock;
  if (/song|track/i.test(text)) return Music2;
  return Disc3;
};

const MetaChip = ({ text }) => {
  const Icon = metaIcon(text);

  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/30 px-3.5 py-1.5 text-xs font-medium text-white/80 backdrop-blur-sm sm:text-[13px]">
      <Icon size={14} style={{ color: GOLD }} className="shrink-0" />
      {text}
    </span>
  );
};

/* ------------------------------------------------------------------ */
/* Motion variants                                                     */
/* ------------------------------------------------------------------ */
const heroContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

const heroItem = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};

const gridContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

const gridItem = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } },
};

const chipContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.035 } },
};

const chipItem = {
  hidden: { opacity: 0, scale: 0.92, y: 10 },
  show: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.4, ease: EASE },
  },
};

const recsContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05 } },
};

const recsItem = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};

const outroContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

const outroWord = {
  hidden: { y: "115%" },
  show: { y: "0%", transition: { duration: 0.75, ease: EASE } },
};

const VIEW_ONCE = { once: true, margin: "-50px" };

/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */
const SectionHeading = ({ title, subtitle, right }) => (
  <motion.div
    initial={{ opacity: 0, y: 14 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={VIEW_ONCE}
    transition={{ duration: 0.5, ease: EASE }}
    className="mb-5 flex flex-col items-center gap-4 px-1 text-center sm:mb-6 sm:flex-row sm:justify-between sm:text-left"
  >
    <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-stretch">
      <motion.span
        initial={{ scaleY: 0 }}
        whileInView={{ scaleY: 1 }}
        viewport={VIEW_ONCE}
        transition={{ duration: 0.55, delay: 0.1, ease: EASE }}
        className="h-1 w-10 origin-center rounded-full sm:h-auto sm:min-h-[1.5rem] sm:w-1"
        style={{ backgroundColor: GOLD }}
      />
      <div>
        <h2 className="text-xl font-bold tracking-[-0.02em] text-[#FFF8EB] sm:text-2xl">
          {title}
        </h2>
        {subtitle && <p className="mt-1 text-sm text-white/45">{subtitle}</p>}
      </div>
    </div>

    {right}
  </motion.div>
);

// Editorial word-by-word reveal (each word slides up out of a mask).
const Words = ({ text }) =>
  text.split(" ").map((word, i) => (
    <span
      key={`${word}-${i}`}
      className="-mb-[0.14em] mr-[0.26em] inline-block overflow-hidden pb-[0.14em] align-bottom"
    >
      <motion.span variants={outroWord} className="inline-block">
        {word}
      </motion.span>
    </span>
  ));

const Bar = ({ className = "" }) => (
  <div className={`animate-pulse rounded-md bg-white/[0.07] ${className}`} />
);

/* Thin gold progress line pinned to the top of the viewport */
const ScrollProgress = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 28,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, backgroundColor: GOLD }}
      className="fixed inset-x-0 top-0 z-50 h-[3px] origin-left shadow-[0_0_12px_rgba(222,195,95,0.7)]"
    />
  );
};

/* Segmented sort control with a sliding gold pill */
const SORT_OPTIONS = [
  { key: "album", label: "Album order", icon: ListOrdered },
  { key: "plays", label: "Most played", icon: Flame },
];

const SortToggle = ({ value, onChange }) => (
  <div
    role="tablist"
    aria-label="Sort tracks"
    className="relative inline-flex rounded-full border border-white/10 bg-black/30 p-1"
  >
    {SORT_OPTIONS.map(({ key, label, icon: Icon }) => {
      const active = value === key;
      return (
        <button
          key={key}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => onChange(key)}
          className={`relative z-10 inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors duration-200 ${FOCUS_RING} ${
            active ? "text-[#17120B]" : "text-white/60 hover:text-white"
          }`}
        >
          {active && (
            <motion.span
              layoutId="sort-pill"
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
              className="absolute inset-0 -z-10 rounded-full"
              style={{ backgroundColor: GOLD }}
            />
          )}
          <Icon size={13} />
          {label}
        </button>
      );
    })}
  </div>
);

/* Stat card */
const StatCard = ({ icon: Icon, label, value, sub }) => (
  <motion.div
    variants={gridItem}
    whileHover={{ y: -4 }}
    className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-black/30 p-4 backdrop-blur-sm sm:p-5"
  >
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
      style={{ backgroundColor: "rgba(222,195,95,0.25)" }}
    />
    <div className="mb-3 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">
      <Icon size={14} style={{ color: GOLD }} />
      {label}
    </div>
    <p className="truncate text-xl font-extrabold tracking-[-0.02em] text-[#FFF8EB] sm:text-2xl">
      {value}
    </p>
    {sub && <p className="mt-1 truncate text-xs text-white/45">{sub}</p>}
  </motion.div>
);

/* Clickable credits: keeps the backend's own separators (", " / " & ") */
const ArtistLinks = ({ segments, onOpenArtist, className = "" }) => (
  <p className={`truncate ${className}`}>
    {segments.map((seg) =>
      seg.artistId ? (
        <button
          key={seg.key}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenArtist(seg.artistId);
          }}
          className={`cursor-pointer rounded-sm transition-colors duration-150 hover:text-[#DEC35F] hover:underline hover:underline-offset-2 ${FOCUS_RING}`}
        >
          {seg.text}
        </button>
      ) : (
        <span key={seg.key} className="whitespace-pre">
          {seg.text}
        </span>
      ),
    )}
  </p>
);

/* "Voices on this record" chip */
const VoiceChip = ({ artist, onOpen }) => (
  <motion.button
    type="button"
    variants={chipItem}
    onClick={() => onOpen(artist.id)}
    whileHover={{ y: -3 }}
    whileTap={{ scale: 0.96 }}
    className={`group inline-flex max-w-full cursor-pointer items-center gap-3 rounded-full border border-white/10 bg-black/30 py-2 pl-2 pr-5 text-left backdrop-blur-sm transition-colors duration-150 hover:border-[#DEC35F]/50 hover:bg-white/[0.07] ${FOCUS_RING}`}
  >
    <span
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-extrabold text-[#17120B]"
      style={{
        background: `linear-gradient(135deg, ${GOLD}, #b8993a)`,
      }}
    >
      {artist.name.trim().charAt(0).toUpperCase()}
    </span>
    <span className="min-w-0">
      <span className="block truncate text-[13px] font-semibold text-white/90 group-hover:text-white">
        {artist.name}
      </span>
      <span className="block text-[11px] text-white/40">
        {artist.count} {artist.count === 1 ? "track" : "tracks"}
      </span>
    </span>
  </motion.button>
);

/* ------------------------------------------------------------------ */
/* Track row                                                           */
/* ------------------------------------------------------------------ */
const TrackRow = React.memo(
  ({ song, track, number, pct, isTop, onPlay, onOpenArtist }) => (
    <div
      onClick={() => onPlay(song)}
      className="group relative flex w-full cursor-pointer items-center rounded-xl py-2.5 transition-colors duration-150 hover:bg-white/[0.06] active:bg-white/[0.09] sm:py-3"
    >
      <span
        aria-hidden="true"
        className="absolute left-0 top-1/2 h-0 w-[3px] -translate-y-1/2 rounded-full bg-[#DEC35F] transition-all duration-200 group-hover:h-9"
      />

      {/* index -> play icon on hover */}
      <span className="relative flex w-9 shrink-0 items-center justify-center sm:w-12">
        <span
          className="text-xs font-semibold tabular-nums text-white/35 transition-opacity duration-150 group-hover:opacity-0"
          style={isTop ? { color: GOLD } : undefined}
        >
          {String(number).padStart(2, "0")}
        </span>
        <Play
          size={14}
          fill="currentColor"
          className="absolute opacity-0 transition-opacity duration-150 group-hover:opacity-100"
          style={{ color: GOLD }}
        />
      </span>

      {/* title + clickable artists */}
      <div className="min-w-0 flex-1 pr-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPlay(song);
            }}
            className={`min-w-0 cursor-pointer truncate rounded-sm text-left text-sm font-semibold text-white/95 sm:text-[15px] ${FOCUS_RING}`}
          >
            {song?.title}
          </button>

          {isTop && (
            <span
              className="hidden shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold sm:inline-flex"
              style={{
                color: GOLD,
                borderColor: "rgba(222,195,95,0.35)",
                backgroundColor: "rgba(222,195,95,0.08)",
              }}
            >
              <Flame size={10} />
              Most played
            </span>
          )}
        </div>

        {track.segments.length > 0 && (
          <ArtistLinks
            segments={track.segments}
            onOpenArtist={onOpenArtist}
            className="mt-0.5 text-xs text-white/45"
          />
        )}

        {/* mobile: plays under the credits */}
        <p className="mt-0.5 truncate text-[11px] text-white/35 sm:hidden">
          {track.plays}
          {isTop ? " · Most played" : ""}
        </p>
      </div>

      {/* plays (desktop) with a tiny popularity bar */}
      <div className="hidden w-40 shrink-0 pr-4 sm:block">
        <span className="block text-xs tabular-nums text-white/55">
          {track.playsLabel}
        </span>
        <span className="mt-1.5 block h-[3px] w-full max-w-[110px] overflow-hidden rounded-full bg-white/10">
          <motion.span
            initial={{ width: 0 }}
            whileInView={{ width: `${pct}%` }}
            viewport={{ once: true }}
            transition={{ duration: 0.9, ease: EASE }}
            className="block h-full rounded-full"
            style={{
              background: `linear-gradient(90deg, rgba(222,195,95,0.5), ${GOLD})`,
            }}
          />
        </span>
      </div>

      <span className="w-14 shrink-0 pr-3 text-right text-xs tabular-nums text-white/50 sm:w-16 sm:text-sm">
        {track.duration}
      </span>
    </div>
  ),
);

TrackRow.displayName = "TrackRow";

/* ------------------------------------------------------------------ */
/* Fan favourites card                                                 */
/* ------------------------------------------------------------------ */
const FavouriteCard = React.memo(({ rank, song, track, share, onPlay }) => {
  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onPlay(song);
    }
  };

  return (
    <motion.div
      role="button"
      tabIndex={0}
      variants={gridItem}
      onClick={() => onPlay(song)}
      onKeyDown={handleKeyDown}
      whileHover={{ y: -6 }}
      whileTap={{ scale: 0.98 }}
      className={`group relative cursor-pointer overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br from-white/[0.06] to-black/40 p-5 sm:p-6 ${FOCUS_RING}`}
      style={rank === 1 ? { borderColor: "rgba(222,195,95,0.4)" } : undefined}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-2 -top-6 select-none text-[120px] font-extrabold leading-none tracking-[-0.06em] text-transparent transition-transform duration-500 group-hover:scale-110"
        style={{ WebkitTextStroke: "1.5px rgba(222,195,95,0.28)" }}
      >
        {rank}
      </span>

      <div className="relative">
        <div
          className="mb-4 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em]"
          style={{
            color: GOLD,
            borderColor: "rgba(222,195,95,0.35)",
            backgroundColor: "rgba(222,195,95,0.08)",
          }}
        >
          {rank === 1 ? <Crown size={11} /> : <TrendingUp size={11} />}
          No. {rank}
        </div>

        <h3 className="line-clamp-2 pr-10 text-lg font-bold leading-6 tracking-[-0.02em] text-[#FFF8EB]">
          {song?.title}
        </h3>
        <p className="mt-1 line-clamp-1 text-xs text-white/45">
          {track.artistText}
        </p>

        <div className="mt-5 flex items-end justify-between gap-3">
          <div>
            <p className="text-2xl font-extrabold tabular-nums tracking-[-0.02em] text-white">
              {track.playsLabel}
            </p>
            <p className="text-xs text-white/40">plays · {share}% of album</p>
          </div>

          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#17120B] shadow-lg transition-transform duration-200 group-hover:scale-110"
            style={{ backgroundColor: GOLD }}
          >
            <Play size={18} fill="currentColor" />
          </span>
        </div>

        <div className="mt-4 h-[3px] w-full overflow-hidden rounded-full bg-white/10">
          <motion.div
            initial={{ width: 0 }}
            whileInView={{ width: `${share}%` }}
            viewport={{ once: true }}
            transition={{ duration: 1, delay: 0.2, ease: EASE }}
            className="h-full rounded-full"
            style={{ backgroundColor: GOLD }}
          />
        </div>
      </div>
    </motion.div>
  );
});

FavouriteCard.displayName = "FavouriteCard";

/* ------------------------------------------------------------------ */
/* Recommendation card                                                 */
/* ------------------------------------------------------------------ */
const RecommendationCard = React.memo(({ item, onOpen }) => {
  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onOpen(item?.id);
    }
  };

  const image =
    item?.thumbnail?.[0]?.url ||
    item?.thumbnail?.url ||
    item?.thumbnails?.[0]?.url;

  return (
    <motion.div
      role="button"
      tabIndex={0}
      variants={recsItem}
      onClick={() => onOpen(item?.id)}
      onKeyDown={handleKeyDown}
      whileHover={{ y: -5 }}
      whileTap={{ scale: 0.97 }}
      className={`group w-[150px] shrink-0 cursor-pointer rounded-2xl p-2 transition-colors duration-200 hover:bg-white/[0.05] sm:w-[175px] md:w-[calc(25%-18px)] lg:w-[calc(20%-20px)] xl:w-[calc(16.666%-20px)] ${FOCUS_RING}`}
    >
      <div className="relative aspect-square overflow-hidden rounded-xl bg-[#181818] ring-1 ring-white/[0.06]">
        {image && (
          <img
            src={image}
            alt={item?.title || "Album"}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            draggable={false}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.style.display = "none";
            }}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.06]"
          />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />

        <span
          className="absolute bottom-2 right-2 flex h-9 w-9 translate-y-2 items-center justify-center rounded-full text-[#17120B] opacity-0 shadow-lg transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100"
          style={{ backgroundColor: GOLD }}
        >
          <Play size={16} fill="currentColor" />
        </span>
      </div>

      <div className="px-0.5 pt-3">
        <h3 className="line-clamp-2 text-sm font-semibold leading-5 tracking-[-0.01em] text-gray-100 transition-colors group-hover:text-white">
          {item?.title}
        </h3>

        {item?.subtitle && (
          <p className="mt-1 line-clamp-2 text-xs leading-5 text-gray-400">
            {item.subtitle}
          </p>
        )}
      </div>
    </motion.div>
  );
});

RecommendationCard.displayName = "RecommendationCard";

/* ------------------------------------------------------------------ */
/* Loading skeleton                                                    */
/* ------------------------------------------------------------------ */
const AlbumSkeleton = () => (
  <div
    className="min-h-screen w-full bg-[#0a0a0a] text-white antialiased"
    style={FONT_STYLE}
  >
    <div className="mx-auto w-full max-w-[1600px] px-3 pt-4 sm:px-6 sm:pt-6 md:px-10 md:pt-8">
      <div className="overflow-hidden rounded-[24px] border border-white/10 bg-[#0d0d0d] sm:rounded-[30px]">
        <div className="grid md:grid-cols-[minmax(260px,34%)_1fr]">
          <div className="p-6 sm:p-8 lg:p-10">
            <div className="mx-auto aspect-square w-full max-w-[260px] animate-pulse rounded-[22px] bg-white/[0.07] sm:max-w-[320px] md:max-w-none" />
          </div>
          <div className="flex flex-col items-center justify-center gap-4 border-t border-white/10 px-6 py-8 sm:px-8 md:items-start md:border-l md:border-t-0 lg:px-12 lg:py-12">
            <Bar className="h-3 w-24" />
            <Bar className="h-10 w-3/4 sm:h-14" />
            <Bar className="h-4 w-1/2" />
            <Bar className="mt-4 h-12 w-36 rounded-full" />
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Bar key={i} className="h-24 rounded-2xl" />
        ))}
      </div>

      <div className="mt-12 space-y-2 rounded-2xl border border-white/[0.08] bg-[#111111] p-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 p-2">
            <Bar className="h-4 w-6" />
            <div className="flex-1 space-y-2">
              <Bar className="h-3.5 w-1/3" />
              <Bar className="h-3 w-1/5" />
            </div>
            <Bar className="h-3 w-10" />
          </div>
        ))}
      </div>
    </div>
  </div>
);

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
const Album = () => {
  const { albumId } = useParams();
  const navigate = useNavigate();

  const { setQueue } = useContext(QueueContext);
  const { radioRef, loadSong } = useContext(SongActionContext);

  const topRef = useRef(null);
  const outroRef = useRef(null);
  const outroInView = useInView(outroRef, { amount: 0.25 });

  const [dominantRgb, setDominantRgb] = useState(DEFAULT_RGB);
  const [sortMode, setSortMode] = useState("album");

  /* 3D tilt for the hero artwork (desktop pointer only) */
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const rotateX = useSpring(useTransform(tiltY, [-0.5, 0.5], [8, -8]), {
    stiffness: 180,
    damping: 18,
  });
  const rotateY = useSpring(useTransform(tiltX, [-0.5, 0.5], [-10, 10]), {
    stiffness: 180,
    damping: 18,
  });

  const handleTiltMove = useCallback(
    (e) => {
      const rect = e.currentTarget.getBoundingClientRect();
      tiltX.set((e.clientX - rect.left) / rect.width - 0.5);
      tiltY.set((e.clientY - rect.top) / rect.height - 0.5);
    },
    [tiltX, tiltY],
  );

  const resetTilt = useCallback(() => {
    tiltX.set(0);
    tiltY.set(0);
  }, [tiltX, tiltY]);

  // Load the font once via <link> (non-blocking, no @import).
  useEffect(() => {
    const id = "pl-font-plus-jakarta";
    if (document.getElementById(id)) return;

    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = FONT_HREF;
    document.head.appendChild(link);
  }, []);

  // Reset sorting when navigating to another album.
  useEffect(() => {
    setSortMode("album");
  }, [albumId]);

  const {
    data: albumData,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["album", albumId],
    enabled: !!albumId,
    staleTime: 10 * 60 * 60 * 1000,
    queryFn: async () => {
      const res = await fetch(
        `${API_URL}/api/v1/detail/album/${encodeURIComponent(albumId)}`,
      );
      const result = await res.json();

      if (!result?.data) {
        throw new Error(result?.message || "Album not found");
      }

      return result.data;
    },
  });

  const albumImage =
    albumData?.thumbnail?.[0]?.url ||
    albumData?.thumbnail?.url ||
    albumData?.thumbnails?.[0]?.url;

  // Dominant color of the artwork -> tint of the page background.
  useEffect(() => {
    let cancelled = false;

    if (!albumImage) {
      setDominantRgb(DEFAULT_RGB);
      return undefined;
    }

    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.referrerPolicy = "no-referrer";
    img.decoding = "async";

    img.onload = () => {
      if (cancelled) return;

      try {
        let primary = getColorSync(img)?.array?.();

        if (!primary) {
          const colors = getPaletteSync(img, { colorCount: 6 });
          primary = (colors || []).map((c) => c.array()).filter(Boolean)[0];
        }

        if (primary) setDominantRgb(primary);
      } catch (err) {
        console.warn("Color extraction failed:", err);
      }
    };

    img.onerror = () => {
      if (!cancelled) setDominantRgb(DEFAULT_RGB);
    };

    img.src = albumImage;

    return () => {
      cancelled = true;
      img.onload = null;
      img.onerror = null;
    };
  }, [albumImage]);

  // Plain CSS gradients (no grain, no filters): nothing repaints on scroll.
  const pageBgStyle = useMemo(() => {
    const [r, g, b] = dominantRgb;
    const intensity = 0.35;
    const mix = (c, t) => Math.round(10 + (c - 10) * t);

    return {
      backgroundColor: `rgb(${mix(r, intensity * 0.65)}, ${mix(g, intensity * 0.65)}, ${mix(b, intensity * 0.65)})`,
      backgroundImage: `
        radial-gradient(ellipse 85% 560px at 12% 0%, rgba(${r}, ${g}, ${b}, 0.30), transparent 70%),
        radial-gradient(ellipse 60% 480px at 96% 380px, rgba(${r}, ${g}, ${b}, 0.12), transparent 70%)
      `,
      backgroundRepeat: "no-repeat",
      transition: "background-color 600ms ease",
    };
  }, [dominantRgb]);

  /* ---------------- derived backend data ---------------- */
  const songs = useMemo(() => albumData?.contents || [], [albumData]);
  const recommendations = albumData?.recommended || [];
  const header = albumData?.album?.header;

  // Every song parsed once: credits, plays, duration.
  const tracks = useMemo(() => songs.map(parseTrack), [songs]);

  // Hero artists: header (if present) -> album artist fallback.
  const artists = useMemo(() => {
    const runs = header?.strapline_text_one?.runs || [];
    const mainArtist = albumData?.artist;

    const list = runs
      .filter((r) => r?.endpoint?.payload?.browseId)
      .map((r) => {
        const id = r.endpoint.payload.browseId;
        return {
          id,
          name: r.text,
          thumb:
            mainArtist?.id === id
              ? mainArtist?.thumbnail?.[1]?.url ||
                mainArtist?.thumbnail?.[0]?.url
              : undefined,
        };
      });

    if (list.length) return list;

    return mainArtist
      ? [
          {
            id: mainArtist.id || mainArtist.browseId,
            name: mainArtist.title,
            thumb:
              mainArtist.thumbnail?.[1]?.url || mainArtist.thumbnail?.[0]?.url,
          },
        ]
      : [];
  }, [header, albumData?.artist]);

  // Everyone credited across the tracklist, with how many tracks they're on.
  const voices = useMemo(() => {
    const map = new Map();

    tracks.forEach((t) => {
      const seenInTrack = new Set();
      t.segments.forEach((seg) => {
        if (!seg.artistId || seenInTrack.has(seg.artistId)) return;
        seenInTrack.add(seg.artistId);

        const prev = map.get(seg.artistId);
        if (prev) prev.count += 1;
        else
          map.set(seg.artistId, { id: seg.artistId, name: seg.text, count: 1 });
      });
    });

    return [...map.values()].sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name),
    );
  }, [tracks]);

  // Plays / durations / rankings per track.
  const trackStats = useMemo(() => {
    const plays = tracks.map((t) => t.playsNum);
    const durations = tracks.map((t) => t.seconds);

    const max = Math.max(0, ...plays);
    const total = plays.reduce((a, b) => a + b, 0);
    const totalSeconds = durations.reduce((a, b) => a + b, 0);
    const topIndex = max > 0 && tracks.length > 1 ? plays.indexOf(max) : -1;

    const longestSec = Math.max(0, ...durations);
    const longestIndex = longestSec > 0 ? durations.indexOf(longestSec) : -1;

    const ranked = plays
      .map((p, i) => ({ p, i }))
      .filter((x) => x.p > 0)
      .sort((a, b) => b.p - a.p)
      .slice(0, 3)
      .map((x) => x.i);

    return {
      plays,
      max,
      total,
      totalSeconds,
      topIndex,
      longestSec,
      longestIndex,
      avgSeconds: tracks.length ? totalSeconds / tracks.length : 0,
      ranked,
    };
  }, [tracks]);

  // Rows in the chosen order, keeping the original track number.
  const rows = useMemo(() => {
    const list = songs.map((song, i) => ({
      song,
      i,
      key: song?.id || `row-${i}`,
    }));

    if (sortMode === "plays") {
      list.sort((a, b) => trackStats.plays[b.i] - trackStats.plays[a.i]);
    }

    return list;
  }, [songs, sortMode, trackStats.plays]);

  // "Album • 2025" + "11 songs • 38 minutes" -> type label + chips.
  const { typeLabel, metaItems, year } = useMemo(() => {
    const sub = splitMeta(albumData?.subTitle);
    const second = splitMeta(albumData?.secondSubTitle);

    const type = sub.find((t) => !/^\d{4}$/.test(t)) || "Album";
    const rest = sub.filter((t) => t !== type);

    return {
      typeLabel: type,
      metaItems: [...rest, ...second],
      year: rest.find((t) => /^\d{4}$/.test(t)),
    };
  }, [albumData?.subTitle, albumData?.secondSubTitle]);

  // "About" text and its clickable source links.
  const about = useMemo(() => {
    const d = header?.description?.description;
    const text = (d?.text || "").split(/\n\s*\n/)[0]?.trim() || "";
    const runs = d?.runs || [];

    const urlOf = (re) =>
      runs.find((r) => re.test(r?.endpoint?.payload?.url || ""))?.endpoint
        ?.payload?.url;

    return {
      text: /^From Wikipedia/i.test(text) ? "" : text,
      wikiUrl: urlOf(/wikipedia\.org/i),
      licenseUrl: urlOf(/creativecommons\.org/i),
    };
  }, [header]);

  // Stat cards under the hero.
  const stats = useMemo(() => {
    if (!songs.length) return [];

    const items = [];
    const topSong = songs[trackStats.topIndex];
    const longestSong = songs[trackStats.longestIndex];

    if (trackStats.total > 0) {
      items.push({
        icon: Headphones,
        label: "Total plays",
        value: fmtPlays(trackStats.total),
        sub: `across ${songs.length} ${songs.length === 1 ? "track" : "tracks"}`,
      });
    }

    if (topSong) {
      items.push({
        icon: Flame,
        label: "Most played",
        value: fmtPlays(trackStats.max),
        sub: topSong.title,
      });
    }

    if (longestSong) {
      items.push({
        icon: Timer,
        label: "Longest track",
        value: fmtDuration(trackStats.longestSec),
        sub: longestSong.title,
      });
    }

    if (trackStats.avgSeconds > 0) {
      items.push({
        icon: Clock,
        label: "Avg. length",
        value: fmtDuration(trackStats.avgSeconds),
        sub: "per track",
      });
    }

    return items;
  }, [songs, trackStats]);

  /* ---------------- actions ---------------- */
  const playSong = useCallback(
    (song) => {
      setQueue(songs);
      if (radioRef) radioRef.current = 1;
      loadSong(song.id, albumData?.playListId);
    },
    [setQueue, songs, radioRef, loadSong, albumData?.playListId],
  );

  const playAlbum = useCallback(() => {
    if (songs.length) playSong(songs[0]);
  }, [songs, playSong]);

  const shuffleAlbum = useCallback(() => {
    if (!songs.length) return;

    const shuffled = [...songs];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    setQueue(shuffled);
    if (radioRef) radioRef.current = 1;
    loadSong(shuffled[0].id, albumData?.playListId);
  }, [songs, setQueue, radioRef, loadSong, albumData?.playListId]);

  const openAlbum = useCallback(
    (id) => {
      if (id) navigate(`/album/${encodeURIComponent(id)}`);
    },
    [navigate],
  );

  const openArtist = useCallback(
    (id) => {
      if (id) navigate(`/artist/${encodeURIComponent(id)}`);
    },
    [navigate],
  );

  const scrollToTop = useCallback(() => {
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  /* ---------------- states ---------------- */
  if (isLoading) return <AlbumSkeleton />;

  if (isError || !albumData) {
    return (
      <div
        className="flex min-h-[60vh] items-center justify-center bg-black px-5 text-white antialiased"
        style={FONT_STYLE}
      >
        <div className="max-w-md rounded-3xl border border-white/10 bg-white/[0.03] p-8 text-center">
          <Disc3 size={32} className="mx-auto mb-4" style={{ color: GOLD }} />
          <h1 className="text-xl font-bold tracking-tight">
            Album unavailable
          </h1>
          <p className="mt-2 text-sm text-white/50">
            {error?.message || "Something went wrong while loading the album."}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => refetch()}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-[#17120B] transition hover:brightness-110 active:scale-95 ${FOCUS_RING}`}
              style={{ backgroundColor: GOLD }}
            >
              <RefreshCw size={15} />
              Try again
            </button>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className={`cursor-pointer rounded-full border border-white/15 px-5 py-2.5 text-sm font-semibold transition hover:bg-white/[0.06] active:scale-95 ${FOCUS_RING}`}
            >
              Go back
            </button>
          </div>
        </div>
      </div>
    );
  }

  const albumTitle = albumData.title || "Untitled album";
  const artistNames = artists.map((a) => a.name).join(", ");
  const firstArtist = artists[0];

  return (
    <MotionConfig reducedMotion="user">
      <ScrollProgress />

      <div
        ref={topRef}
        className="min-h-screen w-full overflow-x-hidden text-white antialiased selection:bg-[#DEC35F]/30"
        style={{ ...FONT_STYLE, ...pageBgStyle }}
      >
        <main className="relative mx-auto w-full max-w-[1600px] px-3 pb-24 pt-4 sm:px-6 sm:pt-6 md:px-10 md:pt-8">
          {/* ---------------- Hero ---------------- */}
          <section className="relative isolate overflow-hidden rounded-[24px] border border-white/10 bg-[#0d0d0d] sm:rounded-[30px]">
            {albumImage && (
              <img
                src={albumImage}
                alt=""
                aria-hidden="true"
                loading="eager"
                decoding="async"
                referrerPolicy="no-referrer"
                draggable={false}
                className="pointer-events-none absolute inset-0 -z-20 h-full w-full scale-110 object-cover opacity-70 blur-3xl"
              />
            )}

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br from-black/20 via-black/35 to-black/55"
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 top-0 z-0 h-px bg-gradient-to-r from-transparent via-[#DEC35F]/60 to-transparent"
            />

            <div className="grid md:grid-cols-[minmax(260px,34%)_1fr]">
              {/* Artwork (3D tilt) */}
              <div
                className="flex items-center justify-center p-6 pb-2 sm:p-8 sm:pb-2 md:p-8 lg:p-10"
                style={{ perspective: 1000 }}
                onMouseMove={handleTiltMove}
                onMouseLeave={resetTilt}
              >
                <motion.div
                  key={`art-${albumId}`}
                  initial={{ opacity: 0, scale: 0.94, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ duration: 0.7, ease: EASE }}
                  className="relative w-full max-w-[260px] sm:max-w-[320px] md:max-w-none"
                >
                  <motion.div
                    style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
                    className="relative"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-8 opacity-50"
                      style={{
                        background:
                          "radial-gradient(closest-side, rgba(222,195,95,0.55), transparent 100%)",
                      }}
                    />

                    <div className="relative aspect-square overflow-hidden rounded-[18px] border border-white/10 bg-white/[0.03] shadow-2xl shadow-black/60 sm:rounded-[22px]">
                      {albumImage ? (
                        <img
                          src={albumImage}
                          alt={albumTitle}
                          loading="eager"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          draggable={false}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[#202020]">
                          <Disc3 size={56} className="text-white/25" />
                        </div>
                      )}

                      {/* glossy sheen */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.14] via-transparent to-transparent"
                      />
                    </div>
                  </motion.div>
                </motion.div>
              </div>

              {/* Info: centered on mobile, left aligned on desktop */}
              <motion.div
                key={`info-${albumId}`}
                variants={heroContainer}
                initial="hidden"
                animate="show"
                className="flex min-w-0 flex-col items-center justify-center px-6 pb-9 pt-6 text-center sm:px-8 sm:pb-10 md:items-start md:border-l md:border-white/10 md:py-10 md:text-left lg:px-12 lg:py-12"
              >
                <motion.div
                  variants={heroItem}
                  className="mb-4 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.23em] sm:text-xs"
                  style={{ color: GOLD }}
                >
                  <motion.span
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.6, delay: 0.3, ease: EASE }}
                    className="h-px w-7 origin-right md:origin-left"
                    style={{ backgroundColor: GOLD }}
                  />
                  {typeLabel}
                  <motion.span
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.6, delay: 0.3, ease: EASE }}
                    className="h-px w-7 origin-left md:hidden"
                    style={{ backgroundColor: GOLD }}
                  />
                </motion.div>

                <motion.h1
                  variants={heroItem}
                  className="max-w-[850px] break-words text-[28px] font-extrabold leading-[1.1] tracking-[-0.035em] text-[#FFF8EB] [text-wrap:balance] sm:text-[38px] lg:text-[52px] xl:text-[62px]"
                >
                  {albumTitle}
                </motion.h1>

                {/* Clickable artists */}
                {artists.length > 0 && (
                  <motion.div
                    variants={heroItem}
                    className="mt-5 flex flex-wrap items-center justify-center gap-2.5 md:justify-start"
                  >
                    {artists.map((artist) => (
                      <button
                        key={artist.id}
                        type="button"
                        onClick={() => openArtist(artist.id)}
                        className={`group inline-flex max-w-full cursor-pointer items-center gap-2.5 rounded-full border border-white/15 bg-black/25 py-1.5 pl-1.5 pr-4 text-left backdrop-blur-sm transition-colors duration-150 hover:border-[#DEC35F]/50 hover:bg-white/10 active:scale-95 ${FOCUS_RING}`}
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/10 ring-1 ring-[#DEC35F]/30">
                          {artist.thumb ? (
                            <img
                              src={artist.thumb}
                              alt=""
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              draggable={false}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Music2 size={15} style={{ color: GOLD }} />
                          )}
                        </span>
                        <span className="truncate text-[13px] font-semibold text-white/90 group-hover:text-white">
                          {artist.name}
                        </span>
                        <ArrowUpRight
                          size={14}
                          className="shrink-0 text-white/40 transition-colors group-hover:text-[#DEC35F]"
                        />
                      </button>
                    ))}
                  </motion.div>
                )}

                {/* Metadata chips */}
                {metaItems.length > 0 && (
                  <motion.div
                    variants={heroItem}
                    className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 md:justify-start"
                  >
                    {metaItems.map((text) => (
                      <MetaChip key={text} text={text} />
                    ))}
                  </motion.div>
                )}

                {/* Actions */}
                <motion.div
                  variants={heroItem}
                  className="mt-7 flex w-full flex-col items-center gap-3 sm:mt-8 sm:w-auto sm:flex-row"
                >
                  <motion.button
                    type="button"
                    onClick={playAlbum}
                    disabled={!songs.length}
                    whileHover={{ scale: 1.045 }}
                    whileTap={{ scale: 0.95 }}
                    transition={{ type: "spring", stiffness: 420, damping: 22 }}
                    className={`inline-flex h-12 w-full max-w-[280px] cursor-pointer items-center justify-center gap-2.5 rounded-full px-9 text-sm font-bold text-[#17120B] shadow-[0_8px_24px_rgba(222,195,95,0.25)] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto ${FOCUS_RING}`}
                    style={{ backgroundColor: GOLD }}
                  >
                    <Play size={17} fill="currentColor" />
                    Play album
                  </motion.button>

                  <motion.button
                    type="button"
                    onClick={shuffleAlbum}
                    disabled={songs.length < 2}
                    whileHover={{ scale: 1.045 }}
                    whileTap={{ scale: 0.95 }}
                    transition={{ type: "spring", stiffness: 420, damping: 22 }}
                    className={`inline-flex h-12 w-full max-w-[280px] cursor-pointer items-center justify-center gap-2.5 rounded-full border border-white/15 bg-black/25 px-7 text-sm font-semibold text-white/85 backdrop-blur-sm transition-colors hover:border-[#DEC35F]/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto ${FOCUS_RING}`}
                  >
                    <Shuffle size={16} style={{ color: GOLD }} />
                    Shuffle
                  </motion.button>
                </motion.div>
              </motion.div>
            </div>
          </section>

          {/* ---------------- Stats strip ---------------- */}
          {stats.length > 0 && (
            <motion.section
              variants={gridContainer}
              initial="hidden"
              whileInView="show"
              viewport={VIEW_ONCE}
              className="mt-4 grid grid-cols-2 gap-3 sm:mt-5 sm:gap-4 lg:grid-cols-4"
            >
              {stats.map((s) => (
                <StatCard key={s.label} {...s} />
              ))}
            </motion.section>
          )}

          {/* ---------------- Fan favourites ---------------- */}
          {trackStats.ranked.length >= 3 && trackStats.total > 0 && (
            <section className="mt-12 sm:mt-16">
              <SectionHeading
                title="Fan favourites"
                subtitle="The tracks everyone keeps coming back to"
              />

              <motion.div
                variants={gridContainer}
                initial="hidden"
                whileInView="show"
                viewport={VIEW_ONCE}
                className="grid gap-3 sm:gap-4 md:grid-cols-3"
              >
                {trackStats.ranked.map((songIndex, rankIdx) => (
                  <FavouriteCard
                    key={songs[songIndex]?.id || songIndex}
                    rank={rankIdx + 1}
                    song={songs[songIndex]}
                    track={tracks[songIndex]}
                    share={Math.max(
                      1,
                      Math.round(
                        (trackStats.plays[songIndex] / trackStats.total) * 100,
                      ),
                    )}
                    onPlay={playSong}
                  />
                ))}
              </motion.div>
            </section>
          )}

          {/* ---------------- Tracklist ---------------- */}
          <section className="mb-16 mt-12 sm:mb-20 sm:mt-16">
            <SectionHeading
              title="Tracklist"
              subtitle={
                trackStats.totalSeconds > 0
                  ? `${songs.length} ${songs.length === 1 ? "track" : "tracks"} · ${Math.round(trackStats.totalSeconds / 60)} min`
                  : undefined
              }
              right={
                songs.length > 1 && (
                  <SortToggle value={sortMode} onChange={setSortMode} />
                )
              }
            />

            <div className="w-full rounded-2xl border border-white/[0.08] bg-[#111111]/90 p-2 backdrop-blur-sm sm:p-3">
              {songs.length > 0 && (
                <div className="mb-1.5 flex items-center border-b border-white/[0.06] pb-2.5 pt-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/30">
                  <span className="w-9 text-center sm:w-12">#</span>
                  <span className="flex-1">Title</span>
                  <span className="hidden w-40 sm:block">Plays</span>
                  <span className="flex w-14 justify-end pr-3 sm:w-16">
                    <Clock size={12} />
                  </span>
                </div>
              )}

              {rows.map(({ song, i, key }) => (
                <motion.div
                  key={key}
                  layout="position"
                  transition={{ type: "spring", stiffness: 380, damping: 34 }}
                >
                  <TrackRow
                    song={song}
                    track={tracks[i]}
                    number={i + 1}
                    pct={
                      trackStats.max > 0
                        ? Math.max(
                            6,
                            Math.round(
                              (trackStats.plays[i] / trackStats.max) * 100,
                            ),
                          )
                        : 0
                    }
                    isTop={i === trackStats.topIndex}
                    onPlay={playSong}
                    onOpenArtist={openArtist}
                  />
                </motion.div>
              ))}

              {!songs.length && (
                <div className="px-5 py-14 text-center">
                  <Music2 size={28} className="mx-auto mb-3 text-white/30" />
                  <p className="text-sm text-white/55">
                    No tracks available in this album yet.
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* ---------------- Voices on this record ---------------- */}
          {voices.length > 1 && (
            <section className="mb-16 sm:mb-20">
              <SectionHeading
                title="Voices on this record"
                subtitle={`${voices.length} credited artists`}
              />

              <motion.div
                variants={chipContainer}
                initial="hidden"
                whileInView="show"
                viewport={VIEW_ONCE}
                className="flex flex-wrap justify-center gap-2.5 sm:justify-start sm:gap-3"
              >
                {voices.map((artist) => (
                  <VoiceChip
                    key={artist.id}
                    artist={artist}
                    onOpen={openArtist}
                  />
                ))}
              </motion.div>
            </section>
          )}

          {/* ---------------- About (with clickable sources) ---------------- */}
          {about.text && (
            <section className="mb-16 sm:mb-20">
              <SectionHeading title="About this album" />

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={VIEW_ONCE}
                transition={{ duration: 0.5, ease: EASE }}
                className="rounded-2xl border border-white/[0.08] bg-black/25 p-5 text-center sm:p-7 sm:text-left"
              >
                <p className="mx-auto max-w-3xl text-sm leading-relaxed text-white/75 sm:mx-0 sm:text-base">
                  {about.text}
                </p>

                {(about.wikiUrl || about.licenseUrl) && (
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs sm:justify-start">
                    {about.wikiUrl && (
                      <a
                        href={about.wikiUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-1.5 rounded font-semibold transition-opacity hover:opacity-80 ${FOCUS_RING}`}
                        style={{ color: GOLD }}
                      >
                        Read more on Wikipedia
                        <ArrowUpRight size={14} />
                      </a>
                    )}
                    {about.licenseUrl && (
                      <a
                        href={about.licenseUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`rounded text-white/40 underline-offset-4 transition-colors hover:text-white/70 hover:underline ${FOCUS_RING}`}
                      >
                        CC BY-SA 3.0
                      </a>
                    )}
                  </div>
                )}
              </motion.div>
            </section>
          )}

          {/* ---------------- Recommendations ---------------- */}
          {recommendations.length > 0 && (
            <section className="mb-24 sm:mb-28">
              <SectionHeading
                title="More to discover"
                subtitle="Releases you might enjoy next"
              />

              <div className="-mx-3 overflow-x-auto px-3 pb-4 pt-2 sm:-mx-6 sm:px-6 md:mx-0 md:overflow-visible md:px-0">
                <motion.div
                  key={`recs-${albumId}`}
                  variants={recsContainer}
                  initial="hidden"
                  whileInView="show"
                  viewport={VIEW_ONCE}
                  className="flex w-max gap-3 sm:gap-4 md:w-full md:flex-wrap md:gap-x-5 md:gap-y-6"
                >
                  {recommendations.map((item, index) => (
                    <RecommendationCard
                      key={item?.id || index}
                      item={item}
                      onOpen={openAlbum}
                    />
                  ))}
                </motion.div>
              </div>
            </section>
          )}

          {/* ---------------- Outro: the record slides out of its sleeve ---------------- */}
          <footer
            ref={outroRef}
            className="relative mx-auto max-w-4xl px-2 pb-4 pt-6 text-center sm:pt-10"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-full opacity-40"
              style={{
                background:
                  "radial-gradient(ellipse 60% 70% at 50% 40%, rgba(222,195,95,0.16), transparent 70%)",
              }}
            />

            <motion.div
              initial={{ scaleX: 0, opacity: 0 }}
              whileInView={{ scaleX: 1, opacity: 1 }}
              viewport={VIEW_ONCE}
              transition={{ duration: 1, ease: EASE }}
              className="mx-auto mb-12 h-px w-full max-w-md bg-gradient-to-r from-transparent via-[#DEC35F]/70 to-transparent"
            />

            {/* Sleeve + vinyl */}
            <div className="relative mx-auto mb-12 h-[220px] w-[300px] sm:h-[280px] sm:w-[400px]">
              <motion.div
                initial={{ x: "-55%" }}
                whileInView={{ x: "0%" }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 1.2, delay: 0.25, ease: EASE }}
                className="absolute right-0 top-0 z-0 h-[220px] w-[220px] sm:h-[280px] sm:w-[280px]"
              >
                <div className="relative h-full w-full rounded-full shadow-[0_18px_40px_rgba(0,0,0,0.55)]">
                  <div
                    className={`absolute inset-0 rounded-full motion-reduce:animate-none ${
                      outroInView ? "animate-spin [animation-duration:14s]" : ""
                    }`}
                    style={{
                      background:
                        "repeating-radial-gradient(circle at center, #0a0a0a 0, #0a0a0a 2px, #181818 3px, #0a0a0a 4px)",
                    }}
                  >
                    <div className="absolute inset-[33%] overflow-hidden rounded-full border border-black/60 bg-[#1a1a1a]">
                      {albumImage && (
                        <img
                          src={albumImage}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          draggable={false}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                  </div>

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full"
                    style={{
                      background:
                        "conic-gradient(from 35deg, transparent 0deg, rgba(255,255,255,0.12) 38deg, transparent 90deg, transparent 180deg, rgba(255,255,255,0.09) 218deg, transparent 270deg)",
                    }}
                  />

                  <span
                    aria-hidden="true"
                    className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#0a0a0a] ring-1 ring-black"
                  />
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: -14 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.8, ease: EASE }}
                className="absolute left-0 top-0 z-10 h-[220px] w-[220px] overflow-hidden rounded-xl border border-white/10 bg-[#181818] shadow-2xl shadow-black/60 sm:h-[280px] sm:w-[280px]"
              >
                {albumImage ? (
                  <img
                    src={albumImage}
                    alt={albumTitle}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <Disc3 size={48} className="text-white/25" />
                  </div>
                )}
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEW_ONCE}
              transition={{ duration: 0.6, ease: EASE }}
              className="mb-5 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.32em] sm:text-xs"
              style={{ color: GOLD }}
            >
              <Disc3 size={15} />
              End of the record
            </motion.div>

            <motion.h2
              variants={outroContainer}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.4 }}
              className="text-[30px] font-extrabold leading-[1.1] tracking-[-0.04em] text-[#FFF8EB] [text-wrap:balance] sm:text-5xl lg:text-[60px]"
            >
              <span className="block">
                <Words text="The needle lifts." />
              </span>
              <span className="block" style={{ color: GOLD }}>
                <Words text="The music stays." />
              </span>
            </motion.h2>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEW_ONCE}
              transition={{ duration: 0.7, delay: 0.5, ease: EASE }}
              className="mx-auto mt-6 max-w-xl text-sm leading-relaxed text-white/55 sm:text-base"
            >
              {`That was ${songs.length || "every"} ${songs.length === 1 ? "track" : "tracks"} of ${albumTitle}${year ? `, pressed in ${year}` : ""}. Drop the needle again, or follow ${firstArtist?.name || "the artist"} to the next record.`}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEW_ONCE}
              transition={{ duration: 0.6, delay: 0.7, ease: EASE }}
              className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
            >
              <motion.button
                type="button"
                onClick={playAlbum}
                disabled={!songs.length}
                whileHover={{ scale: 1.045 }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: "spring", stiffness: 420, damping: 22 }}
                className={`inline-flex h-11 w-full max-w-[260px] cursor-pointer items-center justify-center gap-2 rounded-full px-7 text-sm font-bold text-[#17120B] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto ${FOCUS_RING}`}
                style={{ backgroundColor: GOLD }}
              >
                <Play size={16} fill="currentColor" />
                Spin it again
              </motion.button>

              {firstArtist?.id && (
                <motion.button
                  type="button"
                  onClick={() => openArtist(firstArtist.id)}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.95 }}
                  transition={{ type: "spring", stiffness: 400, damping: 22 }}
                  className={`group inline-flex h-11 w-full max-w-[260px] cursor-pointer items-center justify-center gap-2 rounded-full border border-white/15 bg-black/25 px-5 text-sm font-semibold text-white/80 transition-colors duration-150 hover:border-[#DEC35F]/50 hover:text-white sm:w-auto ${FOCUS_RING}`}
                >
                  <span className="truncate">More from {firstArtist.name}</span>
                  <ArrowUpRight
                    size={15}
                    className="shrink-0"
                    style={{ color: GOLD }}
                  />
                </motion.button>
              )}

              <motion.button
                type="button"
                onClick={scrollToTop}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: "spring", stiffness: 400, damping: 22 }}
                className={`group inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-black/25 px-5 text-sm font-semibold text-white/80 transition-colors duration-150 hover:border-[#DEC35F]/50 hover:text-white ${FOCUS_RING}`}
              >
                <ArrowUp
                  size={15}
                  className="transition-transform duration-200 group-hover:-translate-y-0.5"
                  style={{ color: GOLD }}
                />
                Back to top
              </motion.button>
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={VIEW_ONCE}
              transition={{ duration: 0.8, delay: 0.9 }}
              className="mx-auto mt-14 max-w-md truncate text-[11px] font-semibold uppercase tracking-[0.3em] text-white/25"
            >
              {albumTitle}
              {artistNames ? ` · ${artistNames}` : ""}
            </motion.p>
          </footer>
        </main>
      </div>
    </MotionConfig>
  );
};

export default Album;
