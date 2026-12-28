import { useInfiniteQuery } from "@tanstack/react-query";
import React, { useCallback, useEffect, useMemo } from "react";
import { RefreshCw, SearchX } from "lucide-react";
import VirtualSongList from "../../components/VirtualList";
import API_URL from "../../../config/api";

const GOLD = "#DEC35F";

const Bar = ({ className = "" }) => (
  <div className={`animate-pulse rounded-md bg-white/[0.07] ${className}`} />
);

// Same size as the real card: h-20 row, 64px square cover.
const FeaturedListSkeleton = () => (
  <div className="h-full w-full overflow-hidden px-2 pt-2 sm:px-3">
    <div className="flex w-full flex-col gap-2.5 px-1">
      {Array.from({ length: 10 }).map((_, i) => (
        <div
          key={i}
          className="flex h-20 items-center gap-4 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3"
        >
          <div className="h-16 w-16 shrink-0 animate-pulse rounded-lg bg-white/[0.07]" />
          <div className="flex-1 space-y-2.5">
            <Bar className="h-3.5 w-1/2" />
            <Bar className="h-3 w-1/4" />
          </div>
          <Bar className="hidden h-6 w-20 shrink-0 rounded-full sm:block" />
        </div>
      ))}
    </div>
  </div>
);

const SearchFeaturedPlayLists = React.memo(
  ({ queryFromURL, setCorrectedQuery }) => {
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
      queryKey: ["search", "FeaturedPlaylists", queryFromURL],

      queryFn: async ({ pageParam }) => {
        const response = await fetch(
          `${API_URL}/api/v1/search/featuredPlaylists`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              q: queryFromURL,
              token: pageParam,
            }),
          },
        );

        if (!response.ok) {
          throw new Error("Failed to fetch search results");
        }

        const result = await response.json();

        if (result?.success === false) {
          throw new Error("Failed to fetch search results");
        }

        // Each page is the inner `data` object:
        // { data: [...playlists], continuationToken, correctedQuery }
        return result?.data;
      },

      // First request has no continuation token
      initialPageParam: "",

      // React Query will use this token for the next request
      getNextPageParam: (page) => page?.continuationToken || undefined,

      enabled: !!queryFromURL?.trim(),

      staleTime: 10 * 60 * 60 * 1000,
    });

    // Tell the parent about the "did you mean" query. Done in an effect (never
    // during render), and only from the first page.
    const correctedQuery = data?.pages?.[0]?.correctedQuery;

    useEffect(() => {
      setCorrectedQuery?.(correctedQuery || null);
    }, [correctedQuery, setCorrectedQuery]);

    const playLists = useMemo(() => {
      const map = new Map();

      data?.pages?.forEach((page) => {
        page?.data?.forEach((playlist) => {
          if (!playlist?.id) return;
          map.set(playlist.id, playlist);
        });
      });

      return Array.from(map.values());
    }, [data]);

    const handleLoadMore = useCallback(() => {
      if (hasNextPage && !isFetchingNextPage && !isFetching) {
        fetchNextPage();
      }
    }, [hasNextPage, isFetchingNextPage, isFetching, fetchNextPage]);

    if (isLoading) return <FeaturedListSkeleton />;

    if (isError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
          <SearchX size={30} className="mb-3" style={{ color: GOLD }} />
          <h3 className="text-base font-bold text-white">
            Couldn’t load featured playlists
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

    if (!playLists.length) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
          <SearchX size={30} className="mb-3 text-white/30" />
          <h3 className="text-base font-bold text-white">
            No featured playlists found
          </h3>
          <p className="mt-1 max-w-sm text-sm text-white/50">
            Nothing matched “{queryFromURL}”. Try another spelling or a
            different keyword.
          </p>
        </div>
      );
    }

    return (
      <div className="flex h-full min-h-0 w-full flex-col">
        {/* slim status line (a thin gold bar pulses while refreshing) */}
        <div className="flex w-full shrink-0 items-center justify-between px-5 pb-1 pt-3 sm:px-6">
          <p className="text-xs tabular-nums text-white/40">
            {playLists.length}
            {hasNextPage ? "+" : ""}{" "}
            {playLists.length === 1
              ? "featured playlist"
              : "featured playlists"}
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
            items={playLists}
            hasNextPage={hasNextPage}
            handleLoadMore={handleLoadMore}
            isFetchingNextPage={isFetchingNextPage}
            type="featuredPlaylists"
          />
        </div>
      </div>
    );
  },
);

SearchFeaturedPlayLists.displayName = "SearchFeaturedPlayLists";

export default SearchFeaturedPlayLists;