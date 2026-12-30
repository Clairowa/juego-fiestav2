// SVG locales del carrusel. Solo se construye la ilustración visible.
const art = (v, g, cl = "") =>
  '<svg class="' +
  cl +
  '" viewBox="0 0 ' +
  v +
  '" aria-hidden="true" fill="none" stroke="#121930" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.8">' +
  g +
  "</svg>";
const star = '<path d="M20 1q2 16 19 19-17 2-19 19Q17 22 1 20 18 17 20 1Z"/>';
const impostor = () => `
 <g fill="#fff3d6" stroke-width="3.2">
 <g transform="rotate(10 99 106)">
 <path d="M53 204Q26 185 27 145L9 67q-2-11 10-8l51 14q31-10 72 1l42-27q11-6 11 7l-6 76q17 68-40 87Z" fill="#38304c" stroke-width="4"/>
 <path d="M35 102 25 74l35 9ZM150 83l32-20-8 34Z" fill="#ff8e95"/>
 <path fill="#ffc25a" stroke="none" d="M81 91q21-13 39-2l3 18-42 3Z"/>
 <path d="M18 123q48-41 166-27l12 55q-127 41-172 11Z" fill="#171a31"/>
 <path d="M24 135q1-17 27-19l68-6q33-1 37 19 3 29-25 31H47q-22 0-23-25Z" fill="#ffb847"/>
 <path stroke-width="4.6" d="m43 121 24 7m38-6 20-7"/>
 <g fill="#1c162c"><ellipse cx="53" cy="139" rx="5" ry="9"/><ellipse cx="111" cy="136" rx="5" ry="9"/><path d="m76 144 6 5 6-6Z"/></g>
 <path d="M20 165q75 5 172-15l-13 52q-68 35-147-12Z" fill="#65548b" stroke-width="4"/>
 <path d="M32 176q49 11 103-2m-77 16q42 8 84-7" stroke="#332c54" stroke-width="4"/>
 </g>
 <g class="sombrero" transform="translate(10 31) rotate(-12 95 30)" stroke-width="3.7">
 <path d="M54 32 65-4q2-10 13-7l24 9 33-9q11-2 14 7l11 39Z" fill="#665480"/>
 <path d="m55 25 104-1 2 15H51Z" fill="#ffbf3c"/>
 <path d="M21 43q9-13 80-11 77-1 91 10 3 13-87 11-92 3-84-10Z" fill="#493964"/>
 </g>
 <g transform="translate(15 151) rotate(-17)" stroke-width="3.2">
 <rect width="44" height="61" rx="6" fill="#fff3d6"/>
 <text x="22" y="47" font-family="PartyTitle" font-size="42" fill="#f84983" text-anchor="middle">?</text>
 </g>
 <path d="M3 201q-1-17 14-19l23-3c23-3 29 20 16 29H5Z" fill="#ffb847"/>
 <path d="m19 196 2 12m12-15 4 15" stroke-width="3"/>
 </g>
 <g transform="translate(19 9) scale(.58)" fill="#ffdb38" stroke-width="4.6">${star}</g>
 <g transform="translate(160 0) scale(.52)" fill="white" stroke-width="4.6">${star}</g>
`;
// Personajes del carrusel. Todas las medidas pertenecen al mismo lienzo que El impostor.

const tinta = "#141a32",
  oro = "#ffaa27",
  claro = "#ffbb4d",
  crema = "#fff1d5",
  rosa = "#ff899a",
  uva = "#9b7af7",
  rojo = "#ff514f",
  sol = "#ffcf36",
  aqua = "#27cec3",
  azul = "#3981ec";
const path = (d, c = "none", w = 4) => '<path d="' + d + '" fill="' + c + '" stroke-width="' + w + '"/>';
const g = (tr, s, cl = "") => '<g transform="' + tr + '" class="' + cl + '">' + s + "</g>";
const at = (x, y, angle, scale, s, cl = "") =>
  g("translate(" + x + " " + y + ") rotate(" + angle + ") scale(" + scale + ")", s, cl);
const oval = (x, y, rx, ry, c = tinta, w = 0) =>
  '<ellipse cx="' +
  x +
  '" cy="' +
  y +
  '" rx="' +
  rx +
  '" ry="' +
  ry +
  '" fill="' +
  c +
  '" stroke-width="' +
  w +
  '"/>';
const box = (x, y, w, h, r, c, n = 3.7) =>
  '<rect x="' +
  x +
  '" y="' +
  y +
  '" width="' +
  w +
  '" height="' +
  h +
  '" rx="' +
  r +
  '" fill="' +
  c +
  '" stroke-width="' +
  n +
  '"/>';
const mark = (x, y, s, t, col, w = 0) =>
  '<text x="' +
  x +
  '" y="' +
  y +
  '" text-anchor="middle" font-family="PartyTitle" font-size="' +
  s +
  '" stroke-width="' +
  w +
  '" paint-order="stroke fill" fill="' +
  col +
  '">' +
  t +
  "</text>";
const flash = (x, y, n = 1, c = crema) =>
  at(x, y, 0, n, path("M0-12Q1-2 12 0Q2 1 0 12Q-1 2-12 0Q-2-1 0-12Z", c, 3), "twinkle");
const heart = (x, y, n = 1, c = rojo) =>
  at(x, y, -7, n, path("M0 15C-8 9-22 1-15-9Q-9-16 0-7Q9-16 15-9C22 1 8 9 0 15Z", c, 3.6));
const lines = (x, y, angle = 0, n = 1) =>
  at(x, y, angle, n, path("M-10 0-21-4M-5-7l-7-11M3-9l1-8", "none", 4.4), "twinkle");
const paw = (x, y, angle = 0, n = 1, c = claro) =>
  at(
    x,
    y,
    angle,
    n,
    path("M-25 15Q-32 5-27-5Q-24-13-15-13Q-7-20 3-16Q13-19 21-11Q31-6 27 7L25 15Z", c, 4.2) +
      path("M-10 5v9M6 5v9", "none", 3.1),
  );
const tee = (c = uva, details = "") => path("M36 228Q38 172 76 148L139 150Q179 165 183 228Z", c, 4.5) + details;
const neck = (c) => path("M51 163Q106 183 163 159L166 174Q107 202 47 177Z", c, 4);
const earbase =
  path(
    "M27 94Q13 63 17 27Q17 19 25 22Q53 29 72 51Q103 44 135 51Q158 28 184 21Q191 19 191 26Q195 59 182 93Q201 151 155 168C131 178 76 179 50 168Q10 151 27 94Z",
    oro,
    4.6,
  ) +
  path("M35 75Q29 61 29 39Q46 45 59 58Q46 64 35 75ZM150 58Q164 45 179 39Q180 57 173 75Q164 64 150 58Z", rosa, 3) +
  path("M78 53Q83 51 91 51L89 69ZM98 50H111L105 73ZM118 51Q124 51 131 53L119 68Z", "#e37719", 0) +
  path(
    "M25 108 43 114 25 119ZM26 126 42 128 29 134ZM183 107 165 114 184 118ZM183 125 167 128 180 133Z",
    "#d97114",
    0,
  ) +
  path("M35 143Q45 124 83 132Q103 141 122 132Q161 124 174 143Q165 173 105 173Q47 173 35 143Z", crema, 0);
const nose = path("M94 124Q94 121 98 121H107Q111 121 110 124L104 129Q102 131 100 129Z", tinta, 0);
const blush = oval(51, 125, 10, 4.5, "#ff8564") + oval(153, 125, 10, 4.5, "#ff8564");
const grin = path("M86 137Q101 144 118 136Q115 155 102 155Q91 155 86 137Z", rosa, 3.8);
const smirk = path("M88 137Q94 144 102 136Q109 143 118 135", "none", 4);
const dot = (x, y, h = 10) => oval(x, y, 6.8, h);
const joy = (x, y) => at(x, y, 0, 1, path("M-12 3Q0-14 12 3", "none", 5.4));
const wide = (x, y, dx = 0, dy = 0) => oval(x, y, 18, 20, "#fffdf1", 3.8) + dot(x + dx, y + dy, 9);
const brow = path("M55 88Q63 85 75 93M125 89Q137 83 146 85", "none", 4.4);
const head = (x, y, a, n, details, pre = "", addition = "", cl = "") =>
  at(x, y, a, n, g("translate(-104 -105)", pre + earbase + details + addition), cl);
const panel = (contents) => art("210 208", '<g stroke-width="4">' + contents + "</g>", "maskcat artista");
const cards = (x, y, a, c, inside) => at(x, y, a, 1, box(-28, -38, 56, 76, 7, c, 4) + inside);
const asterisk = path("M0-18 5-6 18-5 9 4 12 17 0 10-12 17-9 4-18-5-5-6Z", sol, 3.5);
const tear = (x, y, a, n = 1) =>
  at(
    x,
    y,
    a,
    n,
    path("M0-15C-22 10-4 17 3 14Q17 10 0-15Z", "#67deff", 3.7) + path("M-4 4q-1 4 2 5", "#fff", 2),
    "drop",
  );
const boltShape = path("M-1-20 13-20 3-4 16-4-7 21-2 4-14 4Z", sol, 3.6);
const fan = () =>
  cards(
    42,
    152,
    -26,
    "#5cdafb",
    mark(-15, -12, 20, "3", tinta) + path("M-14-2q-3 21 17 14Q1 26-9 23Q-23 20-14-2Z", tinta, 1),
  ) +
  cards(78, 150, -3, "#ff6fa3", boltShape) +
  cards(
    108,
    161,
    19,
    sol,
    path("M-12-6Q-7-17 6-13L6-20 16-8 3 0 4-6Q-4-8-8 0ZM13 6Q9 17-5 14L-5 21-16 9-2 0-3 6Q6 8 8 1Z", tinta, 1),
  );
// Siempre tiene una carta bajo la manga.
function crupier() {
  const glass =
    path(
      "M33 89Q64 85 98 90L106 90Q144 85 175 88L172 100 167 101Q159 137 120 121Q112 116 107 99H98Q90 133 55 122Q43 119 41 102L34 100Z",
      tinta,
      3.8,
    ) +
    '<path d="M53 111 70 94M66 113 85 94M124 110 141 93M136 113 156 93" stroke="#767eb3" stroke-width="5"/>' +
    flash(157, 96, 0.84, "#fff");
  return (
    flash(15, 37, 0.88, sol) +
    tee("#3b304f", path("M118 176 136 219 157 173Z", crema)) +
    head(117, 90, 7, 0.93, glass + nose + path("M96 137Q114 145 127 130", "none", 4.2)) +
    g("translate(-12 7)", fan(), "cards-in") +
    paw(53, 195, -7, 1.09) +
    paw(157, 195, 10, 0.83)
  );
}
// Cuenta atrás sorpresa.
function bomba() {
  const shell =
    path("M42 150 33 133 57 122 66 139Z", "#81759b") +
    oval(66, 182, 47, 46, "#302c49", 4.8) +
    '<path d="M33 171Q36 157 51 151" stroke="#998ab8" stroke-width="6"/>' +
    mark(66, 198, 53, "?", sol);
  const fire =
    path("M44 126Q43 114 30 113T15 89", "none", 6) +
    '<path d="M44 126Q43 114 30 113T15 89" stroke="#fff0bd" stroke-width="2.2"/>' +
    at(
      17,
      86,
      0,
      0.95,
      path("M-4-8-1-22 6-10 20-16 13-3 24 4 10 7 11 21 0 12-13 21-10 7-21 0-9-3-14-15Z", rojo, 3.6) +
        oval(1, 0, 7, 7, sol),
      "fuse",
    );
  const panic =
    wide(69, 105, -6, 5) +
    wide(132, 105, -6, 5) +
    path("M50 76Q65 80 74 69M125 69Q134 76 147 74", "none", 4.7) +
    nose +
    path("M88 148Q86 132 102 133T117 148L110 146 104 149 97 146Z", rosa, 3.6);
  return (
    tee(aqua) +
    head(126, 94, 10, 0.91, panic, "", "", "nervous") +
    tear(191, 99, -12, 0.82) +
    tear(53, 43, -36, 0.85) +
    lines(31, 53, 2, 0.8) +
    fire +
    shell +
    paw(26, 196, 44, 0.82) +
    paw(122, 187, -49, 0.94)
  );
}
function artista() {
  const beret =
    path("M90 38Q85 22 95 15Q101 10 106 16L105 30Z", "#d83045", 3.6) +
    path("M35 59C15 55 17 38 35 30Q82 9 145 32Q173 44 151 62Z", "#ff5252", 4.3) +
    path("M41 62Q76 45 147 61L144 74Q84 60 45 73Z", "#b7394c") +
    '<path d="M42 40 Q52 34 67 33" stroke="#ffb092" stroke-width="5"/>';
  const pencil = at(
    39,
    126,
    18,
    0.94,
    box(-16, -64, 32, 116, 5, sol) +
      path("M-16-45V-60Q-16-66-10-66H10Q16-66 16-60V-45Z", "#ff87af", 3.7) +
      box(-17, -44, 34, 12, 1, "#bceffb", 3.5) +
      path("M-16 48 0 83 16 48Z", crema, 4) +
      path("M-5 70 0 82 5 70Z", tinta, 3) +
      path("M-6-30V46", "none", 3.2),
    "pitch",
  );
  const face =
    blush +
    dot(66, 109) +
    path("M125 111 144 103M125 111 143 113M52 88Q61 83 73 88", "none", 5) +
    nose +
    path("M105 137Q115 145 126 138Q125 158 113 155Q104 153 105 137Z", "#ff678c", 3.2) +
    smirk +
    oval(155, 126, 7, 6, azul) +
    oval(165, 118, 3.5, 4, azul) +
    oval(146, 131, 3, 3, azul);
  return (
    tee("#344166", path("M54 189H162L166 202H49Z", crema, 2.6)) +
    neck(rojo) +
    head(118, 92, 8, 0.94, face, "", beret) +
    path("M23 162 59 151 88 192 56 213Z", "#344166") +
    pencil +
    paw(43, 160, 19, 0.86) +
    flash(19, 51, 0.84) +
    flash(178, 16, 0.55, sol) +
    at(
      174,
      195,
      -23,
      1,
      path("M-33 0C-26-28 22-31 34-8C53 24 26 37 13 24C7 13-2 18-12 18Q-38 21-33 0Z", "#e6a673") +
        oval(-16, -1, 7, 6, rojo, 2.8) +
        oval(2, -11, 6, 6, sol, 2.8) +
        oval(21, -6, 6, 6, azul, 2.8),
    )
  );
}
function angel() {
  const hand = at(
    46,
    144,
    -22,
    1,
    path(
      "M-17 75V33Q-32 26-32 8Q-32-4-24-4C-32-22-16-30-8-19Q-5-39 9-31Q13-30 13-21Q32-31 29-9Q40 6 27 24L21 33V75Z",
      claro,
      4.6,
    ) +
      path("M-14 12Q-9-7 4 0Q18 6 14 16Q10 21 4 19Q0 17-6 20Q-17 22-14 12Z", rosa, 2.4) +
      oval(-17, -6, 4.5, 6, rosa) +
      oval(-2, -15, 4.6, 6, rosa) +
      oval(15, -10, 4, 6, rosa) +
      box(-22, 31, 48, 15, 6, "#67d7fc"),
    "swear",
  );
  const halo = at(108, 18, -8, 1, oval(0, 0, 57, 13, "#fffcd8", 3.8) + oval(0, 0, 39, 6, sol, 2.6), "halo");
  return (
    tee("#64c5ff") +
    neck("#f9f9eb") +
    head(122, 108, 6, 0.91, blush + brow + dot(72, 109) + dot(132, 109) + nose + smirk) +
    halo +
    flash(18, 58, 1, "white") +
    flash(182, 26, 0.68, crema) +
    hand +
    lines(20, 96, 13, 0.83)
  );
}
function diablo() {
  const horns =
    path("M52 68Q98 31 156 70", "none", 8) +
    path("M50 72Q26 50 54 15Q58 39 80 51ZM130 52Q153 34 154 16Q180 49 157 75Z", "#ff465c", 4);
  const fangs =
    path("M81 134Q103 146 126 133Q119 156 102 155Q88 153 81 134Z", "#492037", 3.5) +
    path("M88 137 97 139 91 147ZM110 139 120 136 116 146Z", crema, 2);
  const tail = path("M48 178Q9 149 28 80L14 85 36 48 47 88 38 82Q28 149 71 144Z", "#ff4259");
  return (
    tee("#7d4dae") +
    tail +
    head(
      112,
      87,
      8,
      0.9,
      blush + dot(70, 108) + path("M50 85 80 96M127 106Q136 98 148 104M124 91 150 79", "none", 5) + nose + fangs,
      "",
      horns,
    ) +
    g(
      "translate(-8 9)",
      cards(51, 158, -13, crema, mark(0, 12, 50, "V", "#26d99f", 5)) +
        cards(106, 165, 14, crema, mark(1, 12, 50, "R", "#ff586e", 5)),
      "cards-in",
    ) +
    paw(67, 200, -3, 0.93) +
    flash(159, 16, 0.59, sol)
  );
}
// Guardia del silencio, siempre a punto de decir la palabra.
function silencio() {
  const lentes =
    path("M85 105Q102 97 116 104M25 103 36 103M165 103 184 106", "none", 5) +
    oval(65, 106, 28, 27, "#fff9df", 5) +
    oval(139, 106, 28, 27, "#fff9df", 5) +
    dot(72, 103) +
    dot(145, 103) +
    path("M47 72Q57 64 70 69M125 71Q136 74 145 66", "none", 4.6);
  const aviso = at(
    37,
    133,
    -14,
    1,
    path("M-12-31 12-31 31-12 31 12 12 31-12 31-31 12-31-12Z", "#ff4359") + box(-21, -6, 42, 12, 4, "#fff9e9", 0),
    "pitch",
  );
  const cinta = at(
    103,
    146,
    -6,
    1,
    box(-37, -14, 74, 28, 3, "#292944", 3.2) +
      '<path d="M-24-6-14 6M-14-6-24 6M-5-6 5 6M5-6-5 6M14-6 24 6M24-6 14 6" stroke-width="4" stroke="#ffde55"/>',
    "zip",
  );
  return (
    tee("#5367d8", path("M51 182 81 214 106 187 136 213 162 178Z", crema)) +
    head(124, 95, 7, 0.93, lentes + nose + cinta) +
    lines(27, 72, 6, 0.92) +
    tear(175, 23, 24, 0.6) +
    box(32, 148, 12, 68, 3, crema) +
    aviso +
    paw(35, 179, -12, 0.85)
  );
}
function mimo() {
  // El gato ensaya cara de tragedia, la máscara se ríe.
  const rayas = path("M52 183H160L172 197H44ZM41 210H177L179 219H39Z", tinta, 0);
  const orejas = path(
    "M35 107C36 61 79 65 100 84C129 55 174 66 174 109Q171 165 107 168Q37 169 35 107Z",
    "#fffcf2",
    2,
  );
  const triste =
    path("M59 92Q73 94 84 82M124 83Q130 92 143 92", "none", 5) +
    dot(73, 106) +
    dot(133, 106) +
    oval(102, 123, 10, 9, rojo, 3.3) +
    path("M88 150Q100 134 116 150", "none", 4.8) +
    at(151, 128, -10, 0.6, path("M0-14Q-18 10 0 11Q17 10 0-14Z", "#5ebaf6", 3));
  const lazo =
    path("M53 169Q110 178 164 169L158 190 103 184 67 194Z", rojo) +
    path("M96 185Q80 195 94 219Q111 205 110 186L139 213Q146 195 116 182Z", rojo);
  const mascara = at(
    51,
    131,
    -16,
    1,
    path("M-40-41Q-2-28 40-41L40-1Q40 35 0 48Q-40 36-40-1Z", sol, 4.5) +
      joy(-19, -11) +
      joy(18, -11) +
      path("M-21 6Q1 11 22 6Q-1 45-21 6Z", rojo, 4),
    "laugh",
  );
  return (
    tee("#fff7ee", rayas) +
    head(126, 94, 7, 0.917, orejas + triste) +
    lazo +
    lines(39, 59, 0, 0.9) +
    path("M54 164 68 162 82 212 69 214Z", "#ef9260") +
    mascara +
    paw(70, 196, -9, 0.9, "#fff8e5") +
    flash(150, 18, 0.9)
  );
}
function adivino() {
  const gorro = at(
    104,
    54,
    9,
    1,
    path("M-62 6Q-59-34 6-44Q21-46 19-33L59 4Z", "#6349b0") +
      path("M-65 13Q-5-8 58 10L57-5Q-20-23-62-2Z", "#ff697c") +
      path("M-77 17C-79 0 10-13 74 8Q90 16 78 23Q-8 7-67 25Q-79 25-77 17Z", "#9271ef") +
      at(-9, -23, -5, 0.66, asterisk) +
      flash(16, -19, 0.48),
  );
  const mirada = joy(68, 107) + joy(137, 107) + blush + nose + grin;
  const bola =
    oval(63, 157, 43, 43, "#97e6ff", 4.5) +
    path("M27 170Q36 191 58 193Q83 196 98 172Q69 183 61 175Q45 168 27 170Z", "#70acfb", 0) +
    '<path d="M34 149Q36 134 51 129" stroke="white" stroke-width="6"/>' +
    g("", heart(64, 154, 1.14, "#ff6091"), "beat") +
    flash(89, 117, 0.58, crema) +
    box(25, 193, 76, 19, 7, "#654cb3", 4.2) +
    at(64, 202, 0, 0.52, asterisk);
  return (
    tee("#62439f", at(156, 191, 10, 0.64, asterisk)) +
    head(125, 95, 8, 0.93, mirada, "", g("translate(-6 0)", gorro)) +
    flash(29, 62, 1.08, sol) +
    flash(20, 106, 0.56) +
    bola +
    paw(22, 186, 54, 0.72) +
    paw(109, 185, -58, 0.77)
  );
}
function rey() {
  const corona = at(
    96,
    46,
    -8,
    1,
    path("M-48 9-55-32-26-15-9-41 14-16 42-37 39 7Z", sol, 4.3) +
      box(-48, -1, 87, 15, 4, "#f5a22e", 3.6) +
      path("M-14-15-4-26 6-15-4-5Z", "#ff5768", 3.2) +
      oval(-31, -8, 4, 4, "#54e5d1", 2.6) +
      oval(22, -10, 4, 4, "#54e5d1", 2.6),
    "crown",
  );
  const hit = at(
    61,
    169,
    -8,
    0.89,
    path(
      "M36-22 14-47Q1-59-7-48Q-13-40-4-28H-45Q-66-26-64-12Q-63 0-46 0L-33-1Q-37 9-30 16Q-31 31-16 34Q4 39 32 26Z",
      claro,
      4.7,
    ) +
      path("M-33 0H-20M-30 16H-17", "none", 3.5) +
      box(30, -24, 20, 54, 6, sol, 4.3),
    "choose",
  );
  return (
    tee("#6454c4") +
    neck(crema) +
    head(127, 94, 8, 0.915, blush + joy(64, 109) + joy(135, 109) + nose + grin, "", corona) +
    flash(35, 39, 0.98, sol) +
    flash(28, 86, 0.58) +
    hit +
    lines(16, 129, 10, 0.72)
  );
}
function duelo() {
  const signo = (x, y, r, letter, c) =>
    at(
      x,
      y,
      r,
      0.91,
      box(-6, 23, 12, 58, 4, "#ffdb99") + box(-31, -32, 62, 63, 9, c, 4.7) + mark(0, 20, 53, letter, crema, 4.6),
      "vote",
    );
  const band = path("M31 73Q104 43 177 73L182 90Q109 62 26 91Z", "#fff3e1", 3.4) + oval(104, 67, 8, 8, "#ff5369", 0);
  return (
    tee("#664d99") +
    head(
      100,
      90,
      -3,
      0.87,
      band + wide(71, 109, -8, 1) + wide(133, 109, 8, 1) + nose + oval(102, 143, 8, 10, "#57324c", 3.5),
    ) +
    lines(96, 30, 45, 0.85) +
    signo(34, 136, -11, "A", "#20d1c4") +
    signo(166, 136, 11, "B", "#ff588b") +
    paw(44, 190, -15, 0.85) +
    paw(156, 190, 15, 0.85)
  );
}
function quien() {
  const carta = at(
    102,
    50,
    -9,
    1,
    box(-35, -39, 70, 76, 6, "#fff9e7", 4.5) +
      path("M16 37 34 20H16Z", "#ffa390", 3) +
      mark(0, 22, 64, "?", "#ff5781", 5),
    "question",
  );
  const pensar = wide(68, 111, 4, -8) + wide(139, 111, -5, -8) + nose + path("M91 142Q99 138 110 142", "none", 4);
  return (
    tee("#5573da") +
    neck("#398ddd") +
    head(115, 99, 8, 0.93, pensar + path("M30 66 178 65 182 80H23Z", "#6f64c8", 3.7), "", carta) +
    at(27, 78, -18, 1, mark(0, 0, 64, "?", crema, 6), "question") +
    at(165, 27, 17, 1, mark(0, 0, 33, "?", "#ff5a79", 4)) +
    path("M71 223Q54 191 90 169L118 183Q98 206 111 223Z", oro, 4.1) +
    paw(97, 170, 13, 0.85)
  );
}
// Expediente, moneda y mesa verde. Las tres mascotas usan el mismo retrato base.
function detenido() {
  return tee(azul) + head(104,85,-5,.91,brow+wide(68,110,6)+wide(138,110,5)+nose+oval(103,142,7,9))+
    tear(169,88,14) + lines(24,47,-20,.8)+
    at(104,171,-4,1,box(-76,-29,152,61,8,tinta)+mark(0,-6,17,"SE BUSCA",crema)+
      mark(0,20,26,"N.º 001",sol)) + paw(32,169,23,.89) + paw(176,162,-24,.9);
}
function moneda() {
  return tee(uva)+head(88,104,-11,.9,wide(65,106,6,-6)+wide(136,106,6,-6)+nose+smirk)+
    at(167,42,20,1,oval(0,5,33,33,oro,4)+oval(0,0,33,33,sol,4)+oval(0,0,25,25,sol,2)+
      mark(0,15,43,"?",tinta),"twinkle")+flash(122,19)+flash(193,91)+paw(158,150,23,1.13)+paw(43,188,0);
}
function banca() {
  return tee(tinta)+head(102,87,4,.91,joy(65,108)+joy(139,108)+nose+smirk)+
    at(104,35,4,1,box(-44,-31,88,42,6,tinta)+box(-46,-9,92,13,3,rojo)+box(-63,3,126,9,4,tinta))+
    path("M81 143L107 154L132 143V173L107 162L81 173Z",rojo)+oval(106,158,8,8,sol,3)+
    box(4,180,202,35,12,aqua)+paw(47,170,-5)+
    at(152,163,-17,1,box(-23,-23,46,46,8,crema)+dot(0,0,6)+oval(-12,-12,4,4)+oval(12,12,4,4))+
    flash(31,30,1,sol)+flash(189,54,.8,sol);
}
const reparto = new Map([
  ["el-sospechoso", detenido],
  ["paranoia", moneda],
  ["fiesta-casino", banca],
  ["quien-es-mas-probable", rey],
  ["yo-nunca-nunca", angel],
  ["verdad-o-reto", diablo],
  ["a-o-b", duelo],
  ["fiesta-cards", crupier],
  ["el-impostor", impostor],
  ["bomba-de-palabras", bomba],
  ["cuanto-me-conoces", adivino],
  ["palabra-prohibida", silencio],
  ["charadas", mimo],
  ["dibuja-y-adivina", artista],
  ["quien-soy", quien],
]);
export function gatito(id) {
  const dibujar = reparto.get(id);
  if (!dibujar) return null;
  return id === "el-impostor" ? art("210 208", dibujar(), "maskcat") : panel(dibujar());
}
