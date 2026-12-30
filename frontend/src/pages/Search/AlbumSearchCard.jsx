import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Disc3 } from "lucide-react";

import MarqueeText, { mediumArt } from "@/components/MarqueeText";

const GOLD = "#DEC35F";

const AlbumSearchCard = React.memo(({ item: album }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const id = album?.id;
  const title = album?.title || "Untitled album";

  // Backend sends several sizes: [544, 226, 120, 60]. 226px is sharp enough
  // for a 64px thumbnail on high-DPI screens without wasting bandwidth.
  const imageUrl = album?.thumbnail?.[1]?.url || album?.thumbnail?.[0]?.url;

  const artist = album?.author?.name;
  const year = album?.year;

  // "Album", "Single", "EP"... whatever the backend calls it.
  const kind = album?.itemType
    ? album.itemType.charAt(0).toUpperCase() + album.itemType.slice(1)
    : "Album";

  const subline = [artist, year].filter(Boolean).join(" · ");

  const content = (
    <>
      {/* gold accent bar on hover */}
      <span
        aria-hidden="true"
        className="absolute left-0 top-1/2 h-0 w-[3px] -translate-y-1/2 rounded-full bg-[#DEC35F] transition-all duration-200 group-hover:h-8"
      />

      {/* cover art */}
      <span className="relative flex h-16 w-16 max-sm:h-[52px] max-sm:w-[52px] shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#181818] ring-1 ring-white/10">
        {imageUrl && !imgFailed ? (
          <img
            src={mediumArt(imageUrl)}
            alt={title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
          />
        ) : (
          <Disc3 size={24} className="text-white/25" />
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <MarqueeText className="text-sm font-semibold leading-5 sm:leading-6 text-white/95 sm:text-base">{title}</MarqueeText>

          <span
            className="hidden shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold sm:inline-block"
            style={{ color: GOLD, borderColor: "rgba(222,195,95,0.35)" }}
          >
            {kind}
          </span>
        </span>

        {subline && (
          <MarqueeText className="mt-1 text-xs leading-[18px] sm:mt-1.5 sm:leading-5 text-white/60 sm:text-sm">{subline}</MarqueeText>
        )}
      </span>

      <ArrowUpRight
        size={18}
        className="mr-1 hidden shrink-0 text-white/25 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#DEC35F] sm:block"
      />
    </>
  );

  const cardClass =
    "group relative flex h-[72px] sm:h-[88px] w-full cursor-pointer items-center gap-3 overflow-hidden rounded-xl px-2 sm:gap-4 sm:px-3 transition-colors duration-150 hover:bg-white/[0.06] active:bg-white/[0.09] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DEC35F]/70";

  // No id means there is nowhere to go, so render a plain row.
  if (!id) return <div className={cardClass}>{content}</div>;

  return (
    <Link to={`/album/${encodeURIComponent(id)}`} className={cardClass}>
      {content}
    </Link>
  );
});

AlbumSearchCard.displayName = "AlbumSearchCard";

export default AlbumSearchCard;