// Giriş ekranının üst yarısı. İlk açılışta kısa bir tanıtım oynar: film makarası yuvarlanıp gelir, deliklerinde
// yüzler belirir, çevresinde bir fincan kahve oluşur. Sonda hep aynı durağan resim kalır; giriş düğmesi baştan beri açıktır.
import { html, useEffect, useState } from '../lib.js';

const HOLES = [[0, -56], [53.3, -17.3], [32.9, 45.3], [-32.9, 45.3], [-53.3, -17.3]];
const eye = (x) => html`<circle class="eye" cx=${x} cy="-4" r="2.6" />`;
const FACES = [
  () => html`${eye(-6.5)}${eye(6.5)}<path d="M-7.5 4q7.5 8 15 0" />`,
  () => html`<circle cx="-6" cy="-4" r="4.6" /><circle cx="6" cy="-4" r="4.6" /><path d="M-1.4 -4h2.8M-5.5 6q5.5 5 11 0" />`,
  () => html`<path d="M-10 -3q3.5 -5 7 0M3 -3q3.5 -5 7 0" /><path class="mouth" d="M-7.5 3h15q-1.5 9 -7.5 9t-7.5 -9z" />`,
  () => html`${eye(-6.5)}<path d="M3 -4h7M-7 5q8 6 14 -1" />`,
  () => html`${eye(-6.5)}${eye(6.5)}<path class="mouth" d="M-7 3h14q-1.5 8 -7 8t-7 -8z" />`
];
const row = (from, step, n) => Array.from({ length: n }, (_, i) => from + i * step);

// Bütün ölçüler makaranın ortasına göredir. Şerit tuvalin dışına taşar, böylece her genişlikte sağ kenara ulaşır.
const Cup = () => html`<svg role="img" aria-label="Üstten bakılan bir kahve fincanı; içindeki kahve aynı zamanda bir film makarası" viewBox="0 0 344 308" overflow="visible">
  <clipPath id="film"><rect y="42" width="640" height="52" /></clipPath>
  <g transform="translate(172 154)">
    <circle class="saucer" r="150" fill="#FFD11A" />
    <g transform="rotate(-40)"><rect class="handle" x="80" y="-19" width="100" height="38" rx="19" fill="#fff" /></g>
    <circle class="mug" r="112" fill="#fff" /><circle class="crema" r="101" fill="#FFB300" />
    <g clip-path="url(#film)"><g class="strip"><rect y="42" width="760" height="52" fill="#0E3B30" />
      <g fill="#FFD11A">${row(2, 20, 38).map((x) => html`<rect x=${x} y="47" width="9" height="7" rx="2" /><rect x=${x} y="82" width="9" height="7" rx="2" />`)}</g>
      <g fill="#fff">${row(-2, 40, 20).map((x) => html`<rect x=${x} y="59" width="32" height="18" rx="3" />`)}</g></g></g>
    <g class="roll"><rect class="unlaid" x="-900" y="40" width="900" height="56" />
      <g class="turn"><circle r="94" fill="#0E3B30" /><g fill="#FFD11A"><circle r="9" />${HOLES.map(([x, y]) => html`<circle cx=${x} cy=${y} r="19" />`)}</g>
        ${HOLES.map(([x, y], i) => html`<g transform=${`translate(${x} ${y})`}><g class="smile" style=${`--i:${i}`}>${FACES[i]()}</g></g>`)}</g></g>
  </g>
</svg>`;

let played = false; // sayfa açıkken bir kez oynar; başka ekrandan geri gelince resim durağan durur
export function Hero() {
  const [fresh] = useState(() => !played);
  useEffect(() => { played = true; }, []);
  return html`<div class=${`hero ${fresh ? 'intro' : ''}`}>
    <p class="strong">Şimdilik Antalya</p>
    <div class="art"><${Cup} /></div>
    <div><h1 tabindex="-1">Film<span>presso</span></h1><p class="lead">Önce film, sonra kahve.</p>
      <ol class="how"><li>Filmini seç</li><li>Birlikte izle</li><li>Kahvede konuş</li></ol></div>
  </div>`;
}
