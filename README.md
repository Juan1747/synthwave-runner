<div align="center">

# 🌆 SYNTHWAVE RUNNER

### Un juego 3D infinito de neón que corre directo en el navegador

*Esquiva. Sobrevive. Mira hasta dónde llega la velocidad.*

![Three.js](https://img.shields.io/badge/Three.js-0.186-000000?style=for-the-badge&logo=threedotjs&logoColor=white)
![WebGL](https://img.shields.io/badge/WebGL-GLSL_shaders-990000?style=for-the-badge&logo=webgl&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES_Modules-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Licencia](https://img.shields.io/badge/licencia-MIT-ff2bd6?style=for-the-badge)

<img src="docs/img/gameplay.jpg" alt="Synthwave Runner a 380 km/h: nave, pilares, montañas de neón y un sol retro" width="100%">

**Sin modelos 3D. Sin texturas. Sin sonido. Todo lo que ves nace del código.**

</div>

---

## ✨ ¿Qué es?

**Synthwave Runner** es un *runner infinito* en 3D: una nave avanza sola por una pista de neón y tú solo decides si vas a la izquierda o a la derecha para esquivar obstáculos. La velocidad sube sin parar (de **120 a 380 km/h** en unos 72 segundos) y la partida termina al **primer choque**.

La estética es **synthwave**: el look de los años 80 con sol a rayas, cuadrículas, montañas de alambre y mucho magenta y cian.

Es el proyecto final del curso de **Computación Visual** del grupo **Visual El Que Es**, y su objetivo es resolver cuatro problemas de computación gráfica en tiempo real.

## 🎮 Controles

| Acción | Teclado | Táctil |
|---|---|---|
| Mover la nave | `←` `→` o `A` `D` | Tocar la mitad izquierda o derecha de la pantalla |
| Empezar / reiniciar | `Espacio` o `Enter` | Tocar la pantalla |

El récord se guarda en tu navegador (`localStorage`), así que en otro computador empieza en cero.

## 🚀 Cómo ejecutarlo

Necesitas [Node.js](https://nodejs.org/) **20.19 o superior**.

```bash
git clone https://github.com/<tu-usuario>/synthwave-runner.git
cd synthwave-runner

npm install      # descarga Three.js y Vite (solo la primera vez)
npm run dev      # servidor local con recarga en vivo → abre la URL que aparece
```

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo con recarga en vivo |
| `npm run build` | Genera la versión final en `dist/` |
| `npm run preview` | Sirve `dist/` para probar la versión final |

> ⚠️ Abrir `dist/index.html` con doble clic no funciona: el navegador bloquea los módulos JavaScript fuera de un servidor. Usa `npm run preview`.
>
> La tipografía *Orbitron* se descarga de Google Fonts. Sin internet el juego funciona igual, pero con otra letra.

## 🧠 Los cuatro retos (y cómo los resolvimos)

### 1. ♾️ Avanzar sin fin
**El suelo nunca se mueve.** Como en una banda trotadora, lo que corre es el *dibujo*: acumulamos la distancia recorrida y la enviamos al shader como `uniform`, que desliza la cuadrícula y el ruido fBm de las montañas. Los obstáculos nacen lejos, se acercan y se reciclan. Además, el mundo se **curva como un planeta** con una sola línea en el vertex shader:

```glsl
mvPosition.y -= uCurvature * mvPosition.z * mvPosition.z; // y' = y − k·distancia²
```

### 2. 💡 Lograr el neón
No hay ninguna imagen de neón. Los shaders calculan líneas y bordes con **colores HDR** (más brillantes que el blanco) y un paso de **bloom** (`UnrealBloomPass`) toma lo más brillante, lo difumina y lo suma encima. Un `OutputPass` con *tone mapping* ACES lo adapta a la pantalla.

### 3. ⚖️ Ser difícil pero justo
Los obstáculos son aleatorios, pero **siempre queda un carril libre**: primero se elige ese carril (salta máximo 2 posiciones) y luego se ponen los obstáculos en los demás. La separación entre filas se mide en **tiempo** (de 1 s a 0,48 s), no en metros, para que a alta velocidad todavía se pueda reaccionar.

### 4. ⚡ Mantener la fluidez
Nada se crea ni se destruye mientras juegas:

- **Object pooling:** 36 obstáculos precreados (12 por tipo) que vuelven a la bolsa al salir de pantalla.
- **Buffer circular:** hasta 4.000 partículas dibujadas en **una sola** llamada a la GPU; la nueva reemplaza a la más vieja.
- **Δt con tope de 1/30 s:** el movimiento usa el tiempo real, así que corre igual a 60 o a 144 FPS.

<div align="center">
<img src="docs/img/explosion.jpg" alt="Explosión de partículas de colores al chocar" width="70%">
<br><sub>Al chocar: 510 partículas y la cámara tiembla.</sub>
</div>

## 🔁 Cómo funciona por dentro

Cada cuadro hace lo mismo, siempre en el mismo orden:

```
Input → Mover → Revisar choque → Animar → Dibujar
  ↑                                          │
  └──────────────────────────────────────────┘
```

Y el juego está siempre en uno de cuatro estados: `Menú → Jugando → Chocando → Game Over → Jugando`.

Las colisiones usan cajas alineadas a los ejes (**AABB**): la nave es una caja invisible un poco más angosta que sus alas (rozar con la punta no cuenta), contra **cajas** (pilares y muros) o contra **esferas** (minas). La caja del obstáculo se estira hacia atrás lo que avanzó en el cuadro para que nada se atraviese entre dos fotos. La curvatura del horizonte es solo visual: los choques se calculan en el mundo plano.

## 🗂️ Estructura del proyecto

```
synthwave-runner/
├─ index.html              Página: lienzo 3D, marcador y menú
├─ vite.config.js          Configuración de Vite (base relativa)
├─ public/                 Favicon e íconos
├─ docs/img/               Capturas para este README
└─ src/
   ├─ main.js              Arranque: crea el juego y lo inicia
   ├─ Game.js              El director: estados, velocidad, puntaje y orden del cuadro
   ├─ core/                El motor
   │  ├─ GameLoop.js         Reloj con requestAnimationFrame y Δt con tope
   │  ├─ InputHandler.js     Teclado y toques → eje −1, 0, 1
   │  ├─ SceneManager.js     Escena, cámara, luces y post-procesado (bloom)
   │  └─ ObjectPool.js       Bolsa de objetos reutilizables
   ├─ entities/            Las cosas del juego
   │  ├─ Player.js           La nave y su caja de choque
   │  ├─ ObstacleManager.js  Generación procedural y colisiones
   │  └─ Environment.js      Suelo, montañas, sol y estrellas
   ├─ effects/             Todo lo visual en vivo
   │  ├─ ParticleSystem.js   Partículas en un solo draw call
   │  ├─ EngineTrail.js      Estela de los motores
   │  └─ Explosion.js        Explosión al chocar
   ├─ shaders/             8 archivos .glsl (vértice + fragmento)
   │  ├─ ground · obstacle · particle · sun
   │  └─ materials.js · curvature.js · chunks.js
   └─ ui/HUD.js            Marcador y menús en HTML + CSS
```

## 🛠️ Hecho con

| Herramienta | Para qué |
|---|---|
| [Three.js](https://threejs.org/) 0.186 | Cámara, escena y post-procesado sobre WebGL |
| GLSL (shaders propios) | Montañas, cuadrícula, bordes de neón, partículas y sol |
| [Vite](https://vite.dev/) 8 | Servidor de desarrollo y empaquetador (importa shaders como texto) |
| HTML + CSS | HUD, menú, Game Over y líneas de televisor antiguo |

## 🧭 Alcance

**Lo que sí hace:** partida sin final cada vez más difícil, teclado y pantalla táctil, récord guardado, menú, choque y reinicio.

**Lo que dejamos fuera a propósito:** sonido, multijugador y servidor, modelos 3D importados y texturas de imagen. El foco es generar los gráficos con código.

## 🔮 Ideas a futuro

- Sonido y música synthwave
- Pausa
- Simulación de paso fijo para equipos lentos
- Partículas calculadas en la GPU
- Que las luces afecten a los shaders propios de los obstáculos

## 🌐 Publicarlo en GitHub Pages

El repositorio incluye el flujo `.github/workflows/deploy.yml`. Solo activa **Settings → Pages → Source: GitHub Actions** y cada `push` a `main` publica el juego.

## 👥 Equipo — Grupo *Visual El Que Es*

- Brandon Losada Socha
- David Nicolás Urrego Botero
- Santiago Ballén Leguízamo
- Juan David Chacón Muñoz

## 📄 Licencia

Distribuido bajo licencia [MIT](LICENSE).

---

<div align="center">
<sub>🕹️ Hecho con código, neón y mucha matemática.</sub>
</div>
