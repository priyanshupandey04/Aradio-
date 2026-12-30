import React, {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowUp, LoaderCircle, Play, SearchX } from "lucide-react";
import SongSearchCard from "../pages/Search/SongSearchCard";
import ArtistSearchCard from "../pages/Search/ArtistSearchCard";
import AlbumSearchCard from "../pages/Search/AlbumSearchCard";
import PlayListSearchCard from "../pages/Search/PlayListSearchCard";
import FeaturedPlayListSearchCard from "../pages/Search/FeaturedPlayListSearchCard";
import { SongActionContext } from "../contexts/songActionContext";

const GOLD = "#DEC35F";

// First guess for a row's height (80px card + border + gap). The real height
// is measured after render.
const ESTIMATE_SIZE = {
  songs: 104,
  artists: 102,
  albums: 102,
  playlists: 102,
  featuredPlaylists: 102,
};

const END_TEXT = {
  songs: "That’s all the songs",
  artists: "That’s all the artists",
  albums: "That’s all the albums",
  playlists: "That’s all the playlists",
  featuredPlaylists: "That’s all the featured playlists",
};

// Start loading the next page when the viewer is this close to the end.
const LOAD_AHEAD = 6;

// Show the "back to top" button after this much scrolling.
const SHOW_TOP_AFTER = 900;

const SCROLL_CSS = `
  .vl-scroll {
    scrollbar-width: thin;
    scrollbar-color: rgba(222, 195, 95, 0.55) transparent;
  }
  .vl-scroll::-webkit-scrollbar { width: 8px; }
  .vl-scroll::-webkit-scrollbar-track { background: transparent; }
  .vl-scroll::-webkit-scrollbar-thumb {
    background: rgba(222, 195, 95, 0.45);
    border-radius: 999px;
  }
  .vl-scroll::-webkit-scrollbar-thumb:hover {
    background: rgba(222, 195, 95, 0.8);
  }
  @media (max-width: 639px) {
    .vl-scroll { scrollbar-width: none; }
    .vl-scroll::-webkit-scrollbar { display: none; }
  }
`;

const CARD_SHELL =
  "overflow-hidden rounded-xl border border-white/[0.07] bg-white/[0.03] transition-colors duration-150 hover:border-[#DEC35F]/30 hover:bg-white/[0.07]";

/* ------------------------------------------------------------------ */
/* One row. Memoized, so scrolling only renders rows that enter view.  */
/* ------------------------------------------------------------------ */
const RowContent = React.memo(({ type, item, index, onSelectSong }) => {
  const { currentPlayingVideoId } = useContext(SongActionContext);
  const isPlaying = type === "songs" && currentPlayingVideoId === item?.id;

  switch (type) {
    case "songs":
      return (
        <div
          className={`group relative flex cursor-pointer items-center hover:bg-[linear-gradient(90deg,rgba(222,195,95,0.10),rgba(255,255,255,0.03)_65%)] ${CARD_SHELL} ${
            isPlaying
              ? "!border-[#DEC35F]/50 lg:shadow-[inset_0_0_32px_rgba(222,195,95,0.14)] bg-[linear-gradient(90deg,rgba(222,195,95,0.16),rgba(222,195,95,0.04)_70%)]"
              : "lg:hover:shadow-[inset_0_0_28px_rgba(222,195,95,0.09)]"
          }`}
        >
          {/* laptop/PC: a soft light sweeps across on hover */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -left-1/3 hidden w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/[0.07] to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[450%] motion-reduce:hidden lg:block"
          />
          {/* gold accent bar on hover */}
          <span
            aria-hidden="true"
            className={`absolute left-0 top-1/2 w-[3px] -translate-y-1/2 rounded-full bg-[#DEC35F] transition-all duration-200 ${
              isPlaying
                ? "h-12"
                : "h-0 opacity-0 group-hover:h-8 group-hover:opacity-100"
            }`}
          />

          {/* number (tablet and up) turns into a play icon on hover */}
          <span
            onClick={() => onSelectSong(item)}
            className="relative hidden w-12 shrink-0 items-center justify-center self-stretch sm:flex"
          >
            <span className="text-xs font-medium tabular-nums text-white/35 transition-opacity duration-150 group-hover:opacity-0">
              {String(index + 1).padStart(2, "0")}
            </span>
            <Play
              size={14}
              fill="currentColor"
              className="absolute opacity-0 transition-opacity duration-150 group-hover:opacity-100"
              style={{ color: GOLD }}
            />
          </span>

          <div className="min-w-0 flex-1">
            <SongSearchCard
              item={item}
              inRow
              handleClick={() => onSelectSong(item)}
            />
          </div>
        </div>
      );

    case "artists":
      return (
        <div className={`cursor-pointer ${CARD_SHELL}`}>
          <ArtistSearchCard item={item} />
        </div>
      );

    case "albums":
      return (
        <div className={`cursor-pointer ${CARD_SHELL}`}>
          <AlbumSearchCard item={item} />
        </div>
      );

    case "playlists":
      return (
        <div className={`cursor-pointer ${CARD_SHELL}`}>
          <PlayListSearchCard playList={item} />
        </div>
      );

    case "featuredPlaylists":
      return (
        <div className={`cursor-pointer ${CARD_SHELL}`}>
          <FeaturedPlayListSearchCard playList={item} />
        </div>
      );

    default:
      return null;
  }
});

RowContent.displayName = "RowContent";

/* ------------------------------------------------------------------ */
/* Virtual list: one item per row                                      */
/* ------------------------------------------------------------------ */
const VirtualSongList = React.memo(
  ({
    items = [],
    hasNextPage,
    handleLoadMore,
    isFetchingNextPage,
    type = "songs",
  }) => {
    const parentRef = useRef(null);
    const [showTop, setShowTop] = useState(false);

    const { loadSong, setSongData, radioRef } = useContext(SongActionContext);

    // Keep the latest context actions in a ref so the click handler below is
    // stable, and memoized rows never re-render because of the context.
    const actionsRef = useRef({});
    actionsRef.current = { loadSong, setSongData, radioRef };

    const onSelectSong = useCallback((item) => {
      const { loadSong, setSongData, radioRef } = actionsRef.current;

      radioRef.current = 0;
      loadSong(item?.id);
      setSongData(item);
    }, []);

    const rowVirtualizer = useVirtualizer({
      count: items.length,
      getScrollElement: () => parentRef.current,
      estimateSize: () => ESTIMATE_SIZE[type] ?? 92,
      overscan: 8,
      getItemKey: (index) => items[index]?.id ?? index,
    });

    const virtualItems = rowVirtualizer.getVirtualItems();
    const lastIndex = virtualItems.length
      ? virtualItems[virtualItems.length - 1].index
      : -1;

    // Infinite scroll: fetch the next page just before the user reaches the end.
    useEffect(() => {
      if (lastIndex < 0 || !hasNextPage || isFetchingNextPage || !handleLoadMore) {
        return;
      }

      if (lastIndex >= items.length - LOAD_AHEAD) {
        handleLoadMore();
      }
    }, [lastIndex, items.length, hasNextPage, isFetchingNextPage, handleLoadMore]);

    const handleScroll = useCallback(() => {
      const next = (parentRef.current?.scrollTop ?? 0) > SHOW_TOP_AFTER;
      setShowTop((prev) => (prev === next ? prev : next));
    }, []);

    const scrollToTop = useCallback(() => {
      parentRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    }, []);

    if (!items.length) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
          <SearchX size={28} className="mb-3 text-white/30" />
          <p className="text-sm text-white/55">Nothing to show here yet.</p>
        </div>
      );
    }

    return (
      <div className="relative h-full w-full">
        <div
          ref={parentRef}
          onScroll={handleScroll}
          className="vl-scroll h-full w-full overflow-y-auto overscroll-contain px-1 pt-1.5 sm:px-3 sm:pt-2"
        >
          {/* virtual window */}
          <div
            className="relative w-full"
            style={{ height: `${rowVirtualizer.getTotalSize()}px` }}
          >
            {virtualItems.map((virtualItem) => {
              const item = items[virtualItem.index];
              if (!item) return null;

              return (
                <div
                  key={virtualItem.key}
                  ref={rowVirtualizer.measureElement}
                  data-index={virtualItem.index}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    transform: `translateY(${virtualItem.start}px)`,
                  }}
                >
                  {/* bottom padding is the gap between rows */}
                  <div className="pb-2.5 sm:px-1 sm:pb-3 lg:pb-2.5">
                    <RowContent
                      type={type}
                      item={item}
                      index={virtualItem.index}
                      onSelectSong={onSelectSong}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* footer: loading / load more / end */}
          <div className="flex flex-col items-center px-3 pb-5 pt-3">
            {isFetchingNextPage ? (
              <span className="inline-flex items-center gap-2 text-sm text-white/55">
                <LoaderCircle
                  size={16}
                  className="animate-spin"
                  style={{ color: GOLD }}
                />
                Loading more…
              </span>
            ) : hasNextPage ? (
              <button
                type="button"
                onClick={handleLoadMore}
                className="inline-flex min-w-40 cursor-pointer items-center justify-center gap-2 rounded-full border border-white/15 bg-black/20 px-6 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:border-[#DEC35F]/50 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DEC35F]/70 active:scale-95"
              >
                <ArrowDown size={16} style={{ color: GOLD }} />
                Load more
              </button>
            ) : (
              <p className="text-xs text-white/35">
                {END_TEXT[type] ?? "That’s everything"}
              </p>
            )}
          </div>
        </div>

        {/* back to top */}
        <AnimatePresence>
          {showTop && (
            <motion.button
              type="button"
              onClick={scrollToTop}
              aria-label="Back to top"
              initial={{ opacity: 0, y: 16, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 380, damping: 28 }}
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.94 }}
              className="absolute bottom-3 right-3 z-20 inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-xs font-extrabold uppercase tracking-[0.12em] text-[#17120B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DEC35F]/70 sm:bottom-4 sm:right-5"
              style={{
                backgroundColor: GOLD,
                boxShadow:
                  "0 10px 30px rgba(0,0,0,0.5), 0 0 22px rgba(222,195,95,0.4)",
              }}
            >
              <ArrowUp size={15} />
              Top
            </motion.button>
          )}
        </AnimatePresence>

        <style>{SCROLL_CSS}</style>
      </div>
    );
  },
);

VirtualSongList.displayName = "VirtualSongList";

export default VirtualSongList;