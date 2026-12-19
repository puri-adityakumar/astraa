import { FoldoutMark } from "./foldout-mark";

/**
 * Home-only backdrop: a dithered accent glow rising from the bottom edge, a
 * faint dot texture, and the astraa mark behind the splash. Everything is
 * drawn from gradients and a dot mask in terminal.css, so it costs no image
 * files and renders with the first paint in every scheme.
 */
export function HomeBackdrop() {
  return (
    <div aria-hidden="true" className="term-home-backdrop">
      <span className="term-home-backdrop-grid" />
      <span className="term-home-backdrop-glow" />
      <FoldoutMark className="term-home-backdrop-mark" />
    </div>
  );
}
