"use client";

import React, { useState } from "react";
import { MUSIC_TRACKS } from "@/data/goofy";

export function GoofyInteractiveDemos() {
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const track = MUSIC_TRACKS[trackIndex];

  return (
    <>
      {/* Now playing */}
      <section
        id="music"
        className="border-t border-[#DDD4C6] bg-[#E8D9C5] py-20 sm:py-24"
        aria-labelledby="goofy-music-heading"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="order-2 lg:order-1 lg:col-span-6">
              <div className="editorial-frame mx-auto max-w-md border border-[#CDBEAA] bg-[#17212B] p-7 text-[#F5F1E9] sm:p-9">
                <div className="flex items-center justify-between font-[family-name:var(--font-mono)] text-[11px] tracking-[0.14em] text-[#E8D9C5]">
                  <span>NOW PLAYING DEMO</span>
                  <span className="text-[#E87545]">{isPlaying ? "PLAYING" : "PAUSED"}</span>
                </div>

                <div className="mt-5 border border-white/12 bg-[#0F161D] p-6">
                  <div className="flex items-center gap-4">
                    <div
                      aria-hidden="true"
                      className="flex h-16 w-16 shrink-0 items-center justify-center border border-white/15 bg-[#17212B]"
                    >
                      <div
                        className="h-8 w-8 rounded-full border-2"
                        style={{
                          borderColor: track.artAccent,
                          backgroundColor: `${track.artAccent}33`,
                        }}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-[family-name:var(--font-mono)] text-[10px] tracking-wider text-[#E8D9C5] uppercase">
                        {track.album}
                      </p>
                      <h3 className="font-editorial mt-0.5 truncate text-xl font-bold text-[#FFFFFF]">
                        {track.title}
                      </h3>
                      <p className="text-sm text-[#CBD1D6]">{track.artist}</p>
                    </div>
                    <div aria-hidden="true" className="flex h-6 items-end gap-1">
                      <span
                        className={`w-1 bg-[#E87545] ${
                          isPlaying ? "h-5 animate-eq-a" : "h-1.5 opacity-40"
                        }`}
                      />
                      <span
                        className={`w-1 bg-[#E87545] ${
                          isPlaying ? "h-6 animate-eq-b" : "h-1.5 opacity-40"
                        }`}
                      />
                      <span
                        className={`w-1 bg-[#E87545] ${
                          isPlaying ? "h-4 animate-eq-c" : "h-1.5 opacity-40"
                        }`}
                      />
                    </div>
                  </div>

                  <div className="mt-6">
                    <div className="h-1.5 w-full bg-white/12">
                      <div
                        className="h-full bg-[#E87545] transition-all duration-300"
                        style={{ width: `${track.progressPct}%` }}
                      />
                    </div>
                    <div className="mt-2 flex justify-between font-[family-name:var(--font-mono)] text-[11px] text-[#E8D9C5]">
                      <span>{track.elapsedLabel}</span>
                      <span>{track.durationLabel}</span>
                    </div>
                  </div>

                  <div className="mt-6 grid grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setTrackIndex((i) => (i - 1 + MUSIC_TRACKS.length) % MUSIC_TRACKS.length)
                      }
                      aria-label="Previous track"
                      className="inline-flex min-h-11 items-center justify-center border border-white/20 bg-[#17212B] text-[#FFFFFF] hover:border-[#E87545]"
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsPlaying((p) => !p)}
                      aria-label={isPlaying ? "Pause track" : "Play track"}
                      className="inline-flex min-h-11 items-center justify-center bg-[#E87545] text-sm font-bold text-[#17212B] hover:opacity-90"
                    >
                      {isPlaying ? "Pause" : "Play"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTrackIndex((i) => (i + 1) % MUSIC_TRACKS.length)}
                      aria-label="Next track"
                      className="inline-flex min-h-11 items-center justify-center border border-white/20 bg-[#17212B] text-[#FFFFFF] hover:border-[#E87545]"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="order-1 lg:order-2 lg:col-span-6">
              <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.16em] text-[#17212B] uppercase">
                Now playing
              </p>
              <h2
                id="goofy-music-heading"
                className="font-editorial mt-2 text-3xl font-bold tracking-[-0.03em] text-[#17212B] sm:text-4xl"
              >
                Your music, within reach.
              </h2>
              <p className="prose-pretty mt-4 text-base leading-relaxed text-[#17212B]/85">
                GOOFY shows the song you&apos;re playing on its screen: album art, the
                song title, a progress bar and what&apos;s up next. Songs here are
                examples.
              </p>
            </div>
          </div>
        </div>
      </section>

    </>
  );
}
