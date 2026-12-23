import { FoldoutTile } from "@/components/home/foldout-tile";
import styles from "./welcome.module.css";

const SKY = ["#3157c7", "#101c54", "#ef824d"];
const HORIZON = ["#99dfff", "#5263cc", "#ffda71"];

export function Postcard({ slide }: { slide: number }): React.JSX.Element {
  return (
    <div className={styles.postcard} aria-hidden="true">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 160 60"
        preserveAspectRatio="xMidYMid slice"
        shapeRendering="crispEdges"
      >
        <defs>
          <linearGradient id="sky" x2="0" y2="1">
            <stop stopColor={SKY[slide]} />
            <stop offset="1" stopColor={HORIZON[slide]} />
          </linearGradient>
          <pattern id="pixels" width="2" height="2" patternUnits="userSpaceOnUse">
            <path fill="#fff" d="M0 0h1v1H0zm1 1h1v1H1z" />
          </pattern>
          <path id="cloud" d="M0 0h4v-2h5v-3h3v-2h7v2h3v4h5v1h3v1H0z" />
          <path id="glint" d="M0 -2h1v2h2v1H1v2H0V1h-2V0h2z" />
          <path id="ridge" d="M0 0v-15h5v2h4v1h4v2h3v2h7v-2h5v-2h4v-2h5v-3h4v-2h4v-2h4v2h4v3h3v3h5v2h5v2h5v2h9V0z" />
        </defs>
        <path fill="url(#sky)" d="M0 0h160v60H0z" />
        <path fill="url(#pixels)" opacity=".13" d="M0 0h160v60H0z" />
        <circle cx="80" cy="42" r="32" fill={slide === 1 ? "#737cde" : "#ffdd6d"} />
        <circle cx="80" cy="42" r="36" stroke="url(#pixels)" strokeWidth="6" fill="none" />
        <g fill="white" opacity={slide === 1 ? 0.15 : 0.85}>
          <use href="#cloud" x="9" y="24" />
          <use href="#cloud" x="118" y="34" />
          <use href="#cloud" x="-8" y="38" />
          <use href="#cloud" x="94" y="15" />
        </g>
        <g fill="#fff6c4">
          <use href="#glint" x="36" y="11" />
          <use href="#glint" x="121" y="21" />
          <use href="#glint" x="26" y="36" />
          <path d="M16 10h1v1h-1zm28 16h1v1h-1zm66-19h1v1h-1zm31 31h1v1h-1z" />
        </g>
        <g fill="#455bc0">
          <use href="#ridge" y="60" />
          <use href="#ridge" transform="translate(160 60) scale(-1 1)" />
        </g>
        <g fill="#263d93">
          <use href="#ridge" transform="translate(-20 62)" />
          <use href="#ridge" transform="translate(180 62) scale(-1 1)" />
        </g>
        <path fill="#112259" d="M0 43h6v2h5v3h5v2h7v2h5v2h9v2h8v2h70v-2h9v-2h6v-2h8v-2h8v-3h9v-3h5v16H0z" />
      </svg>
      {slide === 0 && (
        <div className="relative flex w-full items-end justify-center gap-[3%]">
          <FoldoutTile path="/tools/json" className="w-[15%] -rotate-12" />
          <FoldoutTile path="/tools/calculator" className="w-[20%] -translate-y-[15%]" />
          <FoldoutTile path="/arcade/dino" className="w-[15%] rotate-12" />
        </div>
      )}
      {slide === 1 && (
        <div className={styles.console}>
          <div className="mb-2 flex gap-1.5">
            <i className="size-2 bg-[#ff8a81]" />
            <i className="size-2 bg-[#ffda4b]" />
            <i className="size-2 bg-[#86e5ad]" />
          </div>
          <span className="text-[#ffda4b]">&gt; </span>/calc 6 * 7
          <div className="text-[#86e5ad]">= 42</div>
        </div>
      )}
      {slide === 2 && (
        <svg className="relative w-[23%]" viewBox="0 0 20 16" shapeRendering="crispEdges">
          <path fill="#182459" d="M0 3h2V1h2V0h4v1h1v1h2V1h1V0h4v1h2v2h2v5h-2v2h-2v2h-2v2h-2v2H8v-2H6v-2H4v-2H2V8H0z" />
          <path fill="#df315d" d="M1 4h2V2h4V1h1v2h1v1h2V3h1V2h5v2h2v3h-2v2h-2v2h-2v2h-2v2H9v-2H7v-2H5V9H3V7H1z" />
          <path fill="#ff6575" d="M1 4h2V2h4V1h1v2h1v1h2V3h1V2h4v4h-2v2h-2v2h-2v2H7v-1H5V9H3V7H1z" />
          <path fill="white" d="M3 4h1V3h3v1H5v2H3z" />
        </svg>
      )}
    </div>
  );
}
