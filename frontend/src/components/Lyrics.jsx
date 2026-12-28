import React, {
  memo,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AnimatePresence,
  motion,
  MotionConfig,
  useReducedMotion,
} from "framer-motion";
import {
  AlignLeft,
  ArrowDown,
  ArrowUp,
  Disc3,
  Music,
  Music2,
  RefreshCw,
  Target,
  Type,
} from "lucide-react";
import { PlayerFunctionsContext } from "@/contexts/playerFunctions";
import API_URL from "../../config/api";

const GOLD = "#DEC35F";
const EASE = [0.22, 1, 0.36, 1];

// Lines light up slightly before their timestamp (feels more natural).
const EARLY_OFFSET_SECONDS = 0.1;

// The active line rests at 38% of the viewport height (Apple Music style).
const FOCUS_Y = 0.38;

const FONT_STYLE = {
  fontFamily:
    "'Plus Jakarta Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
};

const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DEC35F]/70";

const FADE_MASK =
  "linear-gradient(to bottom, transparent 0, #000 9%, #000 86%, transparent 100%)";

const SCROLL_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
  " ",
]);

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
const isDummyLyrics = (text) => {
  if (!text) return true;
  return String(text).toLowerCase().includes("no lyrics available");
};

// Dark palette colours make a muddy glow: lift them toward white.
const boost = (rgb) => {
  const [r, g, b] = rgb;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  const t = Math.max(0, Math.min(0.75, (140 - lum) / 140));
  const lift = (c) => Math.round(c + (255 - c) * t);
  return `rgb(${lift(r)}, ${lift(g)}, ${lift(b)})`;
};

// Last line whose timestamp has been reached (lines are sorted by time).
const findActiveIndex = (lines, time) => {
  let lo = 0;
  let hi = lines.length - 1;
  let ans = -1;

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid].time <= time) {
      ans = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  return ans;
};

/* ------------------------------------------------------------------ */
/* One synced line (memoized: only changed lines re-render)            */
/* ------------------------------------------------------------------ */
const LyricLine = memo(function LyricLine({
  line,
  state,
  distance,
  focus,
  accent,
  lineRef,
  onSeek,
}) {
  const active = state === "active";
  const interlude = line.text.trim() === "";

  let opacity = 1;
  let blur = 0;
  let scale = 1;

  if (!active) {
    opacity = focus ? Math.max(0.16, 0.5 - (distance - 1) * 0.1) : 0.5;
    if (state === "past") opacity *= 0.8;
    blur = focus && distance > 1 ? Math.min(2, (distance - 1) * 0.5) : 0;
    scale = 0.95;
  }

  return (
    <button
      type="button"
      ref={lineRef ?? undefined}
      onClick={() => onSeek(line.time)}
      aria-current={active ? "true" : undefined}
      className={`block w-full origin-left cursor-pointer rounded-xl py-2.5 text-left hover:!opacity-90 hover:![filter:none] sm:py-3 ${FOCUS_RING}`}
      style={{
        opacity,
        filter: blur ? `blur(${blur}px)` : "none",
        transform: `scale(${scale})`,
        transition:
          "opacity 500ms cubic-bezier(.22,1,.36,1), transform 500ms cubic-bezier(.22,1,.36,1), filter 500ms ease",
        willChange: "transform, opacity",
      }}
    >
      {interlude ? (
        <span className="flex h-[1.2em] items-center gap-2.5 text-[26px] sm:text-[34px]">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: active ? GOLD : "#FFFFFF" }}
              animate={
                active
                  ? { scale: [0.7, 1.25, 0.7], opacity: [0.5, 1, 0.5] }
                  : { scale: 0.8, opacity: 0.6 }
              }
              transition={
                active
                  ? {
                      duration: 1.4,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: i * 0.18,
                    }
                  : { duration: 0.3 }
              }
            />
          ))}
        </span>
      ) : (
        <span
          className="block text-[26px] font-extrabold leading-[1.2] tracking-[-0.03em] sm:text-[34px] lg:text-[28px]"
          style={{
            color: active ? "#FFF0D4" : "#FFFFFF",
            textShadow: active
              ? `0 0 28px ${accent}70, 0 0 56px ${accent}38`
              : "none",
            transition: "text-shadow 500ms ease",
          }}
        >
          {line.text}
        </span>
      )}
    </button>
  );
});

/* ------------------------------------------------------------------ */
/* Lyrics                                                              */
/* ------------------------------------------------------------------ */
const Lyrics = ({ title, artist, lyrics: propLyrics, palette = [] }) => {
  const {
    currentTime = 0,
    duration = 0,
    seek,
  } = useContext(PlayerFunctionsContext);

  const prefersReduced = useReducedMotion();

  const containerRef = useRef(null);
  const activeLineRef = useRef(null);
  const rafRef = useRef(0);
  const prevModeRef = useRef(null);

  // null = automatic (synced if available, otherwise plain)
  const [userMode, setUserMode] = useState(null);
  // true = scroll follows the song. Manual scrolling pauses it.
  const [autoFollow, setAutoFollow] = useState(true);
  // where the active line is when the user has scrolled away
  const [offscreen, setOffscreen] = useState(null); // "above" | "below" | null
  const [containerH, setContainerH] = useState(0);

  /* ---------------- data ---------------- */
  // Lyrics that came with the song are shown instantly.
  const validPropLyrics = useMemo(
    () => (isDummyLyrics(propLyrics) ? null : propLyrics),
    [propLyrics],
  );

  // Synced lyrics are fetched in the background.
  const {
    data: lyricsData,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["lyrics", title, artist],
    queryFn: async () => {
      const response = await fetch(
        `${API_URL}/api/v1/detail/lyrics?title=${encodeURIComponent(
          title,
        )}&artist=${encodeURIComponent(artist)}`,
      );
      const result = await response.json();

      if (
        !result ||
        !result?.data ||
        (!result?.data?.lines && !result?.data?.plainLyrics)
      ) {
        throw new Error("Lyrics unavailable for this track.");
      }

      return result.data;
    },
    enabled: Boolean(title && artist),
    staleTime: 10 * 60 * 60 * 1000,
    // "No lyrics" is a final answer: don't retry it, fall back right away.
    retry: (count, err) =>
      !/unavailable/i.test(err?.message || "") && count < 1,
  });

  const lines = useMemo(() => {
    const raw = Array.isArray(lyricsData?.lines) ? lyricsData.lines : [];

    return raw
      .map((l) => ({ time: Number(l?.time), text: String(l?.text ?? "") }))
      .filter((l) => Number.isFinite(l.time))
      .sort((a, b) => a.time - b.time);
  }, [lyricsData]);

  const hasSynced = Boolean(lyricsData?.synced && lines.length > 0);

  // Plain text: props -> API plain lyrics -> built from synced lines.
  const plainText = useMemo(() => {
    if (validPropLyrics) return validPropLyrics;
    if (!isDummyLyrics(lyricsData?.plainLyrics)) return lyricsData.plainLyrics;

    if (lines.length) {
      const joined = lines
        .map((l) => l.text)
        .join("\n")
        .trim();
      return joined || null;
    }

    return null;
  }, [validPropLyrics, lyricsData, lines]);

  const stanzas = useMemo(
    () =>
      plainText
        ? plainText
            .split(/\n\s*\n/)
            .map((s) => s.trim())
            .filter(Boolean)
        : [],
    [plainText],
  );

  // Derived (no effect, no race): the user's pick wins if it is possible.
  const mode =
    userMode === "plain" && plainText
      ? "plain"
      : userMode === "sync" && hasSynced
        ? "sync"
        : hasSynced
          ? "sync"
          : plainText
            ? "plain"
            : "none";

  const activeIndex = useMemo(
    () =>
      mode === "sync"
        ? findActiveIndex(lines, currentTime + EARLY_OFFSET_SECONDS)
        : -1,
    [mode, lines, currentTime],
  );

  /* ---------------- colours ---------------- */
  const { ambient1, ambient2, accent } = useMemo(() => {
    if (!Array.isArray(palette) || palette.length === 0) {
      return { ambient1: GOLD, ambient2: GOLD, accent: GOLD };
    }

    const first = palette[0] || [222, 195, 95];
    const mid = palette[2] || first;
    const last = palette[palette.length - 1] || first;

    return {
      ambient1: boost(first),
      ambient2: boost(mid),
      accent: boost(last),
    };
  }, [palette]);

  /* ---------------- effects ---------------- */
  // Load the font once (shared id across the app).
  useEffect(() => {
    const id = "pl-font-plus-jakarta";
    if (document.getElementById(id)) return;

    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = FONT_HREF;
    document.head.appendChild(link);
  }, []);

  // New song: back to automatic mode, following, scrolled to top.
  useEffect(() => {
    setUserMode(null);
    setAutoFollow(true);
    setOffscreen(null);
    prevModeRef.current = null;
    containerRef.current?.scrollTo({ top: 0 });
  }, [title, artist]);

  // Track the viewport height for the top / bottom spacers.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    setContainerH(el.clientHeight);

    if (typeof ResizeObserver === "undefined") return undefined;

    const ro = new ResizeObserver(() => setContainerH(el.clientHeight));
    ro.observe(el);

    return () => ro.disconnect();
  }, []);

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  /* ---------------- scrolling ---------------- */
  const scrollToActive = useCallback(
    (behavior = "smooth") => {
      const container = containerRef.current;
      const el = activeLineRef.current;
      if (!container) return;

      // Before the first line: rest at the top.
      if (!el) {
        container.scrollTo({
          top: 0,
          behavior: prefersReduced ? "auto" : behavior,
        });
        return;
      }

      const cRect = container.getBoundingClientRect();
      const eRect = el.getBoundingClientRect();
      const delta =
        eRect.top + eRect.height / 2 - (cRect.top + cRect.height * FOCUS_Y);

      container.scrollTo({
        top: Math.max(0, container.scrollTop + delta),
        behavior: prefersReduced ? "auto" : behavior,
      });
    },
    [prefersReduced],
  );

  // Follow the song: on every line change (and when follow is resumed).
  useEffect(() => {
    if (mode !== "sync" || !autoFollow) {
      prevModeRef.current = mode;
      return;
    }

    const entering = prevModeRef.current !== "sync";
    prevModeRef.current = mode;

    scrollToActive(entering ? "auto" : "smooth");
  }, [activeIndex, mode, autoFollow, scrollToActive]);

  // Plain view always starts from the top.
  useEffect(() => {
    if (mode === "plain") containerRef.current?.scrollTo({ top: 0 });
  }, [mode]);

  // Where is the active line relative to the viewport?
  const updateOffscreen = useCallback(() => {
    const container = containerRef.current;
    const el = activeLineRef.current;

    if (mode !== "sync" || autoFollow || !container || !el) {
      setOffscreen(null);
      return;
    }

    const cRect = container.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    const margin = 24;

    if (eRect.bottom < cRect.top + margin) setOffscreen("above");
    else if (eRect.top > cRect.bottom - margin) setOffscreen("below");
    else setOffscreen(null);
  }, [mode, autoFollow]);

  useEffect(() => {
    updateOffscreen();
  }, [updateOffscreen, activeIndex]);

  const handleScroll = useCallback(() => {
    if (autoFollow) return;
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(updateOffscreen);
  }, [autoFollow, updateOffscreen]);

  // Real user intent (wheel / touch / keys) pauses follow.
  // Programmatic smooth scrolls never trigger these, so no timing hacks.
  const pauseFollow = useCallback(() => {
    if (mode === "sync") setAutoFollow(false);
  }, [mode]);

  const handleKeyDown = useCallback(
    (e) => {
      if (SCROLL_KEYS.has(e.key)) pauseFollow();
    },
    [pauseFollow],
  );

  const handleGetOnSync = useCallback(() => {
    setAutoFollow(true); // the follow effect scrolls to the live line
  }, []);

  const handleSeekLine = useCallback(
    (time) => {
      if (seek) seek(time);
      setAutoFollow(true);
    },
    [seek],
  );

  /* ---------------- render ---------------- */
  if (!title && !plainText && !hasSynced && !isLoading) return null;

  const progressPct = duration
    ? Math.min((currentTime / duration) * 100, 100)
    : 0;
  const fetchingSynced = isLoading && !hasSynced;
  const noLyricsFound = isError && /unavailable/i.test(error?.message || "");

  const topSpacer = mode === "sync" ? containerH * FOCUS_Y : 20;
  const bottomSpacer = mode === "sync" ? containerH * (1 - FOCUS_Y) : 72;

  const showSyncButton = mode === "sync" && !autoFollow && offscreen !== null;

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="relative flex h-full w-full flex-col overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#0B0A07]/80 text-white shadow-2xl backdrop-blur-3xl"
        style={FONT_STYLE}
      >
        {/* Ambient glows (drift slowly) */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full opacity-30 blur-[120px] transition-colors duration-1000"
          style={{ backgroundColor: ambient1 }}
          animate={{ x: [0, 40, 0], y: [0, 24, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full opacity-20 blur-[110px] transition-colors duration-1000"
          style={{ backgroundColor: ambient2 }}
          animate={{ x: [0, -36, 0], y: [0, -22, 0] }}
          transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 z-0 h-px bg-gradient-to-r from-transparent via-[#DEC35F]/60 to-transparent"
        />

        {/* ---------------- Header ---------------- */}
        <header className="relative z-10 shrink-0 border-b border-white/[0.06] bg-black/25 backdrop-blur-md">
          <div className="flex items-center justify-between gap-3 p-4 sm:p-5">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 shadow-lg"
                style={{
                  backgroundColor: "rgba(222,195,95,0.12)",
                  color: GOLD,
                }}
              >
                {fetchingSynced && !plainText ? (
                  <Disc3 className="h-[18px] w-[18px] animate-spin" />
                ) : mode === "sync" ? (
                  <Music className="h-[18px] w-[18px] animate-pulse" />
                ) : (
                  <AlignLeft className="h-[18px] w-[18px]" />
                )}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <h4 className="truncate text-[11px] font-extrabold uppercase tracking-[0.26em] text-white/90">
                    {mode === "sync" ? "Live lyrics" : "Lyrics"}
                  </h4>

                  <AnimatePresence mode="wait" initial={false}>
                    {mode === "sync" ? (
                      <motion.span
                        key="synced"
                        initial={{ opacity: 0, scale: 0.85 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.85 }}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.16em]"
                        style={{
                          color: GOLD,
                          borderColor: "rgba(222,195,95,0.35)",
                          backgroundColor: "rgba(222,195,95,0.08)",
                        }}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: GOLD }}
                        />
                        Synced
                      </motion.span>
                    ) : fetchingSynced && plainText ? (
                      <motion.span
                        key="finding"
                        initial={{ opacity: 0, scale: 0.85 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.85 }}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-white/50"
                      >
                        <Disc3 className="h-2.5 w-2.5 animate-spin" />
                        Finding synced
                      </motion.span>
                    ) : null}
                  </AnimatePresence>
                </div>

                <p className="mt-0.5 truncate text-xs font-medium text-white/45">
                  {title}
                  {artist ? ` • ${artist}` : ""}
                </p>
              </div>
            </div>

            {/* Mode toggle with a sliding gold pill */}
            <div
              role="tablist"
              aria-label="Lyrics view"
              className="relative flex shrink-0 items-center rounded-full border border-white/10 bg-black/30 p-1"
            >
              {[
                {
                  key: "sync",
                  label: "Sync",
                  icon: Target,
                  disabled: !hasSynced,
                  hint: "Synced lyrics unavailable",
                },
                {
                  key: "plain",
                  label: "Text",
                  icon: Type,
                  disabled: !plainText,
                  hint: "Text lyrics unavailable",
                },
              ].map(({ key, label, icon: Icon, disabled, hint }) => {
                const selected = mode === key;

                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    disabled={disabled}
                    title={disabled ? hint : label}
                    onClick={() => setUserMode(key)}
                    className={`relative z-10 inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-30 ${FOCUS_RING} ${
                      selected
                        ? "text-[#17120B]"
                        : "text-white/55 hover:text-white"
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="lyrics-mode-pill"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 34,
                        }}
                        className="absolute inset-0 -z-10 rounded-full"
                        style={{ backgroundColor: GOLD }}
                      />
                    )}
                    <Icon className="h-3 w-3" />
                    <span className="hidden sm:inline">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* song progress hairline */}
          <div className="h-[2px] w-full bg-white/[0.05]">
            <div
              className="h-full origin-left"
              style={{
                width: "100%",
                transform: `scaleX(${progressPct / 100})`,
                background: `linear-gradient(90deg, rgba(222,195,95,0.4), ${GOLD})`,
                transition: "transform 300ms linear",
              }}
            />
          </div>
        </header>

        {/* ---------------- Viewport ---------------- */}
        <div className="relative min-h-0 flex-1">
          {/* Get on sync */}
          <div className="pointer-events-none absolute inset-x-0 bottom-5 z-30 flex justify-center">
            <AnimatePresence>
              {showSyncButton && (
                <motion.button
                  type="button"
                  onClick={handleGetOnSync}
                  initial={{ opacity: 0, y: 18, scale: 0.92 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 18, scale: 0.92 }}
                  transition={{ type: "spring", stiffness: 380, damping: 28 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className={`pointer-events-auto inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-3 text-xs font-extrabold uppercase tracking-[0.14em] text-[#17120B] ${FOCUS_RING}`}
                  style={{
                    backgroundColor: GOLD,
                    boxShadow: `0 0 0 1px rgba(255,255,255,0.18) inset, 0 10px 30px rgba(0,0,0,0.5), 0 0 26px ${GOLD}66`,
                  }}
                >
                  {offscreen === "above" ? (
                    <ArrowUp className="h-4 w-4" />
                  ) : (
                    <ArrowDown className="h-4 w-4" />
                  )}
                  Get on sync
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          <div
            ref={containerRef}
            tabIndex={0}
            role="region"
            aria-label="Song lyrics"
            onScroll={handleScroll}
            onWheel={pauseFollow}
            onTouchMove={pauseFollow}
            onKeyDown={handleKeyDown}
            className="relative h-full w-full overflow-y-auto overflow-x-hidden px-6 outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:px-9"
            style={{ maskImage: FADE_MASK, WebkitMaskImage: FADE_MASK }}
          >
            {mode === "sync" && (
              <motion.div
                key="sync"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, ease: EASE }}
              >
                <div style={{ height: topSpacer }} />

                <div className="flex flex-col">
                  {lines.map((line, index) => {
                    const state =
                      index === activeIndex
                        ? "active"
                        : index < activeIndex
                          ? "past"
                          : "future";

                    const distance =
                      activeIndex < 0
                        ? Math.min(index + 1, 6)
                        : Math.min(Math.abs(index - activeIndex), 6);

                    return (
                      <LyricLine
                        key={`${index}-${line.time}`}
                        line={line}
                        state={state}
                        distance={distance}
                        focus={autoFollow}
                        accent={accent}
                        lineRef={state === "active" ? activeLineRef : null}
                        onSeek={handleSeekLine}
                      />
                    );
                  })}
                </div>

                <div style={{ height: bottomSpacer }} />
              </motion.div>
            )}

            {mode === "plain" && (
              <motion.div
                key="plain"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.4, ease: EASE }}
              >
                <div style={{ height: topSpacer }} />

                <div className="mx-auto max-w-2xl">
                  {stanzas.map((stanza, i) => (
                    <motion.p
                      key={i}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.55,
                        delay: Math.min(i * 0.06, 0.5),
                        ease: EASE,
                      }}
                      className="mb-8 whitespace-pre-line text-[19px] font-semibold leading-[1.7] tracking-[-0.01em] text-[#F5EEDD]/80 selection:bg-[#DEC35F]/30 sm:text-[22px]"
                    >
                      {stanza}
                    </motion.p>
                  ))}

                  <div
                    aria-hidden="true"
                    className="mt-2 flex items-center justify-center gap-3 text-[#DEC35F]/60"
                  >
                    <span className="h-px w-10 bg-gradient-to-r from-transparent to-[#DEC35F]/50" />
                    <span className="text-xs">◆</span>
                    <span className="h-px w-10 bg-gradient-to-l from-transparent to-[#DEC35F]/50" />
                  </div>
                </div>

                <div style={{ height: bottomSpacer }} />
              </motion.div>
            )}

            {mode === "none" && isLoading && (
              <div className="flex h-full min-h-[260px] flex-col justify-center gap-6">
                <div className="space-y-5">
                  {[72, 92, 58, 84, 66, 88].map((w, i) => (
                    <motion.div
                      key={i}
                      className="h-7 rounded-lg bg-white/[0.07] sm:h-9"
                      style={{ width: `${w}%` }}
                      animate={{ opacity: [0.35, 0.8, 0.35] }}
                      transition={{
                        duration: 1.6,
                        repeat: Infinity,
                        ease: "easeInOut",
                        delay: i * 0.12,
                      }}
                    />
                  ))}
                </div>

                <p
                  className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.24em]"
                  style={{ color: GOLD }}
                >
                  <Disc3 className="h-3.5 w-3.5 animate-spin" />
                  Finding lyrics
                </p>
              </div>
            )}

            {mode === "none" && !isLoading && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: EASE }}
                className="flex h-full min-h-[300px] flex-col items-center justify-center pb-10 text-center"
              >
                <div className="relative mb-8 flex h-28 w-28 items-center justify-center">
                  <motion.span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full border border-dashed border-[#DEC35F]/30"
                    animate={{ rotate: 360 }}
                    transition={{
                      duration: 40,
                      repeat: Infinity,
                      ease: "linear",
                    }}
                  />
                  <span
                    aria-hidden="true"
                    className="absolute inset-3 rounded-full border border-white/10"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full opacity-25 blur-xl"
                    style={{ backgroundColor: GOLD }}
                  />
                  <Music2
                    className="relative h-10 w-10"
                    style={{ color: GOLD }}
                    strokeWidth={1.2}
                  />
                </div>

                <h3 className="text-xl font-extrabold tracking-[-0.02em] text-[#FFF8EB]">
                  {noLyricsFound || !isError
                    ? "Just the melody"
                    : "Couldn't load lyrics"}
                </h3>

                <p className="mt-3 max-w-[290px] text-[13px] font-medium leading-relaxed text-white/45">
                  {noLyricsFound || !isError
                    ? "No lyrics found for this track. Let the music do the talking."
                    : "We couldn't reach the lyrics service right now."}
                </p>

                {isError && !noLyricsFound && (
                  <motion.button
                    type="button"
                    onClick={() => refetch()}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className={`mt-6 inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#DEC35F]/30 bg-[#DEC35F]/[0.08] px-5 py-2.5 text-xs font-bold text-[#EBD590] transition-colors hover:bg-[#DEC35F]/[0.16] ${FOCUS_RING}`}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Try again
                  </motion.button>
                )}
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </MotionConfig>
  );
};

export default Lyrics;
