// Keyboard and mouse input. Held keys are read every frame, and single presses
// go through a queue so a quick tap (Enter, R, P, Space) is never lost between
// animation frames: controls answer in the same frame they are pressed.

export function createInput(canvas, viewWidth, viewHeight) {
  const input = {
    heldKeys: new Set(),
    pressQueue: [],
    pointer: { x: viewWidth / 2, y: viewHeight / 2, down: false, seen: false },
  };

  window.addEventListener('keydown', (event) => {
    const code = event.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) event.preventDefault();
    if (!event.repeat) input.pressQueue.push(code);
    input.heldKeys.add(code);
  });
  window.addEventListener('keyup', (event) => {
    input.heldKeys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    input.heldKeys.clear();
    input.pointer.down = false;
  });

  function updatePointer(event) {
    const rect = canvas.getBoundingClientRect();
    input.pointer.x = ((event.clientX - rect.left) / rect.width) * viewWidth;
    input.pointer.y = ((event.clientY - rect.top) / rect.height) * viewHeight;
    input.pointer.seen = true;
  }
  canvas.addEventListener('pointermove', updatePointer);
  canvas.addEventListener('pointerdown', (event) => {
    updatePointer(event);
    input.pointer.down = true;
    input.pressQueue.push('PointerClick');
  });
  window.addEventListener('pointerup', () => {
    input.pointer.down = false;
  });
  return input;
}

// True once per physical press, then consumed. Pass several codes to accept any.
export function consumePress(input, ...codes) {
  const at = input.pressQueue.findIndex((code) => codes.includes(code));
  if (at < 0) return false;
  input.pressQueue.splice(at, 1);
  return true;
}

export function clearPressQueue(input) {
  input.pressQueue.length = 0;
}

// The move direction for this frame: keyboard first, then held mouse steering.
export function readMoveVector(input, player) {
  let x = 0;
  let y = 0;
  if (input.heldKeys.has('KeyA') || input.heldKeys.has('ArrowLeft')) x -= 1;
  if (input.heldKeys.has('KeyD') || input.heldKeys.has('ArrowRight')) x += 1;
  if (input.heldKeys.has('KeyW') || input.heldKeys.has('ArrowUp')) y -= 1;
  if (input.heldKeys.has('KeyS') || input.heldKeys.has('ArrowDown')) y += 1;
  if (x === 0 && y === 0 && input.pointer.down && input.pointer.seen) {
    const dx = input.pointer.x - player.x;
    const dy = input.pointer.y - player.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > 12) {
      x = dx / dist;
      y = dy / dist;
    }
  }
  const len = Math.sqrt(x * x + y * y);
  if (len > 1) {
    x /= len;
    y /= len;
  }
  return { x, y };
}
