/**
 * Small rigid-body world for the landing page's icon tiles: rotating boxes that
 * fall, collide, stack and come to rest. Units are CSS pixels and seconds, y
 * points down and positive angles turn clockwise, matching CSS transforms.
 */

export interface Body {
  x: number;
  y: number;
  angle: number;
  vx: number;
  vy: number;
  spin: number;
  readonly halfW: number;
  readonly halfH: number;
  readonly invMass: number;
  readonly invInertia: number;
}

export interface World {
  tiles: Body[];
  solids: Body[];
  /** Seconds every tile has been almost still. */
  calm: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Vec {
  x: number;
  y: number;
}

interface Contact {
  a: Body;
  b: Body;
  normal: Vec;
  ra: Vec;
  rb: Vec;
  normalMass: number;
  tangentMass: number;
  target: number;
  normalImpulse: number;
  tangentImpulse: number;
}

export const STEP_SECONDS = 1 / 120;

const GRAVITY = 2400;
const MAX_SPEED = 2400;
const ITERATIONS = 12;
const FRICTION = 0.45;
const RESTITUTION = 0.32;
const BOUNCE_SPEED = 140;
const PENETRATION_SLOP = 0.4;
const PENETRATION_CORRECTION = 0.18;
const CALM_SPEED = 9;
const CALM_SPIN = 0.09;
const CALM_SECONDS = 0.35;
const POINTER_RADIUS = 26;
const POINTER_STIFFNESS = 16;

export function createTile(
  size: number,
  at: { x: number; y: number; angle?: number; spin?: number },
): Body {
  const mass = (size * size) / 10_000;
  const inertia = (mass * (size * size + size * size)) / 12;
  return {
    x: at.x,
    y: at.y,
    angle: at.angle ?? 0,
    vx: 0,
    vy: 0,
    spin: at.spin ?? 0,
    halfW: size / 2,
    halfH: size / 2,
    invMass: 1 / mass,
    invInertia: 1 / inertia,
  };
}

/** An immovable, axis-aligned box given by its top-left corner. */
export function createSolid({ x, y, width, height }: Rect): Body {
  return {
    x: x + width / 2,
    y: y + height / 2,
    angle: 0,
    vx: 0,
    vy: 0,
    spin: 0,
    halfW: width / 2,
    halfH: height / 2,
    invMass: 0,
    invInertia: 0,
  };
}

export function createWorld(tiles: Body[], solids: Body[]): World {
  return { tiles, solids, calm: 0 };
}

export function isResting(world: World): boolean {
  return world.calm >= CALM_SECONDS;
}

export function wake(world: World): void {
  world.calm = 0;
}

const dot = (a: Vec, b: Vec): number => a.x * b.x + a.y * b.y;
const cross = (a: Vec, b: Vec): number => a.x * b.y - a.y * b.x;

function corners(body: Body): Vec[] {
  const cos = Math.cos(body.angle);
  const sin = Math.sin(body.angle);
  const place = (x: number, y: number): Vec => ({
    x: body.x + x * cos - y * sin,
    y: body.y + x * sin + y * cos,
  });
  const { halfW, halfH } = body;
  return [place(-halfW, -halfH), place(halfW, -halfH), place(halfW, halfH), place(-halfW, halfH)];
}

function normals(body: Body): Vec[] {
  const cos = Math.cos(body.angle);
  const sin = Math.sin(body.angle);
  return [
    { x: sin, y: -cos },
    { x: cos, y: sin },
    { x: -sin, y: cos },
    { x: -cos, y: -sin },
  ];
}

/** Largest gap between two boxes along one box's face normals (negative means overlap). */
function widestGap(faces: Vec[], from: Vec[], to: Vec[]): { gap: number; face: number } {
  let gap = Number.NEGATIVE_INFINITY;
  let face = 0;
  faces.forEach((normal, index) => {
    const origin = from[index]!;
    let nearest = Number.POSITIVE_INFINITY;
    for (const point of to) {
      nearest = Math.min(nearest, dot(normal, { x: point.x - origin.x, y: point.y - origin.y }));
    }
    if (nearest > gap) {
      gap = nearest;
      face = index;
    }
  });
  return { gap, face };
}

/** Trims a segment to the half-plane dot(normal, p) <= limit. */
function clip(points: Vec[], normal: Vec, limit: number): Vec[] {
  const [start, end] = points;
  if (!start || !end) return [];
  const startGap = dot(normal, start) - limit;
  const endGap = dot(normal, end) - limit;
  const kept: Vec[] = [];
  if (startGap <= 0) kept.push(start);
  if (endGap <= 0) kept.push(end);
  if (startGap * endGap < 0) {
    const t = startGap / (startGap - endGap);
    kept.push({ x: start.x + (end.x - start.x) * t, y: start.y + (end.y - start.y) * t });
  }
  return kept;
}

interface Touch {
  normal: Vec;
  points: { at: Vec; depth: number }[];
}

/** Contact points between two boxes; the normal points from a to b. */
export function touching(a: Body, b: Body): Touch | null {
  const reach = Math.hypot(a.halfW, a.halfH) + Math.hypot(b.halfW, b.halfH);
  if (Math.hypot(a.x - b.x, a.y - b.y) > reach) return null;

  const aCorners = corners(a);
  const bCorners = corners(b);
  const aNormals = normals(a);
  const bNormals = normals(b);
  const alongA = widestGap(aNormals, aCorners, bCorners);
  if (alongA.gap > 0) return null;
  const alongB = widestGap(bNormals, bCorners, aCorners);
  if (alongB.gap > 0) return null;

  // Prefer face A on near ties so resting contacts don't flip between frames.
  const flipped = alongB.gap > alongA.gap + 0.05;
  const face = flipped ? alongB.face : alongA.face;
  const reference = flipped ? bCorners : aCorners;
  const incident = flipped ? aCorners : bCorners;
  const incidentNormals = flipped ? aNormals : bNormals;
  const normal = (flipped ? bNormals : aNormals)[face]!;

  let incidentFace = 0;
  let mostOpposed = Number.POSITIVE_INFINITY;
  incidentNormals.forEach((candidate, index) => {
    const alignment = dot(normal, candidate);
    if (alignment < mostOpposed) {
      mostOpposed = alignment;
      incidentFace = index;
    }
  });

  const from = reference[face]!;
  const to = reference[(face + 1) % 4]!;
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const tangent = { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
  const back = { x: -tangent.x, y: -tangent.y };
  let segment = [incident[incidentFace]!, incident[(incidentFace + 1) % 4]!];
  segment = clip(segment, back, dot(back, from));
  segment = clip(segment, tangent, dot(tangent, to));

  const points = segment
    .map((at) => ({ at, depth: -dot(normal, { x: at.x - from.x, y: at.y - from.y }) }))
    .filter(({ depth }) => depth >= 0);
  if (points.length === 0) return null;
  return {
    normal: flipped ? { x: -normal.x, y: -normal.y } : normal,
    points,
  };
}

function relativeVelocity({ a, b, ra, rb }: Contact): Vec {
  return {
    x: b.vx - b.spin * rb.y - a.vx + a.spin * ra.y,
    y: b.vy + b.spin * rb.x - a.vy - a.spin * ra.x,
  };
}

function applyImpulse({ a, b, ra, rb }: Contact, impulse: Vec): void {
  a.vx -= impulse.x * a.invMass;
  a.vy -= impulse.y * a.invMass;
  a.spin -= cross(ra, impulse) * a.invInertia;
  b.vx += impulse.x * b.invMass;
  b.vy += impulse.y * b.invMass;
  b.spin += cross(rb, impulse) * b.invInertia;
}

function effectiveMass({ a, b, ra, rb }: Contact, axis: Vec): number {
  const armA = cross(ra, axis);
  const armB = cross(rb, axis);
  const inverse =
    a.invMass + b.invMass + armA * armA * a.invInertia + armB * armB * b.invInertia;
  return inverse > 0 ? 1 / inverse : 0;
}

const tangentOf = (normal: Vec): Vec => ({ x: -normal.y, y: normal.x });

function collectContacts(world: World, dt: number): Contact[] {
  const contacts: Contact[] = [];
  const add = (a: Body, b: Body): void => {
    const touch = touching(a, b);
    if (!touch) return;
    for (const { at, depth } of touch.points) {
      const contact: Contact = {
        a,
        b,
        normal: touch.normal,
        ra: { x: at.x - a.x, y: at.y - a.y },
        rb: { x: at.x - b.x, y: at.y - b.y },
        normalMass: 0,
        tangentMass: 0,
        target: 0,
        normalImpulse: 0,
        tangentImpulse: 0,
      };
      contact.normalMass = effectiveMass(contact, touch.normal);
      contact.tangentMass = effectiveMass(contact, tangentOf(touch.normal));
      const closing = -dot(relativeVelocity(contact), touch.normal);
      const bounce = closing > BOUNCE_SPEED ? closing * RESTITUTION : 0;
      const correction = (PENETRATION_CORRECTION / dt) * Math.max(0, depth - PENETRATION_SLOP);
      contact.target = Math.max(bounce, Math.min(correction, 400));
      contacts.push(contact);
    }
  };

  world.tiles.forEach((tile, index) => {
    for (const solid of world.solids) add(solid, tile);
    for (const other of world.tiles.slice(index + 1)) add(tile, other);
  });
  return contacts;
}

function solve(contacts: Contact[]): void {
  for (let iteration = 0; iteration < ITERATIONS; iteration++) {
    for (const contact of contacts) {
      const { normal } = contact;
      const closing = dot(relativeVelocity(contact), normal);
      const previous = contact.normalImpulse;
      contact.normalImpulse = Math.max(
        0,
        previous + contact.normalMass * (contact.target - closing),
      );
      const push = contact.normalImpulse - previous;
      applyImpulse(contact, { x: normal.x * push, y: normal.y * push });

      const tangent = tangentOf(normal);
      const sliding = dot(relativeVelocity(contact), tangent);
      const limit = FRICTION * contact.normalImpulse;
      const held = contact.tangentImpulse;
      contact.tangentImpulse = Math.max(
        -limit,
        Math.min(limit, held - contact.tangentMass * sliding),
      );
      const drag = contact.tangentImpulse - held;
      applyImpulse(contact, { x: tangent.x * drag, y: tangent.y * drag });
    }
  }
}

export function stepWorld(world: World, dt: number = STEP_SECONDS): void {
  for (const tile of world.tiles) tile.vy += GRAVITY * dt;
  solve(collectContacts(world, dt));

  let still = true;
  for (const tile of world.tiles) {
    const speed = Math.hypot(tile.vx, tile.vy);
    if (speed > MAX_SPEED) {
      tile.vx *= MAX_SPEED / speed;
      tile.vy *= MAX_SPEED / speed;
    }
    tile.vx *= 0.999;
    tile.spin *= 0.992;
    tile.x += tile.vx * dt;
    tile.y += tile.vy * dt;
    tile.angle += tile.spin * dt;
    if (speed > CALM_SPEED || Math.abs(tile.spin) > CALM_SPIN) still = false;
  }
  world.calm = still ? world.calm + dt : 0;
}

/** Runs the world to rest at once. Returns false when it ran out of steps first. */
export function settle(world: World, maxSteps = 1500): boolean {
  for (let step = 0; step < maxSteps && !isResting(world); step++) stepWorld(world);
  return isResting(world);
}

/** Shoves tiles out of the way of a moving pointer. Returns true when it touched one. */
export function pushTiles(
  world: World,
  pointer: { x: number; y: number; vx: number; vy: number },
): boolean {
  let touched = false;
  for (const tile of world.tiles) {
    const dx = tile.x - pointer.x;
    const dy = tile.y - pointer.y;
    const distance = Math.hypot(dx, dy);
    const reach = tile.halfW * 1.1 + POINTER_RADIUS;
    if (distance >= reach) continue;
    touched = true;
    const away = distance > 0.01 ? { x: dx / distance, y: dy / distance } : { x: 0, y: -1 };
    const carried = Math.max(0, pointer.vx * away.x + pointer.vy * away.y);
    const wanted = Math.min(MAX_SPEED / 2, (reach - distance) * POINTER_STIFFNESS + carried);
    const current = tile.vx * away.x + tile.vy * away.y;
    if (current < wanted) {
      tile.vx += away.x * (wanted - current);
      tile.vy += away.y * (wanted - current);
      tile.spin += (pointer.vx * away.y - pointer.vy * away.x) * -0.002;
    }
  }
  if (touched) wake(world);
  return touched;
}
