// Pequeños motivos originales. El audio se desbloquea con un gesto del usuario.
(() => {
  let enEspera = false, ambiente = true, pulso, paso = 0;
  let enabled = false,
    volumen = 100,
    ctx,
    bus,
    last = 0;
  try {
    enabled = localStorage.getItem("fiesta-pocket-sound") === "1";
    ambiente = localStorage.getItem("fiesta-espera") !== "0";
    const valor = Number(localStorage.getItem("fiesta-volumen"));
    if (Number.isInteger(valor) && valor >= 5 && valor <= 100) volumen = valor;
  } catch {}
  const sonidos = {
    tap: [510],
    voto: [659, 988],
    duelo: [392, 784, 392],
    confesion: [494, 587, 440],
    foco: [523, 659, 784],
    identidad: [440, 659, 554, 740],
    escena: [330, 494, 660],
    tabu: [330, 349, 523],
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
    turno: [784, 988],
  };
  function preparar() {
    if (!enabled || document.hidden) return;
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        bus = ctx.createGain();
        bus.gain.value = volumen/100;
        bus.connect(ctx.destination);
      }
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      programarEspera();
    } catch {}
  }
  // Un único búfer de ruido para papel, percusión y explosiones.
  let ruido;
  const activos = new Set();
  const notasEspera = new Set();
  function pararEspera() {
    if (pulso !== undefined) clearTimeout(pulso);
    pulso = undefined;
    for (const fuente of notasEspera) { try { fuente.stop(); } catch {} }
    notasEspera.clear();
  }
  function silenciar() {
    pararEspera();
    for (const fuente of activos) { try { fuente.stop(); } catch {} }
    activos.clear();
  }
  function emitir(fuente, salida, t, duracion, volumen, ataque = .005) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(volumen,t+ataque);
    g.gain.exponentialRampToValueAtTime(.0001,t+duracion);
    salida.connect(g).connect(bus);
    fuente.onended = () => { activos.delete(fuente); notasEspera.delete(fuente); };
    activos.add(fuente);
    fuente.start(t);
    fuente.stop(t+duracion+.01);
  }
  function nota(t, desde, hasta, duracion, volumen=.07, forma="triangle") {
    const o=ctx.createOscillator();
    o.type=forma;
    o.frequency.setValueAtTime(desde,t);
    o.frequency.exponentialRampToValueAtTime(hasta,t+duracion*.7);
    emitir(o,o,t,duracion,volumen);
    return o;
  }
  function roce(t, hz, fin, duracion, volumen=.12) {
    if (!ruido) {
      ruido=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      const datos=ruido.getChannelData(0);
      let estado=1234567;
      for(let i=0;i<datos.length;i++) {
        estado=Math.imul(1664525,estado)+1013904223|0;
        datos[i]=estado/2147483648;
      }
    }
    const n=ctx.createBufferSource(), filtro=ctx.createBiquadFilter();
    n.buffer=ruido;
    filtro.type="bandpass";
    filtro.frequency.setValueAtTime(hz,t);
    filtro.frequency.exponentialRampToValueAtTime(fin,t+duracion*.8);
    n.connect(filtro);
    emitir(n,filtro,t,duracion,volumen,.012);
  }
  const efectos = {
    carta(t) { roce(t,900,5200,.16); nota(t+.09,290,90,.13,.11); },
    robo(t) { for(let i=0;i<3;i++) roce(t+i*.065,3700,800,.11); },
    ataque(t) { efectos.carta(t); nota(t+.1,420,75,.37,.11); nota(t+.19,630,140,.29); },
    bloqueo(t) { nota(t,165,150,.22,.045,"square"); nota(t+.11,130,110,.17); },
    giro(t) { nota(t,350,980,.15); nota(t+.12,980,350,.18); },
    explosion(t) { roce(t,1250,100,.8,.23); nota(t,195,42,.72,.18,"sine"); },
    alarma(t) { nota(t,360,710,.16); nota(t+.15,710,360,.17); },
    pase(t) { roce(t,500,2800,.22); nota(t,300,610,.15); },
    pasar(t) { roce(t,3100,420,.23); },
    lapiz(t) { [0,.09,.2].forEach(d=>roce(t+d,5200,1700,.09,.08)); },
    acierto(t) { nota(t,660,660,.2); nota(t+.075,990,990,.35); },
    anular(t) { roce(t,1200,220,.15); nota(t,240,115,.23); },
    secreto(t) { nota(t,392,370,.28); nota(t+.12,277,247,.4); },
    suspenso(t) { [0,.19,.34,.45].forEach(d=>nota(t+d,205,98,.14,.105)); },
    revelar(t) { efectos.suspenso(t); sonidos.resultado.forEach((n,i)=>nota(t+.55+i*.06,n,n,.34)); },
    clic(t) { roce(t,3300,1200,.045); nota(t,1260,710,.062); },
    moneda(t) {
      roce(t,1700,7600,.17,.055);
      nota(t,1650,2320,.23,.06);
      for (const d of [.43,.85,1.22,1.54,1.8,2.04,2.24,2.4,2.52,2.6]) {
        roce(t+d,5900,3400,.05,.035);
        nota(t+d,1330,1160,.07,.04);
      }
    },
    dado(t) {
      [0,.07,.15,.25,.38,.54,.74,.99,1.3].forEach((d,i)=>{
        roce(t+d,2800,850,.07);
        nota(t+d,i%2?540:410,180,.09,.09);
      });
      efectos.acierto(t+1.45);
    },
  };
  function play(nombre) {
    if (!enabled || !bus || document.hidden || ctx.state !== "running") return;
    const t = ctx.currentTime;
    if (nombre === "tap" && t - last < .09) return;
    last = t;
    try {
      if (Object.hasOwn(efectos,nombre)) return efectos[nombre](t);
      const corto = nombre==="tap" || nombre==="reloj";
      sonidos[nombre]?.forEach((hz,i)=>{
        const inicio=t+i*(corto ? .048:.078);
        const o=ctx.createOscillator();
        o.type=nombre==="defensa"?"triangle":"sine";
        o.frequency.setValueAtTime(hz*(corto?1.35:.96),inicio);
        o.frequency.exponentialRampToValueAtTime(hz,inicio+.025);
        emitir(o,o,inicio,corto ? .08:.22,corto ? .045:.07);
      });
    } catch { /* El audio es opcional incluso en navegadores con soporte parcial. */ }
  }
  // Frases cortas con silencios, independientes del tiempo restante de la partida.
  const frases = [[392,494,659,587], [330,392,494,440], [294,440,587,494], [330,494,440,392]];
  function frase() {
    if (!bus || ctx.state !== "running" || !enabled || !ambiente || document.hidden) return;
    const notas = frases[paso++ % frases.length];
    const t = ctx.currentTime;
    try {
      for (const [i, d] of [0,.32,.48,.96].entries()) {
        const hz = notas[i];
        notasEspera.add(nota(t+d,hz,hz,.37,.038,"sine"));
        notasEspera.add(nota(t+d,hz*2,hz*2,.11,.009));
      }
      notasEspera.add(nota(t+.64,190,98,.15,.035,"sine"));
    } catch { /* el audio es opcional */ }
  }
  function programarEspera() {
    if (pulso !== undefined || !enEspera || !enabled || !ambiente || !bus || document.hidden) return;
    pulso = setTimeout(function tocar() {
      frase();
      pulso = setTimeout(tocar, 5120);
    }, 2600);
  }
  function esperar(activo) {
    enEspera = !!activo;
    if (enEspera) programarEspera();
    else pararEspera();
  }
  function parar() { enEspera = false; silenciar(); }
  document.addEventListener("visibilitychange",()=>{ if(document.hidden) silenciar(); else programarEspera(); });
  window.addEventListener("pagehide",parar);
  window.fiestaSound = {
    enabled: () => enabled,
    play, parar, esperar,
    ambiente: () => ambiente,
    alternarAmbiente() {
      ambiente = !ambiente;
      try { localStorage.setItem("fiesta-espera", ambiente ? "1" : "0"); } catch {}
      if (!ambiente) pararEspera();
      else { preparar(); frase(); }
    },
    volumen: () => volumen,
    ajustar(valor) {
      if (!Number.isFinite(valor)) return;
      volumen = Math.max(5,Math.min(100,Math.round(valor)));
      if (enabled && bus) bus.gain.value = volumen/100;
      try { localStorage.setItem("fiesta-volumen", String(volumen)); } catch {}
    },
    toggle() {
      silenciar();
      enabled = !enabled;
      try {
        localStorage.setItem("fiesta-pocket-sound", enabled ? "1" : "0");
      } catch {}
      preparar();
      if (bus) bus.gain.value = enabled ? volumen/100 : 0;
      if (enabled) play("acierto");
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
        b.matches(".objetivo,.ab-voto,button.ab-carta,.consulta-evento.votando button") ||
        /confirmar voto/i.test(b.textContent)
      )
        play("voto");
      else if (b.matches(".carta-verdad,.carta-reto")) play("carta");
      else if (!b.matches(".sonido-control,.escuchar,.shot-lanzar,.fc-card,.mazofp,.mesa-acciones button,.rol-secreto")) play("tap");
    },
    true,
  );
})();
