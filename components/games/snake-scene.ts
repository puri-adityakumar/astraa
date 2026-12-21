import {
  Color, DirectionalLight, Group, HemisphereLight, InstancedMesh, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Object3D, OctahedronGeometry,
  OrthographicCamera, Scene, SphereGeometry, WebGLRenderer,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import { GRID_SIZE, stepDelay } from "@/lib/games/snake/snake-game";
import type { GameState, Position } from "@/lib/games/snake/types";

const HALF = GRID_SIZE / 2;
const SPAN = GRID_SIZE * 1.1;
const ANGLES = { UP: Math.PI / 2, DOWN: -Math.PI / 2, LEFT: Math.PI, RIGHT: 0 };

export function mountScene(canvas: HTMLCanvasElement, initial: GameState, reduced: boolean) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new Scene();
  const camera = new OrthographicCamera(-SPAN / 2, SPAN / 2, 1, -1, .1, 100);
  const sun = new DirectionalLight(0xfffcf2, 2.7);
  sun.position.set(-4, 6, 8);
  const rim = new DirectionalLight(0x85ccff, 2.8);
  rim.position.set(5, 3, 1);
  scene.add(sun, rim, new HemisphereLight(0xe0efff, 0x6d6aff, 1.85));

  const sphere = new SphereGeometry(1, 24, 16);
  const cube = new RoundedBoxGeometry(1, 1, 1, 3, .34);
  const plastic = new MeshStandardMaterial({ color: 0x468dff, roughness: .27 });
  const body = new InstancedMesh(cube, new MeshStandardMaterial({ roughness: .32 }), GRID_SIZE ** 2);
  const shade = new MeshBasicMaterial({ color: 0x04082e, transparent: true, opacity: .57 });
  const shadows = new InstancedMesh(sphere, shade, GRID_SIZE ** 2);
  shadows.frustumCulled = body.frustumCulled = false;
  const head = new Group();
  const face = new Mesh(cube, plastic);
  face.scale.set(1.14, 1.15, .92);
  head.add(face);
  const white = new MeshStandardMaterial({ color: 0xffffff });
  const black = new MeshBasicMaterial({ color: 0x060d29 });
  for (const side of [-1, 1]) {
    const eye = new Mesh(sphere, white);
    eye.position.set(.19, side * .33, .39);
    eye.scale.setScalar(.239);
    const pupil = new Mesh(sphere, black);
    pupil.position.set(.27, side * .33, .56);
    pupil.scale.setScalar(.116);
    const glint = new Mesh(sphere, white);
    glint.position.set(.253, side * .33 + .038, .662);
    glint.scale.setScalar(.04);
    head.add(eye, pupil, glint);
  }
  const gem = new Mesh(new OctahedronGeometry(.68), new MeshStandardMaterial({
    color: 0xffc417, emissive: 0x9b4200, flatShading: true, roughness: .22,
  }));
  gem.scale.z = 1.35;
  const gemShadow = new Mesh(sphere, shade);
  gemShadow.scale.set(.45, .36, .01);
  scene.add(body, head, gem, shadows, gemShadow);
  const dummy = new Object3D();
  const color = new Color();
  let game = initial;
  let previous = initial.snake;
  let changed = 0;
  let frame = 0;
  let ratio = 1;

  function draw(now: number) {
    cancelAnimationFrame(frame);
    const moving = game.phase === "playing";
    const progress = reduced || !moving ? 1 : Math.min(1, (now - changed) / stepDelay(game.score));
    const setPosition = (obj: Object3D, point: Position, from: Position, height: number) => {
      obj.position.set(
        from.x + (point.x - from.x) * progress + .5 - HALF,
        HALF - .5 - from.y - (point.y - from.y) * progress - height * ratio,
        height,
      );
    };
    body.count = game.snake.length - 1;
    shadows.count = game.snake.length;
    game.snake.forEach((point, i) => {
      const from = previous[i] ?? point;
      const size = i === 0 ? 1.1 : Math.min(1, .64 + (game.snake.length - i) * .1);
      setPosition(dummy, point, from, .01);
      dummy.position.y -= .24;
      dummy.scale.set(.6 * size, .54 * size, .01);
      dummy.updateMatrix();
      shadows.setMatrixAt(i, dummy.matrix);
      if (!i) {
        setPosition(head, point, from, .45);
        head.rotation.z = ANGLES[game.direction];
      } else {
        setPosition(dummy, point, from, .36);
        dummy.scale.set(size, size, .8 * size);
        dummy.updateMatrix();
        body.setMatrixAt(i - 1, dummy.matrix);
        body.setColorAt(i - 1, color.setHSL(.59 + .1 * i / game.snake.length, .92, .47));
      }
    });
    body.instanceMatrix.needsUpdate = shadows.instanceMatrix.needsUpdate = true;
    if (body.instanceColor) body.instanceColor.needsUpdate = true;
    gem.visible = gemShadow.visible = !!game.food;
    if (game.food) {
      const time = reduced ? .24 : now * .001;
      setPosition(gem, game.food, game.food, 1);
      gem.position.y += .45 + Math.sin(time * 3) * .13;
      gem.rotation.z = time * 1.55;
      setPosition(gemShadow, game.food, game.food, .01);
      gemShadow.position.y -= .36;
    }
    renderer.render(scene, camera);
    if (!reduced && (moving || game.phase === "ready")) frame = requestAnimationFrame(draw);
  }

  const observer = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    const tilt = Math.min(.94, h / w);
    ratio = Math.sqrt(1 - tilt * tilt) / tilt;
    camera.position.set(0, -30 * ratio, 30);
    camera.lookAt(0, 0, 0);
    camera.top = SPAN * tilt / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    draw(performance.now());
  });
  observer.observe(canvas);
  return {
    update(next: GameState) {
      if (next.snake !== game.snake) {
        previous = game.phase === "playing" ? game.snake : next.snake;
        changed = performance.now();
      }
      game = next;
      draw(performance.now());
    },
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      scene.traverse((item) => {
        if (item instanceof InstancedMesh) item.dispose();
        if (item instanceof Mesh) {
          item.geometry.dispose();
          item.material.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
