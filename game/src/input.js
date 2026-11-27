// Keyboard and pointer input, reduced to one bitmask a frame. Arrow keys / W S change
// lane, Space / click / tap jumps, H hides in the hay, P pauses, M mutes, R restarts.
// A swipe up jumps, a swipe down changes lane, a tap jumps.

export const ACTION_CONFIRM = 1;
export const ACTION_UP = 2;
export const ACTION_DOWN = 4;
export const ACTION_JUMP = 8;
export const ACTION_HIDE = 16;
export const ACTION_PAUSE = 32;
export const ACTION_MUTE = 64;
export const ACTION_RESTART = 128;

const KEY_ACTIONS = {
  Space: ACTION_CONFIRM | ACTION_JUMP,
  Enter: ACTION_CONFIRM,
  ArrowUp: ACTION_UP,
  KeyW: ACTION_UP,
  ArrowDown: ACTION_DOWN,
  KeyS: ACTION_DOWN,
  KeyH: ACTION_HIDE,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyM: ACTION_MUTE,
  KeyR: ACTION_RESTART,
};

export function createInput(canvas) {
  let queued = 0;
  let touchStart = null;

  function queue(bits) {
    queued |= bits;
  }

  window.addEventListener('keydown', (event) => {
    const bits = KEY_ACTIONS[event.code];
    if (bits === undefined) return;
    event.preventDefault();
    if (!event.repeat) queue(bits);
  });

  canvas.addEventListener('pointerdown', (event) => {
    touchStart = { x: event.clientX, y: event.clientY, time: performance.now() };
  });

  canvas.addEventListener('pointerup', (event) => {
    if (!touchStart) {
      queue(ACTION_CONFIRM | ACTION_JUMP);
      return;
    }
    const dx = event.clientX - touchStart.x;
    const dy = event.clientY - touchStart.y;
    const dt = performance.now() - touchStart.time;
    touchStart = null;
    if (Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(dx)) {
      queue(dy < 0 ? ACTION_JUMP : ACTION_DOWN);
    } else if (Math.abs(dx) > 40 && dt < 400) {
      queue(dx > 0 ? ACTION_JUMP : ACTION_HIDE);
    } else {
      queue(ACTION_CONFIRM | ACTION_JUMP);
    }
  });

  canvas.addEventListener('pointercancel', () => {
    touchStart = null;
  });

  return {
    /** Take and clear every action queued since the last frame. */
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
  };
}
