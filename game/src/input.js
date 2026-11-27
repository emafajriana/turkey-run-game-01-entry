// Turkey Run — keyboard + mouse input. The browser loop polls
// `readInput()` once per frame; it returns edge-triggered actions
// (jump/start/restart fire once per press, slide is held), so the
// world never sees a held Space as a jump every frame.
export function makeInput(canvas) {
  const keys = new Set();
  let jumpQueued = false;
  let clickQueued = false;

  function onKeyDown(e) {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      if (!e.repeat) jumpQueued = true;
      e.preventDefault();
    }
    if (e.code === 'ArrowDown' || e.code === 'KeyS') e.preventDefault();
    if (e.code === 'KeyR' && !e.repeat) jumpQueued = true;
    keys.add(e.code);
  }
  function onKeyUp(e) {
    keys.delete(e.code);
  }
  function onPointerDown(e) {
    e.preventDefault();
    clickQueued = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    readInput() {
      const jump = jumpQueued || clickQueued;
      jumpQueued = false;
      clickQueued = false;
      return {
        jump,
        slide: keys.has('ArrowDown') || keys.has('KeyS'),
        start: jump,
        restart: jump,
        pause: false,
      };
    },
    // Pause and mute are toggles handled by main.js through key events.
    isDown(code) {
      return keys.has(code);
    },
  };
}
