import { useQuery } from "@tanstack/react-query";
import React, {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useSearchParams } from "react-router-dom";
import {
  AnimatePresence,
  motion,
  MotionConfig,
  useAnimationControls,
  useReducedMotion,
} from "framer-motion";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Brain,
  Car,
  Clock,
  Disc3,
  Dumbbell,
  Flame,
  Heart,
  History,
  ListMusic,
  LoaderCircle,
  Moon,
  Music2,
  PartyPopper,
  Search as SearchIcon,
  Sparkles,
  Users,
  Waves,
  X,
} from "lucide-react";
import SongSearchCard from "./SongSearchCard";
import SearchSong from "./SearchSong";
import SearchArtists from "./SearchArtists";
import SearchAlbum from "./SearchAlbum";
import SearchPlayLists from "./SearchPlayLists";
import SearchFeaturedPlayLists from "./SearchFeaturedPlayLists";
import API_URL from "../../../config/api";
import { SongActionContext } from "@/contexts/songActionContext";

/* ------------------------------------------------------------------ */
/* Design tokens                                                       */
/*   Ink     #0a0908  page                                             */
/*   Smoke   #100E0A  raised surfaces                                  */
/*   Gold    #DEC35F  the one accent                                   */
/*   Ivory   #FFF8EB  display text                                     */
/* Type: Instrument Serif for the voice of the page, Plus Jakarta Sans */
/* for everything you read or click.                                   */
/* ------------------------------------------------------------------ */
const GOLD = "#DEC35F";
const IVORY = "#FFF8EB";
const INK = "#0a0908";
const EASE = [0.22, 1, 0.36, 1];

const SANS = {
  fontFamily:
    "'Plus Jakarta Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
};

const SERIF = {
  fontFamily:
    "'Instrument Serif', 'Cormorant Garamond', Georgia, 'Times New Roman', serif",
  fontWeight: 400,
  letterSpacing: "-0.015em",
  fontSynthesis: "none",
};

const FONTS = [
  {
    id: "pl-font-plus-jakarta",
    href: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap",
  },
  {
    id: "sr-font-instrument-serif",
    href: "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap",
  },
];

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DEC35F]/70";

const types = [
  { name: "Songs", value: "songs", icon: Music2 },
  { name: "Artists", value: "artists", icon: Users },
  { name: "Albums", value: "albums", icon: Disc3 },
  { name: "Playlists", value: "playlists", icon: ListMusic },
  { name: "Featured Playlists", value: "featuredPlaylists", icon: Sparkles },
];

// Quick searches shown before the first search.
const TRENDING = [
  "Arijit Singh",
  "Lofi beats",
  "Punjabi hits",
  "90s Bollywood",
  "Taylor Swift",
  "Workout mix",
  "Sufi nights",
  "Indie India",
];

// Small facts under the hero.
const HERO_META = [
  { icon: Music2, text: "Songs, artists, albums and playlists" },
  { icon: Sparkles, text: "Live suggestions as you type" },
  { icon: Clock, text: "Recent searches kept on this device" },
];

// Mood searches use the chosen language (Hindi by default).
const LANGUAGES = ["Hindi", "Punjabi", "Tamil", "English"];

const MOOD_QUERY = {
  "Chill vibes": "chill songs",
  "Workout energy": "workout songs",
  "Romantic hits": "romantic songs",
  "Road trip": "road trip songs",
  "Late night lo-fi": "lofi songs",
  "Party anthems": "party songs",
  "Focus mode": "instrumental focus music",
  "Throwback classics": "old classic songs",
};

// Bento layout: 2 columns on mobile, 4 on desktop. The spans tile the grid
// exactly (no holes) at both sizes.
const MOODS = [
  {
    label: "Chill vibes",
    note: "Slow, warm and unhurried",
    icon: Waves,
    tone: "222,195,95",
    span: "col-span-2 lg:row-span-2",
    big: true,
  },
  {
    label: "Workout energy",
    note: "High tempo for the last rep",
    icon: Dumbbell,
    tone: "214,150,70",
    span: "",
  },
  {
    label: "Romantic hits",
    note: "Songs for two",
    icon: Heart,
    tone: "205,125,105",
    span: "",
  },
  {
    label: "Road trip",
    note: "Windows down, volume up",
    icon: Car,
    tone: "190,170,110",
    span: "col-span-2",
  },
  {
    label: "Late night lo-fi",
    note: "Soft beats after midnight",
    icon: Moon,
    tone: "180,150,120",
    span: "",
  },
  {
    label: "Party anthems",
    note: "Everyone knows the words",
    icon: PartyPopper,
    tone: "230,180,110",
    span: "",
  },
  {
    label: "Focus mode",
    note: "Calm sounds, no lyrics",
    icon: Brain,
    tone: "165,150,90",
    span: "col-span-2",
  },
  {
    label: "Throwback classics",
    note: "The ones you grew up on",
    icon: History,
    tone: "222,195,95",
    span: "col-span-2 lg:col-span-4",
    big: true,
  },
];

// In results mode the page is exactly one screen tall and the results area
// takes whatever is left (flex), so there is no fixed height to tune.

const RECENTS_KEY = "music-app:recent-searches";
const MAX_RECENTS = 8;

const readRecents = () => {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(RECENTS_KEY) || "[]");
    return Array.isArray(parsed)
      ? parsed.filter((s) => typeof s === "string").slice(0, MAX_RECENTS)
      : [];
  } catch {
    return [];
  }
};

const writeRecents = (list) => {
  try {
    window.localStorage.setItem(RECENTS_KEY, JSON.stringify(list));
  } catch {
    /* storage can be blocked, the page works without it */
  }
};

const PAGE_CSS = `
  .sr-no-scrollbar { scrollbar-width: none; }
  .sr-no-scrollbar::-webkit-scrollbar { display: none; }
  .sr-input::placeholder { color: rgba(255, 248, 235, 0.3); }
`;

/* ------------------------------------------------------------------ */
/* Motion variants                                                     */
/* ------------------------------------------------------------------ */
const heroContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};

const heroItem = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};

const gridContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.15 } },
};

const gridItem = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } },
};

/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */
const Kbd = ({ children }) => (
  <kbd className="inline-flex min-w-[1.5rem] items-center justify-center rounded-md border border-white/10 bg-white/[0.06] px-1.5 py-0.5 text-[11px] font-semibold text-white/60">
    {children}
  </kbd>
);

/* Five gold bars: they rest, and spike every time you type. */
const EqBars = ({ controls }) => (
  <motion.span
    aria-hidden="true"
    initial="rest"
    animate={controls}
    className="flex h-5 items-end gap-[3px]"
  >
    {[0, 1, 2, 3, 4].map((i) => (
      <motion.span
        key={i}
        className="w-[3px] origin-bottom rounded-full"
        style={{ height: "100%", backgroundColor: GOLD }}
        variants={{
          rest: { scaleY: 0.28 },
          kick: {
            scaleY: [0.28, 0.55 + ((i * 3) % 5) * 0.11, 0.28],
            transition: { duration: 0.5, delay: i * 0.035, ease: EASE },
          },
        }}
      />
    ))}
  </motion.span>
);

/* Pill tabs with one sliding gold highlight. */
const TypeTabs = ({ value, onChange, className = "" }) => (
  <div
    role="tablist"
    aria-label="Search type"
    className={`sr-no-scrollbar flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-white/10 bg-white/[0.03] p-1 ${className}`}
  >
    {types.map((ty) => {
      const active = value === ty.value;
      const TabIcon = ty.icon;

      return (
        <button
          key={ty.value}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => onChange(ty.value)}
          className={`relative shrink-0 cursor-pointer rounded-full px-3.5 py-2 max-sm:px-3 max-sm:py-1.5 max-sm:text-xs text-[13px] font-bold transition-colors duration-200 sm:px-5 sm:text-sm ${FOCUS_RING} ${
            active ? "text-[#17120B]" : "text-white/55 hover:text-white"
          }`}
        >
          {active && (
            <motion.span
              layoutId="search-type-pill"
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
              className="absolute inset-0 rounded-full"
              style={{ backgroundColor: GOLD }}
            />
          )}
          <span className="relative inline-flex items-center gap-1.5">
            {TabIcon && <TabIcon size={14} className="hidden sm:block" />}
            {ty.name}
          </span>
        </button>
      );
    })}
  </div>
);

/* One bento tile in "Start from a feeling" */
const MoodTile = ({ mood, index, onPick }) => {
  const Icon = mood.icon;

  return (
    <motion.button
      type="button"
      variants={gridItem}
      whileHover={{ y: -5 }}
      whileTap={{ scale: 0.98 }}
      onClick={() => onPick(mood.label)}
      className={`group relative overflow-hidden rounded-3xl border border-white/10 bg-[#100E0A] p-4 text-left transition-colors duration-200 hover:border-[#DEC35F]/40 sm:p-6 ${mood.span} ${FOCUS_RING}`}
    >
      {/* warm glow in the tile's own tone */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-80 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(120% 120% at 100% 100%, rgba(${mood.tone},0.26), transparent 60%)`,
        }}
      />

      {/* big ghost icon */}
      <Icon
        aria-hidden="true"
        strokeWidth={1}
        className={`pointer-events-none absolute -bottom-4 -right-4 text-white opacity-[0.07] transition duration-500 group-hover:-rotate-6 group-hover:scale-110 group-hover:opacity-[0.16] ${
          mood.big ? "h-44 w-44" : "h-28 w-28"
        }`}
      />

      <span className="relative flex h-full flex-col justify-between">
        <span className="flex items-start justify-between">
          <span className="text-[11px] font-extrabold tabular-nums tracking-[0.2em] text-white/35">
            {String(index + 1).padStart(2, "0")}
          </span>

          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-black/30 text-white/50 transition-colors duration-200 group-hover:border-transparent group-hover:bg-[#DEC35F] group-hover:text-[#17120B]">
            <ArrowUpRight
              size={17}
              className="transition-transform duration-200 group-hover:-translate-y-px group-hover:translate-x-px"
            />
          </span>
        </span>

        <span className="block">
          <span
            className={`block leading-[1.02] ${
              mood.big
                ? "text-[34px] sm:text-[56px]"
                : "text-[23px] sm:text-[32px]"
            }`}
            style={{ ...SERIF, color: IVORY }}
          >
            {mood.label}
          </span>
          <span className="mt-1.5 block text-[13px] text-white/45 sm:text-sm">
            {mood.note}
          </span>
        </span>
      </span>
    </motion.button>
  );
};

/* ------------------------------------------------------------------ */
/* Footer                                                              */
/* ------------------------------------------------------------------ */
const FOOTER_BROWSE = types.slice(0, 4);
const FOOTER_MOODS = MOODS.slice(0, 4);
const FOOTER_KEYS = [
  { keys: ["/"], label: "Jump to search" },
  { keys: ["Ctrl", "K"], label: "Jump to search from anywhere" },
  { keys: ["↑", "↓"], label: "Move through suggestions" },
  { keys: ["Enter"], label: "Search" },
  { keys: ["Esc"], label: "Close suggestions" },
];

const FooterLink = ({ onClick, children }) => (
  <li>
    <button
      type="button"
      onClick={onClick}
      className={`cursor-pointer rounded-sm py-1.5 text-left text-sm font-medium leading-5 text-white/60 transition-colors duration-150 hover:text-[#DEC35F] sm:text-[15px] ${FOCUS_RING}`}
    >
      {children}
    </button>
  </li>
);

const FooterColumn = ({ title, children, className = "" }) => (
  <nav aria-label={title} className={`min-w-0 ${className}`}>
    <h3
      className="mb-3 text-[11px] font-extrabold uppercase tracking-[0.22em]"
      style={{ color: GOLD }}
    >
      {title}
    </h3>
    <ul className="flex flex-col items-start gap-0.5">{children}</ul>
  </nav>
);

const SearchFooter = ({ onType, onMood, onSearch, onTop }) => (
  <footer className="relative mt-20 border-t border-white/10 sm:mt-28">
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#DEC35F]/70 to-transparent"
    />
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-72"
      style={{
        backgroundImage:
          "radial-gradient(ellipse 60% 100% at 50% 100%, rgba(222,195,95,0.13), transparent 70%)",
      }}
    />

    <div className="relative mx-auto max-w-5xl px-1 pb-8 pt-10 sm:pt-16">
      {/* brand band */}
      <div className="flex flex-col items-center gap-5 rounded-3xl border border-white/10 bg-white/[0.025] px-5 py-7 text-center md:flex-row md:justify-between md:px-8 md:text-left">
        <div className="min-w-0">
          <p className="text-[38px] leading-none" style={{ ...SERIF, color: IVORY }}>
            Aradio
          </p>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-white/55">
            Every song, artist and album in one search.
          </p>
        </div>
        <button
          type="button"
          onClick={onTop}
          className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full px-5 py-3 text-sm font-bold text-[#17120B] shadow-[0_10px_30px_-8px_rgba(222,195,95,0.55)] transition hover:brightness-110 active:scale-95 ${FOCUS_RING}`}
          style={{ backgroundColor: GOLD }}
        >
          <SearchIcon size={15} />
          Start a new search
        </button>
      </div>

      {/* link columns: 2 on phone, 3 on tablet, 4 on laptop */}
      <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-9 px-2 sm:grid-cols-3 lg:grid-cols-[1fr_1fr_1fr_1.4fr]">
        <FooterColumn title="Browse">
          {types.map((t) => (
            <FooterLink key={t.value} onClick={() => onType(t.value)}>
              {t.name}
            </FooterLink>
          ))}
        </FooterColumn>

        <FooterColumn title="Moods">
          {FOOTER_MOODS.map((m) => (
            <FooterLink key={m.label} onClick={() => onMood(m.label)}>
              {m.label}
            </FooterLink>
          ))}
        </FooterColumn>

        <FooterColumn
          title="Popular"
          className="col-span-2 sm:col-span-1 [&>ul]:grid [&>ul]:grid-cols-2 [&>ul]:gap-x-5 sm:[&>ul]:grid-cols-1"
        >
          {TRENDING.slice(0, 6).map((item) => (
            <FooterLink key={item} onClick={() => onSearch(item)}>
              {item}
            </FooterLink>
          ))}
        </FooterColumn>

        {/* keyboard shortcuts only where there is usually a keyboard */}
        <div className="hidden lg:block">
          <h3
            className="mb-3 text-[11px] font-extrabold uppercase tracking-[0.22em]"
            style={{ color: GOLD }}
          >
            Shortcuts
          </h3>
          <ul className="flex flex-col gap-2.5">
            {FOOTER_KEYS.map((k) => (
              <li key={k.label} className="flex items-center gap-3 text-sm text-white/55">
                <span className="flex gap-1">
                  {k.keys.map((key) => (
                    <Kbd key={key}>{key}</Kbd>
                  ))}
                </span>
                {k.label}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none mt-10 select-none overflow-hidden text-center leading-[0.8]"
        style={{
          ...SERIF,
          fontSize: "clamp(96px, 26vw, 260px)",
          color: "transparent",
          WebkitTextStroke: "1px rgba(222,195,95,0.28)",
          WebkitMaskImage: "linear-gradient(to bottom, #000 25%, transparent 95%)",
          maskImage: "linear-gradient(to bottom, #000 25%, transparent 95%)",
        }}
      >
        Aradio
      </div>

      <div className="flex flex-col items-center justify-between gap-3 border-t border-white/[0.08] pt-5 text-center text-xs text-white/40 sm:flex-row sm:text-sm">
        <p>© {new Date().getFullYear()} Aradio. Made for people who love music.</p>
        <button
          type="button"
          onClick={onTop}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 transition-colors hover:text-[#DEC35F] ${FOCUS_RING}`}
        >
          Back to top
          <ArrowUp size={14} />
        </button>
      </div>
    </div>
  </footer>
);

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
const Search = () => {
  const { loadSong, setSongData, radioRef } = useContext(SongActionContext);

  // Same steps as tapping a song in the results list.
  const playSuggestion = (song) => {
    radioRef.current = 0;
    loadSong(song.id);
    setSongData(song);
  };
  const [searchParams, setSearchParams] = useSearchParams();
  const reduceMotion = useReducedMotion();
  const eqControls = useAnimationControls();

  const queryFromURL = searchParams.get("q") || "";
  const rawType = searchParams.get("type") || "songs";
  const typeFromURL = types.some((t) => t.value === rawType)
    ? rawType
    : "songs";

  const [search, setSearch] = useState(queryFromURL);
  const [correctedQuery, setCorrectedQuery] = useState(null);
  const [type, setType] = useState(typeFromURL);
  const [goForSearch, setGoForSearch] = useState(queryFromURL !== "");
  const [suggestionSearch, setSuggestionSearch] = useState(queryFromURL);
  const [query, setQuery] = useState(queryFromURL);
  const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const [recents, setRecents] = useState(readRecents);
  const [language, setLanguage] = useState(LANGUAGES[0]);

  const showSearchSuggestionsRef = useRef(null);
  const searchSuggestionIntervalId = useRef(null);
  const inputRef = useRef(null);
  const rootRef = useRef(null);
  const [shellH, setShellH] = useState(null);

  // The page fits the space the app gives it, not the whole window: the
  // player bar sits outside the scrolling area, so 100vh would be too tall
  // and push the bottom of the results out of sight.
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return undefined;

    let p = el.parentElement;
    while (p && p !== document.body && p !== document.documentElement) {
      const oy = window.getComputedStyle(p).overflowY;
      if (oy === "auto" || oy === "scroll") break;
      p = p.parentElement;
    }

    const target =
      p && p !== document.body && p !== document.documentElement ? p : null;

    const measure = () =>
      setShellH(target ? target.clientHeight : window.innerHeight);

    measure();

    const ro =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (ro && target) ro.observe(target);
    window.addEventListener("resize", measure);

    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  // Fonts: loaded once through <link> (shared with the other pages).
  useEffect(() => {
    FONTS.forEach(({ id, href }) => {
      if (document.getElementById(id)) return;

      const link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      link.href = href;
      document.head.appendChild(link);
    });
  }, []);

  // Keep recent searches in storage.
  useEffect(() => {
    writeRecents(recents);
  }, [recents]);

  // "/" or Ctrl/Cmd + K jumps into the search field.
  useEffect(() => {
    const onKey = (e) => {
      const isSlash =
        e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey;
      const isK = e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey);

      if (!isSlash && !isK) return;

      const el = e.target;
      const typing =
        el instanceof HTMLElement &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.isContentEditable);

      if (typing && !isK) return;

      e.preventDefault();
      inputRef.current?.focus();
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const {
    data: suggestedData,
    isLoading: suggestedLoading,
    isError: suggestedIsError,
    error: suggestedError,
  } = useQuery({
    queryKey: ["searchSuggestions", suggestionSearch],
    enabled: !!suggestionSearch.trim(),

    queryFn: async () => {
      const response = await fetch(
        `${API_URL}/api/v1/search/searchSuggestions?q=${encodeURIComponent(
          suggestionSearch,
        )}`,
      );

      if (!response.ok) {
        throw new Error("Failed to fetch search suggestions");
      }

      return response.json();
    },

    staleTime: 10 * 60 * 60 * 1000,
  });

  const suggestions = suggestedData?.data?.searchSuggestionsText ?? [];
  const songSuggestions = (
    suggestedData?.data?.searchSuggestionsSongs ?? []
  ).filter((song) => song.itemType !== "artist");

  const hasQuery = query.trim() !== "";
  const panelOpen =
    !goForSearch && showSearchSuggestions && search.trim() !== "";

  const rememberSearch = useCallback((value) => {
    const v = (value || "").trim();
    if (!v) return;

    setRecents((prev) =>
      [v, ...prev.filter((x) => x.toLowerCase() !== v.toLowerCase())].slice(
        0,
        MAX_RECENTS,
      ),
    );
  }, []);

  const removeRecent = (value) =>
    setRecents((prev) => prev.filter((x) => x !== value));

  const handleSearch = (value) => {
    setSearch(value);
    setActiveSuggestion(-1);

    // the bars answer every keystroke
    if (!reduceMotion) eqControls.start("kick");

    clearTimeout(searchSuggestionIntervalId.current);
    setShowSearchSuggestions(true);

    searchSuggestionIntervalId.current = setTimeout(() => {
      setSuggestionSearch(value);
    }, 300);
  };

  const handleSetQuery = (value) => {
    setSearch(value);
    setQuery(value);
    setSearchParams({ q: value, type });
    setGoForSearch(true);
    setShowSearchSuggestions(false);
    setActiveSuggestion(-1);
    rememberSearch(value);
  };

  const handleClear = () => {
    clearTimeout(searchSuggestionIntervalId.current);
    setSearch("");
    setSuggestionSearch("");
    setActiveSuggestion(-1);
    inputRef.current?.focus();
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        showSearchSuggestionsRef.current &&
        inputRef.current &&
        !showSearchSuggestionsRef.current.contains(event.target) &&
        !inputRef.current.contains(event.target)
      ) {
        setShowSearchSuggestions(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      clearTimeout(searchSuggestionIntervalId.current);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const urlQuery = searchParams.get("q") || "";
    const urlType = searchParams.get("type") || "songs";

    setSearch(urlQuery);
    setType(types.some((t) => t.value === urlType) ? urlType : "songs");
    setQuery(urlQuery);
  }, [searchParams]);

  const renderSuggestionText = (text) => {
    const typed = search.trim();

    if (!typed) return text;

    if (text.toLowerCase().startsWith(typed.toLowerCase())) {
      return (
        <>
          <span className="font-bold text-white">
            {text.slice(0, typed.length)}
          </span>
          <span className="text-white/60">{text.slice(typed.length)}</span>
        </>
      );
    }

    return text;
  };

  const searchHandler = useCallback(() => {
    if (!search.trim()) return;

    setSearchParams({ q: search, type });
    setQuery(search);
    setGoForSearch(true);
    setShowSearchSuggestions(false);
    rememberSearch(search);
  }, [search, type, setSearchParams, rememberSearch]);

  const handleKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setShowSearchSuggestions(true);
      setActiveSuggestion((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveSuggestion((i) => Math.max(i - 1, -1));
    } else if (e.key === "Enter") {
      if (panelOpen && suggestions[activeSuggestion]) {
        handleSetQuery(suggestions[activeSuggestion].text);
      } else {
        searchHandler();
      }
    } else if (e.key === "Escape") {
      setShowSearchSuggestions(false);
    }
  };

  // Searches from the lower part of the page: always songs, back to the top.
  const searchFromBelow = (value) => {
    handleSetQuery(value);
    setType("songs");
    setSearchParams({ q: value, type: "songs" });
    rootRef.current?.scrollIntoView({ block: "start" });
  };

  const pickMood = (label) =>
    searchFromBelow(`${language} ${MOOD_QUERY[label] || label}`);

  const goTop = () => {
    rootRef.current?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
    setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 350);
  };

  const footerType = (value) => {
    setType(value);
    goTop();
  };

  // In results the tab changes the URL; before a search it only picks the
  // type that the next search will use.
  const handleTypeChange = (value) => {
    if (hasQuery) setSearchParams({ q: query, type: value });
    else setType(value);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={rootRef}
        className={`relative w-full overflow-x-clip px-3 text-white antialiased selection:bg-[#DEC35F]/30 sm:px-8 ${
          hasQuery
            ? "flex flex-col pb-2 pt-3 sm:pb-4 sm:pt-5"
            : "pb-0 pt-8 sm:pt-14"
        }`}
        style={{
          ...SANS,
          backgroundColor: INK,
          ...(hasQuery
            ? { height: shellH ?? "100dvh" }
            : { minHeight: shellH ?? "100vh" }),
        }}
      >
        {/* Static backdrop: warm gold light from the top, nothing animated
            except the slow vinyl sheen. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[560px]"
          style={{
            backgroundImage:
              "radial-gradient(ellipse 70% 100% at 50% 0%, rgba(222,195,95,0.16), transparent 70%)",
          }}
        />

        {!hasQuery && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-48 -top-48 h-[620px] w-[620px] animate-spin rounded-full opacity-60 [animation-duration:140s] motion-reduce:animate-none"
            style={{
              backgroundImage: `
                conic-gradient(from 0deg, transparent 0 18%, rgba(222,195,95,0.12) 26%, transparent 34% 66%, rgba(222,195,95,0.09) 74%, transparent 82%),
                repeating-radial-gradient(circle at center, rgba(222,195,95,0.08) 0 1px, transparent 1px 8px)
              `,
              WebkitMaskImage:
                "radial-gradient(circle, #000 18%, transparent 68%)",
              maskImage: "radial-gradient(circle, #000 18%, transparent 68%)",
            }}
          />
        )}

        <div
          className={`relative mx-auto w-full ${
            hasQuery
              ? "flex min-h-0 max-w-6xl flex-1 flex-col"
              : "max-w-5xl"
          }`}
        >
          {/* ---------------- Hero (before a search) ---------------- */}
          {!hasQuery && (
            <motion.div
              variants={heroContainer}
              initial="hidden"
              animate="show"
              className="mb-9 text-center sm:mb-12"
            >
              <motion.p
                variants={heroItem}
                className="mb-5 inline-flex items-center gap-3 text-[11px] font-extrabold uppercase tracking-[0.3em]"
                style={{ color: GOLD }}
              >
                <span
                  className="h-px w-8"
                  style={{ backgroundColor: GOLD, opacity: 0.6 }}
                />
                Search
                <span
                  className="h-px w-8"
                  style={{ backgroundColor: GOLD, opacity: 0.6 }}
                />
              </motion.p>

              <motion.h1
                variants={heroItem}
                className="text-[52px] leading-[0.96] sm:text-[84px] lg:text-[104px]"
                style={{ ...SERIF, color: IVORY }}
              >
                Find your{" "}
                <em className="italic" style={{ color: GOLD }}>
                  sound
                </em>
              </motion.h1>

              <motion.p
                variants={heroItem}
                className="mx-auto mt-5 max-w-md text-[15px] leading-relaxed text-white/50 sm:text-base"
              >
                Songs, artists, albums and playlists, or just a feeling.
              </motion.p>

              <motion.ul
                variants={heroItem}
                className="mx-auto mt-6 flex max-w-2xl flex-wrap justify-center gap-2"
              >
                {HERO_META.map(({ icon: MetaIcon, text }) => (
                  <li
                    key={text}
                    className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-xs font-medium text-white/60"
                  >
                    <MetaIcon size={13} style={{ color: GOLD }} />
                    {text}
                  </li>
                ))}
              </motion.ul>
            </motion.div>
          )}

          {/* ---------------- The search bar ---------------- */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: hasQuery ? 0 : 0.3, ease: EASE }}
            className="group relative mx-auto w-full max-w-3xl shrink-0"
          >
            {/* gold hairline border that glows when focused */}
            <div
              className="rounded-[28px] p-px transition-shadow duration-300 group-focus-within:shadow-[0_0_0_5px_rgba(222,195,95,0.08),0_28px_80px_-28px_rgba(222,195,95,0.5)]"
              style={{
                background:
                  "linear-gradient(135deg, rgba(222,195,95,0.6) 0%, rgba(222,195,95,0.14) 38%, rgba(255,255,255,0.08) 62%, rgba(222,195,95,0.42) 100%)",
              }}
            >
              <div
                className={`flex items-center gap-3 rounded-[27px] bg-[#100E0A] pl-4 pr-2 sm:gap-4 sm:pl-7 sm:pr-3 ${
                  hasQuery ? "h-14 sm:h-16" : "h-16 sm:h-[76px]"
                }`}
              >
                <SearchIcon
                  size={22}
                  className="shrink-0 transition-colors duration-300"
                  style={{ color: GOLD }}
                />

                <input
                  ref={inputRef}
                  type="text"
                  role="combobox"
                  aria-label="Search music"
                  aria-expanded={panelOpen}
                  aria-controls="search-suggestions"
                  aria-autocomplete="list"
                  aria-activedescendant={
                    panelOpen && activeSuggestion >= 0
                      ? `sg-${activeSuggestion}`
                      : undefined
                  }
                  autoComplete="off"
                  spellCheck={false}
                  enterKeyHint="search"
                  placeholder="Search songs, artists, albums or a mood"
                  className="sr-input min-w-0 flex-1 bg-transparent text-[15px] font-medium outline-none sm:text-lg"
                  style={{ color: IVORY }}
                  value={search}
                  onChange={(e) => handleSearch(e.target.value)}
                  onFocus={() => {
                    setShowSearchSuggestions(true);
                    setGoForSearch(false);
                  }}
                  onKeyDown={handleKeyDown}
                />

                <span className="hidden sm:block">
                  <EqBars controls={eqControls} />
                </span>

                {search ? (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={handleClear}
                    className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/45 transition-colors hover:bg-white/10 hover:text-white ${FOCUS_RING}`}
                  >
                    <X size={18} />
                  </button>
                ) : (
                  <span className="hidden shrink-0 sm:block">
                    <Kbd>/</Kbd>
                  </span>
                )}

                <motion.button
                  type="button"
                  aria-label="Search"
                  onClick={searchHandler}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  transition={{ type: "spring", stiffness: 420, damping: 22 }}
                  className={`flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-sm font-extrabold text-[#17120B] shadow-[0_10px_30px_-8px_rgba(222,195,95,0.55)] hover:brightness-110 sm:px-6 ${
                    hasQuery ? "h-10 max-sm:h-9 sm:h-11" : "h-11 sm:h-[52px]"
                  } ${FOCUS_RING}`}
                  style={{
                    background:
                      "linear-gradient(135deg, #F3E3A0 0%, #DEC35F 48%, #B89A3A 100%)",
                  }}
                >
                  <span className="hidden sm:inline">Search</span>
                  {suggestedLoading && panelOpen ? (
                    <LoaderCircle size={19} className="animate-spin" />
                  ) : (
                    <ArrowRight size={19} />
                  )}
                </motion.button>
              </div>
            </div>

            {/* Suggestions */}
            <AnimatePresence>
              {panelOpen && (
                <motion.div
                  id="search-suggestions"
                  ref={showSearchSuggestionsRef}
                  initial={{ opacity: 0, y: -8, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.99 }}
                  transition={{ duration: 0.18, ease: EASE }}
                  className="absolute inset-x-0 top-full z-30 mt-3 max-h-[70vh] overflow-y-auto overscroll-contain rounded-[26px] border border-[#DEC35F]/15 bg-[#100E0A] p-2 text-left shadow-2xl shadow-black/80"
                >
                  {suggestedLoading && (
                    <div className="space-y-1.5 p-2">
                      {Array.from({ length: 3 }).map((_, i) => (
                        <div
                          key={i}
                          className="h-11 animate-pulse rounded-xl bg-white/[0.06]"
                        />
                      ))}
                    </div>
                  )}

                  {suggestedIsError && (
                    <p className="px-4 py-3 text-sm text-red-400">
                      Couldn’t load suggestions: {suggestedError?.message}
                    </p>
                  )}

                  {suggestions.length > 0 && (
                    <ul role="listbox">
                      {suggestions.map((item, i) => {
                        const active = i === activeSuggestion;

                        return (
                          <li
                            key={item.text}
                            id={`sg-${i}`}
                            role="option"
                            aria-selected={active}
                          >
                            <button
                              type="button"
                              onMouseEnter={() => setActiveSuggestion(i)}
                              onClick={() => handleSetQuery(item.text)}
                              className={`relative flex w-full cursor-pointer items-center gap-3 rounded-xl px-4 py-3 text-left text-[15px] transition-colors ${
                                active
                                  ? "bg-[#DEC35F]/10"
                                  : "hover:bg-white/[0.05]"
                              }`}
                            >
                              {active && (
                                <span
                                  aria-hidden="true"
                                  className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full"
                                  style={{ backgroundColor: GOLD }}
                                />
                              )}
                              <SearchIcon
                                size={16}
                                className="shrink-0"
                                style={{
                                  color: active
                                    ? GOLD
                                    : "rgba(255,255,255,0.3)",
                                }}
                              />
                              <span className="min-w-0 flex-1 truncate">
                                {renderSuggestionText(item.text)}
                              </span>
                              <ArrowUpRight
                                size={16}
                                className="shrink-0 transition-colors"
                                style={{
                                  color: active
                                    ? GOLD
                                    : "rgba(255,255,255,0.22)",
                                }}
                              />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {songSuggestions.length > 0 && (
                    <div className="mt-2 border-t border-white/[0.07] pt-3">
                      <p
                        className="px-4 pb-1 text-[24px] leading-none text-white/85"
                        style={SERIF}
                      >
                        Top songs
                      </p>

                      <div className="px-1">
                        {songSuggestions.map((song) => (
                          <SongSearchCard
                            key={song.id}
                            item={song}
                            handleClick={() => playSuggestion(song)}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {suggestedData &&
                    !suggestedLoading &&
                    suggestions.length === 0 &&
                    songSuggestions.length === 0 && (
                      <p className="px-4 py-4 text-sm text-white/50">
                        Nothing suggested for that yet. Press Enter to search
                        anyway.
                      </p>
                    )}

                  <div className="mt-2 hidden items-center gap-5 border-t border-white/[0.07] px-4 pb-1.5 pt-3 text-xs text-white/45 sm:flex">
                    <span className="inline-flex items-center gap-1.5">
                      <Kbd>↑</Kbd>
                      <Kbd>↓</Kbd>
                      to move
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Kbd>Enter</Kbd>
                      to search
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Kbd>Esc</Kbd>
                      to close
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* ---------------- Results ---------------- */}
          {hasQuery ? (
            <section className="mt-4 flex min-h-0 w-full flex-1 flex-col">
              {/* One row: what you searched (left), the type tabs (dead
                  centre), "did you mean" note (right) */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: EASE }}
                className="mb-4 max-sm:mb-2 grid grid-cols-1 shrink-0 items-center max-sm:gap-y-2 gap-x-6 gap-y-3 px-1 sm:px-2 lg:grid-cols-[1fr_auto_1fr]"
              >
                <div className="min-w-0 text-center lg:text-left">
                  <h2
                    className="truncate text-[26px] leading-none max-sm:text-[20px] max-sm:leading-snug sm:text-[32px]"
                    style={{ ...SERIF, color: IVORY }}
                  >
                    <span
                      className="mr-3 max-sm:mr-2 align-middle text-[10px] font-extrabold uppercase tracking-[0.26em]"
                      style={{ ...SANS, color: GOLD }}
                    >
                      Results for
                    </span>
                    “{query}”
                  </h2>

                  
                </div>

                <div className="flex min-w-0 justify-center">
                  <TypeTabs value={type} onChange={handleTypeChange} />
                </div>

                <div
                  className={`min-w-0 text-center lg:text-right ${
                    correctedQuery ? "" : "hidden lg:block"
                  }`}
                >
                  {correctedQuery && (
                    <p className="text-xs text-white/55">
                      Showing results for{" "}
                      <span className="font-semibold text-white">
                        {correctedQuery}
                      </span>
                    </p>
                  )}
                </div>
              </motion.div>

              {/* The results live inside one bordered frame (outer border,
                  dashed inner border). It takes the rest of the screen and the
                  list scrolls inside it. */}
              <div className="relative min-h-0 flex-1 rounded-[28px] border border-white/10 bg-[linear-gradient(135deg,rgba(255,255,255,0.045),rgba(255,255,255,0.012)_65%,rgba(222,195,95,0.045))] p-1 max-sm:rounded-none max-sm:border-0 max-sm:bg-none max-sm:p-0 max-sm:shadow-none shadow-[0_24px_80px_-30px_rgba(0,0,0,0.8)] sm:rounded-[32px] sm:p-3">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#DEC35F]/55 to-transparent"
                />

                <div className="relative h-full overflow-hidden lg:h-[90%] rounded-[20px] border border-dashed border-white/[0.09] max-sm:rounded-none max-sm:border-0 sm:rounded-[24px]">
                <div className="absolute inset-0">
                  {type === "songs" && (
                    <SearchSong
                      queryFromURL={query}
                      setCorrectedQuery={setCorrectedQuery}
                    />
                  )}

                  {type === "artists" && (
                    <SearchArtists
                      queryFromURL={query}
                      setCorrectedQuery={setCorrectedQuery}
                    />
                  )}

                  {type === "albums" && (
                    <SearchAlbum
                      queryFromURL={query}
                      setCorrectedQuery={setCorrectedQuery}
                    />
                  )}

                  {type === "playlists" && (
                    <SearchPlayLists
                      queryFromURL={query}
                      setCorrectedQuery={setCorrectedQuery}
                    />
                  )}

                  {type === "featuredPlaylists" && (
                    <SearchFeaturedPlayLists
                      queryFromURL={query}
                      setCorrectedQuery={setCorrectedQuery}
                      searchHandler={searchHandler}
                    />
                  )}
                </div>

                </div>
              </div>
            </section>
          ) : (
            /* ---------------- Idle: filters, recents, moods ---------------- */
            <div className="mt-8 sm:mt-10">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.45, ease: EASE }}
                className="flex flex-col items-center gap-3"
              >
                <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-white/35">
                  Search in
                </p>
                <TypeTabs value={type} onChange={handleTypeChange} />
              </motion.div>

              {recents.length > 0 && (
                <section className="mx-auto mt-14 max-w-3xl">
                  <div className="mb-3 flex items-center justify-between gap-4">
                    <h2 className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.24em] text-white/45">
                      <Clock size={13} style={{ color: GOLD }} />
                      Recently searched
                    </h2>
                    <button
                      type="button"
                      onClick={() => setRecents([])}
                      className={`cursor-pointer rounded-sm text-sm text-white/40 transition-colors hover:text-white ${FOCUS_RING}`}
                    >
                      Clear all
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <AnimatePresence initial={false}>
                      {recents.map((item) => (
                        <motion.span
                          key={item}
                          layout
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.9 }}
                          transition={{ duration: 0.2 }}
                          className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.03] transition-colors duration-150 hover:border-[#DEC35F]/50"
                        >
                          <button
                            type="button"
                            onClick={() => handleSetQuery(item)}
                            className={`flex cursor-pointer items-center rounded-full py-2 pl-4 pr-2 text-sm text-white/80 transition-colors hover:text-white ${FOCUS_RING}`}
                          >
                            {item}
                          </button>
                          <button
                            type="button"
                            aria-label={`Remove ${item} from recent searches`}
                            onClick={() => removeRecent(item)}
                            className={`mr-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-white/30 transition-colors hover:bg-white/10 hover:text-white ${FOCUS_RING}`}
                          >
                            <X size={13} />
                          </button>
                        </motion.span>
                      ))}
                    </AnimatePresence>
                  </div>
                </section>
              )}

              <section className="mx-auto mt-14 max-w-3xl">
                <h2 className="mb-3 flex items-center justify-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.24em] text-white/45 sm:justify-start">
                  <Flame size={13} style={{ color: GOLD }} />
                  Trending now
                </h2>
                <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
                  {TRENDING.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => handleSetQuery(item)}
                      className={`cursor-pointer rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-white/75 transition duration-150 hover:-translate-y-0.5 hover:border-[#DEC35F]/60 hover:bg-[#DEC35F]/10 hover:text-[#DEC35F] ${FOCUS_RING}`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </section>

              <section className="mt-16 sm:mt-20">
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ duration: 0.55, ease: EASE }}
                  className="mb-7 flex items-end justify-between gap-4"
                >
                  <div>
                    <p
                      className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.26em]"
                      style={{ color: GOLD }}
                    >
                      Discover
                    </p>
                    <h2
                      className="text-[36px] leading-none sm:text-[52px]"
                      style={{ ...SERIF, color: IVORY }}
                    >
                      Start from a feeling
                    </h2>
                    <p className="mt-2 text-sm text-white/45">
                      Pick a mood and we’ll search for it.
                    </p>
                  </div>
                </motion.div>

                <div
                  role="group"
                  aria-label="Mood language"
                  className="sr-no-scrollbar mb-5 flex gap-2 overflow-x-auto"
                >
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      aria-pressed={language === lang}
                      onClick={() => setLanguage(lang)}
                      className={`shrink-0 cursor-pointer rounded-full border px-4 py-2 text-[13px] font-bold transition-colors ${FOCUS_RING} ${
                        language === lang
                          ? "border-transparent bg-[#DEC35F] text-[#17120B]"
                          : "border-white/10 bg-white/[0.03] text-white/60 hover:text-white"
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>

                <motion.div
                  variants={gridContainer}
                  initial="hidden"
                  whileInView="show"
                  viewport={{ once: true, margin: "-40px" }}
                  className="grid auto-rows-[150px] grid-cols-2 gap-3 sm:auto-rows-[170px] sm:gap-4 lg:auto-rows-[160px] lg:grid-cols-4"
                >
                  {MOODS.map((mood, i) => (
                    <MoodTile
                      key={mood.label}
                      mood={mood}
                      index={i}
                      onPick={pickMood}
                    />
                  ))}
                </motion.div>
              </section>
            </div>
          )}
        </div>

        {!hasQuery && (
          <SearchFooter
            onType={footerType}
            onMood={pickMood}
            onSearch={searchFromBelow}
            onTop={goTop}
          />
        )}

        <style>{PAGE_CSS}</style>
      </div>
    </MotionConfig>
  );
};

export default Search;