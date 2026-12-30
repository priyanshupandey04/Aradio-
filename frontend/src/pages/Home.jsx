import React, { useContext, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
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

const ARTISTS = ["Arijit Singh", "Shreya Ghoshal", "Kishore Kumar", "Lata Mangeshkar", "A.R. Rahman", "Diljit Dosanjh", "Sonu Nigam", "Taylor Swift"];

const BAND = ["Bollywood", "Hollywood", "Tollywood", "Punjabi", "Sufi", "Ghazals", "Lo-fi", "Indie", "Retro", "Tamil"];

const WORLDS = [
  { name: "Bollywood", text: "Big choruses, rain sequences and songs that become memories.", q: "Bollywood hit songs", tone: "190,70,60" },
  { name: "Hollywood", text: "Soundtracks and English pop for wide open roads.", q: "Hollywood movie songs", tone: "50,100,160" },
  { name: "Tollywood", text: "Telugu beats that make sitting still impossible.", q: "Tollywood Telugu hit songs", tone: "200,130,30" },
];

const SURPRISES = ["Kishore Kumar hits", "A.R. Rahman songs", "English acoustic songs", "Telugu melody songs", "Coke Studio songs", "90s romantic songs"];

const MOMENTS = [
  { time: "6 AM", title: "Chai and first light", text: "Soft voices while the city is still quiet.", q: "Hindi morning songs" },
  { time: "9 AM", title: "The long commute", text: "Something with a beat to beat the traffic.", q: "Hindi road trip songs" },
  { time: "2 PM", title: "Deep focus", text: "Instrumentals that stay out of your way.", q: "Hindi instrumental music" },
  { time: "6 PM", title: "Rain on the window", text: "Monsoon songs and something hot to drink.", q: "Hindi rain songs" },
  { time: "9 PM", title: "Dinner with family", text: "Old favourites that everyone can hum.", q: "old Hindi classic songs" },
  { time: "1 AM", title: "Cannot sleep", text: "Slow songs for a loud mind.", q: "Hindi lofi songs" },
];

const SHELVES = [
  { title: "Ghazal Mehfil", text: "Poetry set to slow tabla.", q: "best ghazals", tone: "150,90,60" },
  { title: "Sufi Nights", text: "Songs that rise and keep rising.", q: "Sufi songs", tone: "110,90,160" },
  { title: "Bhakti Mornings", text: "Calm devotion to open the day.", q: "Hindi bhajans", tone: "200,120,40" },
  { title: "90s Cassette", text: "Rewind with a pencil.", q: "90s Bollywood songs", tone: "60,130,120" },
  { title: "Indie India", text: "New voices, small rooms.", q: "Hindi indie songs", tone: "170,80,100" },
  { title: "Gym Power", text: "One more rep.", q: "Hindi workout songs", tone: "170,60,50" },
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
    initial={{ opacity: 0, y: 18 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    className="mb-7 text-center"
  >
    <p className="text-[11px] font-extrabold uppercase tracking-[0.3em]" style={{ color: GOLD }}>
      {eyebrow}
    </p>
    <h2 className="mt-2 text-[34px] leading-none text-[#FFF8EB] sm:text-5xl" style={SERIF}>
      {children}
    </h2>
  </motion.div>
);

const Home = () => {
  const navigate = useNavigate();
  const { loadSong, setSongData, radioRef } = useContext(SongActionContext);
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
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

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
      <AnimatePresence>{booting && <Loader />}</AnimatePresence>
      <main
        className="min-h-screen overflow-x-clip bg-[#0a0908] pb-36 text-white"
        style={{
          ...SANS,
          backgroundImage: `radial-gradient(ellipse 90% 700px at 50% 0%, rgba(${station.hue},0.24), transparent 70%)`,
          transition: "background-image .6s",
        }}
      >
        {/* ---------------- hero ---------------- */}
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pt-10 sm:px-8 sm:pt-16 lg:grid-cols-[1.15fr_1fr]">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="text-center lg:text-left"
          >
            <p className="text-sm font-semibold" style={{ color: GOLD }}>
              {greeting} · a radio you tune yourself
            </p>
            <h1 className="mt-3 text-[54px] leading-[0.95] text-[#FFF8EB] sm:text-[92px] lg:text-[108px]" style={SERIF}>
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
          <div className="relative mx-auto aspect-square w-[78%] max-w-[420px]">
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

        {/* ---------------- moving genre band ---------------- */}
        <div aria-hidden="true" className="mt-14 overflow-hidden border-y border-white/10 py-4">
          <motion.div
            className="flex w-max whitespace-nowrap"
            animate={{ x: ["0%", "-50%"] }}
            transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
          >
            {[...BAND, ...BAND].map((word, i) => (
              <span key={i} className="px-5 text-3xl text-white/45 sm:text-5xl" style={SERIF}>
                {word} <span style={{ color: GOLD }}>✦</span>
              </span>
            ))}
          </motion.div>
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
              <ul className="mt-5 flex snap-x gap-3 overflow-x-auto pb-2 [scrollbar-width:none] sm:gap-4">
                {(isLoading ? Array.from({ length: 6 }) : songs).map((song, i) => (
                  <li key={song?.id || i} className="w-[140px] shrink-0 snap-start sm:w-[170px]">
                    {song ? (
                      <button type="button" onClick={() => play(song)} className="group w-full cursor-pointer text-left">
                        <span className="relative block aspect-square overflow-hidden rounded-2xl ring-1 ring-white/10">
                          <img
                            src={art(song)}
                            alt=""
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                          />
                          <span className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-[#DEC35F] text-black shadow-lg transition lg:translate-y-2 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100">
                            <Play size={15} fill="currentColor" />
                          </span>
                        </span>
                        <span className="mt-2.5 block truncate text-sm font-semibold">{song.title}</span>
                        <span className="block truncate text-xs text-white/50">{artistsOf(song)}</span>
                      </button>
                    ) : (
                      <div className="aspect-square animate-pulse rounded-2xl bg-white/[0.07]" />
                    )}
                  </li>
                ))}
              </ul>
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
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {MOMENTS.map((m) => (
              <Link key={m.time} to={searchPath(m.q)} className="group rounded-3xl border border-white/10 bg-white/[0.035] p-5 transition hover:border-[#DEC35F]/50 active:scale-[0.98]">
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

        {/* ---------------- record shelf ---------------- */}
        <section className="mx-auto mt-24 max-w-6xl px-4 sm:px-8">
          <Heading eyebrow="The record shelf">Pull one out</Heading>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5">
            {SHELVES.map((shelf) => (
              <Link key={shelf.title} to={searchPath(shelf.q)} className="group relative aspect-[4/5] overflow-hidden rounded-3xl border border-white/10 p-4 sm:p-6" style={{ background: `linear-gradient(160deg, rgba(${shelf.tone},0.65), #0d0b09 80%)` }}>
                <span aria-hidden="true" className="absolute -right-10 -top-8 h-40 w-40 rounded-full opacity-70 transition duration-700 group-hover:-translate-x-3 group-hover:translate-y-3 group-hover:rotate-180 sm:h-52 sm:w-52" style={{ background: "repeating-radial-gradient(circle, #17140f 0 2px, #050403 2px 5px)" }} />
                <span className="relative flex h-full flex-col justify-end">
                  <span className="text-2xl leading-tight text-[#FFF8EB] sm:text-4xl" style={SERIF}>{shelf.title}</span>
                  <span className="mt-1 text-xs leading-5 text-white/65 sm:text-sm">{shelf.text}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* ---------------- artists ---------------- */}
        <section className="mt-20 px-4 sm:px-8">
          <Heading eyebrow="Voices">Who do you want to hear?</Heading>
          <div className="mx-auto flex max-w-4xl flex-wrap justify-center gap-2.5">
            {ARTISTS.map((name) => (
              <Link
                key={name}
                to={searchPath(name)}
                className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-xl text-white/80 transition hover:border-[#DEC35F]/60 hover:text-[#DEC35F] sm:px-6 sm:py-3 sm:text-3xl"
                style={SERIF}
              >
                {name}
              </Link>
            ))}
          </div>
        </section>

        {/* ---------------- the quiet station ---------------- */}
        <section className="mx-auto mt-24 grid max-w-6xl items-center gap-8 px-4 sm:px-8 md:grid-cols-2">
          <NightArt />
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

        {/* ---------------- surprise cassette ---------------- */}
        <section className="mx-auto mt-24 max-w-xl px-4 text-center">
          <Heading eyebrow="Cannot decide?">Let the tape choose</Heading>
          <motion.button
            type="button"
            whileHover={{ rotate: -1.5, scale: 1.02 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate(searchPath(SURPRISES[Math.floor(Math.random() * SURPRISES.length)]))}
            className="w-full cursor-pointer rounded-3xl bg-gradient-to-br from-[#F3E3A0] via-[#DEC35F] to-[#8f7628] p-4 shadow-[0_30px_70px_-25px_rgba(222,195,95,0.6)]"
          >
            <span className="block rounded-2xl bg-[#14110b] px-4 py-6">
              <span className="block text-3xl text-[#FFF8EB]" style={SERIF}>Surprise me</span>
              <span className="mx-auto mt-4 flex max-w-xs items-center justify-between rounded-full bg-white/10 p-3">
                {[0, 1].map((i) => (
                  <motion.span key={i} animate={{ rotate: 360 }} transition={{ duration: 4, repeat: Infinity, ease: "linear" }} className="h-16 w-16 rounded-full border-8 border-dashed border-[#DEC35F]" />
                ))}
              </span>
              <span className="mt-4 block text-xs font-bold uppercase tracking-[0.25em] text-white/50">Side A · tap to play your luck</span>
            </span>
          </motion.button>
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
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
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
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-3xl border border-white/10 bg-white/[0.035] p-6 transition hover:-translate-y-1 hover:border-[#DEC35F]/40">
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
              <details key={q} className="group rounded-2xl border border-white/10 bg-white/[0.035] px-5 py-4 open:border-[#DEC35F]/40">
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
      </main>
    </MotionConfig>
  );
};

export default Home;