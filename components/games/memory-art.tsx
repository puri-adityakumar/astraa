import type { ReactNode } from "react";
import type { Card } from "@/lib/games/memory/types";

export const moon = (
  <svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
    <circle cx="50" cy="50" r="39.5" stroke="#c5efcf" strokeOpacity=".46" strokeWidth=".7" />
    <circle cx="50" cy="50" r="43" stroke="#fbe4a0" strokeDasharray=".7 4.95" />
    <circle cx="50" cy="50" r="30" fill="#123d56" stroke="#91d3c4" strokeOpacity=".32" />
    <g fill="#ffdb8c">
      <path d="M50 0 53 8 50 15 47 8ZM50 100 53 92 50 85 47 92Z" />
      <path d="M0 50 8 47 15 50 8 53ZM100 50 92 47 85 50 92 53Z" />
      <path d="M46 21A29 29 0 1 0 79 54C56 69 31 43 46 21Z" />
      <path d="M61 22Q62 36 76 37Q62 38 61 52Q60 38 46 37Q60 36 61 22" />
    </g>
    <path fill="#fff4c2" d="M46 21A29 29 0 0 0 26 67Q16 39 46 21M61 25V37H50Z" />
    <path fill="#e89b53" d="M46 21C31 43 56 69 79 54C54 79 18 48 46 21" />
    <path fill="#e2ffea" d="M74 23 75 27 79 28 75 29 74 33 73 29 69 28 73 27Z" />
    <path fill="#fff0b6" d="M19 64 21 69 26 71 21 73 19 78 17 73 12 71 17 69Z" />
    <g fill="#bbf9da">
      <circle cx="29" cy="24" r="1.9" />
      <circle cx="42" cy="16" r="1.1" />
      <circle cx="51" cy="46" r="1.4" />
      <circle cx="69" cy="77" r="1.5" />
      <circle cx="86" cy="58" r="1.1" />
    </g>
  </svg>
);

const pictures: Record<Card["value"], ReactNode> = {
  Diamond: (
    <g stroke="#792156">
      <path fill="#ed3886" d="M50 5 94 50 50 95 6 50Z" />
      <path fill="#ff85aa" d="M50 5V50H6Z" />
      <path fill="#a5236d" d="M50 50H94L50 95Z" />
      <path fill="#ffbdcf" d="M50 5 65 35 94 50H50Z" stroke="none" />
      <path fill="#ffedee" d="M50 5 35 35 6 50Z" stroke="none" />
      <path fill="#ff407b" d="M50 25 74 50 50 75 26 50Z" />
      <path fill="#ffa4be" d="M26 50 50 25V50Z" stroke="none" />
      <path stroke="#fff" d="M41 40 50 30 56 36" />
    </g>
  ),
  Kite: (
    <g stroke="#983347">
      <path d="M44 55Q30 78 55 78T70 94" fill="none" strokeWidth="4" />
      <path fill="#e8304a" d="M30 66 40 71 48 65 48 78 41 74 31 81Z" />
      <path fill="#ffae22" d="M58 69 65 77 76 74 72 88 64 81 54 84Z" />
      <path fill="#e93750" d="M64 5 94 39 43 67 10 22Z" />
      <path fill="#ff9c32" d="M64 5 53 30 10 22ZM43 67 53 30 94 39Z" />
      <path fill="#ffe277" d="M64 5 53 30 94 39Z" />
      <path d="M22 21 55 11M49 32 43 53" stroke="#fff3af" />
    </g>
  ),
  Orbit: (
    <g transform="rotate(-26 50 50)" stroke="#391f67">
      <ellipse cx="50" cy="50" rx="50" ry="13" fill="#eba952" />
      <circle cx="50" cy="50" r="34" fill="#9257e7" />
      <path fill="#ba8dff" d="M17 45Q20 12 61 19Q41 21 33 56Z" stroke="none" />
      <path fill="#5f3cb1" d="M79 33Q75 76 29 75Q53 94 75 73Q89 54 79 33" stroke="none" />
      <path fill="#ffca52" d="M16 41Q-4 55 50 55T84 41Q124 58 73 62Q32 67 6 56Q-7 47 16 41" />
      <path stroke="#fff5ba" d="M16 54Q40 65 83 56" />
      <path stroke="#f7e5ff" strokeWidth="5" d="M30 35Q36 25 49 24" />
      <circle cx="78" cy="22" r="6" fill="#fca478" />
    </g>
  ),
  Peak: (
    <g stroke="#234566">
      <circle cx="29" cy="32" r="17" fill="#fb7447" stroke="none" />
      <path fill="#399abb" d="M34 85 65 10 96 85Z" />
      <path fill="#244387" d="M65 10 59 85H96Z" />
      <path fill="#fffef1" d="M65 10 79 45 68 39 61 49 57 40 51 44Z" />
      <path fill="#3cc8b2" d="M4 85 35 30 71 85Z" />
      <path fill="#198997" d="M35 30 40 85H71Z" />
      <path fill="#fffef1" d="M35 30 50 53 40 51 35 60 29 52 19 58Z" />
    </g>
  ),
  Wave: (
    <g stroke="#124c85">
      <path fill="#1674d0" d="M4 66C30 67 20 11 65 14Q90 18 93 43Q55 21 62 59Q70 81 94 64
        Q88 91 52 87Q17 87 4 66Z" />
      <path fill="#43dace" d="M4 66Q34 82 48 45Q41 80 74 83Q28 96 4 66" />
      <path fill="#f8ffff" d="M18 59C34 5 56 10 67 14C73 6 87 15 83 23Q100 22 93 42
        Q84 34 82 48Q73 48 76 36Q62 42 54 34Q37 36 34 52Q30 65 18 59" />
      <path fill="none" stroke="#a6ecfd" d="M35 78Q21 77 15 72M36 46Q41 30 54 28" />
      <circle cx="25" cy="23" r="5" fill="#7be3ff" />
      <circle cx="82" cy="60" r="4" fill="#77dff9" />
    </g>
  ),
  Spark: (
    <g stroke="#a14a18">
      <path fill="#f18519" d="M50 4Q55 46 95 50Q56 54 50 96Q44 54 5 50Q45 46 50 4Z" />
      <path fill="#ffde44" d="M50 4V50H5Q45 46 50 4M50 96V50H95Q56 54 50 96" />
      <path fill="#fff7c2" d="M50 29Q53 46 70 50Q53 54 50 71Q47 54 30 50Q47 46 50 29" />
      <path fill="#ff9c35" d="M78 9 81 19 91 22 81 25 78 35 75 25 65 22 75 19Z" />
      <path fill="#ffc13f" d="M22 68 25 76 33 79 25 82 22 90 19 82 11 79 19 76Z" />
    </g>
  ),
  Flag: (
    <g stroke="#65293c">
      <path fill="#c62449" d="M52 26Q73 34 94 21L84 44 95 59Q79 69 50 61Z" />
      <path fill="#73213d" d="M49 62 66 52 49 38Z" />
      <path fill="#f43f49" d="M21 18Q40 6 66 15V52Q40 43 21 55Z" />
      <path stroke="#ffc878" fill="none" d="M29 22Q39 16 59 19" />
      <path fill="#ffef95" d="M45 23 48 30 55 33 48 36 45 43 42 36 35 33 42 30Z" stroke="none" />
      <path fill="#e1a14d" d="M17 12H24V91H17Z" />
      <circle cx="20" cy="12" r="7" fill="#ffcb45" />
    </g>
  ),
  Steps: (
    <g stroke="#18574f">
      <path fill="#1aa282" d="M6 71 25 61V49L44 39V27L67 15 94 27V73L59 91Z" />
      <path fill="#2cc5a0" d="M6 71 33 82V94L6 83ZM25 49 52 60V72L25 61ZM44 27 71 38V50L44 39Z" />
      <path fill="#aaf570" d="M6 71 25 61 52 72 33 82ZM25 49 44 39 71 50 52 60ZM44 27 67 15
        94 27 71 38Z" />
      <path fill="#eefac2" d="M60 26 67 22 76 26 69 30Z" stroke="none" />
      <path fill="#11796d" d="M33 82 52 72V60L71 50V38L94 27V62L33 94Z" />
    </g>
  ),
};

export function Illustration({ face }: { face: Card["value"] }) {
  return (
    <svg viewBox="-4 -4 108 108" aria-hidden="true" fill="none" strokeWidth="3"
      strokeLinecap="round" strokeLinejoin="round">
      {pictures[face]}
    </svg>
  );
}
