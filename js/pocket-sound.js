/* Efectos originales sintetizados; opt-in, sin descargas ni interferencia con la partida. */
(() => {
 let enabled=false, ctx;
 try{enabled=localStorage.getItem('fiesta-pocket-sound')==='1'}catch{}
 window.fiestaSound={enabled:()=>enabled,toggle(){enabled=!enabled;try{localStorage.setItem('fiesta-pocket-sound',enabled?'1':'0')}catch{}}};
 document.addEventListener('click',e=>{
  if(!enabled||!e.target.closest?.('button:not(:disabled):not([aria-disabled="true"])'))return;
  try{const AC=window.AudioContext||window.webkitAudioContext;ctx ||= new AC();ctx.resume().catch(()=>{});const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;o.type='triangle';o.frequency.setValueAtTime(610,t);o.frequency.exponentialRampToValueAtTime(320,t+.09);g.gain.setValueAtTime(.035,t);g.gain.exponentialRampToValueAtTime(.001,t+.12);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.13)}catch{}
 },{passive:true});
})();
