import { defineConfig } from 'vite';

// base relativa: funciona igual en la raíz de un dominio, en GitHub Pages
// (usuario.github.io/synthwave-runner/) o abriendo el build desde un servidor estático.
export default defineConfig({
  base: './',
  build: { target: 'es2022' },
});
