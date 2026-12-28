import React, { memo, useContext, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";

import { SongActionContext } from "../../../contexts/songActionContext";
import SongSearchCard from "../../Search/SongSearchCard";
import { maxChar } from "../../../utils/maxChar";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../../../components/ui/dialog";
import API_URL from "../../../../config/api";

const API = `${API_URL}/api/v1/detail`;

/* Reusable, lightweight collection card */
const CollectionCard = memo(function CollectionCard({
  item,
  index,
  isArtist,
  isPlaylist,
  getImage,
}) {
  const id = item?.id;
  const name = item?.title || item?.name || "Untitled";
  const image = getImage(item);

  const itemIsPlaylist = isPlaylist || item?.itemType === "playlist";

  const destination = isArtist
    ? `/artist/${id}`
    : itemIsPlaylist
      ? `/playlist/${id}`
      : `/album/${id}`;

  return (
    <Link
      to={destination}
      className="group min-w-0 rounded-[17px] border border-transparent p-2 transition-colors duration-150 hover:border-[#c5ad71]/20 hover:bg-white/[0.035] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d9bf7d]/40 sm:rounded-[20px] sm:p-2.5"
    >
      <div
        className={`relative mb-3 aspect-square overflow-hidden border border-white/[0.10] bg-[#171613] ${
          isArtist ? "rounded-full" : "rounded-[13px] sm:rounded-[16px]"
        }`}
      >
        {image ? (
          <img
            src={image}
            alt={name}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className={`h-full w-full object-cover ${
              isArtist
                ? "rounded-full"
                : "transition-transform duration-200 group-hover:scale-[1.025]"
            }`}
          />
        ) : (
          <div className="grid h-full place-items-center bg-gradient-to-br from-[#302a1c] to-[#111110] text-3xl text-[#d4bb79]">
            {isArtist ? "♙" : "♫"}
          </div>
        )}
      </div>

      <p className="truncate text-[13px] font-bold leading-5 tracking-[-0.025em] text-[#f0ebdf] transition-colors duration-150 group-hover:text-[#f6d991] sm:text-[14px]">
        {name}
      </p>

      {item?.subTitle && (
        <p className="mt-1.5 line-clamp-2 min-h-[38px] text-[12px] leading-[1.65] text-[#b1aa9c] sm:text-[13px]">
          {item.subTitle}
        </p>
      )}

      {!isPlaylist && !isArtist && item?.year && (
        <p className="mt-2 text-[11px] font-medium text-[#888174] sm:text-xs">
          {item.year}
        </p>
      )}
    </Link>
  );
});

const Artist = () => {
  const { artistId } = useParams();
  const navigate = useNavigate();

  const [descriptionOpen, setDescriptionOpen] = useState(false);

  const { radioRef, loadSong, setSongData } = useContext(SongActionContext);

  const { data, isLoading, isError, error } = useQuery({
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

  const artistName = data?.title || data?.name || "Artist";

  const artistImage = data?.thumbnail?.find((item) => item?.url)?.url || "";

  const description = data?.description || "";

  const songs = data?.songs?.limited || [];
  const albums = data?.albums?.limited || [];
  const singles = data?.singles?.limited || [];
  const playlists = data?.playList?.limited || [];
  const featured = data?.featuredOn?.limited || [];
  const related = data?.relatedArtists?.contents || [];

  const getImage = (item) =>
    item?.thumbnail?.find?.((thumbnail) => thumbnail?.url)?.url ||
    item?.artwork ||
    "";

  const playSong = (song) => {
    if (!song?.id) return;

    radioRef.current = 0;
    loadSong(song.id);
    setSongData(song);
  };

  const openMore = (section) => {
    const browseId = section?.more?.browseId;

    if (!browseId) return;

    navigate(`/playlist/${encodeURIComponent(browseId)}`);
  };

  const hasMore = (section) => Boolean(section?.more?.browseId);

  if (isLoading) {
    return (
      <main className="min-h-screen bg-[#090909] px-4 py-8 text-[#f2ead6] sm:px-8">
        <div className="mx-auto max-w-[1500px] space-y-8">
          <div className="h-[330px] rounded-[30px] border border-white/[0.09] bg-white/[0.035] sm:h-[420px]" />

          <div className="h-8 w-52 rounded-lg bg-white/[0.07]" />

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: 12 }).map((_, index) => (
              <div
                key={index}
                className="rounded-2xl border border-dashed border-white/[0.10] bg-white/[0.025] p-3"
              >
                <div className="aspect-square rounded-xl bg-white/[0.06]" />
                <div className="mt-4 h-3 w-4/5 rounded bg-white/[0.07]" />
                <div className="mt-2 h-3 w-3/5 rounded bg-white/[0.04]" />
              </div>
            ))}
          </div>
        </div>
      </main>
    );
  }

  if (isError || !data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#090909] px-5 text-[#f2ead6]">
        <div className="w-full max-w-md rounded-[26px] border border-white/[0.10] bg-[#12110f] p-8 text-center">
          <h1 className="text-2xl font-bold tracking-tight">
            Couldn't load artist
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#aaa397]">
            {error?.message || "Please try again in a moment."}
          </p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-xl border border-[#d0b879]/30 bg-[#d0b879]/10 px-5 py-3 text-sm font-semibold text-[#e7d29b] transition-colors hover:bg-[#d0b879]/20"
          >
            Try again
          </button>
        </div>
      </main>
    );
  }

  const Section = ({ title, eyebrow, items, source, type = "album" }) => {
    if (!items?.length) return null;

    const isArtist = type === "artist";
    const isPlaylist = type === "playlist";

    return (
      <section className="mb-11 sm:mb-14">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div className="min-w-0">
            {eyebrow && (
              <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#c5ad71] sm:text-[11px]">
                {eyebrow}
              </p>
            )}

            <h2 className="text-[23px] font-bold leading-tight tracking-[-0.045em] text-[#f4efe3] sm:text-[28px]">
              {title}
            </h2>
          </div>

          {hasMore(source) && (
            <button
              type="button"
              onClick={() => openMore(source)}
              className="shrink-0 rounded-xl border border-[#c5ad71]/30 bg-[#c5ad71]/[0.09] px-4 py-2.5 text-xs font-bold text-[#e8d39c] transition-colors duration-150 hover:bg-[#c5ad71]/[0.16] sm:text-sm"
            >
              View all
            </button>
          )}
        </div>

        <div className="rounded-[25px] border border-white/[0.10] bg-[linear-gradient(135deg,rgba(255,255,255,0.04),rgba(255,255,255,0.012)_65%,rgba(196,166,91,0.025))] p-3 sm:rounded-[29px] sm:p-4">
          <div className="rounded-[19px] border border-dashed border-white/[0.075] p-1.5 sm:rounded-[23px] sm:p-2">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {items.map((item, index) => (
                <CollectionCard
                  key={item?.id || `${item?.title || "item"}-${index}`}
                  item={item}
                  index={index}
                  isArtist={isArtist}
                  isPlaylist={isPlaylist}
                  getImage={getImage}
                />
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  };

  return (
    <main className="min-h-screen overflow-x-clip bg-[#090909] text-[#f0ece2] selection:bg-[#d0b879]/30">
      {/* Artist hero */}
      <section className="relative  h-[500px] flex justify-center items-center">
        {artistImage && (
          <img
            src={artistImage}
            alt=""
            aria-hidden="true"
            decoding="async"
            referrerPolicy="no-referrer"
            className=" absolute h-full  w-full object-cover object-center opacity-50"
          />
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b  via-transparent to-[#090909]" />

        <div className="relative mx-auto w-full px-4 pb-10 pt-8 sm:px-7 sm:pb-14 sm:pt-12 lg:px-12 lg:pb-16 lg:pt-14 ">
          <div className="relative overflow-hidden rounded-[27px] border border-white/[0.13] bg-[linear-gradient(115deg,rgba(20,20,19,0.50),rgba(12,12,12,0.40)_56%,rgba(37,31,20,0.35))] sm:rounded-[33px]">
            <div className="pointer-events-none absolute inset-[7px] rounded-[21px] border border-dashed border-white/[0.075] sm:inset-[9px] sm:rounded-[25px]" />

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.035] via-transparent to-[#d0b879]/[0.04]" />

            <div className="relative flex flex-col items-start gap-7 p-6 sm:flex-row sm:items-center sm:gap-10 sm:p-10 lg:gap-14 lg:p-12">
              <div className="relative shrink-0">
                <div className="absolute -inset-3 rounded-full border border-dashed border-[#d0b879]/25" />
                <div className="absolute -inset-[7px] rounded-full border border-white/[0.12]" />

                <div className="relative h-32 w-32 overflow-hidden rounded-full border border-[#d0b879]/35 bg-[#171613] sm:h-40 sm:w-40 lg:h-[220px] lg:w-[220px]">
                  {artistImage ? (
                    <img
                      src={data?.thumbnail?.[1]?.url}
                      alt={artistName}
                      decoding="async"
                      fetchPriority="high"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="grid h-full place-items-center text-5xl text-[#d0b879]">
                      ♙
                    </div>
                  )}
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <p className="mb-3 text-[10px] font-extrabold uppercase tracking-[0.23em] text-[#d6bf80] sm:text-xs">
                  Artist / Creator
                </p>

                <h1 className="max-w-4xl  text-[38px] font-extrabold leading-[1.02] tracking-[-0.060em] text-[#fffaf0] sm:text-6xl lg:text-[76px]">
                  {artistName}
                </h1>

                <div className="mt-5 h-[2px] w-[74px] rounded-full bg-gradient-to-r from-[#e5cc87] via-[#b99c54] to-transparent" />

                {description && (
                  <div className="mt-5 max-w-2xl">
                    <p className="text-[14px] leading-7 text-[#ded7c9] sm:text-[15px] sm:leading-[1.85]">
                      {maxChar(description, 180)}
                    </p>

                    {description.length > 180 && (
                      <button
                        type="button"
                        onClick={() => setDescriptionOpen(true)}
                        className="mt-3 text-[13px] font-bold text-[#e3c77e] transition-colors hover:text-[#fff0c0] focus-visible:outline-none focus-visible:underline"
                      >
                        Read full biography
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main content */}
      <div className="mx-auto max-w-[1500px] px-4 pb-32 sm:px-7 lg:px-12 ">
        {songs.length > 0 && (
          <section className="mb-11 sm:mb-14">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#c5ad71] sm:text-[11px]">
                  The essentials
                </p>

                <h2 className="text-[25px] font-extrabold leading-tight tracking-[-0.05em] text-[#f5f0e6] sm:text-[30px]">
                  Popular tracks
                </h2>

                <p className="mt-2 text-[13px] leading-5 text-[#aaa397] sm:text-sm">
                  The tracks everyone comes back to
                </p>
              </div>

              {hasMore(data?.songs) && (
                <button
                  type="button"
                  onClick={() => openMore(data.songs)}
                  className="shrink-0 rounded-xl border border-[#c5ad71]/30 bg-[#c5ad71]/[0.09] px-4 py-2.5 text-xs font-bold text-[#e8d39c] transition-colors hover:bg-[#c5ad71]/[0.16] sm:text-sm"
                >
                  View all
                </button>
              )}
            </div>

            <div className="rounded-[25px] border border-white/[0.10] bg-[linear-gradient(135deg,rgba(255,255,255,0.035),rgba(255,255,255,0.012)_65%,rgba(196,166,91,0.025))] p-2.5 sm:rounded-[29px] sm:p-3.5">
              <div className="rounded-[19px] border border-dashed border-white/[0.075] p-1.5 sm:rounded-[23px] sm:p-2">
                <div className="flex flex-col">
                  {songs.map((song, index) => (
                    <div
                      key={song?.id || `${song?.title || "song"}-${index}`}
                      className="border-b border-white/[0.075] last:border-b-0"
                    >
                      <SongSearchCard
                        item={song}
                        handleClick={() => playSong(song)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        <Section
          title="Albums"
          eyebrow="The discography"
          items={albums}
          source={data?.albums}
        />

        <Section
          title="Singles & EPs"
          eyebrow="Individual releases"
          items={singles}
          source={data?.singles}
        />

        <Section
          title="Playlists"
          eyebrow="Curated listening"
          items={playlists}
          type="playlist"
          source={data?.playList}
        />

        <Section
          title="Featured on"
          eyebrow="More places to listen"
          items={featured}
          type="playlist"
          source={data?.featuredOn}
        />

        <Section
          title="Similar artists"
          eyebrow="Find your next favourite"
          items={related}
          type="artist"
          source={data?.relatedArtists}
        />

        {!songs.length &&
          !albums.length &&
          !singles.length &&
          !playlists.length &&
          !featured.length &&
          !related.length && (
            <div className="rounded-[26px] border border-white/[0.10] bg-white/[0.025] p-4 sm:p-6">
              <div className="rounded-[20px] border border-dashed border-white/[0.12] px-5 py-12 text-center">
                <div className="mb-4 text-3xl text-[#d0b879]">♫</div>

                <p className="text-xl font-bold tracking-tight text-[#f0ece2]">
                  No tracks found
                </p>

                <p className="mx-auto mt-2 max-w-md text-[13px] leading-6 text-[#aaa397] sm:text-sm">
                  The metadata service returned no content for this artist.
                </p>
              </div>
            </div>
          )}
      </div>

      {/* Full biography dialog */}
      <Dialog open={descriptionOpen} onOpenChange={setDescriptionOpen}>
        <DialogContent className="max-h-[82vh] overflow-y-auto rounded-[26px] border-white/[0.12] bg-[#11110f] p-0 text-[#f0ece2] sm:max-w-2xl">
          <div className="border-b border-white/[0.09] bg-gradient-to-r from-[#c5ad71]/[0.11] to-transparent px-6 py-6 sm:px-8">
            <DialogHeader>
              <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#d6bf80]">
                Artist biography
              </p>

              <DialogTitle className="text-2xl font-extrabold tracking-[-0.045em] sm:text-3xl">
                {artistName}
              </DialogTitle>

              <DialogDescription className="text-sm text-[#aaa397]">
                About the artist
              </DialogDescription>
            </DialogHeader>
          </div>

          <div className="px-6 py-6 sm:px-8 sm:py-8">
            <p className="whitespace-pre-line text-[14px] leading-7 text-[#d0c9bb] sm:text-[15px] sm:leading-8">
              {description}
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
};

export default Artist;
