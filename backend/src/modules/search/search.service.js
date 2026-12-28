import { getYouTubeClient } from "../../config/youtube.js";

import {
  cache,
  inFlightRequests,
  CACHE_TTL,
  autoCompleteCache_TTL,
  workerQueue,
} from "../../config/caching.js";

export const searchSongService = async (query) => {
  const { q, token } = query;
  const key = `searchSong:${q}:${token || ""}`;

  // 1. Cache Check with TTL
  if (cache.has(key)) {
    const { data, timestamp } = cache.get(key);

    if (Date.now() - timestamp < CACHE_TTL) {
      console.log("⚡ [Cache Hit] Returning cached results for:", key);
      return data;
    }

    cache.delete(key); // Expired
  }

  // 2. In-Flight Deduplication Check
  if (inFlightRequests.has(key)) {
    console.log("🔄 [Deduplication] Sharing active search for:", key);
    return inFlightRequests.get(key);
  }

  const fetchPromise = (async () => {
    try {
      const yt = await getYouTubeClient();
      let searchResults = null;

      if (!token) {
        searchResults = await workerQueue.addtask(
          async () => await yt.music.search(q, { type: "song" }),
        );
      } else {
        searchResults = await workerQueue.addtask(
          async () =>
            await yt.actions.execute("/search", {
              continuation: token,
              client: "YTMUSIC",
              parse: true,
            }),
        );
      }

      let ct = null;
      let songs = [];

      if (!token) {
        songs = searchResults?.contents?.[0]?.contents;
        ct =
          searchResults?.contents?.[0]?.continuation ||
          searchResults?.contents?.[1]?.continuation;
      } else {
        songs = searchResults?.continuation_contents?.contents;
        ct = searchResults?.continuation_contents?.continuation;
      }

      // ✅ FIX 1: Consistent object format instead of empty array
      if (!songs || songs.length === 0) {
        const emptyResult = { formattedSongs: [], continuationToken: null };
        cache.set(key, { timestamp: Date.now(), data: emptyResult });
        return emptyResult;
      }

      // Handle Corrected Query
      if (songs["0"]?.corrected_query) {
        const correctedText = songs["0"]?.corrected_query?.text;
        const data = await searchSongService({ q: correctedText, token: "" });

        const correctedResult = {
          formattedSongs: data?.formattedSongs,
          correctedQuery: correctedText,
          continuationToken: data?.continuationToken,
        };

        // ✅ FIX 2: Cache the corrected result for the original misspelled key too!
        cache.set(key, { timestamp: Date.now(), data: correctedResult });
        return correctedResult;
      }

      const formattedSongs = songs.map((item) => ({
        id: item?.id || item?.video_id,
        title: item?.title?.text || item?.title || "Unknown Title",
        thumbnail: item?.thumbnails || null,
        flexColumn: parseFlexColumnsContents(item),
      }));

      const finalResult = {
        formattedSongs,
        continuationToken: ct,
        songs,
        searchResults,
      };

      // 3. Store in Cache
      cache.set(key, {
        timestamp: Date.now(),
        data: finalResult,
      });

      return finalResult;
    } finally {
      inFlightRequests.delete(key);
    }
  })();

  inFlightRequests.set(key, fetchPromise);
  return fetchPromise;
};

export const searchArtistService = async (query) => {
  const { q, token } = query;

  const key = `searchArtist:${q}:${token || ""}`;

  // 1. Cache Check with TTL
  if (cache.has(key)) {
    const { data, timestamp } = cache.get(key);

    if (Date.now() - timestamp < CACHE_TTL) {
      console.log("⚡ [Cache Hit] Returning cached results for:", key);
      return data;
    }

    cache.delete(key); // Expired
  }

  // 2. In-Flight Deduplication Check
  if (inFlightRequests.has(key)) {
    console.log("🔄 [Deduplication] Sharing active search for:", key);
    return inFlightRequests.get(key);
  }

  const fetchPromise = (async () => {
    try {
      const yt = await getYouTubeClient();

      let searchResults = null,
        ct = "";

      if (!token) {
        searchResults = await workerQueue.addtask(
          async () => await yt.music.search(q, { type: "artist" }),
        );
        ct =
          searchResults?.contents?.[0]?.continuation ||
          searchResults?.contents?.[1]?.continuation;
      } else {
        searchResults = await workerQueue.addtask(
          async () =>
            await yt.actions.execute("/search", {
              continuation: token,
              client: "YTMUSIC",
              parse: true,
            }),
        );
        ct = searchResults?.continuation_contents?.continuation || "";
      }

      let artists = [];

      if (searchResults?.contents) {
        searchResults?.contents?.forEach((element) => {
          if (element?.type === "MusicShelf") {
            element?.contents?.forEach((artist) => {
              artists.push({
                id: artist?.id,
                name: artist?.name,
                text: artist?.subtitle?.text,
                thumbnail: artist?.thumbnail,
              });
            });
          }
        });
      }

      if (searchResults?.continuation_contents) {
        searchResults?.continuation_contents?.contents?.forEach((artist) => {
          if (
            artist?.type === "MusicShelf" ||
            artist?.type === "MusicResponsiveListItem"
          ) {
            artists.push({
              id: artist?.id,
              name: artist?.name,
              text: artist?.subtitle?.text,
              thumbnail: artist?.thumbnail,
            });
          }
        });
      }

      const result = {
        q,
        artists,
        continuationToken: ct,
        correctedQuery:
          searchResults?.contents?.[0]?.contents?.[0]?.corrected_query?.text,
      };

      // 3. Store in Cache
      cache.set(key, {
        timestamp: Date.now(),
        data: result,
      });
      return result;
    } finally {
      inFlightRequests.delete(key);
    }
  })();

  inFlightRequests.set(key, fetchPromise);
  return fetchPromise;
};

export const searchAlbumService = async (query) => {
  const { q, token } = query;

  const key = `searchAlbum:${q}:${token || ""}`;

  // 1. Cache Check with TTL
  if (cache.has(key)) {
    const { data, timestamp } = cache.get(key);

    if (Date.now() - timestamp < CACHE_TTL) {
      console.log("⚡ [Cache Hit] Returning cached results for:", key);
      return data;
    }

    cache.delete(key); // Expired
  }

  // 2. In-Flight Deduplication Check
  if (inFlightRequests.has(key)) {
    console.log("🔄 [Deduplication] Sharing active search for:", key);
    return inFlightRequests.get(key);
  }

  const fetchPromise = (async () => {
    try {
      const yt = await getYouTubeClient();

      let searchResults = null,
        ct = "";

      if (!token) {
        searchResults = await workerQueue.addtask(
          async () =>
            await yt.music.search(q, {
              type: "album",
            }),
        );
        ct =
          searchResults?.contents?.[0]?.continuation ||
          searchResults?.contents?.[1]?.continuation;
      } else {
        searchResults = await workerQueue.addtask(
          async () =>
            await yt.actions.execute("/search", {
              continuation: token,
              client: "YTMUSIC",
              parse: true,
            }),
        );
        ct = searchResults?.continuation_contents?.continuation || "";
      }

      let albums = [];

      if (searchResults?.contents) {
        searchResults?.contents?.forEach((element) => {
          console.log("element", element);
          if (element?.type === "MusicShelf") {
            element?.contents?.forEach((album) => {
              addNewAlbum(albums, album);
            });
          }
        });
      }

      if (searchResults?.continuation_contents) {
        searchResults?.continuation_contents?.contents?.forEach((album) => {
          addNewAlbum(albums, album);
        });
      }

      const result = {
        q,
        searchResults: searchResults,
        albums,
        continuationToken: ct,
        correctedQuery:
          searchResults?.contents?.[0]?.contents?.[0]?.corrected_query?.text,
      };

      // 3. Store in Cache
      cache.set(key, {
        timestamp: Date.now(),
        data: result,
      });

      return result;
    } finally {
      inFlightRequests.delete(key);
    }
  })();

  inFlightRequests.set(key, fetchPromise);
  return fetchPromise;
};

export const searchSuggestionsService = async (query) => {
  const { q } = query;

  const key = `searchSuggestions:${q}`;

  // 1. Cache Check with TTL

  if (cache.has(key)) {
    const { data, timestamp } = cache.get(key);

    if (Date.now() - timestamp < autoCompleteCache_TTL) {
      console.log("⚡ [Cache Hit] Returning cached results for:", key);
      return data;
    }

    cache.delete(key); // Expired
  }

  // 2. In-Flight Deduplication Check
  if (inFlightRequests.has(key)) {
    console.log("🔄 [Deduplication] Sharing active search for:", key);
    return inFlightRequests.get(key);
  }

  const fetchPromise = (async () => {
    try {
      const yt = await getYouTubeClient();

      let searchResults = null;

      searchResults = await workerQueue.addtask(async () => {
        // check for cache first

        if (cache.has(key)) {
          const { data, timestamp } = cache.get(key);

          if (Date.now() - timestamp < autoCompleteCache_TTL) {
            console.log("⚡ [Cache Hit] Returning cached results for:", key);
            return data;
          }

          cache.delete(key); // Expired
        }

        return await yt?.music?.getSearchSuggestions(q);
      });

      const searchSuggestionsText =
        searchResults[0]?.contents?.map((item) => {
          return {
            text: item?.suggestion?.text,
          };
        }) || [];

      const searchSuggestionsSongs =
        searchResults[1]?.contents?.map((item) => {
          return {
            id: item?.id,
            title: item?.title || item?.name,
            album: {
              name: item?.album?.name,
              id: item?.album?.id,
            },
            artists: item?.artists?.map((artist) => ({
              name: artist?.name,
              id: artist?.channel_id,
            })),
            itemType: item?.item_type,
            subtitle: item?.subtitle?.text,
          };
        }) || [];

      const result = {
        q,
        searchSuggestionsText,
        searchSuggestionsSongs,
        searchResults,
      };

      // 3. Store in Cache
      cache.set(key, {
        timestamp: Date.now(),
        data: result,
      });

      return result;
    } finally {
      inFlightRequests.delete(key);
    }
  })();

  inFlightRequests.set(key, fetchPromise);
  return fetchPromise;
};

const getFeaturedPlayListParams = async (q) => {
  const yt = await getYouTubeClient();
  const searchResults = await yt.actions.execute("/search", {
    query: q,
    // params: "EgeKAQQoADgBahIQAxAJEAoQBBAQEAUQFRAOEBE%3D",
    client: "YTMUSIC",
    // parse: true,
  });

  const params =
    searchResults?.data?.contents?.tabbedSearchResultsRenderer?.tabs?.[0]?.tabRenderer?.content?.sectionListRenderer?.header?.chipCloudRenderer?.chips?.filter(
      (item) => {
        return (
          item?.chipCloudChipRenderer?.text?.runs?.[0]?.text ===
          "Featured playlists"
        );
      },
    )[0];

  return {
    q,
    params,
    accurateParam:
      params?.chipCloudChipRenderer?.navigationEndpoint?.searchEndpoint,
  };
};

export const searchFeaturedPlaylistsService = async (query) => {
  const { q, token } = query;
  const yt = await getYouTubeClient();

  let searchResults = null;
  if (!token) {
    const params = await getFeaturedPlayListParams(q);
    searchResults = await yt.actions.execute("/search", {
      query: q,
      params: params.accurateParam?.params,
      client: "YTMUSIC",
    });

    const featuredPlaylists =
      searchResults?.data?.contents?.tabbedSearchResultsRenderer?.tabs?.[0]?.tabRenderer?.content?.sectionListRenderer?.contents?.[0]?.musicShelfRenderer?.contents?.map(
        (item) => {
          return {
            id: item?.musicResponsiveListItemRenderer?.navigationEndpoint
              ?.browseEndpoint?.browseId,
            title:
              item?.musicResponsiveListItemRenderer?.flexColumns?.[0]
                ?.musicResponsiveListItemFlexColumnRenderer?.text?.runs?.[0]
                ?.text,
            thumbnail:
              item?.musicResponsiveListItemRenderer?.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails?.reverse(),
            numOfSongs:
              item?.musicResponsiveListItemRenderer?.flexColumns?.[1]
                ?.musicResponsiveListItemFlexColumnRenderer?.text?.runs?.[
                item?.musicResponsiveListItemRenderer?.flexColumns?.[1]
                  ?.musicResponsiveListItemFlexColumnRenderer?.text?.runs
                  ?.length - 1
              ]?.text,
          };
        },
      );

    return {
      data: featuredPlaylists || [],
      correctedQuery:
        searchResults?.data?.contents?.tabbedSearchResultsRenderer?.tabs?.[0]
          ?.tabRenderer?.content?.sectionListRenderer?.contents?.[0]
          ?.itemSectionRenderer?.contents?.[0]?.didYouMeanRenderer
          ?.correctedQuery?.runs?.[0]?.text,
      continuationToken:
        searchResults?.data?.contents?.tabbedSearchResultsRenderer?.tabs?.[0]
          ?.tabRenderer?.content?.sectionListRenderer?.contents?.[0]
          ?.musicShelfRenderer?.continuations?.[0]?.nextContinuationData
          ?.continuation,
    };
  }
  searchResults = await yt.actions.execute("/search", {
    continuation: token,
    client: "YTMUSIC",
    parse: true,
  });

  const featuredPlaylists = searchResults?.continuation_contents?.contents?.map(
    (item) => {
      return {
        id: item?.id,
        title: item?.title,
        thumbnail: item?.thumbnail?.contents,
        numOfSongs: item?.item_count,
      };
    },
  );

  return {
    q,
    data: featuredPlaylists,
    continuationToken: searchResults?.continuation_contents?.continuation,
  };
};

export const searchPlaylistService = async (query) => {
  const { q, token } = query;

  const key = `searchPlaylist:${q}:${token || ""}`;

  // 1. Cache Check with TTL

  if (cache.has(key)) {
    const { data, timestamp } = cache.get(key);

    if (Date.now() - timestamp < CACHE_TTL) {
      console.log("⚡ [Cache Hit] Returning cached results for:", key);
      return data;
    }

    cache.delete(key); // Expired
  }

  // 2. In-Flight Deduplication Check
  if (inFlightRequests.has(key)) {
    console.log("🔄 [Deduplication] Sharing active search for:", key);
    return inFlightRequests.get(key);
  }

  const fetchPromise = (async () => {
    try {
      const yt = await getYouTubeClient();

      let searchResults = null,
        ct = "";

      if (!token) {
        searchResults = await workerQueue.addtask(
          async () =>
            await yt.music.search(q, {
              type: "playlist",
            }),
        );
        ct =
          searchResults?.contents?.[0]?.continuation ||
          searchResults?.contents?.[1]?.continuation;

        console.log("Search Results for playlists for ", {
          query: q,
          token: token,
          searchResults: searchResults,
        });
      } else {
        searchResults = await workerQueue.addtask(
          async () =>
            await yt.actions.execute("/search", {
              continuation: token,
              client: "YTMUSIC",
              parse: true,
            }),
        );
        ct = searchResults?.continuation_contents?.continuation || "";
      }

      if (searchResults?.contents?.[0]?.contents?.[0]?.corrected_query?.text) {
        const correctedText =
          searchResults?.contents?.[0]?.contents?.[0]?.corrected_query?.text;
        const data = await searchPlaylistService({
          q: correctedText,
          token: "",
        });

        const correctedResult = {
          originalQuery: q,
          playlists: data?.playlists,
          correctedQuery: correctedText,
          continuationToken: data?.continuationToken,
        };

        // ✅ FIX 2: Cache the corrected result for the original misspelled key too!
        cache.set(key, { timestamp: Date.now(), data: correctedResult });
        return correctedResult;
      }

      let playlists = [];

      if (searchResults?.contents) {
        searchResults?.contents?.forEach((element) => {
          if (element?.type === "MusicShelf") {
            element?.contents?.forEach((playlist) => {
              playlists.push({
                id: playlist?.id,
                title: playlist?.title,
                thumbnail: playlist?.thumbnail?.contents,
                author: {
                  name: playlist?.author?.name,
                  channelId: playlist?.author?.channel_id,
                },
              });
            });
          }
        });
      }

      if (searchResults?.continuation_contents) {
        searchResults?.continuation_contents?.contents?.forEach((playlist) => {
          playlists.push({
            id: playlist?.id,
            title: playlist?.title,
            thumbnail: playlist?.thumbnail?.contents,
            author: {
              name: playlist?.author?.name,
              channelId: playlist?.author?.channel_id,
            },
          });
        });
      }

      const result = {
        q,
        playlists,
        searchResults: await yt.actions.execute("/search", {
          query: "dhurandhar",
          params: "EgeKAQQoADgBahIQAxAJEAoQBBAQEAUQFRAOEBE%3D",
          client: "YTMUSIC",
          // parse: true,
        }),
        continuationToken:
          searchResults?.contents?.[0]?.continuation ||
          searchResults?.continuation_contents?.continuation,
        correctedQuery:
          searchResults?.contents?.[0]?.contents?.[0]?.corrected_query?.text,
      };

      // 3. Store in Cache
      cache.set(key, {
        timestamp: Date.now(),
        data: result,
      });

      return result;
    } finally {
      inFlightRequests.delete(key);
    }
  })();

  inFlightRequests.set(key, fetchPromise);
  return fetchPromise;
};

const addNewAlbum = (albums, album) => {
  albums.push({
    itemType: album?.item_type,
    id: album?.id,
    title: album?.title,
    thumbnail: album?.thumbnail?.contents,
    author: {
      name: album?.author?.name,
      channelId: album?.author?.channel_id,
    },
    year: album?.year,
  });
};

const parseFlexColumnsContents = (item) => {
  let flexColumn = [];

  item?.flex_columns?.forEach((item) => {
    item?.title?.runs?.forEach((obj) => {
      console.log("obj = ", obj, "\n\n\n");

      if (
        (
          obj?.endpoint?.payload?.watchEndpointMusicSupportedConfigs
            ?.watchEndpointMusicConfig?.musicVideoType ||
          obj?.endpoint?.payload?.browseEndpointContextSupportedConfigs
            ?.browseEndpointContextMusicConfig?.pageType
        )?.startsWith("MUSIC_VIDEO_TYPE") ||
        (
          obj?.endpoint?.payload?.watchEndpointMusicSupportedConfigs
            ?.watchEndpointMusicConfig?.musicVideoType ||
          obj?.endpoint?.payload?.browseEndpointContextSupportedConfigs
            ?.browseEndpointContextMusicConfig?.pageType
        )?.startsWith("MUSIC_PAGE_TYPE_NON_MUSIC_AUDIO_TRACK_PAGE")
        || obj?.text === " • "
      )
        return;
      flexColumn.push({
        title: obj?.text,
        endPoint:
          obj?.endpoint?.payload?.videoId || obj?.endpoint?.payload?.browseId,
        browseType:
          obj?.endpoint?.payload?.watchEndpointMusicSupportedConfigs
            ?.watchEndpointMusicConfig?.musicVideoType ||
          obj?.endpoint?.payload?.browseEndpointContextSupportedConfigs
            ?.browseEndpointContextMusicConfig?.pageType,
      });
    });
  });

  return flexColumn;
};
