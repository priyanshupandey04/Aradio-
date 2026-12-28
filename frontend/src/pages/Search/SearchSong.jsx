import { useInfiniteQuery } from "@tanstack/react-query";
import React, { useCallback, useEffect, useMemo } from "react";
import { RefreshCw, SearchX } from "lucide-react";
import VirtualSongList from "../../components/VirtualList";
import API_URL from "../../../config/api";

const GOLD = "#DEC35F";

const Bar = ({ className = "" }) => (
  <div className={`animate-pulse rounded-md bg-white/[0.07] ${className}`} />
);

// Fills the frame like the real list: one song per row.
const SongListSkeleton = () => (
  <div className="h-full w-full overflow-hidden px-2 pt-2 sm:px-3">
    <div className="flex w-full flex-col gap-2.5 px-1">
      {Array.from({ length: 10 }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-4 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3"
        >
          <Bar className="h-4 w-6 shrink-0" />
          <Bar className="h-[84px] w-[84px] shrink-0 rounded-lg" />
          <div className="flex-1 space-y-2.5">
            <Bar className="h-3.5 w-2/5" />
            <Bar className="h-3 w-1/3" />
            <Bar className="h-3 w-1/5" />
          </div>
          <Bar className="h-3.5 w-10 shrink-0" />
        </div>
      ))}
    </div>
  </div>
);

const SearchSong = React.memo(({ queryFromURL, setCorrectedQuery }) => {
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteQuery({
    queryKey: ["search", "songs", queryFromURL],

    queryFn: async ({ pageParam }) => {
      const response = await fetch(
        `${API_URL}/api/v1/search/song/?q=${encodeURIComponent(
          queryFromURL,
        )}&token=${encodeURIComponent(pageParam || "")}`,
      );

      if (!response.ok) {
        throw new Error("Failed to fetch search results");
      }

      return response.json();
    },

    // First request has no continuation token
    initialPageParam: "",

    // React Query will use this token for the next request
    getNextPageParam: (page) => {
      return page?.data?.continuationToken || undefined;
    },

    enabled: !!queryFromURL.trim(),

    staleTime: 10 * 60 * 60 * 1000,
  });

  // Tell the parent about the "did you mean" query. Done in an effect (never
  // during render), and only from the first page.
  const correctedQuery = data?.pages?.[0]?.data?.correctedQuery;

  useEffect(() => {
    setCorrectedQuery?.(correctedQuery || null);
  }, [correctedQuery, setCorrectedQuery]);

  const songs = useMemo(() => {
    const map = new Map();

    data?.pages?.forEach((page) => {
      page?.data?.formattedSongs?.forEach((song) => {
        if (!song?.id) return;
        map.set(song.id, song);
      });
    });

    return Array.from(map.values());
  }, [data]);

  const handleLoadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (isLoading) return <SongListSkeleton />;

  if (isError) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
        <SearchX size={30} className="mb-3" style={{ color: GOLD }} />
        <h3 className="text-base font-bold text-white">
          Couldn’t load songs
        </h3>
        <p className="mt-1 max-w-sm text-sm text-white/50">
          {error?.message || "Something went wrong while searching."}
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-[#17120B] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DEC35F]/70 active:scale-95"
          style={{ backgroundColor: GOLD }}
        >
          <RefreshCw size={15} />
          Try again
        </button>
      </div>
    );
  }

  if (!songs.length) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
        <SearchX size={30} className="mb-3 text-white/30" />
        <h3 className="text-base font-bold text-white">No songs found</h3>
        <p className="mt-1 max-w-sm text-sm text-white/50">
          Nothing matched “{queryFromURL}”. Try another spelling or a different
          keyword.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      {/* slim status line (a thin gold bar pulses while refreshing) */}
      <div className="flex w-full shrink-0 items-center justify-between px-5 pb-1 pt-3 sm:px-6">
        <p className="text-xs tabular-nums text-white/40">
          {songs.length}
          {hasNextPage ? "+" : ""} {songs.length === 1 ? "song" : "songs"}
        </p>

        <span
          aria-hidden="true"
          className={`h-0.5 w-16 rounded-full transition-opacity duration-300 ${
            isFetching && !isFetchingNextPage
              ? "animate-pulse opacity-100"
              : "opacity-0"
          }`}
          style={{ backgroundColor: GOLD }}
        />
      </div>

      <div className="min-h-0 flex-1">
        <VirtualSongList
          items={songs}
          hasNextPage={hasNextPage}
          handleLoadMore={handleLoadMore}
          isFetchingNextPage={isFetchingNextPage}
          type="songs"
        />
      </div>
    </div>
  );
});

SearchSong.displayName = "SearchSong";

export default SearchSong;