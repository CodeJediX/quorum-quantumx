import { useRef, useState } from "react";

const chapters = [
  "Getting started",
  "Replay controls",
  "Five votes",
  "Decision timing",
  "Factor lab",
  "Performance",
  "Monthly results",
  "Position timeline",
  "Evidence",
  "Reading the results",
  "Audit trail",
  "Share a replay"
];

export function Walkthrough() {
  const [full, setFull] = useState(true);
  const [chapter, setChapter] = useState(0);
  const player = useRef<HTMLVideoElement>(null);
  const id = full ? "walkthrough" : "demo";
  const url = (import.meta.env.DEV ? "./docs/" : "./") + id + ".mp4";
  const change = (toFull: boolean) => {
    if (toFull === full) return;
    setFull(toFull);
    setChapter(0);
  };
  return (
    <>
      <div className="movie-tools">
        <div className="switch" role="group" aria-label="Choose a video">
          <button aria-pressed={full} onClick={() => change(true)}>Full tour · 4:00</button>
          <button aria-pressed={!full} onClick={() => change(false)}>Highlights · 1:21</button>
        </div>
        {full && (
          <select
            aria-label="Jump to chapter"
            className="control"
            value={chapter}
            onChange={(event) => {
              const index = Number(event.target.value);
              const video = player.current;
              if (video) video.currentTime = index * 20;
              setChapter(index);
            }}
          >
            {chapters.map((name, index) => (
              <option key={name} value={index}>
                {Math.floor(index / 3)}:{String((index % 3) * 20).padStart(2, "0")} · {name}
              </option>
            ))}
          </select>
        )}
      </div>
      <video
        key={id}
        ref={player}
        autoPlay
        controls
        playsInline
        src={url}
        aria-label={full ? "Full QUORUM website tour" : "QUORUM highlights"}
        onTimeUpdate={(event) => {
          if (full) setChapter(Math.min(chapters.length - 1, Math.floor(event.currentTarget.currentTime / 20)));
        }}
      >
        <track kind="captions" src={"./" + id + ".vtt"} srcLang="en" label="English" />
      </video>
      <p>
        AI narration and English captions ·{" "}
        <a className="text" href={url} download>Download MP4</a>{" · "}
        <a className="text" href="https://youtu.be/edIv4YOz38I" target="_blank" rel="noreferrer">Full tour on YouTube ↗</a>
      </p>
    </>
  );
}
