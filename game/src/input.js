// Input management for keyboard and mouse/touch controls.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

export function createInput(canvas) {
  const keys = new Set();
  let pendingActions = 0;
  let mouseActive = false;
  let mousePos = { x: 0, y: 0 };
  let mouseDown = false;

  function onKeyDown(e) {
    keys.add(e.code);
    if (e.code === 'Space' || e.code === 'Enter') {
      pendingActions |= ACTION_CONFIRM;
    }
    if (e.code === 'KeyP' || e.code === 'Escape') {
      pendingActions |= ACTION_PAUSE;
    }
    // Prevent scrolling for game controls
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onPointerDown(e) {
    pendingActions |= ACTION_CONFIRM;
    mouseDown = true;
    mouseActive = true;
    updateMouse(e);
  }

  function onPointerMove(e) {
    updateMouse(e);
  }

  function onPointerUp() {
    mouseDown = false;
  }

  function updateMouse(e) {
    const rect = canvas.getBoundingClientRect();
    mousePos.x = e.clientX - rect.left;
    mousePos.y = e.clientY - rect.top;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  return {
    takeActions() {
      const actions = pendingActions;
      pendingActions = 0;
      return actions;
    },
    getState(shipScreenPos) {
      // Keyboard input
      const leftKey = keys.has('ArrowLeft') || keys.has('KeyA');
      const rightKey = keys.has('ArrowRight') || keys.has('KeyD');
      const thrustKey = keys.has('ArrowUp') || keys.has('KeyW') || keys.has('Space');
      const scanKey = keys.has('KeyE') || keys.has('KeyF') || keys.has('KeyS') || keys.has('ShiftLeft') || keys.has('ShiftRight');

      let left = leftKey;
      let right = rightKey;
      let thrust = thrustKey;
      let scan = scanKey;

      // Mouse control option: steer toward mouse pointer and thrust if mouse button held
      if (mouseActive && mouseDown && shipScreenPos) {
        const dx = mousePos.x - shipScreenPos.x;
        const dy = mousePos.y - shipScreenPos.y;
        const dist = Math.hypot(dx, dy);

        if (dist > 35) {
          thrust = true;
        } else {
          // Close click near ship scans
          scan = true;
        }
      }

      return { left, right, thrust, scan };
    }
  };
}
