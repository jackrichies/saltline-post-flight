// Input: keyboard + mouse. Arrows/AD turn, arrows pitch, W/S throttle,
// B drops ballast, C cockpit, P pause, R restart, M mute, 1/2/3 sorties.
// Moving the mouse steers (bank/pitch toward cursor); buttons are clickable.

export class Controls {
  constructor(canvas, handlers) {
    this.keys = new Set();
    this.mouse = { x: 640, y: 240, active: false, down: false };
    this.handlers = handlers;
    canvas.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - rect.left) / rect.width) * 1280;
      this.mouse.y = ((e.clientY - rect.top) / rect.height) * 480;
      this.mouse.active = true;
      handlers.onMouseMove?.(this.mouse.x, this.mouse.y);
    });
    canvas.addEventListener('mousedown', (e) => {
      this.mouse.down = true;
      const rect = canvas.getBoundingClientRect();
      handlers.onClick?.(((e.clientX - rect.left) / rect.width) * 1280,
        ((e.clientY - rect.top) / rect.height) * 480);
    });
    window.addEventListener('mouseup', () => { this.mouse.down = false; });
    canvas.addEventListener('mouseleave', () => { this.mouse.active = false; });
  }

  onKey(e, down) {
    const key = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
    if (down && !e.repeat) {
      if (key === 'b') this.handlers.onDrop?.();
      if (key === 'c') this.handlers.onCockpit?.();
      if (key === 'p' || key === 'escape') this.handlers.onPause?.(key);
      if (key === 'r') this.handlers.onRestart?.();
      if (key === 'm') this.handlers.onMute?.();
      if (key === '1' || key === '2' || key === '3') this.handlers.onSortie?.(Number(key));
      if (key === 'enter' || key === ' ') this.handlers.onConfirm?.();
    }
    if (down) this.keys.add(key);
  }

  read() {
    const k = this.keys;
    const mouseBank = this.mouse.active
      ? Math.max(-1, Math.min(1, (this.mouse.x - 640) / 330)) : 0;
    const mousePitch = this.mouse.active
      ? Math.max(-1, Math.min(1, (252 - this.mouse.y) / 190)) : 0;
    const keyboardFlying = k.has('arrowleft') || k.has('arrowright') || k.has('arrowup') || k.has('arrowdown')
      || k.has('a') || k.has('d');
    return {
      left: k.has('arrowleft') || k.has('a'),
      right: k.has('arrowright') || k.has('d'),
      up: k.has('arrowup'),
      down: k.has('arrowdown'),
      throttleUp: k.has('w') || k.has('shift'),
      throttleDown: k.has('s') || k.has('control'),
      // Mouse steers only while no steering key is held, so both feel clean.
      mouseBank: keyboardFlying ? 0 : mouseBank * 0.85,
      mousePitch: keyboardFlying ? 0 : mousePitch * 0.8,
    };
  }
}

export function hitRect(rect, x, y) {
  return rect && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
