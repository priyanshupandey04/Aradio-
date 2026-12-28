import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import React, {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, MotionConfig } from "framer-motion";
import { getColorSync, getPaletteSync } from "colorthief";
import {
  ArrowDown,
  ArrowUp,
  AudioLines,
  CalendarDays,
  Clock,
  Disc3,
  Music2,
  Play,
  RefreshCw,
} from "lucide-react";
import SongSearchCard from "../../Search/SongSearchCard";
import { QueueContext } from "../../../contexts/queueContext";
import { SongActionContext } from "../../../contexts/songActionContext";
import API_URL from "../../../../config/api";

const GOLD = "#DEC35F";
const EASE = [0.22, 1, 0.36, 1];

const FONT_STYLE = {
  fontFamily:
    "'Plus Jakarta Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
};

const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DEC35F]/70";

const DEFAULT_GRAIN_RGB = [222, 195, 95];

// Film grain tinted with a given [r, g, b] color. It is just a tiled
// background image: no blend modes, so it is cheap while scrolling.
const buildGrain = ([r, g, b]) => {
  const svg =
    `<svg viewBox='0 0 160 160' xmlns='http://www.w3.org/2000/svg'>` +
    `<filter id='n' color-interpolation-filters='sRGB'>` +
    `<feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/>` +
    `<feColorMatrix type='matrix' values='0 0 0 0 ${(r / 255).toFixed(3)} 0 0 0 0 ${(g / 255).toFixed(3)} 0 0 0 0 ${(b / 255).toFixed(3)} 2.2 0 0 0 -0.5'/>` +
    `</filter>` +
    `<rect width='100%' height='100%' filter='url(#n)'/>` +
    `</svg>`;

  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};

// Very dark palette colors would be invisible on the dark page,
// so lighten them a little.
const ensureVisible = ([r, g, b]) => {
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  if (lum >= 90) return [r, g, b];

  const t = 0.45;
  return [
    Math.round(r + (255 - r) * t),
    Math.round(g + (255 - g) * t),
    Math.round(b + (255 - b) * t),
  ];
};

/* ------------------------------------------------------------------ */
/* Metadata helpers                                                    */
/* "Playlist • 2026" + "50 songs • 3 hours, 15 minutes" become a clean */
/* list of chips, each with a fitting icon.                            */
/* ------------------------------------------------------------------ */
const parseMeta = (...parts) =>
  parts
    .filter(Boolean)
    .flatMap((p) => String(p).split(/[•·|]/))
    .map((s) => s.trim())
    .filter((s) => s && s.toLowerCase() !== "playlist");

const metaIcon = (text) => {
  if (/^\d{4}$/.test(text)) return CalendarDays;
  if (/hour|hr|min|sec/i.test(text)) return Clock;
  if (/song|track/i.test(text)) return Music2;
  return Disc3;
};

const MetaChip = ({ text }) => {
  const Icon = metaIcon(text);

  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/30 px-3.5 py-1.5 text-xs font-medium text-white/80 sm:text-[13px]">
      <Icon size={14} style={{ color: GOLD }} className="shrink-0" />
      {text}
    </span>
  );
};

/* ------------------------------------------------------------------ */
/* Motion variants                                                     */
/* Only small elements are animated (opacity / transform). The big     */
/* blurred hero card and the long song list are never animated.        */
/* ------------------------------------------------------------------ */
const heroContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

const heroItem = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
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
  show: { transition: { staggerChildren: 0.07 } },
};

const outroWord = {
  hidden: { y: "115%" },
  show: { y: "0%", transition: { duration: 0.75, ease: EASE } },
};

const VIEW_ONCE = { once: true, margin: "-50px" };

/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */
// Mobile: centered, with a short gold line above the title.
// Desktop: left aligned, with a vertical gold bar beside the title.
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
        {subtitle && (
          <p className="mt-1 text-sm text-white/45">{subtitle}</p>
        )}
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

/* ------------------------------------------------------------------ */
/* Song row (CSS-only hover: hundreds of rows, so no framer-motion)    */
/* ------------------------------------------------------------------ */
// Memoized so a parent re-render does not re-render every song row.
const PlaylistRow = React.memo(({ item, index, onPlay }) => {
  const handleKeyDown = (e) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onPlay(item);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onPlay(item)}
      onKeyDown={handleKeyDown}
      className={`group relative flex w-full cursor-pointer items-center rounded-lg transition-colors duration-150 hover:bg-white/[0.06] active:bg-white/[0.09] ${FOCUS_RING}`}
    >
      {/* gold accent bar on hover */}
      <span
        aria-hidden="true"
        className="absolute left-0 top-1/2 h-0 w-[3px] -translate-y-1/2 rounded-full bg-[#DEC35F] transition-all duration-200 group-hover:h-7"
      />

      {/* index -> play icon on hover */}
      <span className="relative flex w-9 shrink-0 items-center justify-center sm:w-12">
        <span className="text-xs font-medium tabular-nums text-white/35 transition-opacity duration-150 group-hover:opacity-0">
          {String(index + 1).padStart(2, "0")}
        </span>
        <Play
          size={14}
          fill="currentColor"
          className="absolute opacity-0 transition-opacity duration-150 group-hover:opacity-100"
          style={{ color: GOLD }}
        />
      </span>

      <div className="min-w-0 flex-1 overflow-hidden rounded-md">
        <SongSearchCard item={item} />
      </div>
    </div>
  );
});

PlaylistRow.displayName = "PlaylistRow";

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
        <img
          src={item?.thumbnail?.[0]?.url}
          alt={item?.title || "Playlist"}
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
const Bar = ({ className = "" }) => (
  <div className={`animate-pulse rounded-md bg-white/[0.07] ${className}`} />
);

const PlaylistSkeleton = () => (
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

      <div className="mt-12 space-y-2 rounded-2xl border border-white/[0.08] bg-[#111111] p-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 p-2">
            <Bar className="h-4 w-6" />
            <Bar className="h-12 w-12 shrink-0 rounded-lg" />
            <div className="flex-1 space-y-2">
              <Bar className="h-3.5 w-1/3" />
              <Bar className="h-3 w-1/5" />
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
const PlayList = React.memo(() => {
  const { playListId } = useParams();
  const { setQueue } = useContext(QueueContext);
  const navigate = useNavigate();
  const { radioRef, loadSong } = useContext(SongActionContext);
  const topRef = useRef(null);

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

  const fetchPlayList = async (pageParam) => {
    const response = await fetch(
      `${API_URL}/api/v1/detail/playlist`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: playListId,
          token: pageParam.token,
          index: pageParam.index,
        }),
      },
    );

    const data = await response.json();

    if (data.success === false) {
      throw new Error("Failed to fetch playlist data");
    }

    return data?.data;
  };

  const {
    data: playListData,
    isLoading: playListLoading,
    isError: playListError,
    error: playListErrorData,
    refetch: refetchPlayList,
    hasNextPage: playListHasNextPage,
    fetchNextPage: fetchPlayListContinuation,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["playlist", playListId],

    queryFn: async ({ pageParam }) => {
      return await fetchPlayList(pageParam);
    },

    initialPageParam: {
      token: "",
      index: 0,
    },

    getNextPageParam: (page) => {
      if (page?.continuationToken) {
        return {
          token: page?.continuationToken,
          index: page?.lastIndex,
        };
      }

      return undefined;
    },

    enabled: !!playListId,
    staleTime: 10 * 60 * 60 * 1000,
  });

  const {
    data: playListRecommendationsData,
    isLoading: playListRecommendationsLoading,
    isError: playListRecommendationsError,
    error: playListRecommendationsErrorData,
  } = useQuery({
    queryKey: ["playlistRecommendations", playListId],

    queryFn: async () => {
      const response = await fetch(
        `${API_URL}/api/v1/detail/playlistRecommendations/${playListId}`,
      );

      const data = await response.json();

      if (!data?.data) return [];

      return data?.data;
    },

    enabled: !!playListId,
    staleTime: 10 * 60 * 60 * 1000,
  });

  const handleLoadMore = useCallback(() => {
    if (playListHasNextPage && !isFetchingNextPage) {
      fetchPlayListContinuation();
    }
  }, [playListHasNextPage, isFetchingNextPage, fetchPlayListContinuation]);

  const playList = useMemo(() => {
    const map = new Map();
    const pages = playListData?.pages || [];

    pages.forEach((page) => {
      page?.parsedPlaylist?.forEach((song) => {
        if (!song?.id) return;
        map.set(song.id, song);
      });
    });

    return Array.from(map.values());
  }, [playListData]);

  // Same playback behaviour as before.
  const playSong = useCallback(
    (item) => {
      radioRef.current = 2;
      loadSong(item?.id, playListId, true, item?.index);
    },
    [radioRef, loadSong, playListId],
  );

  const playEntirePlaylist = useCallback(() => {
    if (!playList.length) return;

    setQueue(playList);
    radioRef.current = 2;

    const first = playList[0];
    loadSong(first?.id, playListId, true, first?.index);
  }, [playList, setQueue, radioRef, loadSong, playListId]);

  const openPlaylist = useCallback(
    (id) => {
      if (id) navigate(`/playlist/${id}`);
    },
    [navigate],
  );

  // Works with window scroll and with a scrollable parent container.
  const scrollToTop = useCallback(() => {
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  // Primary (dominant) color of the artwork (ColorThief).
  // Used for the hero grain and for a tint of the page background.
  const artworkUrl = playListData?.pages?.[0]?.thumbnail?.[0]?.url;
  const [grainRgb, setGrainRgb] = useState(DEFAULT_GRAIN_RGB);
  const [dominantRgb, setDominantRgb] = useState(DEFAULT_GRAIN_RGB);

  useEffect(() => {
    let cancelled = false;

    if (!artworkUrl) {
      setGrainRgb(DEFAULT_GRAIN_RGB);
      setDominantRgb(DEFAULT_GRAIN_RGB);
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

        // Fallback: first color of the palette
        if (!primary) {
          const colors = getPaletteSync(img, { colorCount: 6 });
          primary = (colors || []).map((c) => c.array()).filter(Boolean)[0];
        }

        if (primary) {
          setDominantRgb(primary);
          setGrainRgb(ensureVisible(primary));
        }
      } catch (error) {
        console.warn("Grain color extraction failed:", error);
      }
    };

    img.onerror = () => {
      if (!cancelled) {
        setGrainRgb(DEFAULT_GRAIN_RGB);
        setDominantRgb(DEFAULT_GRAIN_RGB);
      }
    };

    img.src = artworkUrl;

    return () => {
      cancelled = true;
      img.onload = null;
      img.onerror = null;
    };
  }, [artworkUrl]);

  const grainImage = useMemo(() => buildGrain(grainRgb), [grainRgb]);

  // Whole-page background: a solid tint of the dominant color plus two
  // soft glows near the top. Plain CSS gradients (no grain, no filters), and
  // they scroll with the page, so there is nothing to repaint on scroll.
  const pageBgStyle = useMemo(() => {
    const [r, g, b] = dominantRgb;

    // How strongly the primary color shows on the whole page (0 - 1).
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

  const playlistInfo = playListData?.pages?.[0];

  // Metadata chips (year, song count, duration ...) from the API subtitles.
  const metaItems = useMemo(() => {
    const items = parseMeta(playlistInfo?.subTitle, playlistInfo?.secondSubTitle);

    if (!items.length && playList.length) {
      return [`${playList.length} songs`];
    }

    return items;
  }, [playlistInfo?.subTitle, playlistInfo?.secondSubTitle, playList.length]);

  if (playListLoading) {
    return <PlaylistSkeleton />;
  }

  if (playListError) {
    return (
      <div
        className="flex min-h-[60vh] items-center justify-center bg-black px-5 text-white antialiased"
        style={FONT_STYLE}
      >
        <div className="max-w-md rounded-3xl border border-white/10 bg-white/[0.03] p-8 text-center">
          <Music2 size={32} className="mx-auto mb-4" style={{ color: GOLD }} />
          <h1 className="text-xl font-bold tracking-tight">
            Playlist unavailable
          </h1>
          <p className="mt-2 text-sm text-white/50">
            {playListErrorData?.message ||
              "Something went wrong while loading the playlist."}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => refetchPlayList()}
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

  const playlistImage = playlistInfo?.thumbnail?.[0]?.url;
  const playlistTitle = playlistInfo?.title || "this playlist";
  const recommendations = playListRecommendationsData?.recommendations || [];

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={topRef}
        className="min-h-screen w-full overflow-x-hidden text-white antialiased selection:bg-[#DEC35F]/30"
        style={{ ...FONT_STYLE, ...pageBgStyle }}
      >
        <main className="relative mx-auto w-full max-w-[1600px] px-3 pb-24 pt-4 sm:px-6 sm:pt-6 md:px-10 md:pt-8">
          {/* ---------------- Hero ----------------
              The card itself is NOT animated (it holds the blurred layer). */}
          <section className="relative isolate overflow-hidden rounded-[24px] border border-white/10 bg-[#0d0d0d] sm:rounded-[30px]">
            {/* Blurred artwork backdrop (static layer, no backdrop-filter) */}
            {playlistImage && (
              <img
                src={playlistImage}
                alt=""
                aria-hidden="true"
                loading="eager"
                decoding="async"
                referrerPolicy="no-referrer"
                draggable={false}
                className="pointer-events-none absolute inset-0 -z-20 h-full w-full scale-110 object-cover opacity-70 blur-3xl"
              />
            )}

            {/* Light readability overlay (keeps the thumbnail colors visible) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br from-black/20 via-black/35 to-black/55"
            />

            {/* Hero grain (static, sits above the blur, below the content) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-[5] opacity-[0.22]"
              style={{
                backgroundImage: grainImage,
                backgroundSize: "160px 160px",
              }}
            />

            {/* Hairline highlight along the top edge */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 top-0 z-0 h-px bg-gradient-to-r from-transparent via-[#DEC35F]/60 to-transparent"
            />

            <div className="grid md:grid-cols-[minmax(260px,34%)_1fr]">
              {/* Artwork (always fully inside its column, centered) */}
              <div className="flex items-center justify-center p-6 pb-2 sm:p-8 sm:pb-2 md:p-8 lg:p-10">
                <motion.div
                  key={`art-${playListId}`}
                  initial={{ opacity: 0, scale: 0.94, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ duration: 0.7, ease: EASE }}
                  whileHover={{ scale: 1.015 }}
                  className="relative w-full max-w-[260px] sm:max-w-[320px] md:max-w-none"
                >
                  {/* Soft glow behind artwork (plain gradient, no filter) */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-8 opacity-50"
                    style={{
                      background:
                        "radial-gradient(closest-side, rgba(222,195,95,0.55), transparent 100%)",
                    }}
                  />

                  <div className="relative aspect-square overflow-hidden rounded-[18px] border border-white/10 bg-white/[0.03] shadow-2xl shadow-black/60 sm:rounded-[22px]">
                    {playlistImage ? (
                      <img
                        src={playlistImage}
                        alt={playlistInfo?.title || "Playlist"}
                        loading="eager"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-[#202020]">
                        <Music2 size={56} className="text-white/25" />
                      </div>
                    )}
                  </div>
                </motion.div>
              </div>

              {/* Playlist information (staggered entrance).
                  Mobile: everything centered. Desktop: left aligned. */}
              <motion.div
                key={`info-${playListId}`}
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
                  Playlist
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
                  {playlistInfo?.title || "Untitled playlist"}
                </motion.h1>

                {/* Metadata chips */}
                {metaItems.length > 0 && (
                  <motion.div
                    variants={heroItem}
                    className="mt-5 flex flex-wrap items-center justify-center gap-2 sm:mt-6 sm:gap-2.5 md:justify-start"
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
                    onClick={playEntirePlaylist}
                    disabled={!playList.length}
                    whileHover={{ scale: 1.045 }}
                    whileTap={{ scale: 0.95 }}
                    transition={{ type: "spring", stiffness: 420, damping: 22 }}
                    className={`inline-flex h-12 w-full max-w-[280px] cursor-pointer items-center justify-center gap-2.5 rounded-full px-9 text-sm font-bold text-[#17120B] shadow-[0_8px_24px_rgba(222,195,95,0.25)] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto ${FOCUS_RING}`}
                    style={{ backgroundColor: GOLD }}
                  >
                    <Play size={17} fill="currentColor" />
                    Play all
                  </motion.button>

                  {playList.length > 0 && (
                    <span className="inline-flex h-11 items-center gap-2 rounded-full border border-white/10 bg-black/25 px-4 text-xs text-white/65">
                      <AudioLines size={15} style={{ color: GOLD }} />
                      {playList.length} songs loaded
                    </span>
                  )}
                </motion.div>
              </motion.div>
            </div>
          </section>

          {/* ---------------- Songs ---------------- */}
          <section className="mb-20 mt-12 sm:mb-24 sm:mt-16">
            <SectionHeading
              title="Songs"
              right={
                playList.length > 0 && (
                  <span className="rounded-full border border-white/10 bg-black/25 px-3.5 py-1.5 text-xs tabular-nums text-gray-300">
                    {playList.length} loaded
                  </span>
                )
              }
            />

            <div className="w-full rounded-2xl border border-white/[0.08] bg-[#111111] p-2 sm:p-3">
              {/* column header */}
              {playList.length > 0 && (
                <div className="mb-1.5 flex items-center border-b border-white/[0.06] pb-2.5 pt-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/30">
                  <span className="w-9 text-center sm:w-12">#</span>
                  <span>Title</span>
                </div>
              )}

              {playList.map((item, index) => (
                <PlaylistRow
                  key={item.id}
                  item={item}
                  index={index}
                  onPlay={playSong}
                />
              ))}

              {!playList.length && (
                <div className="px-5 py-14 text-center">
                  <Music2 size={28} className="mx-auto mb-3 text-white/30" />
                  <p className="text-sm text-white/55">
                    No tracks available in this playlist yet.
                  </p>
                </div>
              )}
            </div>

            {/* Load more */}
            {playListHasNextPage && (
              <div className="mt-10 flex justify-center">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.95 }}
                  transition={{ type: "spring", stiffness: 420, damping: 24 }}
                  className={`inline-flex min-w-40 cursor-pointer items-center justify-center gap-2 rounded-full border border-white/15 bg-black/20 px-6 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:border-[#DEC35F]/50 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_RING}`}
                  onClick={handleLoadMore}
                  disabled={isFetchingNextPage}
                >
                  {isFetchingNextPage ? (
                    <>
                      <RefreshCw size={15} className="animate-spin" />
                      Loading...
                    </>
                  ) : (
                    <>
                      <ArrowDown size={16} />
                      Load more
                    </>
                  )}
                </motion.button>
              </div>
            )}

            {!playListHasNextPage && playList.length > 0 && (
              <p className="mt-8 text-center text-xs text-white/40">
                You&apos;ve reached the end of this playlist.
              </p>
            )}
          </section>

          {/* ---------------- Recommendations ---------------- */}
          {playListRecommendationsError && (
            <p className="mb-6 text-center text-sm text-red-400">
              Error: {playListRecommendationsErrorData?.message}
            </p>
          )}

          {playListRecommendationsLoading && (
            <div className="flex gap-4 overflow-hidden py-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="w-[150px] shrink-0 sm:w-[175px]">
                  <div className="aspect-square animate-pulse rounded-xl bg-white/[0.07]" />
                  <Bar className="mt-3 h-3.5 w-4/5" />
                  <Bar className="mt-2 h-3 w-1/2" />
                </div>
              ))}
            </div>
          )}

          {recommendations.length > 0 && (
            <section className="mb-24 sm:mb-28">
              <SectionHeading
                title="Recommended Playlists"
                subtitle="More playlists you might enjoy"
              />

              {/* Desktop: flex-wrap | Mobile: horizontal scrolling */}
              <div className="-mx-3 overflow-x-auto px-3 pb-4 pt-2 sm:-mx-6 sm:px-6 md:mx-0 md:overflow-visible md:px-0">
                <motion.div
                  key={`recs-${playListId}`}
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
                      onOpen={openPlaylist}
                    />
                  ))}
                </motion.div>
              </div>
            </section>
          )}

          {!playListRecommendationsLoading &&
            !playListRecommendationsError &&
            recommendations.length === 0 && (
              <div className="mb-24 rounded-2xl border border-dashed border-white/10 p-8 text-center sm:mb-28">
                <Disc3 size={28} className="mx-auto mb-3 text-white/30" />
                <p className="text-sm text-white/55">
                  No recommendations available right now.
                </p>
              </div>
            )}

          {/* ---------------- Outro ---------------- */}
          <footer className="relative mx-auto max-w-4xl px-2 pb-4 pt-6 text-center sm:pt-10">
            {/* faint glow behind the outro (plain gradient, no filter) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-full opacity-40"
              style={{
                background:
                  "radial-gradient(ellipse 60% 70% at 50% 40%, rgba(222,195,95,0.16), transparent 70%)",
              }}
            />

            {/* divider draws itself in */}
            <motion.div
              initial={{ scaleX: 0, opacity: 0 }}
              whileInView={{ scaleX: 1, opacity: 1 }}
              viewport={VIEW_ONCE}
              transition={{ duration: 1, ease: EASE }}
              className="mx-auto mb-10 h-px w-full max-w-md bg-gradient-to-r from-transparent via-[#DEC35F]/70 to-transparent"
            />

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEW_ONCE}
              transition={{ duration: 0.6, ease: EASE }}
              className="mb-5 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.32em] sm:text-xs"
              style={{ color: GOLD }}
            >
              <AudioLines size={15} />
              End of the playlist
            </motion.div>

            <motion.h2
              variants={outroContainer}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.4 }}
              className="text-[30px] font-extrabold leading-[1.1] tracking-[-0.04em] text-[#FFF8EB] [text-wrap:balance] sm:text-5xl lg:text-[64px]"
            >
              <span className="block">
                <Words text="Good music doesn’t end." />
              </span>
              <span className="block" style={{ color: GOLD }}>
                <Words text="It just waits for the next play." />
              </span>
            </motion.h2>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEW_ONCE}
              transition={{ duration: 0.7, delay: 0.5, ease: EASE }}
              className="mx-auto mt-6 max-w-xl text-sm leading-relaxed text-white/55 sm:text-base"
            >
              {`You’ve reached the end of ${playlistTitle}. Pick another mood, queue it up, and let the next hour sound exactly like you.`}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEW_ONCE}
              transition={{ duration: 0.6, delay: 0.7, ease: EASE }}
              className="mt-8 flex justify-center"
            >
              <motion.button
                type="button"
                onClick={scrollToTop}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: "spring", stiffness: 400, damping: 22 }}
                className={`group inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-black/25 px-5 py-2.5 text-sm font-semibold text-white/80 transition-colors duration-150 hover:border-[#DEC35F]/50 hover:text-white ${FOCUS_RING}`}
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
              className="mt-14 text-[11px] font-semibold uppercase tracking-[0.35em] text-white/25"
            >
              Your music · Your moment
            </motion.p>
          </footer>
        </main>
      </div>
    </MotionConfig>
  );
});

PlayList.displayName = "PlayList";

export default PlayList;