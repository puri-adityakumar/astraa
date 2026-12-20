import { useEffect, useRef, useState } from "react";
import { ChevronRight, Trophy, X } from "lucide-react";

import { MAX_TICKS, NAME_PATTERN, TOP, type Leader, type Ticket } from "@/lib/games/snake/run";
import styles from "./snake-client.module.css";

const ENDPOINT = "/api/games/snake";

async function request<T>(data?: unknown): Promise<T> {
  const response = await fetch(ENDPOINT, {
    ...(data !== undefined && {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(data === "start" ? 1800 : 6000),
  });
  if (!response.ok) throw new Error(`Leaderboard ${response.status}`);
  return response.json();
}

export async function startRun(): Promise<Ticket> {
  try {
    return await request<Ticket>("start");
  } catch {
    return { id: "", seed: Math.floor(Math.random() * 2 ** 32) };
  }
}

export function useRanking() {
  const [leaders, setLeaders] = useState<Leader[] | null>(null);
  const [offline, setOffline] = useState(false);
  const revision = useRef(0);

  async function refresh() {
    const id = ++revision.current;
    try {
      const next = await request<Leader[]>();
      if (revision.current === id) {
        setLeaders(next);
        setOffline(false);
      }
    } catch {
      if (revision.current === id) setOffline(true);
    }
  }

  useEffect(() => {
    const load = () => void refresh();
    const timer = window.setTimeout(load, 0);
    window.addEventListener("focus", load);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", load);
    };
  }, []);

  function update(next: Leader[]) {
    revision.current++;
    setLeaders(next);
    setOffline(false);
  }

  return { leaders, offline, refresh, update };
}

type Ranking = ReturnType<typeof useRanking>;

function Standings({ ranking }: { ranking: Ranking }) {
  const { leaders, offline } = ranking;
  return (
    <>
      {offline && <p role="status">Leaderboard offline. You can still play.</p>}
      {!offline && !leaders && <p role="status">Loading scores…</p>}
      {!offline && leaders?.length === 0 && (
        <p>Be the first! Collect a diamond, then post your score after the run.</p>
      )}
      {!!leaders?.length && (
        <ol className={styles.standings}>
          {Array.from({ length: TOP }, (_, i) => {
            const player = leaders[i];
            return (
              <li key={i} aria-hidden={!player}>
                <span>#{i + 1}</span>
                <strong>{player?.name ?? "—"}</strong>
                <b>{player?.score}</b>
              </li>
            );
          })}
        </ol>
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
    <aside className={styles.scores} aria-label="Scoreboard">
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
          {first
            ? <><b>#1</b> <strong>{first.name}</strong> {first.score}</>
            : <strong>{offline ? "Offline" : "Top 9"}</strong>}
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
        <p>Best score per nickname. Names are public and not reserved.</p>
      </dialog>
    </aside>
  );
}

export function PostScore({ ticket, moves, update }: {
  ticket: Ticket | null;
  moves: string;
  update: Ranking["update"];
}) {
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);
  const [posted, setPosted] = useState(false);
  if (!ticket?.id || moves.length > MAX_TICKS) {
    return <p>Practice run · not eligible for ranking</p>;
  }

  return (
    <form onSubmit={async (event) => {
      event.preventDefault();
      if (sending || posted) return;
      const name = String(new FormData(event.currentTarget).get("name")).trim().toUpperCase();
      if (!NAME_PATTERN.test(name)) {
        setStatus("Use 1–12 letters (A–Z), digits or underscores.");
        return;
      }
      setSending(true);
      try {
        const next = await request<Leader[]>({ name, id: ticket.id, moves });
        update(next);
        const index = next.findIndex((item) => item.name === name);
        setStatus(index === -1 ? "Outside the top 9 this time." : `${name} ranks #${index + 1}`);
        setPosted(true);
      } catch {
        setStatus("Couldn’t post. Runs expire after one hour.");
      } finally {
        setSending(false);
      }
    }}>
      {!posted && (
        <div className="flex gap-2">
          <input name="name" maxLength={12} placeholder="Nickname" required
            aria-label="Public nickname" autoComplete="off" spellCheck={false} />
          <button className={styles.secondary} disabled={sending}>
            {sending ? "Posting…" : "Post score"}
          </button>
        </div>
      )}
      <p role="status">{status || "Public nickname · best score per name"}</p>
    </form>
  );
}
