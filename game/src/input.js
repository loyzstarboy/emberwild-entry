// Keyboard + mouse input. The sim reads a plain snapshot each step; the
// page owns the listeners, so the sim stays testable in Node.
export function blankInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    action: false, // click / Space: gather or strike
    eat: false, // E: eat a berry (edge-triggered, consumed by main.js)
    fire: false, // F: use the campfire (edge-triggered)
    craft: null, // 'campfire' | 'shelter' | 'torch' | 'spear' (edge-triggered)
    eatMeat: null, // 'raw' | 'cooked' (edge-triggered)
    mouseX: 0,
    mouseY: 0,
  };
}

const KEYMAP = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
};

export function createInput(canvas) {
  const input = blankInput();
  const keys = new Set();
  const onKeyDown = (e) => {
    if (e.code === 'Space') {
      input.action = true;
      e.preventDefault();
      return;
    }
    const dir = KEYMAP[e.code];
    if (dir) {
      keys.add(dir);
      input[dir] = true;
      e.preventDefault();
      return;
    }
    if (e.code === 'KeyE') input.eat = true;
    if (e.code === 'KeyF') input.fire = true;
    if (e.code === 'Digit1') input.craft = 'campfire';
    if (e.code === 'Digit2') input.craft = 'shelter';
    if (e.code === 'Digit3') input.craft = 'torch';
    if (e.code === 'Digit4') input.craft = 'spear';
    if (e.code === 'Digit5') input.craft = 'snare'; // v8 — the trap
    if (e.code === 'KeyQ') input.eatMeat = 'raw';
    if (e.code === 'KeyR') input.eatMeat = 'cooked';
  };
  const onKeyUp = (e) => {
    const dir = KEYMAP[e.code];
    if (dir) {
      keys.delete(dir);
      input[dir] = keys.has(dir);
    }
    if (e.code === 'Space') input.action = false;
  };
  const onMouseMove = (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
  };
  const onMouseDown = (e) => {
    onMouseMove(e);
    input.action = true;
  };
  const onMouseUp = () => {
    input.action = false;
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  return {
    input,
    /** Clear the one-shot flags after the sim consumed them. */
    consumeEdges() {
      input.eat = false;
      input.fire = false;
      input.craft = null;
      input.eatMeat = null;
    },
  };
}
