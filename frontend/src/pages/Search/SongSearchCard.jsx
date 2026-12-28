import React, { useContext, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Headphones, Music2 } from "lucide-react";
import { SongActionContext } from "../../contexts/songActionContext";
import { maxChar } from "../../utils/maxChar";

const GOLD = "#DEC35F";
const DURATION_RE = /^\d{1,2}:\d{2}$/;

// Three gold bars that dance while this song is the one playing.
const PlayingBars = () => (
  <span aria-hidden="true" className="flex h-4 items-end gap-[3px]">
    {[0, 1, 2].map((i) => (
      <motion.span
        key={i}
        className="w-[3px] origin-bottom rounded-full"
        style={{ height: "100%", backgroundColor: GOLD }}
        animate={{ scaleY: [0.3, 1, 0.5, 0.9, 0.3] }}
        transition={{
          duration: 1.1 + i * 0.15,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
    ))}
  </span>
);

// Pick the smallest thumbnail that is still at least `min` px wide.
const pickThumbnail = (thumbnails, min = 120) => {
  if (!Array.isArray(thumbnails) || thumbnails.length === 0) return null;

  const sorted = [...thumbnails]
    .filter((t) => t?.url)
    .sort((a, b) => (a.width || 0) - (b.width || 0));

  return (
    (sorted.find((t) => (t.width || 0) >= min) || sorted.at(-1))?.url || null
  );
};

/**
 * Builds the metadata list (artists / album) from either shape:
 *  1. Old shape: item.flexColumn  (+ item.fixedColumns for duration)
 *  2. New shape: item.artists[], item.album, item.duration
 */
const buildSongData = (item) => {
  const flexColumn = Array.isArray(item?.flexColumn) ? item.flexColumn : [];
  const hasFlexColumn = flexColumn.length > 0;

  // ---------- OLD SHAPE ----------
  if (hasFlexColumn) {
    const playsItem = flexColumn.find((entry) =>
      entry?.title?.toLowerCase().includes("plays"),
    );

    const durationItem = item?.fixedColumns?.[0]?.title
      ? item.fixedColumns[0]
      : flexColumn.find((entry) =>
          DURATION_RE.test(entry?.title?.trim() || ""),
        );

    const contentItems = flexColumn.filter((entry) => {
      const title = entry?.title?.trim() || "";
      if (!title) return false;
      if (title.toLowerCase().includes("plays")) return false;
      if (DURATION_RE.test(title)) return false;
      return true;
    });

    // Preserve API separators; only add a default one when none was given.
    const metadata = [];
    let pendingSeparator = "";

    contentItems.forEach((entry) => {
      const title = entry?.title?.trim() || "";

      if (/^[,&·|]+$/.test(title)) {
        pendingSeparator = title;
        return;
      }

      metadata.push({
        ...entry,
        separator: metadata.length > 0 ? pendingSeparator || "·" : "",
      });
      pendingSeparator = "";
    });

    return {
      metadata,
      plays: playsItem?.title || "",
      duration: durationItem?.title || item?.duration || "",
    };
  }

  // ---------- NEW SHAPE ----------
  const metadata = [];

  (Array.isArray(item?.artists) ? item.artists : []).forEach((artist) => {
    if (!artist?.name) return;

    metadata.push({
      title: artist.name,
      endPoint: artist.id,
      browseType: "MUSIC_PAGE_TYPE_ARTIST",
      separator: metadata.length > 0 ? "," : "",
    });
  });

  if (item?.album?.name) {
    metadata.push({
      title: item.album.name,
      endPoint: item.album.id,
      browseType: "MUSIC_PAGE_TYPE_ALBUM",
      separator: metadata.length > 0 ? "·" : "",
    });
  }

  return {
    metadata,
    plays: "",
    duration: item?.duration || item?.fixedColumns?.[0]?.title || "",
  };
};

const linkClass =
  "rounded-sm underline-offset-4 transition-colors duration-150 hover:text-[#DEC35F] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DEC35F]/70";

const renderSeparator = (separator) => {
  if (!separator) return null;

  const value = separator.trim();

  if (value.includes("&")) {
    return <span className="whitespace-pre">{" & "}</span>;
  }

  if (value.includes(",")) {
    return <span className="whitespace-pre">, </span>;
  }

  return (
    <span className="mx-1.5 text-white/25" aria-hidden="true">
      ·
    </span>
  );
};

const renderMetadataItem = (entry, index) => {
  const isArtist = entry?.browseType === "MUSIC_PAGE_TYPE_ARTIST";
  const isAlbum = entry?.browseType === "MUSIC_PAGE_TYPE_ALBUM";

  let content = <span>{entry.title}</span>;

  if ((isArtist || isAlbum) && entry?.endPoint) {
    content = (
      <Link
        to={`/${isArtist ? "artist" : "album"}/${entry.endPoint}`}
        onClick={(event) => event.stopPropagation()}
        className={linkClass}
      >
        {entry.title}
      </Link>
    );
  }

  return (
    <React.Fragment key={`${entry.endPoint || entry.title}-${index}`}>
      {renderSeparator(entry.separator)}
      {content}
    </React.Fragment>
  );
};

const SongSearchCard = React.memo(({ item, handleClick }) => {
  const { currentPlayingVideoId } = useContext(SongActionContext);
  const [imgIndex, setImgIndex] = useState(0);

  const isPlaying = currentPlayingVideoId === item?.id;

  // Candidates in order: true 16:9 video frame (no black bars), then the
  // thumbnail supplied by the API. Falls through on load error.
  const thumbnailCandidates = [
    item?.id ? `https://i.ytimg.com/vi/${item.id}/mqdefault.jpg` : null,
    pickThumbnail(item?.thumbnail),
  ].filter(Boolean);

  const thumbnail = thumbnailCandidates[imgIndex] || null;

  const { metadata, plays, duration } = buildSongData(item);

  const clickable = typeof handleClick === "function";

  const handleKeyDown = (event) => {
    if (!clickable || event.target !== event.currentTarget) return;

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleClick();
    }
  };

  return (
    <div
      role={clickable ? "button" : undefined}
      tabIndex={clickable ? 0 : undefined}
      aria-current={isPlaying ? "true" : undefined}
      onClick={() => handleClick?.()}
      onKeyDown={handleKeyDown}
      className={`group relative flex w-full min-w-0 items-center gap-3 rounded-xl px-3 py-3 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DEC35F]/70 sm:gap-4 sm:px-4 ${
        clickable ? "cursor-pointer" : ""
      } ${isPlaying ? "bg-[#DEC35F]/[0.09]" : ""}`}
    >
      {/* Active-track marker */}
      <span
        aria-hidden="true"
        className={`absolute inset-y-3 left-0 w-[3px] rounded-full transition-opacity duration-200 ${
          isPlaying ? "opacity-100" : "opacity-0"
        }`}
        style={{ backgroundColor: GOLD }}
      />

      {/* Artwork */}
      <div className="relative flex h-[58px] w-[58px] shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#181818] ring-1 ring-white/10 sm:h-[68px] sm:w-[68px]">
        {thumbnail ? (
          <img
            key={thumbnail}
            src={thumbnail}
            alt={item?.title || "Song"}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setImgIndex((i) => i + 1)}
            className={`h-full w-full object-cover transition duration-300 ${
              isPlaying ? "scale-105 opacity-60" : "group-hover:scale-105"
            }`}
          />
        ) : (
          <Music2 size={22} className="text-white/25" />
        )}

        {isPlaying && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/35">
            <PlayingBars />
          </div>
        )}
      </div>

      {/* Title and metadata */}
      <div className="min-w-0 flex-1 py-0.5">
        <p
          title={item?.title || ""}
          className={`truncate text-[14px] font-semibold leading-5 tracking-[-0.015em] sm:text-[15px] ${
            isPlaying ? "text-[#DEC35F]" : "text-[#f4f2ea]"
          }`}
        >
          {maxChar(item?.title || "Unknown song", 80)}
        </p>

        {metadata.length > 0 && (
          <div className="mt-1 flex min-w-0 flex-wrap items-center text-[12px] leading-[1.65] text-white/55 sm:text-[13px]">
            {metadata.map(renderMetadataItem)}
          </div>
        )}

        {plays && (
          <div className="mt-1 flex items-center gap-1.5 text-[11px] tracking-wide text-white/40">
            <Headphones size={12} strokeWidth={1.7} />
            <span>{plays}</span>
          </div>
        )}
      </div>

      {/* Duration */}
      {duration && (
        <span className="shrink-0 pl-2 text-xs tabular-nums text-white/50 sm:text-sm">
          {duration}
        </span>
      )}
    </div>
  );
});

SongSearchCard.displayName = "SongSearchCard";

export default SongSearchCard;
