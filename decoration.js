// Decoración de fondo (Etapa 2): banderines de fiesta arriba y naipes, estrellas y confeti flotando.
// El movimiento se apaga solo si el dispositivo pide "reducir movimiento" (ver css/animations.css).
const COLORES = ["#FFC83D", "#FF6B6B", "#FF5DA2", "#3DDC97", "#4CC9F0", "#9D6BFF", "#FF9F1C"];
const FORMAS = [
  `<path d="M12 21 C2 13 4 4 12 9 C20 4 22 13 12 21Z"/>`,
  `<path d="M12 2 L21 12 L12 22 L3 12Z"/>`,
  `<path d="M12 2 C2 11 5 18 11 15 L10 22 H14 L13 15 C19 18 22 11 12 2Z"/>`,
  `<circle cx="12" cy="7" r="5"/><circle cx="7" cy="14" r="5"/><circle cx="17" cy="14" r="5"/><path d="M11 14 L10 22 H14 L13 14Z"/>`,
  `<path d="M12 2 L14.8 9 L22 9.5 L16.5 14.2 L18.3 21.5 L12 17.5 L5.7 21.5 L7.5 14.2 L2 9.5 L9.2 9Z"/>`,
  `<circle cx="12" cy="12" r="8"/>`,
  `<rect x="3" y="8" width="18" height="8" rx="2"/>`
];
const azar = a => a[Math.floor(Math.random() * a.length)];

function banderines() {
  const seg = 320;
  let s = "";
  for (let x = 0; x < 1920; x += seg) {
    s += `<path d="M${x} 6 Q${x + seg / 2} 40 ${x + seg} 6" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="2"/>`;
    for (let j = 0; j < 7; j++) {
      const t = (j + .5) / 7;
      const px = (1 - t) * (1 - t) * x + 2 * t * (1 - t) * (x + seg / 2) + t * t * (x + seg);
      const py = (1 - t) * (1 - t) * 6 + 2 * t * (1 - t) * 40 + t * t * 6;
      const ang = Math.atan2(2 * (1 - t) * 34 + 2 * t * (-34), seg) * 57.3;
      s += `<g transform="translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${ang.toFixed(1)})"><path class="ban" style="--b:${(1.6 + Math.random() * 1.6).toFixed(2)}s;animation-delay:${(-Math.random() * 3).toFixed(2)}s" d="M-14 0 L14 0 L0 32Z" fill="${COLORES[(j + x / seg) % COLORES.length | 0]}"/></g>`;
    }
  }
  return `<svg id="bandas" viewBox="0 0 1920 70" aria-hidden="true" focusable="false">${s}</svg>`;
}

export function iniciarDecoracion() {
  const capa = document.getElementById("deco");
  if (!capa) return;
  capa.insertAdjacentHTML("beforeend", banderines());
  const cantidad = window.innerWidth < 500 ? 16 : 26; // menos en celulares, para cuidar el rendimiento
  for (let i = 0; i < cantidad; i++) {
    const tam = 14 + Math.random() * 22, f = document.createElement("span");
    f.className = "forma";
    f.style.cssText = `left:${(Math.random() * 96).toFixed(1)}%;top:${(8 + Math.random() * 88).toFixed(1)}%;color:${azar(COLORES)};--d:${(5 + Math.random() * 6).toFixed(1)}s;animation-delay:${(-Math.random() * 8).toFixed(1)}s`;
    f.innerHTML = `<svg width="${tam.toFixed(0)}" height="${tam.toFixed(0)}" viewBox="0 0 24 24" fill="currentColor" style="--g:${(3 + Math.random() * 4).toFixed(1)}s;animation-delay:${(-Math.random() * 5).toFixed(1)}s" aria-hidden="true" focusable="false">${azar(FORMAS)}</svg>`;
    capa.append(f);
  }
}
