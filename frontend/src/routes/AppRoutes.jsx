import { lazy } from "react";
import { Route, Routes } from "react-router-dom";
import PlayList from "../pages/detail/playList/PlayList";
import Artist from "../pages/detail/artist/Artist";

const Album = lazy(() => import("../pages/detail/album/Album"));
const AppLayout = lazy(() => import("../layouts/AppLayout"));
const Home = lazy(() => import("../pages/Home"));
const Search = lazy(() => import("../pages/Search/Search"));
const Song = lazy(() => import("../pages/detail/Song/Song"));
const AppRoutes = () => {
  return (
    <>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Search />} />
          <Route path="*" element={<p>404 Not Found</p>} />
          <Route path="/album/:albumId" element={<Album />} />
          <Route path="/playlist/:playListId" element={<PlayList />} />
          <Route path="/artist/:artistId" element={<Artist />} />
        </Route>
        <Route path="/song" element={<Song />} />
      </Routes>
    </>
  );
};

export default AppRoutes;
