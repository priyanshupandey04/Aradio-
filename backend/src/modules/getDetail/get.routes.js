import express from "express";
import {
  getSongDetail,
  getAlbumDetail,
  getSongNext,
  getPlayListDetail,
  getPlayListRecommendations,
  getArtistPage,
  getLyricsController
} from "./get.controller.js";

const router = express.Router();

router.get("/song/:id", getSongDetail);
router.post("/song/next", getSongNext);
router.get("/album/:id", getAlbumDetail);
router.post("/playlist/", getPlayListDetail);
router.get("/playlistRecommendations/:id", getPlayListRecommendations);
router.get("/artistPage/:id", getArtistPage);
router.get("/lyrics", getLyricsController);

router.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Invalid detail endpoint: ${req.originalUrl}.`,
  });
});

export default router;
