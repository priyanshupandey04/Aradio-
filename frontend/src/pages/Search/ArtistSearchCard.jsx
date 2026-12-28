import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

const GOLD = "#DEC35F";

const initialsOf = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

// "Artist • 647M monthly audience" -> { kind: "Artist", detail: "647M monthly audience" }
const parseText = (text) => {
  const parts = String(text || "")
    .split(/[•·]/)
    .map((t) => t.trim())
    .filter(Boolean);

  if (!parts.length) return { kind: "", detail: "" };

  if (/^artist$/i.test(parts[0])) {
    return { kind: "Artist", detail: parts.slice(1).join(" · ") };
  }

  return { kind: "", detail: parts.join(" · ") };
};

const ArtistSearchCard = React.memo(({ item: artist }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const id = artist?.id;
  const name = artist?.name || "Unknown artist";

  // Backend sends { thumbnail: { contents: [{ url, width, height }, ...] } }
  const imageUrl =
    artist?.thumbnail?.contents?.[0]?.url || artist?.thumbnail?.[0]?.url;

  const { kind, detail } = parseText(artist?.text);

  const content = (
    <>
      {/* gold accent bar on hover */}
      <span
        aria-hidden="true"
        className="absolute left-0 top-1/2 h-0 w-[3px] -translate-y-1/2 rounded-full bg-[#DEC35F] transition-all duration-200 group-hover:h-8"
      />

      {/* round avatar (initials if there is no image or it fails to load) */}
      <span
        className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full text-base font-extrabold ring-1 ring-white/10"
        style={{ color: GOLD, backgroundColor: "rgba(222,195,95,0.12)" }}
      >
        {imageUrl && !imgFailed ? (
          <img
            src={imageUrl}
            alt={name}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
          />
        ) : (
          initialsOf(name)
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-[15px] font-semibold text-white/95 transition-colors group-hover:text-white sm:text-base">
            {name}
          </span>

          {kind && (
            <span
              className="hidden shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold sm:inline-block"
              style={{ color: GOLD, borderColor: "rgba(222,195,95,0.35)" }}
            >
              {kind}
            </span>
          )}
        </span>

        {detail && (
          <span className="mt-0.5 block truncate text-xs text-white/45 sm:text-[13px]">
            {detail}
          </span>
        )}
      </span>

      <ArrowUpRight
        size={18}
        className="mr-1 hidden shrink-0 text-white/25 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#DEC35F] sm:block"
      />
    </>
  );

  const cardClass =
    "group relative flex h-20 w-full cursor-pointer items-center gap-4 rounded-xl px-3 transition-colors duration-150 hover:bg-white/[0.06] active:bg-white/[0.09] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DEC35F]/70";

  // No id means there is nowhere to go, so render a plain row.
  if (!id) return <div className={cardClass}>{content}</div>;

  return (
    <Link to={`/artist/${encodeURIComponent(id)}`} className={cardClass}>
      {content}
    </Link>
  );
});

ArtistSearchCard.displayName = "ArtistSearchCard";

export default ArtistSearchCard;