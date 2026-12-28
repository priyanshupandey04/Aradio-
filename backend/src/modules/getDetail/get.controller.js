import {
  getSongDetailService,
  getAlbumDetailService,
  getSongNextService,
  getPlayListDetailService,
  getPlayListRecommendationsService,
  getArtistPageService,
  fetchLyricsService
} from "./get.service.js";


export const getSongDetail = async (req, res) => {
  try {
    const { id } = req.params;
    console.log("ID:", id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Song ID parameter (id) is required",
      });
    }

    const song = await getSongDetailService({ id });
    console.log(song);

    if (song.success === false) {
      return res.status(404).json({
        success: false,
        message: "No song found for the given ID",
        data: [],
      });
    }

    return res.status(200).json({
      success: true,
      data: song,
    });
  } catch (error) {
    console.error("Detail Controller Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get song detail",
      error: error.message,
    });
  }
};

export const getAlbumDetail = async (req, res) => {
  try {
    const { id } = req.params;
    console.log("ID:", id);

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Album ID parameter (id) is required",
      });
    }
    const album = await getAlbumDetailService({ id });
    console.log(album);

    if (album.success === false) {
      return res.status(404).json({
        success: false,
        message: "No album found for the given ID",
        data: [],
      });
    }
    return res.status(200).json({
      success: true,
      data: album,
    });
  } catch (error) {
    console.error("Detail Controller Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get album detail",
      error: error.message,
    });
  }
};

export const getSongNext = async (req, res) => {
  try {
    const { id, token } = req.body;
    console.log("ID:", id, "Token:", token, "Body:", req.body);

    if (!id && !token) {
      return res.status(400).json({
        success: false,
        message: "Song ID parameter (id) is required",
      });
    }

    const song = await getSongNextService({ id, token });
    // console.log(song);

    if (song.success === false) {
      return res.status(404).json({
        success: false,
        message: "No song found for the given ID",
        data: [],
      });
    }

    return res.status(200).json({
      success: true,
      data: song,
    });
  } catch (error) {
    console.error("Detail Controller Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get song detail",
      error: error.message,
    });
  }
};

export const getPlayListDetail = async (req, res) => {
  try {
    const { id, token, index } = req.body;
    console.log("ID:", id, "Token:", token, "Body:", req.body);

    if (!id && !token) {
      return res.status(400).json({
        success: false,
        message: "Playlist ID parameter (id) is required",
      });
    }

    const playlist = await getPlayListDetailService({ id, token, index });
    console.log(playlist);

    if (playlist.success === false) {
      return res.status(404).json({
        success: false,
        message: "No playlist found for the given ID",
        data: [],
      });
    }

    return res.status(200).json({
      success: true,
      data: playlist,
    });
  } catch (error) {
    console.error("Detail Controller Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get playlist detail",
      error: error.message,
    });
  }
};

export const getPlayListRecommendations = async (req, res) => {
  try {
    const { id } = req.params;
    console.log("ID:", id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Playlist ID parameter (id) is required",
      });
    }

    const playlist = await getPlayListRecommendationsService({ id });
    console.log(playlist);

    if (playlist.success === false) {
      return res.status(404).json({
        success: false,
        message: "No playlist found for the given ID",
        data: [],
      });
    }

    return res.status(200).json({
      success: true,
      data: playlist,
    });
  } catch (error) {
    console.error("Detail Controller Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get playlist detail",
      error: error.message,
    });
  }
};

export const getArtistPage = async (req, res) => {
  try {
    const { id } = req.params;
    console.log("ID:", id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Artist ID parameter (id) is required",
      });
    }

    const artist = await getArtistPageService({ id });

    if (artist.success === false) {
      return res.status(404).json({
        success: false,
        message: "No artist found for the given ID",
        data: [],
      });
    }

    return res.status(200).json({
      success: true,
      data: artist,
    });
  } catch (error) {
    console.error("Detail Controller Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get artist detail",
      error: error.message,
    });
  }
};


export async function getLyricsController(req, res) {
  try {
    const { title, artist } = req.query;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Track title query parameter is required",
      });
    }

    const lyricsData = await fetchLyricsService(title, artist);

    return res.status(200).json({
      success: true,
      data: lyricsData,
    });
  } catch (error) {
    console.error("Lyrics Controller Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching lyrics",
      error: error.message,
    });
  }
}