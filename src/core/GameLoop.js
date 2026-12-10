/**
 * Bucle principal basado en requestAnimationFrame.
 * Entrega un delta de tiempo (segundos) limitado para evitar saltos enormes
 * cuando la pestaña pierde el foco, lo que también previene el "tunneling"
 * en la detección de colisiones.
 */
export class GameLoop {
  constructor(update, { maxDelta = 1 / 30 } = {}) {
    this.update = update;
    this.maxDelta = maxDelta;
    this.elapsed = 0;
    this.running = false;
    this._last = 0;
    this._frame = this._frame.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this._last = performance.now();
    requestAnimationFrame(this._frame);
  }

  stop() {
    this.running = false;
  }

  _frame(now) {
    if (!this.running) return;
    const dt = Math.min((now - this._last) / 1000, this.maxDelta);
    this._last = now;
    this.elapsed += dt;
    this.update(dt, this.elapsed);
    requestAnimationFrame(this._frame);
  }
}
