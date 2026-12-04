// Keyboard + mouse input, reduced to the small shape the simulation reads:
// thrust, turn, mine held, plus edge-triggered actions (pressed once).
export function createInput() {
  const keys = new Set();
  const input = {
    thrust: false,
    turn: 0,
    mine: false,
    fire: false,
    mouse: { x: 640, y: 360, down: false },
    pressed: new Set(),
    attach(canvas) {
      window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
        if (!e.repeat) input.pressed.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
        keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
        update();
      });
      window.addEventListener('keyup', (e) => {
        keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
        update();
      });
      canvas.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        input.mouse.x = ((e.clientX - rect.left) / rect.width) * 1280;
        input.mouse.y = ((e.clientY - rect.top) / rect.height) * 720;
      });
      canvas.addEventListener('mousedown', (e) => {
        input.mouse.down = true;
        input.pressed.add('click');
        const rect = canvas.getBoundingClientRect();
        input.mouse.x = ((e.clientX - rect.left) / rect.width) * 1280;
        input.mouse.y = ((e.clientY - rect.top) / rect.height) * 720;
      });
      window.addEventListener('mouseup', () => { input.mouse.down = false; });
      window.addEventListener('blur', () => { keys.clear(); update(); });
    },
    /** Drain the edge-triggered presses (call once per frame). */
    takePressed() {
      const out = input.pressed;
      input.pressed = new Set();
      return out;
    },
  };
  function update() {
    const k = keys;
    input.thrust = k.has('w') || k.has('ArrowUp');
    input.turn = (k.has('a') || k.has('ArrowLeft') ? -1 : 0) + (k.has('d') || k.has('ArrowRight') ? 1 : 0);
    input.mine = k.has('e');
    input.fire = k.has(' ') || input.mouse.down;
  }
  return input;
}
