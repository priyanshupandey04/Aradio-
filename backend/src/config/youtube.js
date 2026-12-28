import { Innertube } from "youtubei.js";

/** @type {Promise<Innertube> | null} */
let ytClientPromise = null;

export const getYouTubeClient = () => {
  if (!ytClientPromise) {
    console.log("⚡ Initializing YouTube Client...");

    ytClientPromise = Innertube.create();

    ytClientPromise.then((client) => {
      console.log("✅ YouTube Client Ready!");
      
      // client.  <-- autocomplete should work here
    });
  }

  return ytClientPromise;
};
