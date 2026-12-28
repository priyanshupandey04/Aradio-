import React from "react";
import AppRoutes from "./routes/AppRoutes";
import MusicProvider from "./components/MusicProvider";

const App = () => {
  console.log("App Rendered");
  return (
    <>
      <div className=" h-screen w-screen overflow-hidden">
        <MusicProvider>
          <AppRoutes />
        </MusicProvider>
      </div>
    </>
  );
};

export default App;
