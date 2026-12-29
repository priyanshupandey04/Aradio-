import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Maximize2, Minimize2 } from "lucide-react";
import Lyrics from "@/components/Lyrics";

const ExpandableLyrics = (props) => {
  const slotRef = useRef(null);
  const [expanded, setExpanded] = useState(false);
  // One box that is moved between the page and <body>, so Lyrics never restarts.
  const [host] = useState(() => document.createElement("div"));

  useLayoutEffect(() => {
    // "song-page" keeps the phone font in full screen.
    host.className = expanded
      ? "song-page lyrics-box lyrics-full"
      : "lyrics-box";
    (expanded ? document.body : slotRef.current).appendChild(host);
  }, [expanded, host]);

  useLayoutEffect(() => () => host.remove(), [host]);

  // Full screen: Esc minimizes and the page behind stays still.
  useEffect(() => {
    if (!expanded) return undefined;

    const onKey = (e) => e.key === "Escape" && setExpanded(false);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [expanded]);

  const Icon = expanded ? Minimize2 : Maximize2;
  const label = expanded ? "Minimize lyrics" : "Maximize lyrics";

  return (
    <div ref={slotRef} className="h-full w-full">
      {createPortal(
        <>
          <Lyrics {...props} />
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-label={label}
            title={label}
            className="lyrics-toggle flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/70 text-white/80 shadow-lg backdrop-blur transition hover:text-[#DEC35F] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DEC35F]/70"
          >
            <Icon size={18} />
          </button>

          <style>{`
            .lyrics-box { position: relative; height: 100%; width: 100%; }
            .lyrics-toggle { position: absolute; right: 14px; bottom: 14px; z-index: 40; }

            .lyrics-full {
              position: fixed; inset: 0; z-index: 9999; height: 100dvh;
              box-sizing: border-box; background: #0B0A07;
              padding: env(safe-area-inset-top) 0 env(safe-area-inset-bottom);
            }
            .lyrics-full > div:first-child { border: 0; border-radius: 0; }
            .lyrics-full .lyrics-toggle { bottom: calc(18px + env(safe-area-inset-bottom)); }
            .lyrics-full [role="region"] > div { max-width: 900px; margin-inline: auto; }

            /* Lyric sizes: synced lines, then plain text */
            .lyrics-box [role="region"] button > span.block { font-size: 22px; line-height: 1.3; }
            .lyrics-box [role="region"] p.whitespace-pre-line { font-size: 17px; }
            .lyrics-full [role="region"] button > span.block { font-size: 28px; }
            .lyrics-full [role="region"] p.whitespace-pre-line { font-size: 20px; }

            @media (min-width: 640px) {
              .lyrics-box [role="region"] button > span.block { font-size: 30px; }
              .lyrics-box [role="region"] p.whitespace-pre-line { font-size: 21px; }
              .lyrics-full [role="region"] button > span.block { font-size: 40px; }
              .lyrics-full [role="region"] p.whitespace-pre-line { font-size: 26px; }
            }

            @media (min-width: 1024px) {
              .lyrics-box [role="region"] button > span.block { font-size: 28px; }
              .lyrics-full [role="region"] button > span.block { font-size: 46px; }
              .lyrics-full [role="region"] p.whitespace-pre-line { font-size: 30px; }
            }

            @media (max-width: 639px) {
              .lyrics-box * { text-align: center !important; }
              .lyrics-box [role="region"] button { transform-origin: center !important; }
            }
          `}</style>
        </>,
        host,
      )}
    </div>
  );
};

export default ExpandableLyrics;