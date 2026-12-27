// Gerçek afişler ve film bilgileri. Sunucudaki "filmler" fonksiyonuna sorar; anahtar telefona hiç gelmez.
import { FILM_API, SERVER } from './config.js';
import { filmKey, titleKey } from './rules.js';

export const live = Boolean(FILM_API);
export const posterUrl = (path, size = 'w342') => (path ? `https://image.tmdb.org/t/p/${size}${path}` : '');

const memory = new Map(); // aynı soru iki kez sorulmaz
function ask(params, what = 'Film listesi') {
  const url = `${FILM_API}?${new URLSearchParams(params)}`;
  if (!memory.has(url)) {
    memory.set(url, fetch(url, SERVER ? { headers: { apikey: SERVER.key } } : {}).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).catch(() => { memory.delete(url); throw new Error(`${what} şu an açılmıyor. Bağlantını kontrol edip yeniden dene.`); }));
  }
  return memory.get(url);
}
const card = (f) => ({ ...f, key: filmKey(f), words: titleKey(`${f.title} ${f.original || ''}`) });
export const listFilms = async ({ text, shelf, page = 1 }) => { const r = await ask(text ? { ara: text, sayfa: page } : { raf: shelf, sayfa: page }); return { films: r.films.map(card), more: r.more }; };
export const nowPlaying = async () => (await ask({ raf: 'vizyon' })).films.map(card);
export const filmDetails = (id) => ask({ film: id });
// Oyuncu ve yönetmenler. adults: yalnızca 18 yaşını doldurduğu belli olanlar
export const findPeople = async (text, adults) => (await ask({ kisi: text, ...(adults && { yetiskin: 1 }) }, 'İsim listesi')).people.map(card);
export const suggestPeople = async (cast) => (await ask({ kadro: cast }, 'İsim listesi')).people.map(card);
