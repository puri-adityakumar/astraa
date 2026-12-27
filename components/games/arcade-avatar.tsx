import Image from "next/image";
import { useState, type ReactElement } from "react";

import styles from "./arcade.module.css";
import type { Leader } from "@/lib/games/leaderboard";

const pets = [
  <g key="cat">
    <path fill="#ffb447" d="M2 2h2v1h1v1h6V3h1V2h2v10h-2v1H4v-1H2Z" />
    <path fill="#fff2c4" d="M3 9h3v1h4V9h3v3h-2v1H5v-1H3Z" />
    <path d="M4 6h2v3H4zm6 0h2v3h-2zm-3 4h2v1H7Z" />
    <path fill="#d6622a" d="M7 4h2v2H7zm-5 6h2v1H2zm10 0h2v1h-2Z" />
  </g>,
  <g key="frog">
    <path fill="#9cf471" d="M2 3h5v2h2V3h5v4h1v5h-2v1H3v-1H1V7h1Z" />
    <path fill="#fffed6" d="M3 4h3v4H3zm7 0h3v4h-3zM4 12h8v1H4Z" />
    <path d="M4 5h2v2H4zm6 0h2v2h-2zm-5 4h1v1h4V9h1v2H5Z" />
    <path fill="#ff929b" d="M2 9h2v1H2zm10 0h2v1h-2Z" />
  </g>,
  <g key="bot">
    <path fill="#ffe377" d="M7 1h2v3H7zM1 7h14v4H1Z" />
    <path fill="#d2c7ff" d="M3 4h10v1h1v7h-2v1H4v-1H2V5h1Z" />
    <path d="M3 6h10v5H3Z" />
    <path fill="#50f7ec" d="M5 7h2v3H5zm4 0h2v3H9Z" />
  </g>,
  <g key="bunny">
    <path fill="#fff8ed" d="M3 1h3v5h4V1h3v6h1v5h-2v1H4v-1H2V7h1Z" />
    <path fill="#ff96bb" d="M4 2h1v4H4zm7 0h1v4h-1zM3 10h2v1H3zm8 0h2v1h-2Z" />
    <path d="M5 8h1v2H5zm5 0h1v2h-1zm-3 2h2v1H7Z" />
  </g>,
  <g key="chick">
    <path fill="#fff257" d="M6 2h2v1h2v1h2v1h1v2h1v5h-2v1H4v-1H2V7h1V5h1V4h3V3H6Z" />
    <path fill="#ff8b37" d="M5 9h6v2H5zm1 2h4v1H6Z" />
    <path d="M4 7h2v2H4zm6 0h2v2h-2Z" />
  </g>,
  <g key="squid">
    <path fill="#ff83af"
      d="M6 2h4v1h2v1h1v2h1v5h1v2h-3v-2h-2v3H9v-2H7v2H5v-3H4v2H1v-2h1V6h1V4h1V3h2Z" />
    <path fill="#ffd7e8" d="M4 5h2V4h2v1H6v1H4Z" />
    <path d="M4 7h2v3H4zm6 0h2v3h-2zM7 9h2v1H7Z" />
  </g>,
];
const skies = ["#414c97", "#247561", "#7b3060", "#7845b2", "#22659b", "#95433a"];

export function ArcadeAvatar({ player }: { player: Leader }): ReactElement {
  const [failed, setFailed] = useState<string>();
  const photo = player.social?.platform === "x" && player.social.photo;
  if (photo && failed !== photo) {
    return (
      <Image className={styles.avatar} src={`data:image/webp;base64,${photo}`} alt=""
        unoptimized width={32} height={32} onError={() => setFailed(photo)} />
    );
  }
  let seed = 0;
  for (const char of `${player.name}:${player.score}`) {
    seed = Math.imul(seed ^ char.charCodeAt(0), 0x01000193) >>> 0;
  }
  return (
    <svg className={styles.avatar} viewBox="0 0 16 16" fill="#1a1734" aria-hidden
      shapeRendering="crispEdges">
      <path fill={skies[(seed >>> 8) % skies.length]} d="M0 0h16v16H0z" />
      {pets[seed % pets.length]}
    </svg>
  );
}
