const LEFT_KEYS = new Set(['ArrowLeft', 'KeyA']);
const RIGHT_KEYS = new Set(['ArrowRight', 'KeyD']);
const ACTION_KEYS = new Set(['Space', 'Enter', 'NumpadEnter']);

/**
 * Teclado (flechas / A-D, Espacio / Enter) + soporte táctil básico:
 * tocar la mitad izquierda/derecha de la pantalla mueve la nave.
 */
export class InputHandler {
  constructor(target = window) {
    this.left = false;
    this.right = false;
    this.touchAxis = 0;
    this._actionListeners = [];

    target.addEventListener('keydown', (e) => this._onKey(e, true));
    target.addEventListener('keyup', (e) => this._onKey(e, false));
    target.addEventListener('blur', () => this._clear());

    target.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      this.touchAxis = e.clientX < window.innerWidth / 2 ? -1 : 1;
      this._emitAction();
    });
    const release = () => (this.touchAxis = 0);
    target.addEventListener('pointerup', release);
    target.addEventListener('pointercancel', release);
  }

  /** -1 izquierda, 0 nada, 1 derecha */
  get axis() {
    const keys = (this.right ? 1 : 0) - (this.left ? 1 : 0);
    return keys !== 0 ? keys : this.touchAxis;
  }

  onAction(callback) {
    this._actionListeners.push(callback);
  }

  _onKey(e, pressed) {
    if (LEFT_KEYS.has(e.code)) {
      this.left = pressed;
      e.preventDefault();
    } else if (RIGHT_KEYS.has(e.code)) {
      this.right = pressed;
      e.preventDefault();
    } else if (ACTION_KEYS.has(e.code)) {
      e.preventDefault();
      if (pressed && !e.repeat) this._emitAction();
    }
  }

  _emitAction() {
    for (const cb of this._actionListeners) cb();
  }

  _clear() {
    this.left = this.right = false;
    this.touchAxis = 0;
  }
}
