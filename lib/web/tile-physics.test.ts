import { describe, expect, it } from "vitest";

import {
  STEP_SECONDS,
  createSolid,
  createTile,
  createWorld,
  isResting,
  pushTiles,
  settle,
  stepWorld,
  touching,
  type Body,
} from "./tile-physics";

const FLOOR = { x: -500, y: 400, width: 2000, height: 400 };
const WALLS = [
  { x: -400, y: -2000, width: 400, height: 4000 },
  { x: 600, y: -2000, width: 400, height: 4000 },
];

function deepestOverlap(bodies: Body[]): number {
  let deepest = 0;
  bodies.forEach((a, index) => {
    for (const b of bodies.slice(index + 1)) {
      if (a.invMass === 0 && b.invMass === 0) continue;
      for (const { depth } of touching(a, b)?.points ?? []) deepest = Math.max(deepest, depth);
    }
  });
  return deepest;
}

describe("touching", () => {
  it("reports nothing for boxes that are apart", () => {
    expect(touching(createTile(40, { x: 0, y: 0 }), createTile(40, { x: 41, y: 0 }))).toBeNull();
  });

  it("returns a normal from the first box to the second and both contact points", () => {
    const touch = touching(createTile(40, { x: 0, y: 0 }), createTile(40, { x: 38, y: 0 }));
    expect(touch?.normal.x).toBeCloseTo(1);
    expect(touch?.normal.y).toBeCloseTo(0);
    expect(touch?.points).toHaveLength(2);
    expect(touch?.points[0]?.depth).toBeCloseTo(2);
  });

  it("keeps the same direction when a rotated corner pokes into a flat face", () => {
    const floor = createSolid({ x: 0, y: 0, width: 200, height: 40 });
    const corner = createTile(40, { x: 100, y: -27, angle: Math.PI / 4 });
    const touch = touching(floor, corner);
    expect(touch?.normal.y).toBeCloseTo(-1);
    expect(touch?.points).toHaveLength(1);
  });
});

describe("falling tiles", () => {
  it("lands a tile flat on the floor and goes to rest", () => {
    const tile = createTile(80, { x: 200, y: 0, angle: 0.3 });
    const world = createWorld([tile], [createSolid(FLOOR)]);
    expect(settle(world)).toBe(true);
    expect(tile.y).toBeGreaterThan(358.5);
    expect(tile.y).toBeLessThan(361.5);
    const quarterTurns = tile.angle / (Math.PI / 2);
    expect(Math.abs(quarterTurns - Math.round(quarterTurns))).toBeLessThan(0.02);
  });

  it("piles several sizes up inside the walls without sinking into each other", () => {
    const sizes = [112, 96, 80, 72, 64, 88, 104];
    const tiles = sizes.map((size, index) =>
      createTile(size, {
        x: 80 + ((index * 97) % 440),
        y: -index * 130,
        angle: index * 0.7,
        spin: index % 2 ? 2 : -2,
      }),
    );
    const world = createWorld(tiles, [FLOOR, ...WALLS].map(createSolid));
    expect(settle(world, 3000)).toBe(true);
    for (const tile of tiles) {
      expect(tile.x).toBeGreaterThan(tile.halfW - 4);
      expect(tile.x).toBeLessThan(600 - tile.halfW + 4);
      expect(tile.y).toBeLessThan(400 - tile.halfH + 4);
    }
    expect(deepestOverlap([...tiles, ...world.solids])).toBeLessThan(3);
  });

  it("stays put once it is resting", () => {
    const tile = createTile(64, { x: 200, y: 300 });
    const world = createWorld([tile], [createSolid(FLOOR)]);
    settle(world);
    const { x, y } = tile;
    for (let step = 0; step < 600; step++) stepWorld(world, STEP_SECONDS);
    expect(Math.abs(tile.x - x)).toBeLessThan(0.5);
    expect(Math.abs(tile.y - y)).toBeLessThan(0.5);
    expect(isResting(world)).toBe(true);
  });

  it("produces the same pile every time", () => {
    const run = () => {
      const tiles = [0, 1, 2, 3].map((i) =>
        createTile(70, { x: 150 + i * 40, y: -i * 90, angle: i * 0.4 }),
      );
      settle(createWorld(tiles, [createSolid(FLOOR)]));
      return tiles.map(({ x, y, angle }) => [x, y, angle]);
    };
    expect(run()).toEqual(run());
  });
});

describe("pushTiles", () => {
  it("shoves a nearby tile away from the pointer and wakes the world", () => {
    const tile = createTile(80, { x: 200, y: 360 });
    const world = createWorld([tile], [createSolid(FLOOR)]);
    settle(world);
    expect(pushTiles(world, { x: 160, y: 360, vx: 500, vy: 0 })).toBe(true);
    expect(tile.vx).toBeGreaterThan(400);
    expect(isResting(world)).toBe(false);
  });

  it("ignores tiles out of reach", () => {
    const tile = createTile(80, { x: 200, y: 360 });
    const world = createWorld([tile], [createSolid(FLOOR)]);
    settle(world);
    expect(pushTiles(world, { x: 20, y: 20, vx: 500, vy: 0 })).toBe(false);
    expect(isResting(world)).toBe(true);
  });
});
