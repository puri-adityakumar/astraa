"use client";

import { useRef } from "react";
import { ArrowLeft, ArrowUpRight, Globe2 } from "lucide-react";

import { useDinoGame } from "@/lib/games/dino/useDinoGame";
import { Arcade } from "@/components/games/arcade";
import { paintDinoBasin } from "./dino-basin";
import { DinoCourse } from "./dino-course";
import styles from "./dino.module.css";

function ExternalGame({ pause }: { pause: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        className={styles.globe}
        aria-label="External game"
        title="External game"
        aria-haspopup="dialog"
        onClick={() => {
          pause();
          dialog.current?.showModal();
        }}
      >
        <Globe2 size={20} aria-hidden />
      </button>
      <dialog ref={dialog} className={styles.dialog} aria-labelledby="external-game">
        <h2 id="external-game">Play on chromedino.com</h2>
        <p>
          We don&apos;t embed this game: the site restricts framing without permission.
          The link opens a new tab on a separate site, which may use cookies, analytics and ads.
        </p>
        <p>If the site is blocked or doesn&apos;t load, close that tab and return to local play.</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => dialog.current?.close()}>
            <ArrowLeft size={17} aria-hidden /> Back to local play
          </button>
          <a href="https://chromedino.com/" target="_blank" rel="noopener noreferrer nofollow">
            Open external site <ArrowUpRight size={17} aria-hidden />
          </a>
        </div>
      </dialog>
    </>
  );
}

export function DinoClient() {
  const { gameState, moves, startGame, pause, resume, jump, step } = useDinoGame();
  const trail = useRef<HTMLSpanElement>(null);
  return (
    <Arcade
      game="dino"
      title="Dino Jump"
      score={gameState.score}
      playing={gameState.phase === "running"}
      finished={gameState.phase === "over"}
      moves={moves}
      paintBackdrop={paintDinoBasin}
      backdropAnchor={trail}
      guide="Jump with a tap, Space or ↑."
      endTitle="Pip hit a marker"
      onStart={startGame}
      onPause={pause}
      onResume={resume}
      tools={<ExternalGame pause={pause} />}
      onKeyDown={(event) => {
        if (event.shiftKey || event.defaultPrevented) return;
        if (event.target !== event.currentTarget &&
            !(event.target instanceof HTMLButtonElement && event.target.contains(trail.current))) {
          return;
        }
        if (event.code === "Space" || event.key === "ArrowUp" || event.key === "Enter") {
          event.preventDefault();
          if (!event.repeat) jump();
        }
      }}
    >
      {({ active }) => (
        <DinoCourse state={gameState} trail={trail} active={active} jump={jump} step={step} />
      )}
    </Arcade>
  );
}
