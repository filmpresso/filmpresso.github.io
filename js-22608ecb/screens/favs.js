// Favoriler: profildeki görünüm, düzenleme ve arayarak seçme ekranları
import { html, useEffect, useState } from '../lib.js';
import { back, go } from '../nav.js';
import { api, DEMO, get } from '../store.js';
import { FAVS, favText, favValue, filled } from '../favs.js';
import { CATALOG, FilmCard, filmInfo, search } from '../films.js';
import { findPeople, listFilms, live, suggestPeople } from '../tmdb.js';
import { titleKey } from '../rules.js';
import { Credit } from '../shelf.js';
import { attempt, Choice, Icon, Problem, SearchBox, Top } from '../ui.js';

// value boşsa başlık profilden kalkar.
const save = (id, value) => {
  const { [id]: _, ...rest } = get().me.favs || {};
  return attempt(() => api.updateMe({ favs: value ? { ...rest, [id]: value } : rest }));
};

export function Favs({ who, mine }) {
  const list = filled(who.favs);
  if (!list.length) return mine ? html`<button class="item" onClick=${() => go('favs')}><${Icon} name="heart" /><span class="grow"><b>Favorilerini ekle</b><br /><span class="mute small">Favori yönetmenin, celebrity crush’ın, hiç sevmediğin klasik</span></span><${Icon} name="next" /></button>` : null;
  const cards = list.filter((f) => f.pick), lines = list.filter((f) => f.options);
  return html`<section class="stack tight"><div class="row between"><h2>${mine ? 'Favorilerim' : 'Favorileri'}</h2>${mine && html`<button class="link" onClick=${() => go('favs')}>Düzenle</button>`}</div>
    ${cards.length > 0 && html`<ul class="reel">${cards.map((f) => html`<li key=${f.id} class="pick"><${FilmCard} under film=${filmInfo(who.favs[f.id])}>${f.short || f.label}<//></li>`)}</ul>`}
    ${lines.length > 0 && html`<dl class="card lines">${lines.map((f) => html`<div key=${f.id}><dt>${f.label}</dt><dd>${favText(f, who.favs[f.id])}</dd></div>`)}</dl>`}
  </section>`;
}

export function EditFavs() {
  const favs = get().me.favs || {};
  return html`<div class="screen">
      <${Top} />
      <div class="stack tight"><h1 tabindex="-1">Favorilerin</h1><p>Hepsi isteğe bağlı. Profilinde yalnızca doldurdukların görünür.</p></div>
      <ul class="stack tight">${FAVS.filter((f) => f.pick).map((f) => {
        const v = favs[f.id];
        return html`<li key=${f.id}><button class="item" onClick=${() => go('fav', { id: f.id })}>
          <span class="thumb" aria-hidden="true">${v ? html`<${FilmCard} film=${{ ...filmInfo(v), title: '' }}><//>` : html`<${Icon} name="plus" weight="2.6" />`}</span>
          <span class="grow"><span class="mute small">${f.label}</span><br /><b>${v ? v.title : 'Seç'}</b></span><${Icon} name="next" /></button></li>`;
      })}</ul>
      ${FAVS.filter((f) => f.options).map((f) => html`<section class="stack tight" key=${f.id}><h2>${f.label}</h2>
        <${Choice} label=${f.label} className="tags" value=${favs[f.id]} onPick=${(v) => save(f.id, v === favs[f.id] ? null : v)} options=${Object.entries(f.options).map(([value, label]) => ({ value, label, className: 'pill' }))} /></section>`)}
    </div>
    <div class="dock"><button class="btn dark" onClick=${back}>Tamam</button></div>`;
}

// Yazmadan önce ne görünsün: film için izlediklerin, kişi için önerilenler
const LONG = 2; // kişi ararken en az harf
function useResults(fav, text) {
  const q = titleKey(text);
  const ready = fav.pick === 'film' || q.length >= LONG;
  const own = get().me.films;
  const [r, setR] = useState({ at: null, list: [], problem: '' });
  useEffect(() => {
    let on = true;
    const load = async () => {
      if (fav.pick === 'film') return !q && own.length ? own.map(filmInfo).reverse() : live ? (await listFilms({ text: q && text.trim(), shelf: 'all' })).films : q ? search(text) : CATALOG.slice(0, 24);
      if (!live) return [];
      return ready ? findPeople(text.trim(), fav.adults) : fav.first ? suggestPeople(fav.first) : [];
    };
    const t = setTimeout(() => load().then((list) => { if (on) setR({ at: q, list, problem: '' }); }, (e) => { if (on) setR({ at: q, list: fav.pick === 'film' ? (q ? search(text) : CATALOG.slice(0, 24)) : [], problem: e.message }); }), q ? 350 : 0);
    return () => { on = false; clearTimeout(t); };
  }, [q]);
  return { ...r, ready, waiting: r.at !== q };
}

export function PickFav({ id }) {
  const fav = FAVS.find((f) => f.id === id && f.pick);
  if (!fav) return html`<div class="screen"><${Top} /><h1 tabindex="-1">Bulunamadı</h1></div>`;
  return html`<${Picker} fav=${fav} />`;
}
function Picker({ fav }) {
  const now = get().me.favs?.[fav.id];
  const [text, setText] = useState('');
  const { list, waiting, problem, ready } = useResults(fav, text);
  const choose = (x) => { save(fav.id, favValue(x)); back(); };
  const person = fav.pick === 'kisi';
  const typed = text.trim();
  // Listede olmayan film elle eklenir. Kişi yalnızca deneme sürümünde elle yazılır, orada arama yoktur.
  const free = titleKey(text).length > 1 && !waiting && !(person && !DEMO) && !list.some((x) => titleKey(x.title) === titleKey(text));
  return html`<div class="screen">
    <${Top}>${now && html`<button class="link red" onClick=${() => { save(fav.id, null); back(); }}>Kaldır</button>`}<//>
    <div class="stack tight"><h1 tabindex="-1">${fav.label}</h1>${now && html`<p class="mute">Şu an: <b>${now.title}</b></p>`}</div>
    <${SearchBox} label=${person ? 'İsim ara' : 'Film ara'} value=${text} onText=${setText} />
    ${!person && !typed && get().me.films.length > 0 && html`<p class="hint">İzlediklerinden birine dokun ya da başka bir film ara.</p>`}
    ${fav.adults && !ready && html`<p class="hint">İsmini yazmaya başla. Yalnızca 18 yaşını doldurmuş kişiler çıkar.</p>`}
    ${problem && html`<${Problem} text=${problem} />`}
    ${person && live && ready && !waiting && !problem && !list.length && html`<p class="hint">Bu isimle kimse bulunamadı. ${fav.adults ? 'Yaşı belli olmayan kişiler de çıkmaz.' : 'Soyadıyla dene.'}</p>`}
    <ul class="films" aria-busy=${waiting}>${waiting ? Array.from({ length: 6 }, (_, i) => html`<li key=${`bos${i}`} class="poster empty-card" aria-hidden="true"></li>`)
      : list.map((x) => (x.art ? x : filmInfo(x))).map((x) => html`<li key=${x.key}><button type="button" class="pick" aria-pressed=${!!now?.id && now.id === x.id} onClick=${() => choose(x)}><${FilmCard} film=${x}>${x.info || x.year}<//></button></li>`)}
      ${free && html`<li key="add"><button type="button" class="pick add" onClick=${() => choose({ title: typed, kind: person ? 'kisi' : 'own' })}><${Icon} name="plus" size="26" weight="2.6" /><b>${typed}</b><small>Listede yok, ekle</small></button></li>`}</ul>
    <${Credit} />
  </div>`;
}
