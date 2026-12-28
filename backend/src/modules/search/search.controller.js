import {
  searchSongService,
  searchArtistService,
  searchSuggestionsService,
  searchAlbumService,
  searchPlaylistService,
  searchFeaturedPlaylistsService,
} from "./search.service.js";

export const searchSong = async (req, res) => {
  try {
    const { q = "", token = "" } = req.query;
    console.log("Search Query:", q, token);
    if (!q && !token) {
      return res.status(400).json({
        success: false,
        message: "Search query parameter (q) is required",
      });
    }

    const songs = await searchSongService({ q, token });

    return res.status(200).json({
      success: true,
      query: q,
      count: songs?.length || 0,
      data: songs,
    });
  } catch (error) {
    console.error("Search Controller Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to search songs",
      error: error.message,
    });
  }
};

export const searchArtist = async (req, res) => {
  try {
    const { q = "", token = "" } = req.query;
    console.log("Artist query :", q, token);

    if (!q && !token) {
      return res.status(400).json({
        success: false,
        message: "Artist query  parameter (q) is required",
      });
    }

    const artists = await searchArtistService({ q, token });

    return res.status(200).json({
      success: true,
      query: q,
      tokenCame: token,
      count: artists?.artists?.length || 0,
      data: artists,
    });
  } catch (error) {
    console.error("Search Controller Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to search artists",
      error: error.message,
    });
  }
};

export const searchAlbum = async (req, res) => {
  try {
    const { q = "", token = "" } = req.query;

    if (!q && !token) {
      return res.status(400).json({
        success: false,
        message: "Album query  parameter (q) is required",
      });
    }

    const albums = await searchAlbumService({ q, token });

    return res.status(200).json({
      success: true,
      query: q,
      count: albums?.albums?.length || 0,
      data: albums,
    });
  } catch (error) {
    console.error("Search Controller Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to search albums",
      error: error.message,
    });
  }
};

export const searchSuggestions = async (req, res) => {
  try {
    const { q = "" } = req.query;

    console.log("Search Suggestions Query:", q);

    if (!q) {
      return res.status(400).json({
        success: false,
        message: "Search suggestions query parameter (q) is required",
      });
    }

    const suggestions = await searchSuggestionsService({ q });

    if (suggestions.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No suggestions found for the given query",
        data: [],
      });
    }

    return res.status(200).json({
      success: true,
      query: q,
      count: suggestions?.length || 0,
      data: suggestions,
    });
  } catch (error) {
    console.error("Search Controller Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to search suggestions",
      error: error.message,
    });
  }
};

export const searchPlaylist = async (req, res) => {
  try {
    const { q = "", token = "" } = req.query;
    console.log("Playlist query :", q, token);
    if (!q && !token) {
      return res.status(400).json({
        success: false,
        message: "Playlist query  parameter (q) is required",
      });
    }

    const playlists = await searchPlaylistService({ q, token });

    return res.status(200).json({
      success: true,
      query: q,
      count: playlists?.length || 0,
      data: playlists,
    });
  } catch (error) {
    console.error("Search Controller Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to search playlists",
      error: error.message,
    });
  }
};

export const searchFeaturedPlaylists = async (req, res) => {
  try {
    const { q = "", token = "" } = req.body;
    console.log("Featured Playlists query :", q, token);
    if (!q && !token) {
      return res.status(400).json({
        success: false,
        message: "Featured playlists query  parameter (q) is required",
      });
    }

    const playlists = await searchFeaturedPlaylistsService({ q, token });

    return res.status(200).json({
      success: true,
      query: q,
      count: playlists?.length || 0,
      data: playlists,
    });
  } catch (error) {
    console.error("Search Controller Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to search featured playlists",
      error: error.message,
    });
  }
};
