/**
 * HUD en HTML/CSS (marcador + velocidad) y overlay de menú / Game Over.
 */
export class HUD {
  constructor() {
    this.hud = document.getElementById('hud');
    this.scoreEl = document.getElementById('score');
    this.speedEl = document.getElementById('speed');
    this.bestEl = document.getElementById('best');
    this.overlay = document.getElementById('overlay');
    this.titleEl = document.getElementById('overlay-title');
    this.msgEl = document.getElementById('overlay-msg');
    this.promptEl = document.getElementById('overlay-prompt');
    this._lastScore = -1;
    this._lastSpeed = -1;
  }

  update(score, speed) {
    if (score !== this._lastScore) {
      this._lastScore = score;
      this.scoreEl.textContent = String(score).padStart(6, '0');
    }
    const kmh = Math.round(speed * 4);
    if (kmh !== this._lastSpeed) {
      this._lastSpeed = kmh;
      this.speedEl.textContent = kmh;
    }
  }

  setBest(best) {
    this.bestEl.textContent = String(best).padStart(6, '0');
  }

  showHUD(visible) {
    this.hud.classList.toggle('visible', visible);
  }

  showMenu() {
    this.titleEl.innerHTML = 'SYNTHWAVE<br />RUNNER';
    this.titleEl.classList.remove('gameover');
    this.msgEl.textContent = 'Esquiva los obstáculos. La velocidad aumenta con el tiempo.';
    this.promptEl.textContent = 'PRESIONA ESPACIO / ENTER PARA EMPEZAR';
    this.overlay.classList.add('visible');
  }

  showGameOver(score, best, newRecord) {
    this.titleEl.textContent = 'GAME OVER';
    this.titleEl.classList.add('gameover');
    this.msgEl.innerHTML =
      `PUNTAJE <strong>${score}</strong> &nbsp;·&nbsp; RÉCORD <strong>${best}</strong>` +
      (newRecord ? '<br /><span class="record">¡NUEVO RÉCORD!</span>' : '');
    this.promptEl.textContent = 'PRESIONA ESPACIO / ENTER PARA REINICIAR';
    this.overlay.classList.add('visible');
  }

  hideOverlay() {
    this.overlay.classList.remove('visible');
  }
}
