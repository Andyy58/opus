// Canvas layers (wash, petals, ripples, strings) drawn through platform/frame and coloured through platform/theme
// (ARCHITECTURE.md § Layers), and the page's colour value. Features import from here; components/stage/Stage.astro
// starts the layers once with startStage().
import { startBloom } from './bloom';
import { startPetals } from './petals';
import { startRipples } from './ripples';
import { startShake } from './shake';
import { startWash } from './wash';

export { bloom, addNote, setBloom } from './bloom';
export { spawn, storm, boost, setLift as setPetalLift, count as petalCount, type SpawnOptions } from './petals';
export { add as addRipple, count as rippleCount } from './ripples';
export { addString, drawString, type StringHandle, type StringOptions } from './strings';
export { reducedMotion, surface, type Surface } from './canvas';
export { css, mix, rgbOf, type RGB } from './color';
export { WASH, washLevel, setWashLevel } from './wash';

export interface StageElements {
  wash: HTMLElement | null;
  ripples: HTMLCanvasElement | null;
  petals: HTMLCanvasElement | null;
}

/** Start colour accounting and every layer whose element is present. Idempotent. */
export function startStage({ wash, ripples, petals }: StageElements): void {
  startBloom();
  if (wash) startWash(wash);
  if (ripples) startRipples(ripples);
  if (petals) {
    startPetals(petals);
    startShake();
  }
}
