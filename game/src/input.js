// input.js — mouse and keyboard, translated into named actions.
// The renderer registers hitboxes each frame; a click resolves to the
// topmost hitbox under the cursor, a key to the same action vocabulary.

import { W, H } from './config.js';

export function attachInput(canvas, state, dispatch) {
  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * W,
      y: ((event.clientY - rect.top) / rect.height) * H,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    state.hover = toGameCoords(event);
  });

  canvas.addEventListener('click', (event) => {
    const { x, y } = toGameCoords(event);
    state.hover = { x, y };
    for (let i = state.hits.length - 1; i >= 0; i--) {
      const hit = state.hits[i];
      if (x >= hit.x && x <= hit.x + hit.w && y >= hit.y && y <= hit.y + hit.h) {
        dispatch(hit.action, hit.data);
        return;
      }
    }
    dispatch('background', null);
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '9') dispatch('digit', Number(key) - 1);
    else if (key === ' ' || key === 'enter') { event.preventDefault(); dispatch('confirm', null); }
    else if (key === 'escape') dispatch('cancel', null);
    else if (key === 'd') dispatch('deck', null);
    else if (key === 'm') dispatch('mute', null);
    else if (key === 'e') dispatch('endTurnKey', null);
  });
}
