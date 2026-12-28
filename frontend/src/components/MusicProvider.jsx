import React, {
  useEffect,
  useRef,
  useState,
  useMemo,
  useCallback,
} from "react";
import API_URL from "../../config/api";
import { PlayerFunctionsContext } from "../contexts/playerFunctions";
import { SongActionContext } from "../contexts/songActionContext";
import { QueueContext } from "../contexts/queueContext";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { SongDetailsContext } from "../contexts/songDetailsContext";

import { useQueryClient } from "@tanstack/react-query";

const MusicProvider = ({ children }) => {
  const player = useRef(null);
  const interval = useRef(null);
  const queryClient = useQueryClient();

  const playListContinuationToken = useRef(null);
  const fetchingPLaylistPage = useRef(0);
  const queueUpdatedTillPage = useRef(0);
  const radioRef = useRef(0);
  // 0 => radio/songs (by default)
  // 1 => album
  // 2 => playlist
  const currentSongIndex = useRef(0);

  // ============================================================
  // 🔧 UPDATED (prev song fix) — NEW REF
  // Abhi jo song chal raha hai uska queue-item object yahan store hota hai,
  // taaki Next/Prev dabane par use prevQueue (history) me daal sakein.
  // ============================================================
  const currentItemRef = useRef(null);

  const [isReady, setIsReady] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [songData, setSongData] = useState(null);

  const [queue, setQueue] = useState([]);
  const [prevQueue, setPrevQueue] = useState([]);

  const [videoId, setVideoId] = useState(null);
  const [initialVideoId, setInitialVideoId] = useState(null);
  const [playListId, setPlayListId] = useState(null);

  // ============================================================
  // ⭐ NEW/CHANGED
  // API FUNCTION
  // ============================================================

  const fetchPlaylist = useCallback(
    async (id, token) => {
      console.log("Fetching playlist data for:", {
        id,
        token,
      });

      const response = await fetch(
        `${API_URL}/api/v1/detail/song/next`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            id,
            token,
          }),
        },
      );

      if (!response.ok) {
        throw new Error("Failed to fetch playlist data");
      }
      const data = await response.json();
      if (!data?.data?.playListId) data.data.playListId = playListId;
      console.log("data = ", data);

      return data;
    },
    [playListId],
  );

  // ============================================================
  // ⭐ NEW/CHANGED
  // QUERY
  // ============================================================

  const {
    data: playListData,
    isLoading: playListLoading,
    isError: playListError,
    error: playListErrorData,
    isFetching: playListFetching,
    hasNextPage: playListHasNextPage,
    fetchNextPage: fetchContinuationPlaylist,
    isFetchingNextPage: playListFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["radio", "playlist", initialVideoId],

    queryFn: async ({ pageParam }) => {
      fetchingPLaylistPage.current++;
      console.log(
        " fetched inititated with videoId:",
        initialVideoId,
        " playListId:",
        playListId,
        " and pageParam:",
        pageParam,
      );
      return fetchPlaylist(initialVideoId, pageParam);
    },

    initialPageParam: "",

    getNextPageParam: (page) => {
      return page?.data?.continuationToken || undefined;
    },

    enabled: !!initialVideoId?.trim() && radioRef.current === 0,

    staleTime: 10 * 60 * 60 * 1000,

    onSuccess: (data) => {
      console.log("playlist data success", data);
    },
  });

  const fetchFeaturedPlaylist = async (pageParam) => {
    console.log(
      "fetchFeaturedPlaylist called with pageParam:",
      pageParam,
      " and playListId:",
      playListId,
    );

    const response = await fetch(
      `${API_URL}/api/v1/detail/playlist`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: playListId,
          token: pageParam.token,
          index: pageParam.index,
        }),
      },
    );

    const data = await response.json();

    if (data.success === false)
      throw new Error("Failed to fetch playlist  data");

    console.log("playlist  Data:", data?.data);
    return data?.data;
  };

  const {
    data: featuredPlaylistData,
    isLoading: featuredPlaylistLoading,
    isError: featuredPlaylistError,
    error: featuredPlaylistErrorData,
    isFetching: featuredPlaylistFetching,
    hasNextPage: featuredPlaylistHasNextPage,
    fetchNextPage: fetchFeaturedPlaylistContinuation,
    isFetchingNextPage: featuredPlaylistFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["featuredPlaylists", playListId],

    queryFn: async ({ pageParam }) => {
      fetchingPLaylistPage.current++;
      console.log(
        "featured playlist fetched inititated with playListId:",
        playListId,
        " and pageParam:",
        pageParam,
      );
      return await fetchFeaturedPlaylist(pageParam);
    },

    initialPageParam: {
      token: "",
      index: 0,
    },

    getNextPageParam: (page) => {
      if (page?.continuationToken) {
        return { token: page?.continuationToken, index: page?.lastIndex };
      }
      return undefined;
    },

    enabled: !!playListId?.trim() && radioRef.current === 2,

    staleTime: 10 * 60 * 60 * 1000,
  });

  useEffect(() => {
    console.log(
      "------------------playListId:",
      playListId,
      " videoId:",
      videoId,
    );
    if (!playListId) return;
    if (!videoId) return;
    console.log(
      " due to empty queue, load song with id:",
      videoId,
      " and playListId:",
      playListId,
      " queue:",
      queue,
    );
    if (queue?.length == 0 && radioRef.current === 0) {
      console.log("queue?.length == 0 and loadSong called");
      loadSong(videoId, playListId);
    }
  }, [playListId, videoId, queue?.length]);

  useEffect(() => {
    if (queue?.length > 1 || radioRef.current === 1) return;
    console.log(
      "playListHasNextPage:",
      playListHasNextPage,
      " fetchingPLaylistPage:",
      fetchingPLaylistPage.current,
      " queueUpdatedTillPage:",
      queueUpdatedTillPage.current,
      " queue:",
      queue,
      " radioRef:",
      radioRef.current,
    );
    if (fetchingPLaylistPage.current !== queueUpdatedTillPage.current) return;
    if (!playListHasNextPage) return;
    if (playListFetchingNextPage || playListFetching) return;
    console.log(
      " next page is feyched with videoId:",
      videoId,
      " and initialVideoId:",
      initialVideoId,
      " playListId:",
      playListId,
      " q = ",
      queue,
      " fetchingPLaylistPage:",
      fetchingPLaylistPage.current,
      " queueUpdatedTillPage:",
      queueUpdatedTillPage.current,
      " radioRef:",
      radioRef.current,
    );
    fetchContinuationPlaylist();
  }, [
    queue?.length,
    playListHasNextPage,
    playListFetchingNextPage,
    playListFetching,
    fetchContinuationPlaylist,
    initialVideoId,
    videoId,
    fetchingPLaylistPage.current,
    queueUpdatedTillPage.current,
  ]);

  useEffect(() => {
    console.log(
      "featuredPlaylistHasNextPage:",
      featuredPlaylistHasNextPage,
      " fetchingPLaylistPage:",
      fetchingPLaylistPage.current,
      " queueUpdatedTillPage:",
      queueUpdatedTillPage.current,
      " queue:",
      queue,
    );
    if (queue?.length > 1 || radioRef.current === 1) return;
    if (fetchingPLaylistPage.current !== queueUpdatedTillPage.current) return;
    if (!featuredPlaylistHasNextPage) return;
    if (featuredPlaylistFetchingNextPage || featuredPlaylistFetching) return;

    fetchFeaturedPlaylistContinuation();
  }, [
    queue?.length,
    featuredPlaylistHasNextPage,
    featuredPlaylistFetchingNextPage,
    featuredPlaylistFetching,
    fetchFeaturedPlaylistContinuation,
  ]);

  const {
    data: newSongData,
    isLoading: newSongLoading,
    isError: newSongError,
    error: newSongErrorData,
  } = useQuery({
    queryKey: ["song", videoId, playListId],

    queryFn: async () => {
      const response = await fetch(
        `${API_URL}/api/v1/detail/song/${videoId}`,
      );
      const data = await response.json();

      if (!data || !data?.data) {
        throw new Error("Song not found");
      }

      return data?.data;
    },
    // stale time should be 10 hours
    staleTime: 10 * 60 * 60 * 1000,

    enabled: !!videoId,
  });

  useEffect(() => {
    console.log("newSongData = ", newSongData);
    if (!newSongData) return;
    setSongData(newSongData);
  }, [newSongData]);

  // ============================================================
  // ⭐ NEW/CHANGED
  // UPDATE QUEUE AFTER QUERY SUCCESS
  // ============================================================

  useEffect(() => {
    console.log(
      "playListData = ",
      playListData?.pages?.[playListData?.pages?.length - 1]?.data,
    );
    if (!playListData) return;

    const data = playListData?.pages?.[playListData?.pages?.length - 1]?.data;

    if (!data) return;
    console.log(
      "Playlist query completed:",
      playListData,
      " and data:",
      data,
      " and playListId:",
      playListId,
      " videoId:",
      videoId,
    );

    // Add songs to queue
    if (!playListId) {
      setQueue(() => {
        return data.upNext.filter((song) => song?.id !== videoId);
      });
      console.log("prev queue is set to empty");
      setPrevQueue(() => {
        return [];
      });
    } else {
      updateQueue(data.upNext);
    }

    // Save playlist ID
    if (fetchingPLaylistPage.current === 1) {
      setPlayListId(data.playListId);
    }

    console.log(
      " After fetching playlist data, playListId:",
      data.playListId,
      " and queue:",
      queue,
    );

    queueUpdatedTillPage.current++;
  }, [playListData]);

  useEffect(() => {
    console.log("featuredPlaylistData = ", featuredPlaylistData);
    if (!featuredPlaylistData) return;

    const data =
      featuredPlaylistData?.pages?.[featuredPlaylistData?.pages?.length - 1]
        ?.parsedPlaylist;

    if (!data) return;
    console.log(
      "Featured Playlist query completed:",
      featuredPlaylistData,
      " and data:",
      data,
    );

    updateQueue(data);

    queueUpdatedTillPage.current++;
  }, [featuredPlaylistData]);

  // ============================================================
  // YOUTUBE PLAYER
  // ============================================================

  useEffect(() => {
    if (currentTime === duration && duration > 0) playNextSong();
  }, [currentTime, duration]);

  useEffect(() => {
    const createPlayer = () => {
      if (player.current) return;

      console.log("Creating YT Player...");

      player.current = new window.YT.Player("yt-player", {
        events: {
          onReady: (event) => {
            console.log("YT PLAYER READY");
            console.log("Player:", player.current);

            setIsReady(true);

            interval.current = setInterval(() => {
              if (!player.current) return;

              setCurrentTime(player.current.getCurrentTime());
            }, 300);
          },

          onStateChange: (event) => {
            console.log("YT STATE:", event.data);

            // PLAYING
            if (event.data === window.YT.PlayerState.PLAYING) {
              setIsPlaying(true);
              setIsBuffering(false);

              console.log("PLAYING");

              const d = event.target.getDuration();

              if (d > 0) {
                setDuration(d);
              }
            }

            // PAUSED
            if (event.data === window.YT.PlayerState.PAUSED) {
              console.log("PAUSED");

              setIsPlaying(false);
              setIsBuffering(false);
            }

            // BUFFERING
            if (event.data === window.YT.PlayerState.BUFFERING) {
              console.log("BUFFERING");

              setIsBuffering(true);
            }

            // ENDED
            if (event.data === window.YT.PlayerState.ENDED) {
              console.log("ENDED");

              setIsPlaying(false);
              setIsBuffering(false);
              setCurrentTime(0);
            }

            // CUED
            if (event.data === window.YT.PlayerState.CUED) {
              console.log("Video Cued");

              setIsBuffering(false);

              const d = event.target.getDuration();

              console.log("Duration:", d);

              if (d > 0) {
                setDuration(d);
              }
            }
          },

          onError: (event) => {
            console.error("YT PLAYER ERROR DETAILS:", {
              errorCode: event.data,
              videoId: player.current?.getVideoData?.()?.video_id,
              playerState: player.current?.getPlayerState?.(),
              playerUrl: player.current?.getVideoUrl?.(),
            });

            setIsBuffering(false);
            setIsPlaying(false);
            setDuration(0);
          },
        },
      });
    };

    if (window.YT && window.YT.Player) {
      createPlayer();
    } else {
      window.onYouTubeIframeAPIReady = createPlayer;
    }

    return () => {
      console.log("MusicProvider unmount");

      if (interval.current) {
        clearInterval(interval.current);
      }

      player.current?.destroy();
      player.current = null;
    };
  }, []);

  // ============================================================
  // ⭐ NEW/CHANGED
  // UPDATE QUEUE
  // ============================================================

  const deleteSongFromQueue = useCallback((songId) => {
    setQueue((prevQueue) => {
      const newQueue = prevQueue.filter((song) => song.id !== songId);
      return newQueue;
    });
  }, []);

  const updateQueue = useCallback((newSongs) => {
    if (!newSongs?.length) return;

    setQueue((prev) => {
      const map = new Map();

      // Existing queue
      prev.forEach((song) => {
        if (song?.index <= currentSongIndex.current || !song?.id) return;
        map.set(song.id, song);
      });

      // New songs
      newSongs.forEach((song) => {
        if (song?.index <= currentSongIndex.current || !song?.id) return;
        if (!map.has(song.id)) {
          map.set(song.id, song);
        }
      });

      return Array.from(map.values());
    });
  }, []);

  // ============================================================
  // LOAD SONG
  // ============================================================

  const loadSong = useCallback(
    (id, newPlaylistId, isFirstLoad, index) => {
      console.log(
        "Requested song:",
        {
          id,
          newPlaylistId,
          index,
          isFirstLoad,
        },
        " and current videoId and playListId:",
        {
          videoId,
          playListId,
        },
      );

      if (!id) {
        console.log("Song ID is empty");
        return;
      }

      if (id === videoId) {
        console.warn("Song ID is same as current video ID");
        return;
      }

      if (radioRef.current > 0 && newPlaylistId && isFirstLoad) {
        console.log("First Time loaded with ", {
          id,
          newPlaylistId,
          index,
          isFirstLoad,
        });
        queryClient.removeQueries({
          queryKey: ["featuredPlaylists", newPlaylistId],
          exact: true,
        });
        setQueue(() => {
          return [];
        });
        setPlayListId("");
        currentSongIndex.current = index;
        loadSong(id, newPlaylistId, false, currentSongIndex.current);
        return;
      }
      if (radioRef.current > 0 && newPlaylistId) setPlayListId(newPlaylistId);

      if (newPlaylistId && queue?.length == 0 && radioRef.current === 0) {
        console.log(
          "Song loaded with playlist id and null, beacuse queue is empty",
        );
        loadSong(id, null);
        return;
      }

      if (!newPlaylistId) {
        queryClient.removeQueries({
          queryKey: ["radio", "playlist", id],
          exact: true,
        });

        setInitialVideoId(id);
        setPlayListId(null);
        fetchingPLaylistPage.current = 0;
        queueUpdatedTillPage.current = 0;

        console.log(
          "playListId changed to:",
          playListId,
          " and initialVideoId:",
          initialVideoId,
          " fetchingPLaylistPage:",
          fetchingPLaylistPage.current,
          " queueUpdatedTillPage:",
          queueUpdatedTillPage.current,
        );
      }

      // Current video
      setVideoId(id);
      setCurrentTime(0);
      setIsPlaying(false);
      console.log("loadSong called with id:", id);
      player.current?.loadVideoById(id);

      const d = player.current?.getDuration();

      if (d > 0) {
        setDuration(d);
      }
    },
    [videoId, playListId, queue?.length],
  );

  // 🔧 NOTE: ye block loadSong ke NEECHE rakha hai, kyunki deps array me `loadSong`
  // use ho raha hai (pehle define hona zaroori hai warna ReferenceError aata).
  // ============================================================
  // 🔧 UPDATED (prev song fix) — NEW HELPER
  // Abhi jo gaana chal raha hai uska item return karta hai.
  // - Agar Next/Prev se load hua hai to currentItemRef me uska poora queue-item hai.
  // - Agar search/click se seedha load hua hai (queue-item nahi hai) to
  //   songData se item bana leta hai.
  // ============================================================
  const getCurrentItem = useCallback(() => {
    if (!videoId) return null;
    if (currentItemRef.current?.id === videoId) return currentItemRef.current;
    return { ...(songData || {}), id: videoId };
  }, [videoId, songData]);

  // ============================================================
  // 🔧 UPDATED (prev song fix) — playPrevSong
  // PURANE BUGS:
  //  1) Dependency array [] tha => prevQueue hamesha purani (empty) value dikhti thi
  //     aur function turant return ho jaata tha.
  //  2) prevQueue[0] (sabse purana song) uth raha tha, last wala (sabse recent) chahiye.
  //  3) Queue ke front me wahi song wapas ja raha tha jo play ho raha tha,
  //     jabki jo song chhod rahe hain wo wapas jaana chahiye (taaki Next par wahi aaye).
  // ============================================================
  const playPrevSong = useCallback(() => {
    console.log("playPrevSong called and prevQueue is:", prevQueue);
    if (!prevQueue?.length) return;

    // 🔧 History ka last element = sabse recent played song
    const song = prevQueue[prevQueue.length - 1];
    const leaving = getCurrentItem();

    // 🔧 History se is song ko hata do (ab ye current ban raha hai)
    setPrevQueue((prev) => prev.slice(0, -1));

    // 🔧 Jo song chhod rahe hain wo queue ke front me wapas
    if (leaving) {
      setQueue((prev) => [
        leaving,
        ...prev.filter((item) => item.id !== leaving.id),
      ]);
    }

    // 🔧 Naya current item yaad rakho
    currentItemRef.current = song;
    loadSong(song.id, playListId);
    // 🔧 Dependency array fix: pehle [] tha
  }, [prevQueue, getCurrentItem, playListId, loadSong]);

  // ============================================================
  // 🔧 UPDATED (prev song fix) — playNextSong
  // PURANA BUG: history (prevQueue) me wo song jaa raha tha jo ab play hone wala hai,
  // jabki jo song chhod rahe hain wo jaana chahiye.
  // ============================================================
  const playNextSong = useCallback(() => {
    console.log("playNextSong called and current queue is:", queue);
    if (!queue?.length) return;

    const song = queue[0];
    // 🔧 Jo song abhi chal raha hai (chhod rahe hain)
    const leaving = getCurrentItem();

    // 🔧 Chhode hue song ko history me daalo (duplicate se bachne ke liye last check)
    if (leaving) {
      setPrevQueue((prev) => {
        console.log("prevQueue", prev);
        return prev[prev.length - 1]?.id === leaving.id
          ? prev
          : [...prev, leaving];
      });
    }

    setQueue((prevQueue) => {
      return prevQueue.filter((item) => item.id !== song.id);
    });

    // 🔧 Naya current item yaad rakho
    currentItemRef.current = song;

    console.log(
      "Loaded song with id:",
      song.id,
      " and playListId:",
      playListId,
      " inside playNextSong",
    );
    loadSong(song.id, playListId);
    // 🔧 Dependency array update: getCurrentItem, playListId, loadSong add kiye
  }, [queue, getCurrentItem, playListId, loadSong]);

  // ============================================================
  // PLAYER CONTROLS
  // ============================================================

  const play = useCallback(() => {
    player.current?.playVideo();
  }, []);

  const pause = useCallback(() => {
    player.current?.pauseVideo();
  }, []);

  const togglePlay = useCallback(() => {
    if (!player.current) return;

    console.log("togglePlay called and is playing:", isPlaying);

    if (isPlaying) {
      player.current.pauseVideo();
    } else {
      player.current.playVideo();
    }
  }, [isPlaying]);

  const seek = useCallback((time) => {
    if (!player.current) return;

    const value = Number(time);

    setCurrentTime(value);

    player.current.seekTo(value, true);
  }, []);

  const skip = useCallback((seconds) => {
    if (!player.current) return;

    const current = player.current.getCurrentTime();

    player.current.seekTo(current + seconds, true);
  }, []);

  // ============================================================
  // PLAYER FUNCTIONS CONTEXT
  // ============================================================

  const playerFunctionsValue = useMemo(() => {
    return {
      isReady,
      currentTime,
      duration,
      isPlaying,
      isBuffering,

      play,
      pause,
      togglePlay,
      seek,
      skip,

      songData,
    };
  }, [
    isReady,
    currentTime,
    duration,
    isPlaying,
    isBuffering,
    play,
    pause,
    togglePlay,
    seek,
    skip,
    songData,
  ]);

  // ============================================================
  // QUEUE CONTEXT
  // ============================================================

  const queueValue = useMemo(() => {
    return {
      queue,
      setQueue,

      playListId,

      playListData,
      playListLoading,
      playListError,
      playListErrorData,
      playListFetching,
      deleteSongFromQueue,

      playNextSong,
      playPrevSong,
    };
  }, [
    queue,
    playListId,
    playListData,
    playListLoading,
    playListError,
    playListErrorData,
    playListFetching,
    deleteSongFromQueue,
    playNextSong,
    playPrevSong,
  ]);

  // ============================================================
  // SONG ACTION CONTEXT
  // ============================================================

  const songActionValue = useMemo(() => {
    return {
      currentPlayingVideoId: videoId,
      loadSong,
      setSongData,
      radioRef,
    };
  }, [loadSong, videoId, radioRef]);

  const songDetailValue = useMemo(() => {
    return {
      songData: newSongData,
      songLoading: newSongLoading,
      songError: newSongError,
      songErrorData: newSongErrorData,
    };
  }, [newSongData, newSongLoading, newSongError, newSongErrorData]);

  // ============================================================
  // RETURN
  // ============================================================

  return (
    <>
      <SongDetailsContext.Provider value={songDetailValue}>
        <QueueContext.Provider value={queueValue}>
          <PlayerFunctionsContext.Provider value={playerFunctionsValue}>
            <SongActionContext.Provider value={songActionValue}>
              {/* YouTube engine */}
              <div
                id="yt-player"
                style={{
                  width: "200px",
                  height: "200px",
                  position: "absolute",
                  left: "-10000px",
                  top: "0",
                  opacity: 0,
                  pointerEvents: "none",
                }}
              />

              {children}
            </SongActionContext.Provider>
          </PlayerFunctionsContext.Provider>
        </QueueContext.Provider>
      </SongDetailsContext.Provider>
    </>
  );
};

export default MusicProvider;
