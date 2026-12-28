import express from "express";
import cors from "cors";

import searchRoutes from "./modules/search/search.routes.js";
import detailRoutes from "./modules/getDetail/get.routes.js";
import downloadRoutes from "./modules/download/download.routes.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    message: "Server is running smoothly!",
  });
});

app.use("/api/v1/search", searchRoutes);

app.use("/api/v1/detail", detailRoutes);

app.use("/api/v1/download", downloadRoutes);

export default app;
