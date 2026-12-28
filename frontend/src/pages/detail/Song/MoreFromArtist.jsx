import React, { useContext } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight, Disc3, Mic2 } from "lucide-react";

import { SongActionContext } from "../../../contexts/songActionContext";
import SongSearchCard from "../../Search/SongSearchCard";
import { maxChar } from "../../../utils/maxChar";
import API_URL from "../../../../config/api";

const API = `${API_URL}/api/v1/detail`;

const GOLD = "#DEC35F";
const IVORY = "#FFF8EB";
const EASE = [0.22, 1, 0.36, 1];
const DEFAULT_ACCENT = [222, 195, 95];

const MAX_SONGS = 4;
const MAX_RELEASES = 4;

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DEC35F]/70";

const rgba = (c, a) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;

// Smallest image that is at least `min` px wide (falls back to the largest).
const pickThumb = (thumbs, min) => {
  if (!Array.isArray(thumbs) || thumbs.length === 0) return "";

  const sorted = [...thumbs]
    .filter((t) => t?.url)
    .sort((a, b) => (a.width || 0) - (b.width || 0));

  return (sorted.find((t) => (t.width || 0) >= min) || sorted.at(-1))?.url || "";
};

/**
 * "More from this artist" for the Song page.
 *
 * Uses the same query key + fetcher + staleTime as the Artist page, so both
 * pages share one React Query cache entry: open the artist page after this
 * and it is instant, and the other way round.
 *
 * Props
 *  artistId       main artist id (required)
 *  artistName     fallback name until the data arrives
 *  currentSongId  the song being shown, so it is left out of the list
 *  accent         [r, g, b] from the page's colour extraction (optional)
 */
const MoreFromArtist = ({
  artistId,
  artistName = "",
  currentSongId = "",
  accent = DEFAULT_ACCENT,
}) => {
  const { radioRef, loadSong, setSongData } = useContext(SongActionContext);

  const { data, isLoading } = useQuery({
    queryKey: ["artist", artistId],
    queryFn: async () => {
      const response = await fetch(`${API}/artistPage/${artistId}`);

      if (!response.ok) {
        throw new Error("Failed to fetch artist");
      }

      const result = await response.json();

      if (!result.success) {
        throw new Error("Failed to fetch artist");
      }

      return result.data;
    },
    enabled: Boolean(artistId),
    staleTime: 10 * 60 * 60 * 1000,
  });

  if (!artistId) return null;

  const name = data?.title || artistName || "this artist";
  const banner = pickThumb(data?.thumbnail, 800);
  const description = data?.description || "";

  const songs = (data?.songs?.limited || [])
    .filter((song) => song?.id !== currentSongId)
    .slice(0, MAX_SONGS);

  const releaseSource = data?.albums?.limited?.length
    ? data.albums.limited
    : data?.singles?.limited || [];
  const releases = releaseSource.slice(0, MAX_RELEASES);

  const playSong = (song) => {
    if (!song?.id) return;

    radioRef.current = 0;
    loadSong(song.id);
    setSongData(song);
  };

  // Nothing worth showing: stay out of the way.
  if (!isLoading && !songs.length && !releases.length) return null;

  return (
    <section className="mt-14 lg:px-20">
      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.5, ease: EASE }}
        className="mb-6 border-b border-white/10 pb-5 text-center sm:text-left"
      >
        <p
          className="mb-2 flex items-center justify-center gap-3 text-xs font-bold uppercase tracking-[0.2em] sm:justify-start"
          style={{ color: GOLD }}
        >
          <span className="h-px w-6" style={{ backgroundColor: GOLD }} />
          Keep listening
        </p>

        <h2
          className="text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl"
          style={{ color: IVORY }}
        >
          More from {name}
        </h2>

        <p className="mt-2 text-sm text-white/50">
          A few more tracks and releases from the same artist.
        </p>
      </motion.header>

      {isLoading ? (
        <div className="grid animate-pulse gap-4 lg:grid-cols-[0.85fr_1.4fr]">
          <div className="h-64 rounded-[24px] border border-white/10 bg-black/25" />
          <div className="h-64 rounded-[24px] border border-white/10 bg-black/25" />
        </div>
      ) : (
        <>
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.55, ease: EASE }}
            className="grid gap-4 lg:grid-cols-[0.85fr_1.4fr]"
          >
            {/* Artist card */}
            <div className="group relative flex min-h-[260px] flex-col justify-end overflow-hidden rounded-[24px] border border-white/10 bg-black/25">
              {banner && (
                <img
                  src={banner}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="absolute inset-0 h-full w-full object-cover opacity-60 transition-transform duration-700 group-hover:scale-105"
                />
              )}

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background: `linear-gradient(to top, rgba(10,9,8,0.96) 8%, rgba(10,9,8,0.55) 55%, ${rgba(accent, 0.18)} 100%)`,
                }}
              />

              <div className="relative p-5 sm:p-6">
                <p
                  className="mb-2 flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.2em]"
                  style={{ color: GOLD }}
                >
                  <Mic2 size={13} />
                  Artist
                </p>

                <p
                  className="break-words text-2xl font-extrabold leading-tight tracking-[-0.03em] sm:text-3xl"
                  style={{ color: IVORY }}
                >
                  {name}
                </p>

                {description && (
                  <p className="mt-2 text-[13px] leading-relaxed text-white/60">
                    {maxChar(description, 140)}
                  </p>
                )}

                <Link
                  to={`/artist/${encodeURIComponent(artistId)}`}
                  className={`group/link mt-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/30 py-2 pl-4 pr-3 text-[13px] font-bold text-white/85 transition-all duration-200 hover:border-[#DEC35F]/50 hover:bg-[#DEC35F]/10 hover:text-[#DEC35F] ${FOCUS_RING}`}
                >
                  View artist
                  <ArrowUpRight
                    size={15}
                    className="transition-transform duration-200 group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5"
                  />
                </Link>
              </div>
            </div>

            {/* Top songs */}
            {songs.length > 0 && (
              <div className="relative overflow-hidden rounded-[24px] border border-white/10 bg-black/25 p-2 sm:p-3">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: `radial-gradient(ellipse at 50% 0%, ${rgba(accent, 0.14)}, transparent 70%)`,
                  }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[#DEC35F]/50 to-transparent"
                />

                <p className="relative px-3 pb-1 pt-3 text-[11px] font-extrabold uppercase tracking-[0.2em] text-white/40 sm:px-4">
                  Popular tracks
                </p>

                <div className="relative flex flex-col">
                  {songs.map((song, index) => (
                    <div
                      key={song?.id || `${song?.title || "song"}-${index}`}
                      className="border-b border-white/[0.07] last:border-b-0"
                    >
                      <SongSearchCard
                        item={song}
                        handleClick={() => playSong(song)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>

          {/* Latest releases: a small strip, nothing heavy */}
          {releases.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.5, ease: EASE }}
              className="mt-4"
            >
              <p className="mb-3 flex items-center gap-2 px-1 text-[11px] font-extrabold uppercase tracking-[0.2em] text-white/40">
                <Disc3 size={13} style={{ color: GOLD }} />
                Releases
              </p>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {releases.map((item, index) => (
                  <Link
                    key={item?.id || `${item?.title || "release"}-${index}`}
                    to={`/album/${encodeURIComponent(item?.id)}`}
                    className={`group flex min-w-0 items-center gap-3 rounded-2xl border border-white/10 bg-black/25 p-2.5 transition-colors duration-200 hover:border-[#DEC35F]/40 hover:bg-white/[0.05] ${FOCUS_RING}`}
                  >
                    <span className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#181818] ring-1 ring-white/10">
                      {pickThumb(item?.thumbnail, 200) ? (
                        <img
                          src={pickThumb(item?.thumbnail, 200)}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          draggable={false}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center">
                          <Disc3 size={20} className="text-white/25" />
                        </span>
                      )}
                    </span>

                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-bold text-white/90 transition-colors group-hover:text-[#DEC35F]">
                        {item?.title || "Untitled"}
                      </span>
                      {item?.year && (
                        <span className="mt-0.5 block text-xs text-white/40">
                          {item.year}
                        </span>
                      )}
                    </span>
                  </Link>
                ))}
              </div>
            </motion.div>
          )}
        </>
      )}
    </section>
  );
};

export default MoreFromArtist;