import express from "express";
import { downloadSong } from "./download.controller.js";

const router = express.Router();

router.get("/:id", downloadSong);

router.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Invalid detail endpoint: ${req.originalUrl}.`,
  });
});

export default router;
