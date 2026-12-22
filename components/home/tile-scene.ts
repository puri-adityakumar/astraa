import {
  STEP_SECONDS,
  createSolid,
  createTile,
  createWorld,
  isResting,
  pushTiles,
  settle,
  stepWorld,
  wake,
  type Body,
  type Rect,
} from "@/lib/web/tile-physics";

const RELEASE_STAGGER = 0.09;
const RETURN_SECONDS = 0.7;
const FLOAT_PX = 7;
const WALL = 600;

export interface TileSceneOptions {
  /** Holds the absolutely positioned [data-tile] elements. */
  layer: HTMLElement;
  /** Coordinate space for the physics; tiles only move while it is on screen. */
  scene: HTMLElement;
  /** Things tiles land on, in px from the scene's top-left corner. */
  solids: (toScene: (element: Element) => Rect) => Rect[];
  /** Asked every frame: "fall" drops the tiles, "home" sends them back, null keeps going. */
  decide: (scene: DOMRect) => "fall" | "home" | null;
  /** Tiles bob in place before they fall. Without it they wait out of sight. */
  floats: boolean;
}

interface Tile {
  element: HTMLElement;
  size: number;
  home: { x: number; y: number; angle: number };
  body: Body | null;
  releaseAt: number;
}

type Phase = { name: "home" } | { name: "falling"; since: number } | {
  name: "returning";
  since: number;
  from: { x: number; y: number; angle: number }[];
};

/** Walls and an effectively bottomless floor around a flat resting line. */
export function box(floor: Rect, top: number): Rect[] {
  const height = floor.y - top + WALL;
  return [
    { x: floor.x - WALL, y: floor.y, width: floor.width + WALL * 2, height: WALL },
    { x: floor.x - WALL, y: top, width: WALL, height },
    { x: floor.x + floor.width, y: top, width: WALL, height },
  ];
}

function measure(layer: HTMLElement, toScene: (element: Element) => Rect): Tile[] {
  const origin = toScene(layer);
  return Array.from(layer.querySelectorAll<HTMLElement>("[data-tile]")).map((element) => {
    const size = element.offsetWidth;
    return {
      element,
      size,
      home: {
        x: origin.x + element.offsetLeft + size / 2,
        y: origin.y + element.offsetTop + size / 2,
        angle: (Number(element.dataset.angle) * Math.PI) / 180,
      },
      body: null,
      releaseAt: 0,
    };
  });
}

function place(tile: Tile, x: number, y: number, angle: number): void {
  const { home, element } = tile;
  element.style.transform =
    `translate3d(${(x - home.x).toFixed(2)}px, ${(y - home.y).toFixed(2)}px, 0) ` +
    `rotate(${angle.toFixed(4)}rad)`;
}

function drop(tile: Tile, index: number, y = tile.home.y): Body {
  const spin = (index % 2 === 0 ? 1 : -1) * (0.9 + (index % 3) * 0.5);
  const body = createTile(tile.size, { x: tile.home.x, y, angle: tile.home.angle, spin });
  body.vx = (index % 2 === 0 ? -1 : 1) * (20 + index * 9);
  return body;
}

function sceneSpace(scene: HTMLElement): (element: Element) => Rect {
  const origin = scene.getBoundingClientRect();
  return (element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return { x: left - origin.left, y: top - origin.top, width, height };
  };
}

/** Puts every tile where it would end up, without animating (reduced motion). */
export function placeSettledTiles({ layer, scene, solids }: TileSceneOptions): void {
  const toScene = sceneSpace(scene);
  const tiles = measure(layer, toScene);
  const bodies = tiles.map((tile, index) => drop(tile, index));
  settle(createWorld(bodies, solids(toScene).map(createSolid)), 2400);
  tiles.forEach((tile, index) => {
    const body = bodies[index]!;
    place(tile, body.x, body.y, body.angle);
    tile.element.style.visibility = "visible";
  });
}

/** Runs the tiles until the returned function is called. */
export function runTileScene(options: TileSceneOptions): () => void {
  const { layer, scene, solids, decide, floats } = options;
  let tiles: Tile[] = [];
  let world = createWorld([], []);
  let phase: Phase = { name: "home" };
  let layout = "";
  let frame = 0;
  let last = 0;
  let clock = 0;
  let debt = 0;
  let mouse: { clientX: number; clientY: number } | null = null;
  let previous: { x: number; y: number } | null = null;

  const layoutKey = () => `${scene.offsetWidth}x${scene.offsetHeight}`;

  const remeasure = () => {
    const toScene = sceneSpace(scene);
    const fallen = tiles.map(({ body }) => body);
    tiles = measure(layer, toScene);
    world = createWorld([], solids(toScene).map(createSolid));
    layout = layoutKey();
    // A new layout moves the ground, so tiles that already fell drop in again from above it.
    tiles.forEach((tile, index) => {
      if (!fallen[index]) return;
      const ground = world.solids[0];
      const top = ground ? ground.y - ground.halfH : tile.home.y;
      tile.body = drop(tile, index, top - tile.size * (index + 1.5));
      world.tiles.push(tile.body);
    });
  };

  const floating = (tile: Tile, index: number) => ({
    x: tile.home.x,
    y: tile.home.y + (floats ? Math.sin(clock * 1.1 + index * 1.7) * FLOAT_PX : 0),
    angle: tile.home.angle + (floats ? Math.sin(clock * 0.8 + index * 2.3) * 0.035 : 0),
  });

  const startFall = () => {
    phase = { name: "falling", since: clock };
    tiles.forEach((tile, index) => {
      tile.releaseAt = clock + index * RELEASE_STAGGER;
    });
  };

  const startReturn = () => {
    phase = {
      name: "returning",
      since: clock,
      from: tiles.map((tile, index) => tile.body ?? floating(tile, index)),
    };
    world.tiles = [];
    for (const tile of tiles) tile.body = null;
  };

  const touch = (origin: DOMRect, dt: number) => {
    if (!mouse) return;
    const x = mouse.clientX - origin.left;
    const y = mouse.clientY - origin.top;
    const from = previous ?? { x, y };
    previous = { x, y };
    if (x === from.x && y === from.y && isResting(world)) return;
    pushTiles(world, { x, y, vx: (x - from.x) / dt, vy: (y - from.y) / dt });
  };

  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    clock += dt;
    if (layout !== layoutKey()) remeasure();

    const origin = scene.getBoundingClientRect();
    const decision = decide(origin);
    if (decision === "fall" && phase.name === "home") startFall();
    if (decision === "home" && phase.name === "falling") startReturn();

    if (phase.name === "falling") {
      tiles.forEach((tile, index) => {
        if (tile.body || clock < tile.releaseAt) return;
        const at = floating(tile, index);
        tile.body = drop(tile, index, at.y);
        tile.body.angle = at.angle;
        tile.element.style.visibility = "visible";
        world.tiles.push(tile.body);
        wake(world);
      });
      touch(origin, dt);
      debt += dt;
      while (debt >= STEP_SECONDS) {
        if (!isResting(world)) stepWorld(world);
        debt -= STEP_SECONDS;
      }
    }

    const progress = phase.name === "returning"
      ? Math.min(1, (clock - phase.since) / RETURN_SECONDS)
      : 0;
    const eased = 1 - Math.pow(1 - progress, 3);
    tiles.forEach((tile, index) => {
      if (tile.body) {
        place(tile, tile.body.x, tile.body.y, tile.body.angle);
        return;
      }
      const at = floating(tile, index);
      const from = phase.name === "returning" ? phase.from[index] : undefined;
      if (from) {
        at.x = from.x + (at.x - from.x) * eased;
        at.y = from.y + (at.y - from.y) * eased;
        at.angle = from.angle + (at.angle - from.angle) * eased;
      }
      place(tile, at.x, at.y, at.angle);
    });
    if (progress === 1) phase = { name: "home" };
  };

  const visibility = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (!entry?.isIntersecting) return;
    last = performance.now();
    previous = null;
    frame = requestAnimationFrame(draw);
  });
  const onMove = (event: PointerEvent) => {
    mouse = event.pointerType === "mouse" ? event : null;
  };

  remeasure();
  visibility.observe(scene);
  window.addEventListener("pointermove", onMove, { passive: true });
  return () => {
    cancelAnimationFrame(frame);
    visibility.disconnect();
    window.removeEventListener("pointermove", onMove);
    for (const { element } of tiles) element.style.transform = "";
  };
}
