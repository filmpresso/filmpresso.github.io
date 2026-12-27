// Buluşma kur
import { html, useEffect, useMemo, useRef, useState } from '../lib.js';
import { go } from '../nav.js';
import { api, draft, get, setDraft } from '../store.js';
import { atTime, checkMeetup, clockParts, DAY, dayNumber, dayShort, dayStart, formatClock, ITEMS, month, nearDay, SEATS, shortTitle, time, TREAT, treatSentence } from '../rules.js';
import { VENUES } from '../cinemas.js';
import { FilmCard, filmInfo } from '../films.js';
import { Credit, FilmFacts, SessionLink, useNow } from '../shelf.js';
import { Choice, Icon, notify, Problem, Top } from '../ui.js';

const OTHER = 'other';
const EMPTY = { film: '', filmId: null, poster: '', otherFilm: false, venue: VENUES[0].name, otherVenue: '', day: null, clock: '', ticket: 'own', popcorn: 'own', coffee: 'own', seats: 2, note: '' };
const up = (patch) => setDraft('create', patch);

export function Create() {
  const d = draft('create', EMPTY);
  const [problem, setProblem] = useState('');
  const playing = useNow();
  // Seçtiğin film vizyon listesinden kalkmış olsa da şeritte dursun.
  const now = useMemo(() => {
    const list = playing || [];
    return d.film && !d.otherFilm && !list.some((f) => shortTitle(f) === d.film) ? [filmInfo({ title: d.film, id: d.filmId || undefined, poster: d.poster }), ...list] : list;
  }, [playing]);
  const reel = useRef();
  useEffect(() => { reel.current?.querySelector('[aria-checked=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [now]); // film seçili geldiyse şeritte görünsün
  // Gece geç saatte bugüne buluşma kurulamaz; liste yarından başlar.
  const days = useMemo(() => Array.from({ length: 21 }, (_, i) => dayStart(Date.now() + 2 * 3600e3) + i * DAY), []);
  const day = days.includes(d.day) ? d.day : null;
  const clock = clockParts(d.clock);
  const at = day && clock ? atTime(day, ...clock) : null;
  const venue = d.venue === OTHER ? d.otherVenue.trim() : d.venue;
  const input = { film: d.film, filmId: d.filmId, poster: d.poster, venue, at, seats: d.seats, ticket: d.ticket, popcorn: d.popcorn, coffee: d.coffee, note: d.note };
  const picked = d.otherFilm ? null : now.find((f) => shortTitle(f) === d.film);
  const pickFilm = (key) => { const f = now.find((x) => x.key === key); up(f ? { otherFilm: false, film: shortTitle(f), filmId: f.id || null, poster: f.poster || '' } : { otherFilm: true, film: '', filmId: null, poster: '' }); };

  const publish = async (e) => {
    e.preventDefault();
    const p = !d.film.trim() ? 'Hangi filme gideceğinizi seç.' : !venue ? 'Sinemanın adını yaz.' : !day ? 'Günü seç.' : !clock ? 'Filmin saatini 20.00 gibi yaz.' : checkMeetup(input);
    setProblem(p || '');
    if (p) return;
    if (!get().me.verified) return go('verify');
    try {
      const id = await api.createMeetup(input);
      go('home');
      go('meetup', { id });
      notify({ text: 'Buluşman ilanda.' });
    } catch (err) { setProblem(err.message); }
  };

  return html`<form class="screen" onSubmit=${publish} novalidate>
    <${Top} label="Vazgeç" />
    <h1 tabindex="-1">Buluşma kur</h1>
    <div class="field" ref=${reel}><span class="label">Hangi film?</span>
      <${Choice} label="Vizyondaki filmler" className="reel" value=${d.otherFilm ? OTHER : picked?.key} onPick=${pickFilm} options=${[
        ...now.map((f) => ({ value: f.key, className: 'pick', aria: f.full || f.title, label: html`<${FilmCard} film=${f}>Vizyonda<//>` })),
        { value: OTHER, className: 'pick add', label: html`<${Icon} name="plus" size="26" weight="2.6" /><b>Başka film</b>` }]} />
      ${picked && html`<${FilmFacts} title=${picked.title} id=${picked.id} />`}
      ${d.otherFilm && html`<label class="sr" for="film">Film adı</label><input id="film" value=${d.film} maxlength="60" autocomplete="off" placeholder="Film adı" onInput=${(e) => up({ film: e.target.value })} />`}
      <${Credit} /></div>
    <div class="field"><label for="venue">Hangi sinema?</label>
      <select id="venue" value=${d.venue} onChange=${(e) => up({ venue: e.target.value })}>${VENUES.map((v) => html`<option key=${v.name} value=${v.name}>${v.name}, ${v.district}</option>`)}<option value=${OTHER}>Başka bir sinema</option></select>
      ${d.venue === OTHER && html`<label class="sr" for="other-venue">Sinemanın adı</label><input id="other-venue" value=${d.otherVenue} maxlength="60" placeholder="Sinemanın adı" onInput=${(e) => up({ otherVenue: e.target.value })} />`}</div>
    <div class="field"><span class="label">Hangi gün?</span>
      <${Choice} label="Gün" className="pills" value=${day} onPick=${(v) => up({ day: v })} options=${days.map((t) => ({ value: t, className: 'pill day', aria: nearDay(t), label: html`<span>${dayShort(t)}</span><b>${dayNumber(t)}</b><span>${month(t).slice(0, 3)}</span>` }))} /></div>
    <div class="field"><label for="clock">Film saat kaçta?</label>
      <${SessionLink} venue=${d.venue} film=${d.film} />
      <input id="clock" inputmode="numeric" autocomplete="off" placeholder="20.00" value=${d.clock} onInput=${(e) => up({ clock: formatClock(e.target.value) })} onBlur=${() => { if (/^\d\d$/.test(d.clock)) up({ clock: `${d.clock}.00` }); }} />
      <p class="hint">${at ? `Buluşma ${time(at - 30 * 60e3)}, sinema girişinde.` : 'Gerçek seansa bak, saatini buraya yaz. Buluşma filmden yarım saat önce olur.'}</p></div>
    <section class="stack tight"><h2>Kim ne ısmarlıyor?</h2>
      ${ITEMS.map((i) => html`<div class="card stack tight" key=${i.id}><p class="row tight strong"><${Icon} name=${i.id} />${i.one}</p>
        <${Choice} label=${i.one} className="seg" value=${d[i.id]} onPick=${(v) => up({ [i.id]: v })} options=${Object.entries(TREAT).map(([value, label]) => ({ value, label, className: value }))} /></div>`)}</section>
    <section class="stack tight"><h2>Sen dahil kaç kişi?</h2><${Choice} label="Sen dahil kaç kişi" className="count" value=${d.seats} onPick=${(v) => up({ seats: v })} options=${SEATS.map((n) => ({ value: n, label: n, aria: `${n} kişi` }))} /></section>
    <div class="field"><label for="note">Eklemek istediğin</label><textarea id="note" maxlength="140" value=${d.note} placeholder="Altyazılı mı, dublaj mı? Filmden sonra ne yapalım? İsteğe bağlı." onInput=${(e) => up({ note: e.target.value })}></textarea></div>
    <div class="push stack">
      <p aria-live="polite"><b>İlanda görünecek:</b> ${treatSentence(d)}</p>
      ${problem && html`<${Problem} text=${problem} />`}
      <button class="btn">Buluşmayı yayınla</button>
    </div>
  </form>`;
}
