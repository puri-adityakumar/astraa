import { BOARD_SIZE } from "@/lib/games/word-search/word-search";
import styles from "./word-search.module.css";

export function WordSearchOwl({ watching }: { watching: number | null }) {
  const xShift = watching === null ? -3 : (watching % BOARD_SIZE - 2.5) * 2;
  const yShift = watching === null ? 0 : 2 + Math.floor(watching / BOARD_SIZE);
  return (
    <svg className={styles.owl} viewBox="0 0 160 120" aria-hidden="true">
      <defs>
        <linearGradient id="owl-feathers" x2=".2" y2="1">
          <stop stopColor="#ffb760" />
          <stop offset=".43" stopColor="#d96330" />
          <stop offset="1" stopColor="#662030" />
        </linearGradient>
        <linearGradient id="owl-glasses" x2=".15" y2="1">
          <stop stopColor="#fff1a6" />
          <stop offset=".5" stopColor="#c87423" />
          <stop offset="1" stopColor="#ffc444" />
        </linearGradient>
        <radialGradient id="owl-face">
          <stop offset=".53" stopColor="#fff8d7" />
          <stop offset="1" stopColor="#f8b564" />
        </radialGradient>
      </defs>
      <g stroke="#41182b" strokeWidth="4" strokeLinejoin="round">
        <path fill="url(#owl-feathers)" d="M28 108Q17 92 30 72Q16 46 27 30L19 5Q32 4 52 15
          Q80 4 108 15Q128 4 141 5L133 30Q144 46 130 72Q143 92 132 108Z" />
        <path fill="#bf3543" d="M37 81Q74 96 122 81Q134 93 124 99Q80 114 32 97Q24 88 37 81Z" />
        <path fill="#f65844" stroke="none" d="M39 85Q84 100 121 85L124 90Q88 104 39 85Z" />
        <path fill="url(#owl-face)" stroke="none"
          d="M80 87C-7 85 29-10 80 41C131-10 167 85 80 87" />
        <path fill="#ffad26" d="M69 66Q80 56 91 66L80 82Z" strokeWidth="2.5" />
        <path fill="none" d="M72 54Q80 49 88 54M22 51L33 55M138 51L127 55" />
      </g>
      <g fill="#fff09f">
        <path d="M73 18Q81 13 87 18L80 27Z M59 21L68 20 69 26Z M101 21L92 20 91 26Z" />
      </g>
      {[52, 108].map((x) => (
        <g key={x} transform={`translate(${x},55)`}>
          <circle r="24" stroke="#6e2f25" strokeWidth="7" fill="#fffbe4" />
          <circle r="24" stroke="url(#owl-glasses)" strokeWidth="4" fill="none" />
          <g className={styles.pupils} transform={`translate(${xShift},${yShift})`}>
            <circle r="15" cy="1" fill="#a14222" />
            <circle r="13.5" fill="#25162c" />
            <circle r="5" cx="-4" cy="-6" fill="white" />
            <circle r="2.2" cx="5" cy="5" fill="#ffdf92" />
          </g>
          <path fill="#ffb435" stroke="#5b232b" strokeWidth="2.5"
            d="M-12 55Q-11 45-4 47Q0 43 5 47Q13 46 12 55Q9 63 4 57Q0 65-5 57Q-13 62-12 55Z" />
        </g>
      ))}
    </svg>
  );
}
