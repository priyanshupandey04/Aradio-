import React, { useContext, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion, MotionConfig, useInView } from "framer-motion";
import {
  ArrowRight,
  Download,
  ListMusic,
  Mic2,
  Music2,
  Play,
  Search,
} from "lucide-react";
import { SongActionContext } from "@/contexts/songActionContext";
import API_URL from "../../config/api";

const GOLD = "#DEC35F";
const SERIF = { fontFamily: "'Instrument Serif', Georgia, serif" };
const SANS = { fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" };

const STATIONS = [
  { freq: "88.3", name: "Sunrise Ragas", line: "Start the day slowly", q: "Hindi morning songs", hue: "214,150,70" },
  { freq: "91.1", name: "Bollywood Now", line: "What the country is humming", q: "latest Hindi songs", hue: "222,195,95" },
  { freq: "93.5", name: "Purani Yaadein", line: "Songs your parents know by heart", q: "old Hindi classic songs", hue: "176,120,80" },
  { freq: "95.0", name: "Ishq FM", line: "For the one on your mind", q: "Hindi romantic songs", hue: "205,100,105" },
  { freq: "98.3", name: "Punjabi Josh", line: "Volume up, no excuses", q: "Punjabi hits", hue: "230,130,60" },
  { freq: "104.8", name: "Raat Lo-fi", line: "Soft beats after midnight", q: "Hindi lofi songs", hue: "110,120,190" },
];

const STORY = [
  { year: "1890s", title: "Sound without wires", text: "Guglielmo Marconi and others learn to send signals through the air. The idea of radio begins." },
  { year: "1936", title: "All India Radio", text: "India’s public broadcaster takes the name that millions would grow up hearing." },
  { year: "1952", title: "Binaca Geetmala", text: "Ameen Sayani counts down film songs on Radio Ceylon, and families plan evenings around it." },
  { year: "1957", title: "Vividh Bharati", text: "All India Radio starts a service full of film music and listener requests." },
  { year: "Today", title: "Aradio", text: "You are the programme director. Pick any song, any hour, and keep it playing." },
];

const FEATURES = [
  { icon: Search, title: "Search everything", text: "Songs, artists, albums and playlists, with suggestions as you type." },
  { icon: Mic2, title: "Lyrics that follow", text: "Synced lines move with the song when they are available. Open them full screen and sing." },
  { icon: ListMusic, title: "A queue that flows", text: "The next songs are lined up for you, so the music does not stop." },
  { icon: Download, title: "Downloads, coming soon", text: "Saving songs for later is in progress." },
];



const WORLDS = [
  { name: "Bollywood", text: "Big choruses, rain sequences and songs that become memories.", q: "Bollywood hit songs", tone: "190,70,60" },
  { name: "Hollywood", text: "Soundtracks and English pop for wide open roads.", q: "Hollywood movie songs", tone: "50,100,160" },
  { name: "Tollywood", text: "Telugu beats that make sitting still impossible.", q: "Tollywood Telugu hit songs", tone: "200,130,30" },
];


const MOMENTS = [
  { time: "6 AM", title: "Chai and first light", text: "Soft voices while the city is still quiet.", q: "Hindi morning songs" },
  { time: "9 AM", title: "The long commute", text: "Something with a beat to beat the traffic.", q: "Hindi road trip songs" },
  { time: "2 PM", title: "Deep focus", text: "Instrumentals that stay out of your way.", q: "Hindi instrumental music" },
  { time: "6 PM", title: "Rain on the window", text: "Monsoon songs and something hot to drink.", q: "Hindi rain songs" },
  { time: "9 PM", title: "Dinner with family", text: "Old favourites that everyone can hum.", q: "old Hindi classic songs" },
  { time: "1 AM", title: "Cannot sleep", text: "Slow songs for a loud mind.", q: "Hindi lofi songs" },
];

const FAQ = [
  ["What is Aradio?", "A music player built like a radio: tune a station, or search for any song, artist, album or playlist."],
  ["Can I read the lyrics?", "Yes. Many songs have synced lyrics that move with the music, and you can open them full screen."],
  ["How do I find a song I half remember?", "Type whatever you remember in search. The suggestions help you narrow it down."],
  ["Is Aradio really free?", "Yes, it is free to use. There is nothing to pay and no subscription."],
  ["Which devices can I use?", "Phone, tablet, laptop or desktop: open Aradio in your browser, wherever you are."],
  ["Can I download songs?", "Not yet. Downloads are in progress and coming soon."],
];

/* Loading screen: a tuner finding its signal */
const Loader = () => (
  <motion.div
    role="status"
    aria-label="Loading Aradio"
    exit={{ opacity: 0, scale: 1.06 }}
    transition={{ duration: 0.6 }}
    className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0a0908]"
  >
    <div className="flex h-16 items-end gap-1.5" aria-hidden="true">
      {Array.from({ length: 9 }).map((_, i) => (
        <motion.span
          key={i}
          className="h-full w-1.5 origin-bottom rounded-full"
          style={{ backgroundColor: GOLD }}
          animate={{ scaleY: [0.2, 1, 0.35, 0.8, 0.2] }}
          transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.09 }}
        />
      ))}
    </div>
    <p className="mt-6 text-6xl text-[#FFF8EB]" style={SERIF}>Aradio</p>
    <p className="mt-2 text-xs font-bold uppercase tracking-[0.3em] text-white/45">Finding your frequency</p>
    <div className="mt-6 h-[2px] w-48 overflow-hidden rounded-full bg-white/10">
      <motion.div
        className="h-full origin-left"
        style={{ backgroundColor: GOLD }}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 1.7, ease: "easeInOut" }}
      />
    </div>
  </motion.div>
);

/* Original artwork: a night window, a radio, and earphones shared by no one else */
const NightArt = () => (
  <svg viewBox="0 0 400 320" className="h-auto w-full" role="img" aria-label="A radio by a window at night, with one earphone glowing and the other left apart">
    <rect width="400" height="320" rx="28" fill="#100d14" />
    <circle cx="306" cy="74" r="34" fill="#FFF0D4" />
    <circle cx="320" cy="64" r="30" fill="#100d14" />
    {[[60, 50], [120, 90], [200, 40], [252, 118], [358, 150], [40, 136]].map(([x, y]) => (
      <motion.circle key={x} cx={x} cy={y} r="2.2" fill="#FFF0D4" animate={{ opacity: [0.2, 1, 0.2] }} transition={{ duration: 2 + (x % 3), repeat: Infinity }} />
    ))}
    <path d="M0 250H400" stroke="#DEC35F" strokeOpacity=".4" />
    <rect x="70" y="168" width="150" height="82" rx="14" fill="#221b14" stroke="#DEC35F" strokeWidth="2" />
    <path d="M96 168L190 118" stroke="#DEC35F" strokeWidth="3" strokeLinecap="round" />
    <circle cx="111" cy="210" r="25" fill="none" stroke="#DEC35F" strokeWidth="2" strokeDasharray="3 4" />
    <path d="M150 196h54M150 210h38" stroke="#FFF0D4" strokeOpacity=".6" strokeWidth="4" strokeLinecap="round" />
    <path d="M220 222C260 222 250 276 292 270" fill="none" stroke="#FFF0D4" strokeOpacity=".7" strokeWidth="2" />
    <motion.circle cx="296" cy="270" r="9" fill="#DEC35F" animate={{ r: [8, 11, 8] }} transition={{ duration: 2.4, repeat: Infinity }} />
    <path d="M220 232C300 240 320 205 362 236" fill="none" stroke="#FFF0D4" strokeOpacity=".2" strokeWidth="2" />
    <circle cx="366" cy="240" r="9" fill="#4a4540" />
  </svg>
);

// Frosted glass used by every card. Blur is kept moderate so scrolling stays smooth.
const GLASS =
  "border border-white/15 bg-white/[0.06] backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_20px_50px_-30px_#000]";

/* Original poster art, drawn in SVG so there is nothing to download */
const POSTERS = [
  {
    title: "Monsoon", q: "Hindi rain songs", sky: ["#1d4e63", "#08151c"],
    draw: (
      <>
        <path d="M60 120a30 30 0 0 1 8-59 45 45 0 0 1 84 6 28 28 0 0 1-4 53Z" fill="#dce9ee" opacity=".85" />
        {Array.from({ length: 18 }).map((_, i) => (
          <path key={i} d={`M${24 + (i % 6) * 32} ${140 + Math.floor(i / 6) * 44}l-8 22`} stroke="#9fd3e6" strokeWidth="3" strokeLinecap="round" opacity=".7" />
        ))}
      </>
    ),
  },
  {
    title: "Highway", q: "Hindi road trip songs", sky: ["#e0843c", "#3a1220"],
    draw: (
      <>
        <circle cx="110" cy="132" r="52" fill="#ffe0a3" />
        <path d="M0 165 55 128l40 30 45-42 80 49v135H0Z" fill="#4a1c24" />
        <path d="M96 170h28l66 130H30Z" fill="#141014" />
        <path d="M110 184v22m0 22v26m0 22v24" stroke="#ffe0a3" strokeWidth="4" />
      </>
    ),
  },
  {
    title: "City Nights", q: "Hindi lofi songs", sky: ["#2b2158", "#0a0814"],
    draw: (
      <>
        <circle cx="168" cy="58" r="22" fill="#fff0d4" />
        {[[10, 160], [52, 110], [94, 180], [136, 130], [178, 200]].map(([x, h]) => (
          <g key={x}>
            <rect x={x} y={300 - h} width="36" height={h} fill="#171233" />
            {[0, 1, 2].map((r) => (
              <rect key={r} x={x + 8} y={312 - h + r * 26} width="8" height="10" fill="#DEC35F" opacity={(x + r) % 2 ? 1 : 0.35} />
            ))}
          </g>
        ))}
      </>
    ),
  },
  {
    title: "Pahadi Dawn", q: "Pahadi songs", sky: ["#f2b9a0", "#35586b"],
    draw: (
      <>
        <circle cx="72" cy="92" r="30" fill="#fff6e0" />
        <path d="M0 220 70 120l48 66 36-44 66 90v68H0Z" fill="#2f5560" />
        <path d="M0 262 66 196l60 58 44-36 50 42v40H0Z" fill="#14262c" />
      </>
    ),
  },
];

const art = (song) => {
  const list = song?.thumbnail || [];
  const url = list[list.length - 1]?.url || list[0]?.url;
  if (url && /googleusercontent|ggpht/.test(url))
    return url.replace(/=w\d+-h\d+/, "=w400-h400");
  return url || `https://i.ytimg.com/vi/${song?.id}/hqdefault.jpg`;
};

const artistsOf = (song) =>
  song?.artists?.map((a) => a.name).join(", ") ||
  song?.flexColumn?.[0]?.title ||
  "";

const searchPath = (q) => `/search?q=${encodeURIComponent(q)}&type=songs`;

const Heading = ({ eyebrow, children }) => (
  <motion.div
    className="mb-7 text-center"
  >
    <p className="text-[11px] font-extrabold uppercase tracking-[0.3em]" style={{ color: GOLD }}>
      {eyebrow}
    </p>
    <h2 className="mt-2 text-[27px] leading-tight text-[#FFF8EB] sm:text-5xl" style={SERIF}>
      {children}
    </h2>
  </motion.div>
);

// kind decides the look of each rail
const INDIA = ["Arijit Singh", "Shreya Ghoshal", "Diljit Dosanjh", "Jubin Nautiyal", "Neha Kakkar", "A.R. Rahman", "Sonu Nigam", "Atif Aslam", "Sunidhi Chauhan", "Anirudh Ravichander"];
const GLOBAL = ["Taylor Swift", "The Weeknd", "Ed Sheeran", "Billie Eilish", "BTS", "Bruno Mars", "Ariana Grande", "Drake", "Bad Bunny", "Dua Lipa"];

const RAILS = [
  { kind: "quick", title: "Recommended for today", q: "trending Hindi songs" },
  { kind: "rank", title: "Top 10 songs in India", q: "top songs in India this week" },
  { kind: "rank", title: "Top 10 songs worldwide", q: "global top hits" },
  { kind: "people", title: "Top 10 artists in India", names: INDIA, ranked: true },
  { kind: "people", title: "Top 10 artists worldwide", names: GLOBAL, ranked: true },
  { kind: "card", title: "Start the day with Bhakti", q: "Hindi bhakti songs" },
  { kind: "wide", title: "Party tonight", q: "Bollywood party songs" },
  { kind: "card", title: "Just you: solo songs", q: "Hindi solo songs" },
  { kind: "wide", title: "Songs for the road", q: "Hindi road trip songs" },
  { kind: "quick", title: "Romance", q: "Hindi romantic songs" },
  { kind: "album", title: "Albums to sit with", q: "latest Hindi albums" },
  { kind: "card", title: "More from Arijit Singh", q: "Arijit Singh songs" },
];

const RIBBON = ["Tune in, slow down", "Every mood has a song", "Free to listen", "Lyrics that move with you", "Made for late nights"];

const getJson = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Request failed");
  return res.json();
};

const ITEM = "shrink-0 snap-start";

const Person = ({ name, near, rank }) => {
  const { data } = useQuery({
    queryKey: ["home-artist", name],
    enabled: near,
    queryFn: async () => {
      const json = await getJson(`${API_URL}/api/v1/search/artist?q=${encodeURIComponent(name)}&token=`);
      return json?.data?.artists?.[0] || null;
    },
    staleTime: 60 * 60 * 1000,
  });
  const photo = data?.thumbnail?.contents?.at(-1)?.url || data?.thumbnail?.[0]?.url;

  return (
    <li className={`${ITEM} w-[108px] sm:w-[150px]`}>
      <Link to={data?.id ? `/artist/${encodeURIComponent(data.id)}` : searchPath(name)} className="group block text-center">
        <span className="mx-auto flex aspect-square items-center justify-center overflow-hidden rounded-full border-2 border-white/15 bg-white/[0.06] p-1 transition group-hover:border-[#DEC35F] group-hover:shadow-[0_0_28px_rgba(222,195,95,0.45)]">
          {photo ? (
            <img src={photo.replace(/=w\d+-h\d+/, "=w300-h300")} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full rounded-full object-cover" />
          ) : (
            <span className="text-3xl" style={{ ...SERIF, color: GOLD }}>{name[0]}</span>
          )}
        </span>
        <span className="mt-2 block truncate text-xs font-bold sm:text-sm">
          {rank && <span className="mr-1.5" style={{ color: GOLD }}>#{rank}</span>}
          {name}
        </span>
      </Link>
    </li>
  );
};

const Rail = ({ rail, onPlay }) => {
  const ref = useRef(null);
  const track = useRef(null);
  const near = useInView(ref, { once: true, margin: "250px" });
  const isAlbum = rail.kind === "album";

  const { data: items = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["home-rail", rail.kind === "album", rail.q],
    enabled: near && Boolean(rail.q),
    queryFn: async () => {
      const path = isAlbum ? "albums" : "song/";
      const json = await getJson(`${API_URL}/api/v1/search/${path}?q=${encodeURIComponent(rail.q)}&token=`);
      const list = isAlbum ? json?.data?.albums : json?.data?.formattedSongs;
      return (list || []).filter((x) => x?.id).slice(0, 10);
    },
    staleTime: 30 * 60 * 1000,
  });

  const move = (dir) => track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.8, behavior: "smooth" });
  const pending = rail.q && (!near || isLoading);
  const list = pending ? Array.from({ length: 8 }) : items;

  const renderItem = (item, i) => {
    if (!item) return <li key={i} className={`${ITEM} h-40 w-40 animate-pulse rounded-2xl bg-white/[0.07]`} />;
    const cover = art(item);
    const img = (cls) => <img src={cover} alt="" loading="lazy" referrerPolicy="no-referrer" className={cls} />;

    if (isAlbum)
      return (
        <li key={item.id} className={`${ITEM} w-[150px] sm:w-[190px]`}>
          <Link to={`/album/${encodeURIComponent(item.id)}`} className="group block">
            <span className="relative block pr-4">
              <span className="absolute right-0 top-[6%] h-[88%] w-1/2 rounded-full bg-[repeating-radial-gradient(circle,#222_0_2px,#070707_2px_5px)] transition-transform duration-500 group-hover:translate-x-2" />
              {img("relative aspect-square w-full rounded-xl object-cover shadow-[12px_0_24px_-8px_#000]")}
            </span>
            <span className="mt-2.5 block truncate text-sm font-bold">{item.title}</span>
            <span className="block truncate text-xs text-white/50">{item.author?.name || item.year}</span>
          </Link>
        </li>
      );

    const width = { rank: "w-[190px] sm:w-[240px]", wide: "w-[240px] sm:w-[320px]", quick: "w-[82vw] max-w-[360px]", card: "w-[145px] sm:w-[185px]" }[rail.kind];

    return (
      <li key={item.id} className={`${ITEM} ${width}`}>
        <button type="button" onClick={() => onPlay(item)} className="group w-full cursor-pointer text-left transition active:scale-95">
          {rail.kind === "rank" && (
            <span className="flex items-end">
              <span aria-hidden="true" className="-mr-3 text-[104px] leading-[0.75] text-transparent sm:text-[140px]" style={{ ...SERIF, WebkitTextStroke: `2px ${GOLD}` }}>{i + 1}</span>
              <span className="relative min-w-0 flex-1">{img("aspect-square w-full rounded-2xl object-cover shadow-[0_18px_30px_-14px_#000]")}</span>
            </span>
          )}
          {rail.kind === "wide" && (
            <span className="relative block aspect-video overflow-hidden rounded-3xl ring-1 ring-white/15">
              {img("h-full w-full object-cover transition duration-500 group-hover:scale-110")}
              <span className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
              <span className="absolute inset-x-4 bottom-3">
                <span className="block truncate text-2xl text-[#FFF8EB]" style={SERIF}>{item.title}</span>
                <span className="block truncate text-xs text-white/70">{artistsOf(item)}</span>
              </span>
            </span>
          )}
          {rail.kind === "card" && (
            <span className="block rounded-3xl border border-white/10 bg-white/[0.05] p-2 transition group-hover:-translate-y-1 group-hover:border-[#DEC35F]/50 group-hover:shadow-[0_18px_40px_-18px_rgba(222,195,95,0.6)]">
              {img("aspect-square w-full rounded-2xl object-cover")}
            </span>
          )}
          {rail.kind === "quick" ? (
            <span className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] group-hover:border-[#DEC35F]/50">
              {img("h-16 w-16 shrink-0 rounded-xl object-cover")}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold">{item.title}</span>
                <span className="block truncate text-xs text-white/50">{artistsOf(item)}</span>
              </span>
              <Play size={16} fill="currentColor" className="mr-2 shrink-0 text-[#DEC35F]" />
            </span>
          ) : rail.kind !== "wide" && (
            <span className={`mt-2.5 block ${rail.kind === "rank" ? "pl-8" : "px-1"}`}>
              <span className="block truncate text-[13px] font-bold sm:text-sm">{item.title}</span>
              <span className="block truncate text-xs text-white/50">{artistsOf(item)}</span>
            </span>
          )}
        </button>
      </li>
    );
  };

  return (
    <section ref={ref} className="home-rise mx-auto mt-12 max-w-6xl border-t border-white/10 pt-8 sm:mt-16 sm:border-0 sm:pt-0">
      <div className="mb-3 flex items-center justify-between gap-3 px-4 sm:mb-5 sm:px-8">
        <h2 className="min-w-0 text-[25px] leading-tight text-[#FFF8EB] sm:text-4xl" style={SERIF}>{rail.title}</h2>
        <div className="flex shrink-0 items-center gap-2">
          {rail.q && !isAlbum && <Link to={searchPath(rail.q)} className="text-xs font-bold text-white/55 hover:text-[#DEC35F]">See all</Link>}
          {[-1, 1].map((dir) => (
            <button key={dir} type="button" aria-label={dir < 0 ? "Scroll left" : "Scroll right"} onClick={() => move(dir)} className="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 text-white/60 hover:border-[#DEC35F] hover:text-[#DEC35F] md:flex">
              <ArrowRight size={15} className={dir < 0 ? "rotate-180" : ""} />
            </button>
          ))}
        </div>
      </div>

      {isError ? (
        <button type="button" onClick={() => refetch()} className="w-full cursor-pointer py-6 text-sm text-white/55">Could not load this. Tap to retry.</button>
      ) : (
        <ul ref={track} className={`gold-scroll snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-4 pt-1 sm:scroll-px-8 sm:gap-5 sm:px-8 ${rail.kind === "quick" ? "grid grid-flow-col grid-rows-3 auto-cols-max" : "flex"}`}>
          {rail.names ? rail.names.map((name, i) => <Person key={name} name={name} near={near} rank={rail.ranked ? i + 1 : null} />) : list.map(renderItem)}
        </ul>
      )}
    </section>
  );
};

/* Types a line, waits, erases it and types the next */
const Typewriter = ({ lines }) => {
  const [[line, length, back], setState] = useState([0, 0, false]);
  const text = lines[line];

  useEffect(() => {
    const full = !back && length === text.length;
    const timer = setTimeout(() => {
      if (full) setState([line, length, true]);
      else if (back && length === 0) setState([(line + 1) % lines.length, 0, false]);
      else setState([line, length + (back ? -1 : 1), back]);
    }, full ? 2200 : back ? 30 : 75);
    return () => clearTimeout(timer);
  }, [line, length, back, text, lines.length]);

  return (
    <p className="min-h-[1.6em] text-[26px] italic leading-snug sm:text-4xl" style={{ ...SERIF, color: GOLD, textShadow: "0 0 24px rgba(222,195,95,0.5)" }} aria-label={lines[0]}>
      <span aria-hidden="true">{text.slice(0, length)}<span className="animate-pulse">|</span></span>
    </p>
  );
};

/* Pick or type any singer and see their songs */
const AnySinger = ({ onPlay }) => {
  const [singer, setSinger] = useState("Shreya Ghoshal");
  const [text, setText] = useState("");

  const choose = () => {
    if (text.trim()) setSinger(text.trim());
  };

  return (
    <div className="mt-12 sm:mt-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <div className="rounded-3xl border border-white/15 bg-white/[0.05] p-4 backdrop-blur-md sm:p-6">
          <h2 className="text-[25px] text-[#FFF8EB] sm:text-4xl" style={SERIF}>Listen to more from any singer</h2>
          <div className="mt-4 flex gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && choose()}
              placeholder="Type a singer’s name"
              aria-label="Singer name"
              className="min-w-0 flex-1 rounded-full border border-white/15 bg-black/30 px-4 py-3 text-sm outline-none focus:border-[#DEC35F]"
            />
            <button type="button" onClick={choose} className="shrink-0 cursor-pointer rounded-full bg-[#DEC35F] px-5 text-sm font-extrabold text-black">Show</button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {INDIA.slice(0, 6).map((name) => (
              <button key={name} type="button" onClick={() => setSinger(name)} className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-bold ${singer === name ? "border-[#DEC35F] text-[#DEC35F]" : "border-white/10 text-white/60"}`}>
                {name}
              </button>
            ))}
          </div>
        </div>
      </div>
      <Rail key={singer} rail={{ kind: "card", title: `Top songs of ${singer}`, q: `${singer} top songs` }} onPlay={onPlay} />
    </div>
  );
};

const Home = () => {
  const navigate = useNavigate();
  const { loadSong, setSongData, radioRef, currentPlayingVideoId } = useContext(SongActionContext);
  const [index, setIndex] = useState(1);
  const station = STATIONS[index];
  const [world, setWorld] = useState(0);
  // Loading screen only on the first visit of a browser session.
  const [booting, setBooting] = useState(() => {
    try {
      return !sessionStorage.getItem("aradio-booted");
    } catch {
      return true;
    }
  });

  useEffect(() => {
    if (!booting) return undefined;
    const timer = setTimeout(() => {
      setBooting(false);
      try {
        sessionStorage.setItem("aradio-booted", "1");
      } catch {
        /* storage blocked: the loader just shows again next time */
      }
    }, 1900);
    return () => clearTimeout(timer);
  }, [booting]);

  const hour = new Date().getHours();
  const greeting =
    hour >= 21 || hour < 4 ? "Good night" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  useEffect(() => {
    if (document.getElementById("home-fonts")) return;
    const link = document.createElement("link");
    link.id = "home-fonts";
    link.rel = "stylesheet";
    link.href =
      "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap";
    document.head.appendChild(link);
  }, []);

  const { data: songs = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["home-station", station.q],
    queryFn: async () => {
      const res = await fetch(
        `${API_URL}/api/v1/search/song/?q=${encodeURIComponent(station.q)}&token=`,
      );
      if (!res.ok) throw new Error("Station unavailable");
      const json = await res.json();
      return (json?.data?.formattedSongs || []).filter((s) => s?.id).slice(0, 10);
    },
    staleTime: 30 * 60 * 1000,
  });

  const play = (song) => {
    if (!song) return;
    radioRef.current = 0;
    loadSong(song.id);
    setSongData(song);
  };

  const cover = songs[0] ? art(songs[0]) : null;

  return (
    <MotionConfig reducedMotion="user">
      <style>{`
        html, body, :has(.home-root) { scrollbar-color: #DEC35F #0a0908; }
        .gold-scroll { scrollbar-width: none; }
        .gold-scroll::-webkit-scrollbar { display: none; }
        @media (min-width: 1024px) and (hover: hover) {
          .gold-scroll { scrollbar-width: thin; scrollbar-color: transparent transparent; }
          .gold-scroll::-webkit-scrollbar { display: block; height: 6px; }
          .gold-scroll:hover { scrollbar-color: #DEC35F rgba(255,255,255,0.05); }
        }
        .home-ribbon { animation: home-ribbon 40s linear infinite; }
        @keyframes home-ribbon { to { transform: translateX(-25%); } }
        @media (prefers-reduced-motion: reduce) { .home-ribbon { animation: none; } }
        .home-rise { animation: home-rise .7s ease both; }
        @keyframes home-rise { from { transform: translateY(18px); } to { transform: none; } }
        @media (prefers-reduced-motion: reduce) { .home-rise { animation: none; } }
      `}</style>
      <AnimatePresence>{booting && <Loader />}</AnimatePresence>
      <main
        className="min-h-screen overflow-x-clip bg-[#0a0908] text-white home-root"
        style={{
          ...SANS,
          backgroundImage: `radial-gradient(ellipse 90% 700px at 50% 0%, rgba(${station.hue},0.28), transparent 70%),
            radial-gradient(circle 520px at 0% 30%, rgba(150,70,110,0.22), transparent 70%),
            radial-gradient(circle 560px at 100% 52%, rgba(50,110,150,0.22), transparent 70%),
            radial-gradient(circle 600px at 10% 76%, rgba(222,195,95,0.14), transparent 70%)`,
          transition: "background-image .6s",
        }}
      >
        {/* ---------------- hero ---------------- */}
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pt-6 sm:px-8 sm:pt-10 lg:grid-cols-[1.15fr_1fr]">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="text-center lg:text-left"
          >
            <Typewriter lines={[`${greeting}, listener.`, "Welcome to Aradio.", "Press play and stay a while."]} />
            <h1 className="mt-3 text-[42px] leading-[1] text-[#FFF8EB] sm:text-[92px] lg:text-[108px]" style={SERIF}>
              Every mood has a <em style={{ color: GOLD }}>frequency.</em>
            </h1>
            <p className="mx-auto mt-5 max-w-lg text-[15px] leading-7 text-white/65 sm:text-base lg:mx-0">
              Remember turning the knob until the hiss became a song? Aradio keeps that feeling.
              Tune to a station, or search for exactly the track you want.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3 lg:justify-start">
              <button
                type="button"
                onClick={() => play(songs[0])}
                disabled={!songs.length}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-3.5 text-sm font-extrabold text-[#17120B] shadow-[0_14px_40px_-10px_rgba(222,195,95,0.7)] transition active:scale-95 disabled:opacity-50"
                style={{ backgroundColor: GOLD }}
              >
                <Play size={16} fill="currentColor" /> Play {station.name}
              </button>
              <Link
                to="/search"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-6 py-3.5 text-sm font-bold backdrop-blur-xl transition hover:border-[#DEC35F]/60"
              >
                <Search size={16} /> Search music
              </Link>
            </div>
          </motion.div>

          {/* record with the station's top artwork */}
          <div className="relative mx-auto aspect-square w-[56%] max-w-[420px] sm:w-[50%] lg:w-[82%]">
            <div
              aria-hidden="true"
              className="absolute inset-6 rounded-full blur-3xl"
              style={{ background: `rgba(${station.hue},0.4)` }}
            />
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0 flex items-center justify-center rounded-full border border-white/10 shadow-2xl"
              style={{ background: "repeating-radial-gradient(circle, #15130f 0 2px, #070605 2px 5px)" }}
            >
              <div className="h-[56%] w-[56%] overflow-hidden rounded-full ring-4 ring-[#DEC35F]/60">
                {cover ? (
                  <img src={cover} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center bg-[#1b1812]">
                    <Music2 size={48} style={{ color: GOLD }} />
                  </div>
                )}
              </div>
              <span className="absolute h-4 w-4 rounded-full bg-[#0a0908] ring-2 ring-white/30" />
            </motion.div>
          </div>
        </section>

        {/* ---------------- today's song sections ---------------- */}
        {RAILS.map((rail) => (
          <Rail key={rail.title} rail={rail} onPlay={play} />
        ))}

        <AnySinger onPlay={play} />

        {/* ---------------- text ribbon ---------------- */}
        <div aria-hidden="true" className="mt-14 overflow-hidden border-y border-[#DEC35F]/25 bg-[#DEC35F]/[0.06] py-3">
          <div className="home-ribbon flex w-max">
            {[...RIBBON, ...RIBBON, ...RIBBON, ...RIBBON].map((text, i) => (
              <span key={i} className="whitespace-nowrap px-5 text-lg italic text-white/70 sm:text-2xl" style={SERIF}>
                {text} <span className="pl-5" style={{ color: GOLD }}>✦</span>
              </span>
            ))}
          </div>
        </div>

        {/* ---------------- film worlds: the chosen panel opens wide ---------------- */}
        <section className="mx-auto mt-20 max-w-6xl px-4 sm:px-8">
          <Heading eyebrow="Three cinemas">Choose your screen</Heading>
          <div className="flex h-[460px] flex-col gap-3 lg:h-[420px] lg:flex-row">
            {WORLDS.map((w, i) => {
              const open = world === i;
              return (
                <div
                  key={w.name}
                  onClick={() => setWorld(i)}
                  onMouseEnter={() => setWorld(i)}
                  className={`relative min-h-0 cursor-pointer overflow-hidden rounded-3xl border border-white/10 transition-all duration-500 ${open ? "flex-[3]" : "flex-1"}`}
                  style={{ background: `linear-gradient(145deg, rgba(${w.tone},0.75), #0c0a09 85%)` }}
                >
                  <span aria-hidden="true" className="absolute -right-6 -top-10 select-none text-[190px] leading-none text-white/10" style={SERIF}>
                    {w.name[0]}
                  </span>
                  <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
                    <button type="button" onClick={() => setWorld(i)} aria-expanded={open} className="cursor-pointer text-3xl text-[#FFF8EB] sm:text-5xl" style={SERIF}>
                      {w.name}
                    </button>
                    {open && (
                      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                        <p className="mt-1 max-w-sm text-sm leading-6 text-white/70">{w.text}</p>
                        <Link to={searchPath(w.q)} className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#FFF8EB] px-5 py-2.5 text-xs font-extrabold text-black">
                          <Play size={13} fill="currentColor" /> Listen now
                        </Link>
                      </motion.div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ---------------- tilting poster gallery ---------------- */}
        <section className="mx-auto mt-24 max-w-6xl px-4 sm:px-8">
          <Heading eyebrow="The gallery">Pick a picture, hear it</Heading>
          <div className="gold-scroll flex snap-x gap-3 overflow-x-auto pb-4 sm:gap-5 lg:grid lg:grid-cols-4 lg:overflow-visible">
            {POSTERS.map((poster) => (
              <div key={poster.title} className="w-[62%] shrink-0 snap-start transition duration-300 hover:-translate-y-2 hover:rotate-1 sm:w-[38%] lg:w-auto">
                <Link to={searchPath(poster.q)} className={`block rounded-3xl p-2 ${GLASS}`}>
                  <svg viewBox="0 0 220 300" className="w-full rounded-2xl" aria-hidden="true">
                    <defs>
                      <linearGradient id={`sky-${poster.title[0]}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor={poster.sky[0]} />
                        <stop offset="1" stopColor={poster.sky[1]} />
                      </linearGradient>
                    </defs>
                    <rect width="220" height="300" fill={`url(#sky-${poster.title[0]})`} />
                    {poster.draw}
                  </svg>
                  <span className="block px-2 py-2 text-center text-2xl text-[#FFF8EB]" style={SERIF}>{poster.title}</span>
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* ---------------- tuner ---------------- */}
        <section className="mx-auto mt-16 max-w-6xl px-3 sm:px-8">
          <div className="rounded-[28px] border border-white/15 bg-white/[0.04] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_30px_80px_-30px_#000] backdrop-blur-2xl sm:p-8">
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate text-3xl text-[#FFF8EB] sm:text-5xl" style={SERIF}>
                  {station.name}
                </h2>
                <p className="mt-1 text-xs text-white/55 sm:text-sm">{station.line}</p>
              </div>
              <p className="shrink-0 text-4xl tabular-nums sm:text-6xl" style={{ ...SERIF, color: GOLD }}>
                {station.freq}
                <span className="ml-1 text-xs font-bold" style={SANS}>FM</span>
              </p>
            </div>

            {/* dial */}
            <div className="relative mt-6 h-14">
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-3 h-8 opacity-40"
                style={{ background: "repeating-linear-gradient(90deg, #fff 0 1px, transparent 1px 9px)" }}
              />
              <motion.span
                aria-hidden="true"
                className="absolute top-0 h-14 w-[3px] -translate-x-1/2 rounded-full"
                style={{ background: GOLD, boxShadow: `0 0 18px ${GOLD}` }}
                animate={{ left: `${((index + 0.5) / STATIONS.length) * 100}%` }}
                transition={{ type: "spring", stiffness: 200, damping: 20 }}
              />
              <input
                type="range"
                min="0"
                max={STATIONS.length - 1}
                value={index}
                onChange={(e) => setIndex(Number(e.target.value))}
                aria-label="Tune station"
                aria-valuetext={station.name}
                className="absolute inset-0 w-full cursor-ew-resize opacity-0"
              />
            </div>
            <div className="mt-2 grid grid-cols-6 text-center">
              {STATIONS.map((s, i) => (
                <button
                  key={s.freq}
                  type="button"
                  onClick={() => setIndex(i)}
                  className={`cursor-pointer py-2 text-[11px] font-bold tabular-nums sm:text-sm ${i === index ? "text-[#DEC35F]" : "text-white/40"}`}
                >
                  {s.freq}
                </button>
              ))}
            </div>

            {/* songs on this station */}
            {isError ? (
              <button type="button" onClick={() => refetch()} className="mt-6 w-full cursor-pointer text-sm text-white/60">
                This station lost signal. Tap to try again.
              </button>
            ) : (
              <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_1.25fr]">
                {/* featured song */}
                {songs[0] ? (
                  <button type="button" onClick={() => play(songs[0])} className="group relative aspect-square w-full cursor-pointer overflow-hidden rounded-3xl text-left ring-1 ring-white/15 lg:aspect-auto lg:min-h-[420px]">
                    <img src={art(songs[0])} alt="" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                    <span className="absolute inset-x-3 bottom-3 flex items-center gap-3 rounded-2xl border border-white/20 bg-black/35 p-4 backdrop-blur-xl">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[10px] font-extrabold uppercase tracking-[0.24em]" style={{ color: GOLD }}>Top of the station</span>
                        <span className="mt-1 block truncate text-2xl text-[#FFF8EB] sm:text-3xl" style={SERIF}>{songs[0].title}</span>
                        <span className="block truncate text-xs text-white/70">{artistsOf(songs[0])}</span>
                      </span>
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#DEC35F] text-black">
                        <Play size={18} fill="currentColor" />
                      </span>
                    </span>
                  </button>
                ) : (
                  <div className="aspect-square animate-pulse rounded-3xl bg-white/[0.07] lg:aspect-auto lg:min-h-[420px]" />
                )}

                {/* the next five */}
                <ul className="gold-scroll flex min-w-0 snap-x gap-2.5 overflow-x-auto pb-3 lg:flex-col lg:overflow-visible lg:pb-0">
                  {(isLoading ? Array.from({ length: 5 }) : songs.slice(1, 6)).map((song, i) => (
                    <li key={song?.id || i} className="w-[85%] shrink-0 snap-start lg:w-auto lg:flex-1">
                      {song ? (
                        <button type="button" onClick={() => play(song)} className="group flex h-full w-full cursor-pointer items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.05] p-2.5 text-left transition hover:border-[#DEC35F]/50 hover:bg-white/[0.09] active:scale-[0.99] sm:gap-4">
                          <span className="w-8 shrink-0 text-center text-2xl text-white/35" style={SERIF}>{i + 2}</span>
                          <img src={art(song)} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold sm:text-base">{song.title}</span>
                            <span className="mt-0.5 block truncate text-xs text-white/50">{artistsOf(song)}</span>
                          </span>
                          <Play size={16} fill="currentColor" className="mr-2 shrink-0 text-[#DEC35F] lg:opacity-0 lg:group-hover:opacity-100" />
                        </button>
                      ) : (
                        <div className="h-[76px] animate-pulse rounded-2xl bg-white/[0.07]" />
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <button
              type="button"
              onClick={() => navigate(searchPath(station.q))}
              className="mt-3 inline-flex cursor-pointer items-center gap-1.5 text-sm font-bold"
              style={{ color: GOLD }}
            >
              See the whole station <ArrowRight size={15} />
            </button>
          </div>
        </section>

        {/* ---------------- a day in songs ---------------- */}
        <section className="mx-auto mt-24 max-w-6xl px-4 sm:px-8">
          <Heading eyebrow="Around the clock">A day in songs</Heading>
          <div className="gold-scroll flex snap-x gap-3 overflow-x-auto pb-4 sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-3">
            {MOMENTS.map((m) => (
              <Link key={m.time} to={searchPath(m.q)} className="group w-[78%] shrink-0 snap-start sm:w-auto rounded-3xl border border-white/15 bg-white/[0.06] backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] p-5 transition hover:border-[#DEC35F]/50 active:scale-[0.98]">
                <p className="text-4xl" style={{ ...SERIF, color: GOLD }}>{m.time}</p>
                <h3 className="mt-3 flex items-center justify-between gap-3 text-lg font-bold">
                  {m.title}
                  <ArrowRight size={18} className="shrink-0 text-white/30 transition group-hover:translate-x-1 group-hover:text-[#DEC35F]" />
                </h3>
                <p className="mt-1 text-sm leading-6 text-white/55">{m.text}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* ---------------- the quiet station ---------------- */}
        <section className="mx-auto mt-24 grid max-w-6xl items-center gap-8 px-4 sm:px-8 md:grid-cols-2">
          <div className={`rounded-[36px] p-2 ${GLASS}`}>
            <NightArt />
          </div>
          <div className="text-center md:text-left">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.3em]" style={{ color: GOLD }}>The quiet station</p>
            <h2 className="mt-3 text-4xl leading-tight text-[#FFF8EB] sm:text-6xl" style={SERIF}>
              Some names we never say. We just <em>play them.</em>
            </h2>
            <p className="mx-auto mt-4 max-w-md text-[15px] leading-7 text-white/60 md:mx-0">
              Everyone has one song that still belongs to someone. You can miss them, lower the lights,
              and let it play. The radio will not ask why.
            </p>
            <Link to={searchPath("Hindi songs about missing someone")} className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#DEC35F]/40 px-6 py-3 text-sm font-bold" style={{ color: GOLD }}>
              For someone you miss <ArrowRight size={15} />
            </Link>
          </div>
        </section>

        {/* ---------------- what is radio ---------------- */}
        <section className="mx-auto mt-24 max-w-3xl px-4 sm:px-8">
          <Heading eyebrow="The story">What is a radio?</Heading>
          <p className="mb-10 text-center text-[15px] leading-7 text-white/60">
            A radio carries sound across distance on invisible waves. One station speaks, and thousands
            of rooms hear the same song at the same moment. That shared moment is why people loved it.
          </p>
          <ol className="border-l border-[#DEC35F]/30">
            {STORY.map((item) => (
              <motion.li
                key={item.year}
                className="relative pb-9 pl-6 last:pb-0"
              >
                <span className="absolute -left-[6px] top-2 h-3 w-3 rounded-full" style={{ background: GOLD }} />
                <p className="text-3xl leading-none" style={{ ...SERIF, color: GOLD }}>{item.year}</p>
                <h3 className="mt-2 text-base font-bold">{item.title}</h3>
                <p className="mt-1 text-sm leading-6 text-white/55">{item.text}</p>
              </motion.li>
            ))}
          </ol>
        </section>

        {/* ---------------- features ---------------- */}
        <section className="mx-auto mt-24 max-w-6xl px-4 sm:px-8">
          <Heading eyebrow="Inside Aradio">Made for listening</Heading>
          <div className="gold-scroll flex snap-x gap-3 overflow-x-auto pb-4 lg:grid lg:grid-cols-4 lg:overflow-visible">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="w-[75%] shrink-0 snap-start sm:w-[45%] lg:w-auto rounded-3xl border border-white/15 bg-white/[0.06] backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] p-6 transition hover:-translate-y-1 hover:border-[#DEC35F]/40">
                <Icon size={26} style={{ color: GOLD }} />
                <h3 className="mt-5 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-white/55">{text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ---------------- questions ---------------- */}
        <section className="mx-auto mt-24 max-w-3xl px-4 sm:px-8">
          <Heading eyebrow="Good to know">Questions, answered</Heading>
          <div className="space-y-3">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group rounded-2xl border border-white/15 bg-white/[0.06] backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] px-5 py-4 open:border-[#DEC35F]/40">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-bold">
                  {q}
                  <span aria-hidden="true" className="text-2xl transition group-open:rotate-45" style={{ color: GOLD }}>+</span>
                </summary>
                <p className="mt-3 text-sm leading-6 text-white/60">{a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* ---------------- closing ---------------- */}
        <section className="mx-4 mt-24 rounded-[32px] border border-[#DEC35F]/25 bg-[radial-gradient(ellipse_at_top,rgba(222,195,95,0.22),transparent_70%)] px-5 py-14 text-center sm:mx-8">
          <h2 className="text-4xl text-[#FFF8EB] sm:text-6xl" style={SERIF}>
            The next song is waiting.
          </h2>
          <Link
            to="/search"
            className="mt-7 inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-extrabold text-[#17120B]"
            style={{ backgroundColor: GOLD }}
          >
            Start searching <ArrowRight size={16} />
          </Link>
        </section>
        {/* ---------------- footer ---------------- */}
        <footer className="relative mt-24 border-t border-white/10 bg-[radial-gradient(ellipse_at_bottom,rgba(222,195,95,0.15),transparent_70%)] px-5 pt-12">
          <div className="mx-auto grid max-w-5xl grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3">
            {[
              ["Listen", [["Bhakti", "Hindi bhakti songs"], ["Party", "Bollywood party songs"], ["Romance", "Hindi romantic songs"], ["Lo-fi", "Hindi lofi songs"]]],
              ["Artists", [["Badshah", "Badshah songs"], ["Honey Singh", "Yo Yo Honey Singh songs"], ["Arijit Singh", "Arijit Singh"], ["Shreya Ghoshal", "Shreya Ghoshal"]]],
              ["Cinema", WORLDS.map((w) => [w.name, w.q])],
            ].map(([title, links]) => (
              <nav key={title} aria-label={title}>
                <h3 className="mb-3 text-[11px] font-extrabold uppercase tracking-[0.22em]" style={{ color: GOLD }}>{title}</h3>
                <ul className="space-y-2.5">
                  {links.map(([label, q]) => (
                    <li key={label}>
                      <Link to={searchPath(q)} className="text-sm text-white/60 transition hover:text-[#DEC35F]">{label}</Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>

          <p className="mt-10 border-t border-white/10 pt-5 text-center text-xs text-white/40">
            © {new Date().getFullYear()} Aradio · For every song that still stays with you.
          </p>
          <div
            aria-hidden="true"
            className="pointer-events-none mt-4 select-none overflow-hidden text-center leading-[0.75]"
            style={{ ...SERIF, fontSize: "clamp(72px, 21vw, 240px)", color: "transparent", WebkitTextStroke: "1px rgba(222,195,95,0.5)" }}
          >
            ARADIO
          </div>
          {currentPlayingVideoId && <div className="h-24" />}
        </footer>
      </main>
    </MotionConfig>
  );
};

export default Home;