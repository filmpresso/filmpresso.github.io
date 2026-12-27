// Filmler: izlenenleri seçme rafı, profildeki görünüm ve film künyesi
import { html, useEffect, useState } from './lib.js';
import { CATALOG, FilmCard, filmInfo, search, SHELVES } from './films.js';
import { NOW, nowFilm, sessions } from './cinemas.js';
import { filmDetails, listFilms, live, nowPlaying } from './tmdb.js';
import { addFilm, duration, filmKey, NOTE_MAX, titleKey } from './rules.js';
import { Choice, Icon, Problem, SearchBox, Sheet, Star } from './ui.js';

export const Stars = ({ value, onPick }) => html`<div class="stars" role="group" aria-label="Puanın">${[1, 2, 3, 4, 5].map((n) => html`<button type="button" key=${n} class=${n <= value ? 'on' : ''} aria-pressed=${n === value} aria-label=${`${n} yıldız`} onClick=${() => onPick(n)}><${Star} size="32" /></button>`)}</div>`;
const Rate = ({ stars }) => html`<span class="rate"><${Star} size="13" />${stars} / 5</span>`;
const PAGE = 24;

// TMDB kullanım şartı: kaynağı logo ve bu cümleyle belirtmek.
export const Credit = () => live && html`<p class="credit hint"><img src="img/tmdb-logo.svg" alt="TMDB" height="14" /><span>Film bilgileri ve afişler TMDB’den. <span lang="en">This application uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.</span></span></p>`;

// Vizyondakiler: afiş kaynağı açıksa günceli oradan gelir, değilse elimizdeki liste görünür.
export function useNow() {
  const [list, setList] = useState(live ? null : NOW);
  useEffect(() => { if (live) nowPlaying().then((r) => setList(r.length ? r.slice(0, 18).map(filmInfo) : NOW), () => setList(NOW)); }, []);
  return list;
}

export function FilmShelf({ films, onChange }) {
  const [text, setText] = useState('');
  const [shelf, setShelf] = useState('all');
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState(false); // yalnızca seçtiklerin
  const [open, setOpen] = useState(null); // puan penceresi açık olan film
  const [remote, setRemote] = useState({ at: '', films: [], more: false });
  const [problem, setProblem] = useState('');
  const q = titleKey(text);
  const at = `${q}|${shelf}`;

  // Afiş kaynağı açıksa filmler oradan gelir. Aramada her harfi değil, kısa bir duraklamayı bekler.
  useEffect(() => {
    if (!live) return undefined;
    let on = true;
    const t = setTimeout(async () => {
      try {
        const r = await listFilms({ text: q && text.trim(), shelf, page });
        if (!on) return;
        setRemote((old) => { const before = old.at === at && page > 1 ? old.films : []; return { at, more: r.more, films: [...before, ...r.films.filter((f) => !before.some((o) => o.key === f.key))] }; });
        setProblem('');
      } catch (e) { if (on) setProblem(e.message); }
    }, q ? 350 : 0);
    return () => { on = false; clearTimeout(t); };
  }, [at, page]);

  const online = live && !problem; // kaynak cevap vermezse kendi listemizle devam ederiz
  const own = picked && !q;
  const waiting = online && !own && remote.at !== at;
  const pool = own ? [] : online ? (waiting ? [] : remote.films) : q ? search(text) : CATALOG.filter(SHELVES.find((s) => s.value === shelf).test);
  const mine = new Map(films.map((f) => [filmKey(f), f]));
  const inPool = new Set(pool.map((f) => f.key));
  // Ararken, elle eklediğin filmler de bulunur.
  const first = own ? films.map(filmInfo).reverse() : q ? films.map(filmInfo).filter((f) => !inPool.has(f.key) && titleKey(f.title).includes(q)) : [];
  const all = [...first, ...pool].map((f) => (f.art ? f : filmInfo(f)));
  const list = online || own ? all : all.slice(0, page * PAGE);
  const more = own ? false : online ? !waiting && remote.more : all.length > list.length;
  const missing = q.length > 1 && !waiting && !all.some((f) => titleKey(f.title) === q);

  const add = (film) => onChange(addFilm(films, film));
  const patch = (change) => onChange(films.map((f) => { if (filmKey(f) !== open.key) return f; const { note, ...rest } = { ...f, ...change }; return { ...rest, ...(note && { note }) }; }));
  const Card = (f) => {
    const on = mine.get(f.key);
    return html`<li key=${f.key}><button type="button" class="pick" aria-pressed=${!!on} aria-label=${on ? `${f.title}: izledin, puan ver ya da çıkar` : `${f.title}: izledim`} onClick=${() => (on ? setOpen(f) : add(f))}>
      <${FilmCard} film=${f}>${on && html`<span class="mark">${on.stars ? html`<${Rate} stars=${on.stars} />` : 'Puan ver'}</span>`}<//>
      ${on && html`<span class="tick"><${Icon} name="check" size="17" weight="3.2" /></span>`}
    </button></li>`;
  };

  return html`<div class="stack">
    <${SearchBox} label="Film ara" value=${text} onText=${(v) => { setText(v); setPage(1); }} />
    ${!q && html`<${Choice} label="Raf" className="pills" value=${own ? null : shelf} options=${SHELVES.map((s) => ({ value: s.value, label: s.label, className: 'pill' }))} onPick=${(v) => { setShelf(v); setPage(1); setPicked(false); }} />
      <div class="row between picked"><p class="mute small strong" role="status">${films.length ? `${films.length} film seçtin` : 'Henüz film seçmedin'}</p>${(films.length > 0 || own) && html`<button type="button" class="link" onClick=${() => setPicked(!own)}>${own ? 'Önerilere dön' : 'Seçtiklerini gör'}</button>`}</div>`}
    ${problem && html`<${Problem} text=${problem} />`}
    <ul class="films" aria-busy=${waiting}>${list.map(Card)}
      ${waiting && Array.from({ length: 6 }, (_, i) => html`<li key=${`bos${i}`} class="poster empty-card" aria-hidden="true"></li>`)}
      ${missing && html`<li key="add"><button type="button" class="pick add" onClick=${() => { add(text); setText(''); setPage(1); setPicked(true); }}><${Icon} name="plus" size="26" weight="2.6" /><b>${text.trim()}</b><small>Listede yok, ekle</small></button></li>`}</ul>
    ${more && html`<button type="button" class="btn calm slim" onClick=${() => setPage(page + 1)}>Daha fazla film göster</button>`}
    <${Credit} />
    ${open && html`<${Sheet} title=${open.title} onClose=${() => setOpen(null)}>
      <div class="ratebox"><${FilmCard} film=${open} /><div class="stack tight"><p class="strong">Kaç yıldız verirsin?</p>
        <${Stars} value=${mine.get(open.key)?.stars || 0} onPick=${(stars) => patch({ stars })} /></div></div>
      <div class="field"><label for="film-note">Bir cümleyle yorumun</label><textarea id="film-note" maxlength=${NOTE_MAX} value=${mine.get(open.key)?.note || ''} placeholder="Profilinde görünür. İsteğe bağlı." onInput=${(e) => patch({ note: e.target.value })}></textarea></div>
      <button type="button" class="btn dark" onClick=${() => setOpen(null)}>Tamam</button>
      <button type="button" class="link red" onClick=${() => { onChange(films.filter((f) => filmKey(f) !== open.key)); setOpen(null); }}>Listemden çıkar</button>
    <//>`}
  </div>`;
}

const FIRST = 9;
export function Films({ films, mine }) {
  const [more, setMore] = useState(false);
  return html`<ul class="films">${films.slice(0, more ? undefined : FIRST).map((f) => html`<li key=${filmKey(f)}><${FilmCard} film=${filmInfo(f)}>${f.stars ? html`<${Rate} stars=${f.stars} />` : mine ? 'İzledim' : 'İzledi'}<//></li>`)}</ul>
    ${films.length > FIRST && !more && html`<button class="btn calm slim" onClick=${() => setMore(true)}>${films.length} filmin hepsini gör</button>`}
    ${films.some((f) => f.poster) && html`<${Credit} />`}`;
}

// Film yorumları: en yenisi başta
export function FilmNotes({ films, mine }) {
  const [more, setMore] = useState(false);
  const list = films.filter((f) => f.note?.trim()).reverse();
  if (!list.length) return null;
  return html`<section class="stack tight"><h2>${mine ? 'Film yorumlarım' : 'Film yorumları'}</h2>
    ${list.slice(0, more ? undefined : 3).map((f) => html`<blockquote class="card" key=${filmKey(f)}><p class="row between"><b>${f.title}</b>${f.stars > 0 && html`<${Rate} stars=${f.stars} />`}</p><p style="margin-top:4px">${f.note.trim()}</p></blockquote>`)}
    ${list.length > 3 && !more && html`<button class="btn calm slim" onClick=${() => setMore(true)}>${list.length} yorumun hepsini gör</button>`}</section>`;
}

/* ---- vizyondaki filmin künyesi ve gerçek seans sayfası ---- */
export function FilmFacts({ title, id, story }) {
  const [d, setD] = useState(null);
  useEffect(() => {
    let on = true;
    setD(null);
    if (live && id) filmDetails(id).then((x) => { if (on) setD(x); }, () => {});
    return () => { on = false; };
  }, [id]);
  const known = nowFilm(title);
  const info = d ? [d.genres.join(', '), duration(d.minutes), d.age].filter(Boolean).join(', ') : known?.info;
  const by = d ? d.directors.slice(0, 2).join(' ve ') : known?.director;
  if (story) return d?.overview ? html`<p>${d.overview}</p>` : null; // yalnızca konusu
  return info ? html`<p class="small">${info}${by && html`<br /><span class="mute">Yönetmen: ${by}</span>`}</p>` : null;
}
export const SessionLink = ({ venue, film, label, className = 'btn calm slim' }) => {
  const s = sessions(venue, film);
  return s && html`<a class=${className} href=${s.url} target="_blank" rel="noopener">${label ? label(s) : `Seansları ${s.on} gör`}<${Icon} name="out" size="17" weight="2.4" /></a>`;
};
