// Pequeños motivos originales. El audio se desbloquea con un gesto del usuario.
(() => {
  let enabled = false,
    ctx,
    bus,
    last = 0;
  try {
    enabled = localStorage.getItem("fiesta-pocket-sound") === "1";
  } catch {}
  const sonidos = {
    tap: [510],
    voto: [659, 988],
    carta: [392, 587, 784],
    ronda: [440, 659],
    resultado: [523, 659, 784, 1047],
    final: [523, 784, 988, 1047, 1319],
    reloj: [880],
    defensa: [330, 330, 494, 659],
    fin: [659, 523],
    mision: [494, 740, 698],
    combo0: [420, 335, 217],
    combo1: [650, 980, 650, 980, 650, 980, 650, 980],
    combo2: [330, 440, 660, 880],
    combo3: [400, 300, 240, 160],
    combo4: [720, 720, 880, 880],
    combo5: [800, 220, 800, 220],
    combo6: [260, 140, 90],
    combo7: [523, 659, 784, 1047],
    combo8: [770, 580, 770],
    combo9: [523, 784, 659],
    combo10: [520, 520, 330],
    combo11: [392, 523, 660, 784, 1047],
    reaccion: [880, 1175],
    ruleta: [392, 494, 587, 784, 988, 1175],
    dado: [240, 300, 260, 440],
    turno: [784, 988],
  };
  function preparar() {
    if (!enabled) return;
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        bus = ctx.createGain();
        bus.connect(ctx.destination);
      }
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
    } catch {}
  }
  function play(nombre) {
    if (!enabled || !bus || document.hidden || !sonidos[nombre]) return;
    const t = ctx.currentTime;
    if (nombre === "tap" && t - last < 0.09) return;
    last = t;
    const corto = ["tap", "reloj", "dado"].includes(nombre);
    sonidos[nombre].forEach((hz, i) => {
      const inicio = t + i * (corto ? 0.048 : 0.078);
      const fin = inicio + (corto ? 0.08 : 0.22);
      const o = ctx.createOscillator(),
        g = ctx.createGain();
      o.type = nombre === "defensa" || nombre === "dado" ? "triangle" : "sine";
      o.frequency.setValueAtTime(hz * (corto ? 1.35 : 0.96), inicio);
      o.frequency.exponentialRampToValueAtTime(hz, inicio + 0.025);
      g.gain.setValueAtTime(0, inicio);
      g.gain.linearRampToValueAtTime(corto ? 0.045 : 0.075, inicio + 0.007);
      g.gain.exponentialRampToValueAtTime(0.0001, fin);
      o.connect(g).connect(bus);
      o.start(inicio);
      o.stop(fin + 0.01);
    });
  }
  window.fiestaSound = {
    enabled: () => enabled,
    play,
    toggle() {
      enabled = !enabled;
      try {
        localStorage.setItem("fiesta-pocket-sound", enabled ? "1" : "0");
      } catch {}
      preparar();
      if (bus) bus.gain.value = enabled ? 1 : 0;
      if (enabled) play("resultado");
    },
  };
  document.addEventListener("pointerdown", preparar, { passive: true });
  document.addEventListener(
    "click",
    (e) => {
      const b = e.composedPath().find((n) => n.tagName === "BUTTON");
      if (!b || b.disabled || b.getAttribute("aria-disabled") === "true")
        return;
      preparar();
      if (
        b.matches(".objetivo,.ab-voto") ||
        /confirmar voto/i.test(b.textContent)
      )
        play("voto");
      else if (b.matches(".fc-card,.carta-verdad,.carta-reto")) play("carta");
      else if (b.matches(".shot-lateral")) play("dado");
      else play("tap");
    },
    true,
  );
})();
