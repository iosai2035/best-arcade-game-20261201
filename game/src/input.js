// Keyboard and mouse, read fresh every frame. Arrows or WASD steer; the mouse steers too
// (the orb chases the pointer); Space, Enter or a click confirms; P pauses; M mutes.
// Actions are edge-triggered: takeActions() returns each press once, so holding Space does
// not restart the game twice.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

const KEY_LEFT = new Set(['ArrowLeft', 'a', 'A']);
const KEY_RIGHT = new Set(['ArrowRight', 'd', 'D']);
const KEY_UP = new Set(['ArrowUp', 'w', 'W']);
const KEY_DOWN = new Set(['ArrowDown', 's', 'S']);
const KEY_CONFIRM = new Set([' ', 'Enter']);
const KEY_PAUSE = new Set(['p', 'P', 'Escape']);
const KEY_MUTE = new Set(['m', 'M']);

export function createInput(canvas) {
  const keys = new Set();
  let queuedActions = 0;
  let mouse = { x: FIELD.width / 2, y: FIELD.height - 110, active: false, seen: false };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (KEY_CONFIRM.has(event.key) || KEY_PAUSE.has(event.key) || KEY_MUTE.has(event.key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(event.key);
    if (KEY_CONFIRM.has(event.key)) queuedActions |= ACTION_CONFIRM;
    if (KEY_PAUSE.has(event.key)) queuedActions |= ACTION_PAUSE;
    if (KEY_MUTE.has(event.key)) queuedActions |= ACTION_MUTE;
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.key);
  });
  window.addEventListener('blur', () => {
    keys.clear();
  });
  canvas.addEventListener('pointermove', (event) => {
    mouse = { ...canvasPoint(event), active: true, seen: true };
  });
  canvas.addEventListener('pointerleave', () => {
    // The pointer left the field: stop chasing it instead of drifting to the edge.
    mouse.active = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    mouse = { ...canvasPoint(event), active: true, seen: true };
    queuedActions |= ACTION_CONFIRM;
  });

  function hasAny(set) {
    for (const key of set) if (keys.has(key)) return true;
    return false;
  }

  return {
    /** A unit-ish steering vector from the keys; {x:0,y:0} when none are held. */
    keyDirection() {
      const x = (hasAny(KEY_RIGHT) ? 1 : 0) - (hasAny(KEY_LEFT) ? 1 : 0);
      const y = (hasAny(KEY_DOWN) ? 1 : 0) - (hasAny(KEY_UP) ? 1 : 0);
      if (x === 0 && y === 0) return { x: 0, y: 0 };
      const length = Math.hypot(x, y);
      return { x: x / length, y: y / length };
    },
    /** The pointer's last position in field coordinates, or null before it is seen. */
    mouseTarget() {
      return mouse.seen ? { x: mouse.x, y: mouse.y } : null;
    },
    mouseActive() {
      return mouse.active;
    },
    takeActions() {
      const actions = queuedActions;
      queuedActions = 0;
      return actions;
    },
  };
}
