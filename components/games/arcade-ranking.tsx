import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronRight, Trophy, X } from "lucide-react";

import {
  MAX_MOVES, NAME_PATTERN, normalizeHandle, PLATFORMS, qualifies, TOP,
  type GameId, type Leader, type Platform, type Ticket,
} from "@/lib/games/leaderboard";
import { ArcadeAvatar } from "./arcade-avatar";
import styles from "./arcade.module.css";

async function request<T>(game: GameId, data?: unknown): Promise<T> {
  const response = await fetch(`/api/games/${game}`, {
    ...(data !== undefined && {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(data === "start" ? 1800 : data ? 12000 : 6000),
  });
  if (!response.ok) throw new Error(`Leaderboard ${response.status}`);
  return response.json();
}

export async function startRun(game: GameId): Promise<Ticket> {
  try {
    return await request<Ticket>(game, "start");
  } catch {
    return { id: "", seed: Math.floor(Math.random() * 2 ** 32) };
  }
}

export function useRanking(game: GameId) {
  const [leaders, setLeaders] = useState<Leader[] | null>(null);
  const [offline, setOffline] = useState(false);
  const revision = useRef(0);

  const refresh = useCallback(async () => {
    const id = ++revision.current;
    try {
      const next = await request<Leader[]>(game);
      if (revision.current === id) {
        setLeaders(next);
        setOffline(false);
      }
    } catch {
      if (revision.current === id) setOffline(true);
    }
  }, [game]);

  useEffect(() => {
    const load = () => void refresh();
    const timer = window.setTimeout(load, 0);
    window.addEventListener("focus", load);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", load);
    };
  }, [refresh]);

  function update(next: Leader[]) {
    revision.current++;
    setLeaders(next);
    setOffline(false);
  }

  return { game, leaders, offline, refresh, update };
}

type Ranking = ReturnType<typeof useRanking>;

function Standings({ ranking }: { ranking: Ranking }) {
  const { leaders, offline } = ranking;
  return (
    <>
      {offline && <p role="status">Leaderboard offline. You can still play.</p>}
      {!offline && !leaders && <p role="status">Loading scores…</p>}
      {!offline && leaders?.length === 0 && (
        <p>Be the first to post a score.</p>
      )}
      {!!leaders?.length && (
        <ol className={styles.standings}>
          {Array.from({ length: TOP }, (_, i) => {
            const player = leaders[i];
            return (
              <li key={i} aria-hidden={!player}>
                <span>#{i + 1}</span>
                {player && <ArcadeAvatar player={player} />}
                <span className={styles.player}>
                  <strong>{player?.name ?? "—"}</strong>
                  {player?.social && (
                    <small>
                      {player.social.platform === "x" ? "X" : "IG"} @{player.social.handle}
                    </small>
                  )}
                </span>
                <b>{player?.score}</b>
              </li>
            );
          })}
        </ol>
      )}
      {leaders?.some((player) => player.social?.photo) && (
        <a href="https://unavatar.io" target="_blank" rel="noopener noreferrer"
          className={styles.credit}>
          X photos by Unavatar
        </a>
      )}
    </>
  );
}

export function TopNine({ ranking, pause, score, best }: {
  ranking: Ranking;
  pause: () => void;
  score: number;
  best: number;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { leaders, offline, refresh } = ranking;
  const first = leaders?.[0];
  return (
    <aside className={styles.scores} aria-label="Scoreboard" data-empty={!first}>
      <div className={styles.totals}>
        <div className={styles.metric}><span>Score</span><b>{score}</b></div>
        <div className={styles.metric}><span>Best</span><b>{best}</b></div>
      </div>
      <button className={styles.rank} title="Global top 9" aria-haspopup="dialog"
        onClick={() => {
          pause();
          dialog.current?.showModal();
          void refresh();
        }}>
        <Trophy size={18} aria-hidden />
        <strong className={styles.expanded}>Global top 9</strong>
        <span className={styles.leader}>
          {first ? (
            <><b>#1</b><ArcadeAvatar player={first} /><strong>{first.name}</strong>{first.score}</>
          ) : <strong>{offline ? "Offline" : "Top 9"}</strong>}
        </span>
        <ChevronRight size={16} aria-hidden />
      </button>
      <div className={styles.expanded}><Standings ranking={ranking} /></div>
      <dialog ref={dialog} className={styles.dialog} aria-labelledby="ranking-title">
        <div className="flex items-center justify-between gap-2">
          <h2 id="ranking-title" className="flex items-center gap-3 text-2xl">
            <Trophy className="text-yellow-300" /> Global top 9
          </h2>
          <button aria-label="Close leaderboard" className={styles.icon}
            onClick={() => dialog.current?.close()}><X size={20} /></button>
        </div>
        <Standings ranking={ranking} />
        <p>Best score per name. Names and social handles are public and unverified.</p>
      </dialog>
    </aside>
  );
}

export function PostScore({ ticket, moves, ranking, score }: {
  ticket: Ticket | null;
  moves: string;
  ranking: Ranking;
  score: number;
}) {
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);
  const [posted, setPosted] = useState<Leader | "miss" | null>(null);
  const [platform, setPlatform] = useState<Platform>("x");
  const [handle, setHandle] = useState("");
  const nickname = useRef<HTMLInputElement>(null);
  const socialInput = useRef<HTMLInputElement>(null);
  if (!ticket?.id || !moves || moves.length > MAX_MOVES) {
    return <p>Practice run · not eligible for ranking</p>;
  }
  if (!posted && !sending && !status && ranking.leaders && !qualifies(ranking.leaders, score)) {
    return <p>Outside the top 9 this time.</p>;
  }

  return (
    <>
      <form id="arcade-post" className={styles.submission} onSubmit={async (event) => {
        event.preventDefault();
        if (sending || posted) return;
        const name = String(new FormData(event.currentTarget).get("name")).trim();
        if (!NAME_PATTERN.test(name)) {
          setStatus("Use 1–12 letters (A–Z), digits or underscores.");
          nickname.current?.focus();
          return;
        }
        const normalized = normalizeHandle(platform, handle);
        if (handle.trim() && !normalized) {
          setStatus(platform === "x"
            ? "Use 1–15 letters, digits or underscores for X."
            : "Use 1–30 letters, digits, underscores or single dots between characters.");
          socialInput.current?.focus();
          return;
        }
        setSending(true);
        try {
          const { leaders, accepted } = await request<{ leaders: Leader[]; accepted: boolean }>(
            ranking.game, {
              name, id: ticket.id, moves,
              social: normalized ? { platform, handle: normalized } : undefined,
            },
          );
          ranking.update(leaders);
          if (accepted) {
            const index = leaders.findIndex((item) => item.name === name.toUpperCase());
            setStatus(`${name.toUpperCase()} ranks #${index + 1}`);
            setPosted(leaders[index] ?? "miss");
          } else if (qualifies(leaders, score)) {
            setStatus("That name has an equal or better score. Try another name.");
            nickname.current?.select();
          } else {
            setStatus("Outside the top 9 this time.");
            setPosted("miss");
          }
        } catch {
          setStatus("Couldn’t post. Runs expire after one hour.");
        } finally {
          setSending(false);
        }
      }}>
        {!posted && (
          <>
            <label htmlFor="arcade-name">Name <span>Public nickname</span></label>
            <input id="arcade-name" ref={nickname} name="name" maxLength={12} required
              autoComplete="off" placeholder="Your name" spellCheck={false} readOnly={sending}
              onChange={() => setStatus("")} />
            <label htmlFor="arcade-social">Social <span>Optional</span></label>
            <div className={styles.social}>
              <div role="radiogroup" aria-label="Social platform">
                {PLATFORMS.map((option) => (
                  <label key={option}>
                    <input type="radio" name="platform" value={option}
                      aria-label={option === "x" ? "X" : "Instagram"}
                      checked={platform === option} disabled={sending}
                      onChange={() => { setPlatform(option); setStatus(""); }} />
                    {option === "x" ? "X" : "IG"}
                  </label>
                ))}
              </div>
              <input id="arcade-social" ref={socialInput} name="handle" placeholder="@handle"
                autoComplete="off" autoCapitalize="none" spellCheck={false} readOnly={sending}
                aria-describedby="social-note" value={handle} maxLength={64}
                onChange={(event) => { setHandle(event.target.value); setStatus(""); }} />
            </div>
            <p id="social-note" aria-live="polite">
              {platform === "x"
                ? "With X, we send your handle to Unavatar. Your handle and photo are public."
                : "Your Instagram handle will be public. We’ll use a pixel avatar, not your photo."}
            </p>
          </>
        )}
        <p role="status">
          {posted && posted !== "miss" && <ArcadeAvatar player={posted} />}
          {status}
        </p>
      </form>
      {!posted && (
        <button form="arcade-post" className={styles.secondary} disabled={sending}>
          {sending ? "Posting…" : "Post score"}
        </button>
      )}
    </>
  );
}
