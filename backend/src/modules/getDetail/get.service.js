import {
  cache,
  CACHE_TTL,
  inFlightRequests,
  workerQueue,
} from "../../config/caching.js";
import { getYouTubeClient } from "../../config/youtube.js";

const LRCLIB = "https://lrclib.net/api";
const HEADERS = { "User-Agent": "my-music-app v1.0 (your-contact-or-repo-url)" };

function parseLRC(lrcText) {
  if (!lrcText) return [];
  const result = [];
  // ek line pe multiple timestamps bhi handle: [00:10.00][01:20.50]text
  const tagRegex = /\[(\d{1,2}):(\d{2}(?:\.\d{1,3})?)\]/g;

  for (const line of lrcText.split("\n")) {
    const tags = [...line.matchAll(tagRegex)];
    if (!tags.length) continue;
    const text = line.replace(tagRegex, "").trim();
    if (!text) continue;
    for (const t of tags) {
      const time = Number((parseFloat(t[1]) * 60 + parseFloat(t[2])).toFixed(2));
      result.push({ time, text });
    }
  }
  return result.sort((a, b) => a.time - b.time);
}

function cleanTitle(title) {
  return title
    .replace(/[\(\[].*?(official|video|audio|lyrics?|lyrical|hd|4k|remaster|feat|ft).*?[\)\]]/gi, "")
    .replace(/[\[\]\(\)_+;:\/"]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function lrclibGet(path, params) {
  const url = `${LRCLIB}${path}?${new URLSearchParams(params)}`;
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) return null;
  return res.json();
}

export async function fetchLyricsService(title, artist = "", duration) {
  const track = cleanTitle(title);
  const artistName = artist ? artist.split(",")[0].trim() : "";

  let result = null;

  // 1) Exact match (duration de sakta hai to aur accurate hoga, seconds mein)
  if (artistName) {
    const params = { track_name: track, artist_name: artistName };
    if (duration) params.duration = Math.round(duration);
    result = await lrclibGet("/get", params);
  }

  // 2) Fallback: search, synced wala result prefer karo
  if (!result || (!result.syncedLyrics && !result.plainLyrics)) {
    const list =
      (await lrclibGet("/search", artistName
        ? { track_name: track, artist_name: artistName }
        : { q: track })) || [];
    const fallback = list.length
      ? await lrclibGet("/search", { q: `${track} ${artistName}`.trim() })
      : await lrclibGet("/search", { q: `${track} ${artistName}`.trim() });
    const all = [...list, ...(fallback || [])];
    result =
      all.find((r) => r.syncedLyrics) ||
      all.find((r) => r.plainLyrics) ||
      null;
  }

  if (!result) return { synced: false, lines: [], plainLyrics: null };

  const synced = Boolean(result.syncedLyrics);
  return {
    synced,
    lines: synced ? parseLRC(result.syncedLyrics) : [],
    plainLyrics: result.plainLyrics || null,
  };
}

export const getAlbumDetailService = async ({ id }) => {
  // Step 1: Check Cache First

  const cachedData = cache.get(id);
  if (cachedData && Date.now() - cachedData.timestamp < CACHE_TTL) {
    return cachedData.data;
  }

  // Step 2: Check In-Flight Deduplication
  if (inFlightRequests.has(id)) {
    return inFlightRequests.get(id);
  }

  // Step 3: Fetch with Queue and Safe Error Handling

  const fetchPromise = (async () => {
    const utube = await getYouTubeClient();

    try {
      const album = await workerQueue.addtask(async () => {
        return await utube.music.getAlbum(id);
      });
      // If YouTube returns empty or invalid structure

      let flexColumn = [];

      console.log("flexColumn:", flexColumn);
      const headers = album?.header;
      const contents = album?.contents?.map((item) => {
        return {
          id: item?.id,
          title: item?.title,
          flexColumn: parseFlexColumnsContents(item),
          fixedColumns: item?.fixed_columns?.map((item) => ({
            title: item?.title?.text,
            endPoint: item?.title?.endpoint?.payload?.browseId,
            browseType:
              item?.title?.endpoint?.payload
                ?.browseEndpointContextSupportedConfigs
                ?.browseEndpointContextMusicConfig?.pageType,
          })),
        };
      });

      const recommended = album?.sections?.[0]?.contents?.map((item) => {
        return {
          id: item?.id,
          title: item?.title?.text,
          subtitle: item?.subtitle?.text,
          artists: item?.artists?.map((artist) => {
            return {
              name: artist?.name,
              id: artist?.channel_id,
            };
          }),
          thumbnail: item?.thumbnail,
          itemType: item?.item_type,
        };
      });

      const result = {
        // album,
        thumbnail: headers?.thumbnail?.contents,
        title: headers?.title?.text,
        subTitle: headers?.subtitle?.text,
        artist: {
          title: headers?.strapline_text_one?.text,
          id: headers?.strapline_text_one?.endpoint?.payload?.browseId,
          thumbnail: headers?.strapline_thumbnail?.contents,
        },
        secondSubTitle: headers?.second_subtitle?.text,
        contents: contents,
        recommended: recommended,
        playListId: headers?.buttons?.[1]?.endpoint?.payload?.playlistId,

      };

      // Store in Cache
      cache.set(id, {
        timestamp: Date.now(),
        data: result,
      });

      return result;
    } catch (error) {
      console.error(`Detail Service Error [${id}]:`, error.message);
      // Throw a cleaner error so controller can return a proper 404 or 400 instead of 500
      throw new Error(error.message || "Failed to fetch album details");
    } finally {
      inFlightRequests.delete(id);
    }
  })();

  inFlightRequests.set(id, fetchPromise);
  return fetchPromise;
};

export const getPlayListDetailService = async ({ id, token, index }) => {
  const utube = await getYouTubeClient();

  let searchResults = null;
  let contents = [];

  if (token) {
    searchResults = await utube.actions.execute("/browse", {
      continuation: token,
      client: "YTMUSIC",
      parse: true,
    });

    contents = searchResults?.on_response_received_actions?.[0]?.contents;
  } else {
    searchResults = await utube.music.getPlaylist(id);
    contents = searchResults?.contents;
  }

  const playList = [];

  contents?.forEach((item) => {
    if (item?.type === "MusicResponsiveListItem") {
      playList.push({
        index: index++,
        id: item?.id,
        itemType: item?.item_type,
        thumbnail: item?.thumbnail?.contents,
        title: item?.title,
        flexColumn: parseFlexColumnsContents(item),
        fixedColumns: item?.fixed_columns?.map((item) => ({
          title: item?.title?.text,
          endPoint: item?.title?.endpoint?.payload?.browseId,
          browseType:
            item?.title?.endpoint?.payload
              ?.browseEndpointContextSupportedConfigs
              ?.browseEndpointContextMusicConfig?.pageType,
        })),
      });
    }
  });

  return {
    thumbnail: searchResults?.header?.thumbnail?.contents,
    title: searchResults?.header?.title?.text,
    subTitle: searchResults?.header?.subtitle?.text,
    secondSubTitle: searchResults?.header?.second_subtitle?.text,
    description: searchResults?.header?.description?.description?.text,
    continuationToken:
      contents?.[contents?.length - 1]?.endpoint?.payload?.token,
    parsedPlaylist: playList,
    count: playList?.length || 0,
    lastIndex: index,
  };
};

export const getPlayListRecommendationsService = async ({ id }) => {
  const utube = await getYouTubeClient();

  const recommendations = await (
    await utube.music.getPlaylist(id)
  )?.getRelated();

  const parsedRecommendations = recommendations?.contents?.map((item) => {
    return {
      id: item?.id,
      title: item?.title?.text,
      subtitle: item?.subtitle?.text,
      thumbnail: item?.thumbnail,
    };
  });

  return {
    id,
    recommendations: parsedRecommendations,
  };
};

export const getSongNextService = async ({ id, token }) => {
  const utube = await getYouTubeClient();

  try {
    let song = null;
    let contents = [];
    if (token) {
      song = await utube.actions.execute("/next", {
        continuation: token,
        client: "YTMUSIC",
        parse: true,
      });

      contents = song?.continuation_contents?.contents || [];
    } else {
      song = await utube.music.getUpNext(id);
      contents = song?.contents || [];
    }

    const upNext = contents.map((item) => {
      return {
        id: item?.video_id,
        title: item?.title?.text,
        thumbnail: item?.thumbnail,
        duration: item?.duration?.text,
        album: {
          name: item?.album?.name,
          id: item?.album?.id,
          year: item?.album?.year,
        },
        artists: item?.artists?.map((artist) => ({
          name: artist?.name,
          id: artist?.channel_id,
        })),
      };
    });

    return {
      upNext: upNext,
      continuationToken:
        song?.continuation || song?.continuation_contents?.continuation,
      playListId: song?.playlist_id,
      song: song,
    };
  } catch (error) {
    console.error("Detail Controller Error:", error);
    return null;
  }
};

export const getSongDetailService = async ({ id }) => {
  // Step 1: Check Cache First
  const cachedData = cache.get(id);
  if (cachedData && Date.now() - cachedData.timestamp < CACHE_TTL) {
    return cachedData.data;
  }

  // Step 2: Check In-Flight Deduplication
  if (inFlightRequests.has(id)) {
    return inFlightRequests.get(id);
  }

  // Step 3: Fetch with Queue and Safe Error Handling
  const fetchPromise = (async () => {
    const utube = await getYouTubeClient();

    try {
      const song = await workerQueue.addtask(async () => {
        return await utube.music.getInfo(id);
      });

      // If YouTube returns empty or invalid structure
      if (!song || !song.basic_info) {
        throw new Error("Song not found on YouTube");
      }

      const metaData = await utube.actions.execute("/next", {
        videoId: id,
        client: "YTMUSIC",
      });

      const metaDataObjParsed =
        metaData?.data?.contents?.singleColumnMusicWatchNextResultsRenderer
          ?.tabbedRenderer?.watchNextTabbedResultsRenderer?.tabs?.[0]
          ?.tabRenderer?.content?.musicQueueRenderer?.content
          ?.playlistPanelRenderer?.contents?.[0];

      let lyrics = null;
      try {
        lyrics = (await utube.music.getLyrics(id))?.description?.text;
      } catch (error) {
        lyrics = "No lyrics available for this track.";
      }

      const result = {
        id: song?.basic_info?.id,
        title:
          metaDataObjParsed?.playlistPanelVideoRenderer?.title?.runs?.[0]?.text,
        lyrics: lyrics,
        thumbnail:
          metaDataObjParsed?.playlistPanelVideoRenderer?.thumbnail?.thumbnails?.reverse(),
        duration:
          metaDataObjParsed?.playlistPanelVideoRenderer?.lengthText?.runs?.[0]
            ?.text,
        artists:
          metaDataObjParsed?.playlistPanelVideoRenderer?.longBylineText?.runs
            ?.filter(
              (obj) =>
                obj?.navigationEndpoint?.browseEndpoint
                  ?.browseEndpointContextSupportedConfigs
                  ?.browseEndpointContextMusicConfig?.pageType ===
                "MUSIC_PAGE_TYPE_ARTIST",
            )
            ?.map((obj) => {
              return {
                name: obj?.text,
                id: obj?.navigationEndpoint?.browseEndpoint?.browseId,
              };
            }),
        album:
          metaDataObjParsed?.playlistPanelVideoRenderer?.longBylineText?.runs
            ?.filter(
              (obj) =>
                obj?.navigationEndpoint?.browseEndpoint
                  ?.browseEndpointContextSupportedConfigs
                  ?.browseEndpointContextMusicConfig?.pageType ===
                "MUSIC_PAGE_TYPE_ALBUM",
            )
            ?.map((obj) => {
              return {
                text: obj?.text,
                id: obj?.navigationEndpoint?.browseEndpoint?.browseId,
              };
            }),
        year: metaDataObjParsed?.playlistPanelVideoRenderer?.longBylineText
          ?.runs?.[
          metaDataObjParsed?.playlistPanelVideoRenderer?.longBylineText?.runs
            ?.length - 1
        ]?.text,
        // song: metaDataObjParsed,
      };

      // Store in Cache
      cache.set(id, {
        timestamp: Date.now(),
        data: result,
      });

      return result;
    } catch (error) {
      console.error(`Detail Service Error [${id}]:`, error.message);
      // Throw a cleaner error so controller can return a proper 404 or 400 instead of 500
      throw new Error(error.message || "Failed to fetch song details");
    } finally {
      inFlightRequests.delete(id);
    }
  })();

  inFlightRequests.set(id, fetchPromise);
  return fetchPromise;
};

export const getArtistPageService = async ({ id }) => {
  const utube = await getYouTubeClient();

  const artist = await utube.music.getArtist(id);

  const songsSection = getTypeFromSections(artist?.sections, "songs");

  const limitedSongs = songsSection?.contents?.map((item) => {
    return {
      id: item?.id,
      title: item?.title,
      flexColumn: parseFlexColumnsContents(item),
      thumbnail: item?.thumbnail?.contents,
      artists: item?.artists?.map((artist) => ({
        name: artist?.name,
        id: artist?.channel_id,
      })),
    };
  });

  const albumSection = getTypeFromSections(artist?.sections, "Albums");

  const limitedAlbums = albumSection?.contents?.map((item) => {
    return {
      id: item?.id,
      title: item?.title?.text,
      thumbnail: item?.thumbnail,
      year: item?.year,
      artists: item?.artists?.map((artist) => ({
        name: artist?.name,
        id: artist?.channel_id,
      })),
    };
  });

  const featuredOn = getTypeFromSections(artist?.sections, "Feature");

  const featuredOnSection = featuredOn?.contents?.map((item) => {
    return {
      id: item?.id,
      title: item?.title?.text,
      thumbnail: item?.thumbnail,
      itemType: item?.item_type,
      subTitle: item?.subtitle?.text,
    };
  });

  const playList = getTypeFromSections(artist?.sections, "Playlists");

  const limitedPlayList = playList?.contents?.map((item) => {
    return {
      id: item?.id,
      title: item?.title?.text,
      thumbnail: item?.thumbnail,
      itemType: item?.item_type,
      subTitle: item?.subtitle?.text,
    };
  });

  const relatedArtists = getTypeFromSections(
    artist?.sections,
    "Fans might also like",
  );

  const relatedArtistsContents = relatedArtists?.contents?.map((item) => {
    return {
      id: item?.id,
      title: item?.title?.text,
      thumbnail: item?.thumbnail,
      itemType: item?.item_type,
      subTitle: item?.subtitle?.text,
    };
  });

  const singles = getTypeFromSections(artist?.sections, "Singles & EPs");

  const singlesContents = singles?.contents?.map((item) => {
    return {
      id: item?.id,
      title: item?.title?.text,
      thumbnail: item?.thumbnail,
      subTitle: item?.subtitle?.text,
      itemType: item?.item_type,
      year: item?.year,
      artists: item?.artists?.map((artist) => ({
        name: artist?.name,
        id: artist?.channel_id,
      })),
    };
  });

  return {
    id,
    title: artist?.header?.title?.text,
    description: artist?.header?.description?.text,
    thumbnail: artist?.header?.thumbnail?.contents,

    songs: {
      limited: limitedSongs,
      more: {
        browseId: artist?.sections?.[0]?.endpoint?.payload?.browseId,
        browseType:
          artist?.sections?.[0]?.endpoint?.payload
            ?.browseEndpointContextSupportedConfigs
            ?.browseEndpointContextMusicConfig?.pageType,
      },
    },
    singles: {
      limited: singlesContents,
      more: {
        browseId: singles?.header?.more_content?.endpoint?.payload?.browseId,
        browseType:
          singles?.header?.more_content?.endpoint?.payload
            ?.browseEndpointContextSupportedConfigs
            ?.browseEndpointContextMusicConfig?.pageType,
      },
    },
    albums: {
      limited: limitedAlbums,
      more: {
        browseId:
          albumSection?.header?.more_content?.endpoint?.payload?.browseId,
        browseType:
          albumSection?.header?.more_content?.endpoint?.payload
            ?.browseEndpointContextSupportedConfigs
            ?.browseEndpointContextMusicConfig?.pageType,
      },
    },
    featuredOn: {
      limited: featuredOnSection,
      more: {
        browseId: featuredOn?.header?.more_content?.endpoint?.payload?.browseId,
        browseType:
          featuredOn?.header?.more_content?.endpoint?.payload
            ?.browseEndpointContextSupportedConfigs
            ?.browseEndpointContextMusicConfig?.pageType,
      },
    },
    playList: {
      limited: limitedPlayList,
      more: {
        browseId: playList?.header?.more_content?.endpoint?.payload?.browseId,
        browseType:
          playList?.header?.more_content?.endpoint?.payload
            ?.browseEndpointContextSupportedConfigs
            ?.browseEndpointContextMusicConfig?.pageType,
      },
    },
    relatedArtists: {
      contents: relatedArtistsContents,
    },
  };
};

const getTypeFromSections = (sections, reqType) => {
  let ans = null;
  sections?.forEach((section) => {
    if (
      section?.header?.title?.text
        ?.toLowerCase()
        ?.includes(reqType?.toLowerCase()) ||
      section?.title?.text?.toLowerCase()?.includes(reqType?.toLowerCase())
    ) {
      ans = section;
      return;
    }
  });

  return ans;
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
