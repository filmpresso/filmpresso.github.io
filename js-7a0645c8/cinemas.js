// Antalya sinemaları, vizyondaki filmler ve gerçek seans sayfalarının adresleri.
// Saatler kopyalanmaz: Biletinial içeriğinin yazılı izin olmadan başka yerde yayımlanmasına izin vermiyor,
// bağlantı vermek serbest. İzin gelirse seanslar bu dosya üzerinden listeye dönüşür.
import { titleKey } from './rules.js';

// branch: sinemanın Biletinial'daki numarası (27 Aralık 2026'da kontrol edildi)
export const VENUES = [
  { name: 'Migros AVM', district: 'Konyaaltı', site: 'paribu', url: 'https://www.paribucineverse.com/sinemalar/antalya-migros' },
  { name: 'MarkAntalya', district: 'Muratpaşa', site: 'paribu', url: 'https://www.paribucineverse.com/sinemalar/markantalya' },
  { name: 'Mall of Antalya', district: 'Kepez', site: 'biletinial', branch: 356, slug: 'mall-of-antalya-' },
  { name: 'Özdilekpark', district: 'Kepez', site: 'biletinial', branch: 76, slug: 'cinetime-ozdilek-antalya' },
  { name: 'Erasta', district: 'Kepez', site: 'biletinial', branch: 5328, slug: 'antalya-erasta-sinemalari' },
  { name: 'Megapol', district: 'Muratpaşa', site: 'biletinial', branch: 5330, slug: 'antalya-megapol-sinemasi' },
  { name: 'TerraCity', district: 'Muratpaşa', site: 'sinemalar', url: 'https://www.sinemalar.com/sinemasalonu/2116/antalya-terracity-cinemapink-by-maximum' },
  { name: 'Agora Antalya', district: 'Kepez', site: 'sinemalar', url: 'https://www.sinemalar.com/sinemasalonu/2144/antalya-agora' }
];
const SITES = {
  biletinial: { site: 'Biletinial', on: 'Biletinial’da' },
  paribu: { site: 'Paribu Cineverse', on: 'Paribu Cineverse’te' },
  sinemalar: { site: 'Sinemalar.com', on: 'Sinemalar.com’da' }
};

// Vizyondaki filmler. Afiş bağlantısı açılınca bu liste kendiliğinden güncellenir.
export const NOW = [
  { title: 'Dune', full: 'Dune: Çöl Gezegeni Bölüm Üç', slug: 'dune-col-gezegeni-bolum-uc', art: 'gezegen', theme: 1, info: 'Bilimkurgu, yaklaşık 2,5 saat, 13+', director: 'Denis Villeneuve' },
  { title: 'Avengers: Doomsday', full: 'Avengers: Doomsday', slug: 'avengers-doomsday', art: 'maske', theme: 2, info: 'Aksiyon, 2,5 saat, 13+', director: 'Anthony ve Joe Russo' },
  { title: '2 Aile Arasında', full: '2 Aile Arasında', slug: '2-aile-arasinda', art: 'gozluk', theme: 3, info: 'Komedi, 2 saat 17 dakika, 10+', director: 'Ozan Açıktan' }
].map((f) => ({ ...f, key: titleKey(f.title) }));
export const nowFilm = (title) => NOW.find((f) => f.key === titleKey(title) || titleKey(f.full) === titleKey(title));

// Seçilen film ve sinemanın gerçek seans sayfası
export function sessions(venueName, filmTitle = '') {
  const v = VENUES.find((x) => x.name === venueName);
  if (!v) return null;
  const film = nowFilm(filmTitle);
  const url = v.site !== 'biletinial' ? v.url
    : film ? `https://biletinial.com/tr-tr/sinema/${film.slug}?cinemaBranchId=${v.branch}` : `https://biletinial.com/tr-tr/mekan/${v.slug}`;
  return { ...SITES[v.site], url };
}
