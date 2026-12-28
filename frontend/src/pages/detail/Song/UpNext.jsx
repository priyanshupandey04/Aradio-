import React, { useContext } from "react";
import {
  Music2,
  Sparkles,
  LoaderCircle,
  AlertCircle,
  ArrowDown,
  ListMusic,
  Play,
} from "lucide-react";

import SongSearchCard from "../../Search/SongSearchCard";
import { QueueContext } from "../../../contexts/queueContext";
import { SongActionContext } from "../../../contexts/songActionContext";

const GOLD = "#DEC35F";

const UpNext = ({ id }) => {
  const { loadSong, loadMorePlayListSongs } =
    useContext(SongActionContext);

  const {
    queue,
    playListId,
    playListLoading,
    playListError,
    playListErrorData,
    playListFetching,
    deleteSongFromQueue,
  } = useContext(QueueContext);

  console.log("UpNext Rendered", {
    id,
    playListId,
    queue,
  });

  const handleClick = (songId) => {
    console.log("Playing song:", songId);

    deleteSongFromQueue(songId);

    // Preserve existing URL synchronization.
    const url = new URL(window.location.href);
    url.searchParams.set("v", songId);

    if (playListId) {
      url.searchParams.set("p", playListId);
    } else {
      url.searchParams.delete("p");
    }

    window.history.replaceState(window.history.state, "", url);

    // Preserve existing player update.
    console.log(
      "UPNEXT: loadSong called with songId:",
      songId,
      "and playListId:",
      playListId,
    );

    loadSong(songId, playListId);
  };

  // Loading state
  if (playListFetching || playListLoading) {
    return (
      <section className="relative overflow-hidden rounded-2xl border border-dashed border-white/[0.13] bg-white/[0.02] p-6 sm:p-8">
        <div className="flex min-w-0 items-center gap-4">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{
              color: GOLD,
              backgroundColor: `${GOLD}12`,
            }}
          >
            <LoaderCircle size={23} className="animate-spin" />
          </div>

          <div className="min-w-0">
            <h3 className="text-base font-semibold text-white/90">
              Curating your next chapter
            </h3>

            <p className="mt-1 text-sm leading-relaxed text-white/45">
              New recommendations are being fetched.
            </p>
          </div>
        </div>
      </section>
    );
  }

  // Error state
  if (playListError) {
    return (
      <section className="rounded-2xl border border-dashed border-red-300/20 bg-red-400/[0.035] p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <AlertCircle
            size={23}
            className="mt-0.5 shrink-0 text-red-300"
          />

          <div className="min-w-0">
            <h3 className="text-base font-semibold text-white/90">
              Unable to load your queue
            </h3>

            <p className="mt-1 break-words text-sm text-white/45">
              {String(playListErrorData || "Please try again later.")}
            </p>
          </div>
        </div>
      </section>
    );
  }

  const hasSongs = Boolean(queue?.length);

  return (
    <section className="min-w-0 text-white">
      {/* Queue status heading */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08]"
            style={{
              color: GOLD,
              backgroundColor: `${GOLD}0A`,
            }}
          >
            <ListMusic size={20} strokeWidth={1.7} />
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">
              YOUR PLAYLIST
            </p>

            <h3 className="mt-1 text-base font-semibold">
              Up next
            </h3>
          </div>
        </div>

        <span className="rounded-full border border-white/[0.09] bg-white/[0.035] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white/50">
          {queue?.length || 0} tracks
        </span>
      </div>

      {/* Inner dotted glass container */}
      <div className="rounded-[22px] border border-dashed border-white/[0.13] bg-white/[0.018] p-3 sm:p-4">
        {hasSongs ? (
          <div className="space-y-2">
            {queue.map((song, index) => (
              <div
                key={song.id}
                className="group relative flex min-w-0 items-center gap-3 overflow-hidden rounded-2xl border border-transparent p-2 transition duration-200 hover:border-white/[0.09] hover:bg-white/[0.045] sm:gap-4 sm:p-3"
              >
                <span className="w-5 shrink-0 text-center text-[10px] font-semibold tabular-nums text-white/30 transition-colors group-hover:text-[#DEC35F]">
                  {String(index + 1).padStart(2, "0")}
                </span>

                {/* Preserve the existing song card */}
                <div className="min-w-0 flex-1">
                  <div
                    className="min-w-0 cursor-pointer"
                    onClick={() => handleClick(song.id)}
                  >
                    <SongSearchCard item={song} />
                  </div>
                </div>

                {/* Play affordance */}
                <button
                  type="button"
                  onClick={() => handleClick(song.id)}
                  aria-label={`Play ${song.title || "song"}`}
                  title="Play track"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/[0.09] bg-black/20 text-white/55 transition hover:border-[#DEC35F]/30 hover:bg-[#DEC35F]/10 hover:text-[#DEC35F] sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <Play size={15} fill="currentColor" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          /* Empty queue */
          <div className="flex min-h-[110px] min-w-0 items-center gap-4 rounded-2xl border border-dashed border-white/[0.12] bg-black/[0.12] px-4 py-6 sm:px-6">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
              style={{
                color: GOLD,
                backgroundColor: `${GOLD}0D`,
              }}
            >
              <Sparkles size={23} strokeWidth={1.6} />
            </div>

            <div className="min-w-0">
              <h3 className="text-base font-semibold leading-snug text-white/90">
                Curating your next chapter
              </h3>

              <p className="mt-1 text-sm leading-relaxed text-white/45">
                New recommendations are being fetched.
              </p>
            </div>
          </div>
        )}
      </div>

    </section>
  );
};

export default UpNext;