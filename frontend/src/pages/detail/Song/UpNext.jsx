import React, { useContext, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Sparkles, LoaderCircle, AlertCircle, Play } from "lucide-react";

import { QueueContext } from "../../../contexts/queueContext";
import { SongActionContext } from "../../../contexts/songActionContext";

const GOLD = "#DEC35F";

const textOf = (value) =>
  typeof value === "string" ? value : value?.text || "";

const thumbnailOf = (song) => {
  const value = song?.thumbnail || song?.thumbnails;
  if (typeof value === "string") return value;
  if (Array.isArray(value) && value.length) return value[value.length - 1]?.url;
  return value?.url || `https://i.ytimg.com/vi/${song?.id}/mqdefault.jpg`;
};

const artistsOf = (song) => {
  const value = song?.artists || song?.artist || [];
  return (Array.isArray(value) ? value : [value])
    .map((a) =>
      typeof a === "string"
        ? { name: a }
        : { name: a?.name || a?.text, id: a?.browseId || a?.id },
    )
    .filter((a) => a.name);
};

/* Scrolls on phone and tablet, only when the text does not fit */
const Marquee = ({ children, className = "" }) => {
  const boxRef = useRef(null);
  const textRef = useRef(null);
  const [shift, setShift] = useState(0);

  useEffect(() => {
    const measure = () => {
      if (!boxRef.current || !textRef.current) return;
      const extra = textRef.current.scrollWidth - boxRef.current.clientWidth;
      setShift(extra > 2 ? extra : 0);
    };

    measure();
    document.fonts?.ready.then(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(boxRef.current);
    return () => observer.disconnect();
  }, [children]);

  return (
    <div
      ref={boxRef}
      className={`overflow-hidden whitespace-nowrap ${className}`}
    >
      <span
        ref={textRef}
        className={`inline-block lg:block lg:truncate ${shift ? "queue-marquee" : ""}`}
        style={{
          "--shift": `-${shift}px`,
          "--time": `${Math.max(6, shift / 18)}s`,
        }}
      >
        {children}
      </span>
    </div>
  );
};

const Status = ({ icon: Icon, title, message, spin, color = GOLD }) => (
  <div className="flex min-w-0 items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-6">
    <Icon
      size={24}
      className={`shrink-0 ${spin ? "animate-spin" : ""}`}
      style={{ color }}
    />
    <div className="min-w-0">
      <h3 className="text-base font-semibold text-white/90">{title}</h3>
      <p className="mt-1 break-words text-sm text-white/50">{message}</p>
    </div>
  </div>
);

const UpNext = ({ id }) => {
  const { loadSong } = useContext(SongActionContext);

  const {
    queue,
    playListId,
    playListLoading,
    playListError,
    playListErrorData,
    playListFetching,
    deleteSongFromQueue,
  } = useContext(QueueContext);

  const handleClick = (songId) => {
    deleteSongFromQueue(songId);

    // Preserve existing URL synchronization.
    const url = new URL(window.location.href);
    url.searchParams.set("v", songId);

    if (playListId) {
      url.searchParams.set("p", playListId);
    } else {
      url.searchParams.delete("p");
    }

    window.history.replaceState(window.history.state, "", url);

    loadSong(songId, playListId);
  };

  if (playListFetching || playListLoading) {
    return (
      <Status
        icon={LoaderCircle}
        spin
        title="Loading your queue"
        message="New recommendations are being fetched."
      />
    );
  }

  if (playListError) {
    return (
      <Status
        icon={AlertCircle}
        color="#FCA5A5"
        title="Unable to load your queue"
        message={String(playListErrorData || "Please try again later.")}
      />
    );
  }

  if (!queue?.length) {
    return (
      <Status
        icon={Sparkles}
        title="Your queue is empty"
        message="Recommended songs will appear here."
      />
    );
  }

  return (
    <div className="min-w-0 text-white">
      <p className="mb-3 text-center text-sm font-medium text-white/50 lg:text-right">
        {queue.length} {queue.length === 1 ? "track" : "tracks"}
      </p>

      <ul className="space-y-2">
        {queue.map((song) => {
          const title = textOf(song.title) || "Unknown track";
          const artists = artistsOf(song);
          const duration = textOf(song.duration);

          return (
            <li key={song.id}>
              <div
                role="button"
                tabIndex={0}
                aria-label={`Play ${title}`}
                onClick={() => handleClick(song.id)}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key !== "Enter" && e.key !== " ") return;
                  e.preventDefault();
                  handleClick(song.id);
                }}
                className="group flex min-w-0 cursor-pointer items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.035] p-2 transition hover:border-[#DEC35F]/40 hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DEC35F]/70 active:scale-[0.985] sm:gap-5 sm:p-3 lg:gap-4"
              >
                <img
                  src={thumbnailOf(song)}
                  alt=""
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="h-[68px] w-[68px] shrink-0 rounded-xl object-cover shadow-[0_6px_18px_rgba(0,0,0,0.4)] sm:h-24 sm:w-24 lg:h-16 lg:w-16"
                />

                <div className="min-w-0 flex-1 text-left">
                  <Marquee className="text-[15px] font-semibold leading-6 text-[#FFF8EB] sm:text-lg lg:text-base">
                    {title}
                  </Marquee>

                  {artists.length > 0 && (
                    <Marquee className="mt-0.5 text-[13px] leading-5 text-white/55 sm:text-[15px] lg:text-sm">
                      {artists.map((artist, i) => (
                        <React.Fragment key={artist.id || artist.name}>
                          {i > 0 && ", "}
                          {artist.id ? (
                            /* Clickable on laptop/PC only; on touch sizes a tap plays the song */
                            <Link
                              to={`/artist/${encodeURIComponent(artist.id)}`}
                              onClick={(e) => e.stopPropagation()}
                              className="pointer-events-none hover:text-[#DEC35F] hover:underline lg:pointer-events-auto"
                            >
                              {artist.name}
                            </Link>
                          ) : (
                            artist.name
                          )}
                        </React.Fragment>
                      ))}
                    </Marquee>
                  )}
                </div>

                {duration && (
                  <span className="hidden shrink-0 text-sm tabular-nums text-white/40 sm:block">
                    {duration}
                  </span>
                )}

                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#DEC35F]/10 text-[#DEC35F] sm:h-11 sm:w-11 lg:h-9 lg:w-9"
                >
                  <Play size={15} fill="currentColor" />
                </span>
              </div>
            </li>
          );
        })}
      </ul>

      <style>{`
        @media (max-width: 1023px) {
          .queue-marquee {
            animation: queue-marquee var(--time) linear infinite alternate;
          }
        }

        @keyframes queue-marquee {
          0%, 15% { transform: translateX(0); }
          85%, 100% { transform: translateX(var(--shift)); }
        }

        @media (prefers-reduced-motion: reduce) {
          .queue-marquee { animation: none; }
        }
      `}</style>
    </div>
  );
};

export default UpNext;