import { useEffect, useRef, useState } from "react";
import { ChevronRight, Trophy, X } from "lucide-react";

import { MAX_TICKS, NAME_PATTERN, type Leader, type Ticket } from "@/lib/games/snake/run";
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

export function TopNine({ ranking, pause }: { ranking: Ranking; pause: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { leaders, offline, refresh } = ranking;
  const first = leaders?.[0];
  return (
    <>
      <button className={styles.rank} title="Global top 9" aria-haspopup="dialog"
        onClick={() => {
          pause();
          dialog.current?.showModal();
          void refresh();
        }}>
        <Trophy size={18} aria-hidden />
        {first
          ? <><b>#1</b> <strong>{first.name}</strong>
            <span>{first.score} {first.score === 1 ? "pt" : "pts"}</span></>
          : <strong>{offline ? "Offline" : "Top 9"}</strong>}
        <ChevronRight size={16} aria-hidden />
      </button>
      <dialog ref={dialog} className={styles.dialog} aria-labelledby="ranking-title">
        <div className="flex items-center justify-between gap-2">
          <h2 id="ranking-title" className="flex items-center gap-3 text-2xl">
            <Trophy className="text-yellow-300" /> Global top 9
          </h2>
          <button aria-label="Close leaderboard" className={styles.icon}
            onClick={() => dialog.current?.close()}><X size={20} /></button>
        </div>
        {offline && <p role="status">Leaderboard offline. You can still play.</p>}
        {!offline && !leaders && <p role="status">Loading scores…</p>}
        {!offline && leaders?.length === 0 && (
          <p>Be the first! Collect a diamond, then post your score after the run.</p>
        )}
        <ol>
          {leaders?.map(({ name, score }, index) => (
            <li key={name}><span>#{index + 1}</span><strong>{name}</strong><b>{score}</b></li>
          ))}
        </ol>
        <p>Best score per nickname. Names are public and not reserved.</p>
      </dialog>
    </>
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
