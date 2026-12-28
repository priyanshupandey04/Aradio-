import express from "express";
import {
  searchSong,
  searchArtist,
  searchSuggestions,
  searchAlbum,
  searchPlaylist,
  searchFeaturedPlaylists,
} from "./search.controller.js";

const router = express.Router();

// 1. Defined Valid Routes
router.get("/song", searchSong);
router.get("/artist", searchArtist);
router.get("/albums", searchAlbum);
router.get("/playlists", searchPlaylist);
router.post("/featuredPlaylists", searchFeaturedPlaylists);
router.get("/searchSuggestions", searchSuggestions);

// 2. Fallback Catch-All Route (Express v5 Compatible)
router.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Invalid search endpoint: ${req.originalUrl}. Valid endpoints are /song, /artist, and /album.`,
  });
});

export default router;
