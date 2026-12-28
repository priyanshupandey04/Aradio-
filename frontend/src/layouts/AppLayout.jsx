import React from "react";
import { Outlet } from "react-router-dom";
import MiniMusicPlayer from "../components/MiniMusicPlayer";

const AppLayout = () => {
  return (
    <>
      <div className=" h-full w-full bg-black/50 overflow-x-hidden">
        <Outlet />
        <MiniMusicPlayer />
      </div>
    </>
  );
};

export default AppLayout;
