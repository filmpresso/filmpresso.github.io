// Gerçek afişler ve film bilgileri. Sunucudaki "filmler" fonksiyonuna sorar; anahtar telefona hiç gelmez.
import { FILM_API, SERVER } from './config.js';
import { filmKey, titleKey } from './rules.js';

export const live = Boolean(FILM_API);
export const posterUrl = (path, width = 342) => (path ? `https://image.tmdb.org/t/p/w${width}${path}` : '');

const memory = new Map(); // aynı soru iki kez sorulmaz
function ask(params) {
  const url = `${FILM_API}?${new URLSearchParams(params)}`;
  if (!memory.has(url)) {
    memory.set(url, fetch(url, SERVER ? { headers: { apikey: SERVER.key } } : {}).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).catch(() => { memory.delete(url); throw new Error('Film listesi şu an açılmıyor. Bağlantını kontrol edip yeniden dene.'); }));
  }
  return memory.get(url);
}
const card = (f) => ({ ...f, key: filmKey(f), words: titleKey(`${f.title} ${f.original || ''}`) });
export const listFilms = async ({ text, shelf, page = 1 }) => { const r = await ask(text ? { ara: text, sayfa: page } : { raf: shelf, sayfa: page }); return { films: r.films.map(card), more: r.more }; };
export const nowPlaying = async () => (await ask({ raf: 'vizyon' })).films.map(card);
export const filmDetails = (id) => ask({ film: id });
