import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, ListMusic } from "lucide-react";

import MarqueeText, { mediumArt } from "@/components/MarqueeText";

const GOLD = "#DEC35F";

const FeaturedPlayListSearchCard = React.memo(({ playList }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const id = playList?.id;
  const title = playList?.title || "Untitled playlist";
  const author = playList?.author?.name || "Featured playlist";
  const numOfSongs = playList?.numOfSongs; // e.g. "91 songs"

  // Backend sends square art in 4 sizes: [544, 226, 120, 60].
  // 226px stays sharp for a 64px cover on high-DPI screens.
  const imageUrl =
    playList?.thumbnail?.[1]?.url || playList?.thumbnail?.[0]?.url;

  const content = (
    <>
      {/* gold accent bar on hover */}
      <span
        aria-hidden="true"
        className="absolute left-0 top-1/2 h-0 w-[3px] -translate-y-1/2 rounded-full bg-[#DEC35F] transition-all duration-200 group-hover:h-8"
      />

      {/* square cover */}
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
          <ListMusic size={24} className="text-white/25" />
        )}
      </span>

      <span className="min-w-0 flex-1">
        <MarqueeText className="text-sm font-semibold leading-5 sm:leading-6 text-white/95 sm:text-base">{title}</MarqueeText>

        <MarqueeText className="mt-1 text-xs leading-[18px] sm:mt-1.5 sm:leading-5 text-white/60 sm:text-sm">
          {author}
          {numOfSongs && <span className="sm:hidden"> · {numOfSongs}</span>}</MarqueeText>
      </span>

      {/* song count (desktop) */}
      {numOfSongs && (
        <span
          className="hidden shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold sm:inline-flex"
          style={{ color: GOLD, borderColor: "rgba(222,195,95,0.35)" }}
        >
          <ListMusic size={12} />
          {numOfSongs}
        </span>
      )}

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
    <Link to={`/playlist/${encodeURIComponent(id)}`} className={cardClass}>
      {content}
    </Link>
  );
});

FeaturedPlayListSearchCard.displayName = "FeaturedPlayListSearchCard";

export default FeaturedPlayListSearchCard;