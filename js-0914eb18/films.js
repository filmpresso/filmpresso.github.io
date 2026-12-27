// Film rafı: aranabilen film listesi ve kart görselleri.
// Görseller filmin afişi değil, türünü anlatan özgün çizimlerdir; kimsenin izni gerekmez.
// İleride lisanslı afiş gelirse yalnızca <Art> değişir.
import { html, useState } from './lib.js';
import { filmKey, titleKey } from './rules.js';
import { NOW } from './cinemas.js';
import { posterUrl } from './tmdb.js';

/* ---- filmler: ad, yıl, tür, aramada tanınan diğer adları ---- */
const TURKISH = `
Vizontele|2001|komedi
Eşkıya|1996|dram
G.O.R.A.|2004|komedi|gora
Babam ve Oğlum|2005|dram
Kış Uykusu|2014|dram|winter sleep
Organize İşler|2005|komedi
Hababam Sınıfı|1975|komedi
Ahlat Ağacı|2018|dram|the wild pear tree
Issız Adam|2008|romantik
7. Koğuştaki Mucize|2019|dram|yedinci koğuştaki mucize
Selvi Boylum Al Yazmalım|1977|romantik
Aile Arasında|2017|komedi
Bir Zamanlar Anadolu’da|2011|suc|once upon a time in anatolia
Müslüm|2018|muzik|müslüm baba
Düğün Dernek|2013|komedi
Ayla|2017|tarih
Her Şey Çok Güzel Olacak|1998|komedi
Kuru Otlar Üstüne|2023|dram|about dry grasses
Bergen|2022|muzik
Neşeli Günler|1978|komedi
Tosun Paşa|1976|komedi
Hokkabaz|2006|komedi
Dedemin İnsanları|2011|tarih
Masumiyet|1997|dram
Süt Kardeşler|1976|komedi
Kurak Günler|2022|gerilim|burning days
Züğürt Ağa|1985|komedi
Dağ II|2016|aksiyon|dağ 2
Kelebekler|2018|komedi|butterflies
Muhsin Bey|1987|muzik
Mustang|2015|dram
Uzak|2002|dram|distant
Kader|2006|dram|destiny
Yeraltı|2012|dram|inside
Bal|2010|dram|honey
Sarmaşık|2015|gerilim|ivy
Hayat|2023|dram
Duvara Karşı|2004|dram|head-on gegen die wand
Yaşamın Kıyısında|2007|dram|the edge of heaven
Üç Maymun|2008|gerilim|three monkeys
İklimler|2006|romantik|climates
Susuz Yaz|1963|dram|dry summer
Sevmek Zamanı|1965|romantik|time to love
Vesikalı Yarim|1968|romantik
Umut|1970|dram|hope
Yol|1982|dram
Anayurt Oteli|1987|dram|motherland hotel
Uçurtmayı Vurmasınlar|1989|dram
Tabutta Rövaşata|1996|dram
Takva|2006|dram
Sonbahar|2008|dram|autumn
Vavien|2009|komedi
Sen Aydınlatırsın Geceyi|2013|fantastik
Abluka|2015|gerilim|frenzy
Karanlık Gece|2022|gerilim
Kız Kardeşler|2019|dram|a tale of three sisters
Okul Tıraşı|2021|dram|brother’s keeper
İki Şafak Arasında|2021|gerilim|between two dawns
Nuh Tepesi|2019|dram|noah land
Hemme’nin Öldüğü Günlerden Biri|2024|dram
Mukadderat|2024|komedi
Gemide|1998|suc
Hayat Var|2008|dram
Kosmos|2010|dram`;
const WORLD = `
Bir Ayrılık|2011|dram|a separation
Alev Almış Bir Genç Kızın Portresi|2019|romantik|portrait of a lady on fire
Güneş Sonrası|2022|dram|aftersun
Bir Düşüşün Anatomisi|2023|gerilim|anatomy of a fall
İz Sürücü|1979|bilimkurgu|stalker
Dünyanın En Kötü İnsanı|2021|romantik|the worst person in the world
Paris, Texas|1984|dram
Başka Bir Hayatta|2023|romantik|past lives
Arakçılar|2018|dram|shoplifters
Kirazın Tadı|1997|dram|taste of cherry
Anora|2024|komedi
Interstellar|2014|bilimkurgu|yıldızlararası
Parasite|2019|gerilim|parazit
Arrival|2016|bilimkurgu|geliş
Esaretin Bedeli|1994|dram|the shawshank redemption
Yüzüklerin Efendisi|2001|fantastik|the lord of the rings lotr
Inception|2010|bilimkurgu|başlangıç
Amélie|2001|romantik
Kara Şövalye|2008|kahraman|the dark knight batman
Whiplash|2014|muzik
Ruhların Kaçışı|2001|animasyon|spirited away
Dövüş Kulübü|1999|dram|fight club
Harry Potter|2001|fantastik
Dune|2021|bilimkurgu|çöl gezegeni
La La Land|2016|muzik|aşıklar şehri
Her|2013|romantik|aşk
Baba|1972|suc|the godfather
Coco|2017|animasyon|koko
Matrix|1999|bilimkurgu|the matrix
Can Dostum|2011|komedi|intouchables
Joker|2019|gerilim
Oppenheimer|2023|tarih
Barbie|2023|komedi
Avengers: Endgame|2019|kahraman|yenilmezler
Forrest Gump|1994|dram
Gün Doğmadan|1995|romantik|before sunrise
Kapan|2017|korku|get out
Ters Yüz|2015|animasyon|inside out
Mad Max: Fury Road|2015|aksiyon
Titanik|1997|romantik|titanic
Dune: Bölüm İki|2024|bilimkurgu|dune part two çöl gezegeni 2
Ucuz Roman|1994|suc|pulp fiction
Yürüyen Şato|2004|animasyon|howl’s moving castle
Yedi|1995|suc|se7en seven
Hayat Güzeldir|1997|dram|life is beautiful la vita e bella
Büyük Budapeşte Oteli|2014|komedi|the grand budapest hotel
Avatar|2009|bilimkurgu
Cinnet|1980|korku|the shining
Top Gun: Maverick|2022|aksiyon
Sil Baştan|2004|romantik|eternal sunshine of the spotless mind
Zindan Adası|2010|gerilim|shutter island
Yukarı Bak|2009|animasyon|up
Örümcek-Adam: Eve Dönüş Yok|2021|kahraman|spider-man no way home
Truman Show|1998|dram|the truman show
Karayip Korsanları|2003|macera|pirates of the caribbean
Kuzuların Sessizliği|1991|gerilim|the silence of the lambs
WALL-E|2008|animasyon|vol-i
Bıçaklar Çekildi|2019|suc|knives out
Star Wars|1977|bilimkurgu|yıldız savaşları
Cennet Sineması|1988|dram|cinema paradiso
Korku Seansı|2013|korku|the conjuring
Prestij|2006|gerilim|the prestige
Aslan Kral|1994|animasyon|the lion king
Her Şey Her Yerde Aynı Anda|2022|bilimkurgu|everything everywhere all at once
Mükemmel Günler|2023|dram|perfect days
John Wick|2014|aksiyon
Piyanist|2002|tarih|the pianist
Geleceğe Dönüş|1985|bilimkurgu|back to the future
Ratatuy|2007|animasyon|ratatouille
Aşk Zamanı|2000|romantik|in the mood for love
Gladyatör|2000|tarih|gladiator
Zavallılar|2023|komedi|poor things
Cevher|2024|korku|the substance
Jurassic Park|1993|macera
Ters Yüz 2|2024|animasyon|inside out 2
Yeşil Yol|1999|dram|the green mile
Marslı|2015|bilimkurgu|the martian
Schindler’in Listesi|1993|tarih|schindler’s list
Evde Tek Başına|1990|komedi|home alone
Ayin|2018|korku|hereditary
Akıl Oyunları|2001|dram|a beautiful mind
Indiana Jones|1981|macera
Oyuncak Hikâyesi|1995|animasyon|toy story
Blade Runner 2049|2017|bilimkurgu
Léon|1994|suc|sevginin gücü leon
Kelebek Etkisi|2004|gerilim|the butterfly effect
V for Vendetta|2005|aksiyon`;
const parse = (text, turkish) => text.trim().split('\n').map((line) => {
  const [title, year, kind, also = ''] = line.split('|');
  return { title, year, kind, turkish, key: titleKey(title), words: titleKey(`${title} ${also}`) };
});
// Festival rafında da görünecekler; Türk filmlerinde listenin çoğu böyle olduğu için olmayanlar sayılır.
const POPULAR = new Set(['Vizontele', 'Eşkıya', 'G.O.R.A.', 'Babam ve Oğlum', 'Organize İşler', 'Hababam Sınıfı', 'Issız Adam', '7. Koğuştaki Mucize', 'Aile Arasında', 'Müslüm', 'Düğün Dernek', 'Ayla', 'Her Şey Çok Güzel Olacak', 'Bergen', 'Neşeli Günler', 'Tosun Paşa', 'Hokkabaz', 'Dedemin İnsanları', 'Süt Kardeşler', 'Züğürt Ağa', 'Dağ II'].map(titleKey));
const PRIZED = new Set(['Bir Ayrılık', 'Alev Almış Bir Genç Kızın Portresi', 'Güneş Sonrası', 'Bir Düşüşün Anatomisi', 'İz Sürücü', 'Dünyanın En Kötü İnsanı', 'Paris, Texas', 'Başka Bir Hayatta', 'Arakçılar', 'Kirazın Tadı', 'Anora', 'Parasite', 'Ruhların Kaçışı', 'Aşk Zamanı', 'Mükemmel Günler', 'Cennet Sineması', 'Zavallılar', 'Cevher', 'Piyanist'].map(titleKey));
const [turkish, world] = [parse(TURKISH, true), parse(WORLD, false)];
for (const f of turkish) f.festival = !POPULAR.has(f.key);
for (const f of world) f.festival = PRIZED.has(f.key);
// Raf yerli ve festival filmleriyle başlar: her sayfada 8 yerli festival, 7 dünya festivali, 5 yerli ve 4 yabancı çok izlenen.
// Sunucudaki "Önerilen" rafı da aynı oranla kurulur.
const SHARE = [8, 7, 5, 4];
const weave = (lists) => lists.flatMap((list, k) => list.map((x, i) => [(i + 0.5) / list.length, k, x])).sort((x, y) => x[0] - y[0] || x[1] - y[1]).map(([, , x]) => x);
const pages = (lists) => (lists.some((l) => l.length) ? [...weave(lists.map((l, k) => l.slice(0, SHARE[k]))), ...pages(lists.map((l, k) => l.slice(SHARE[k])))] : []);
const split = (list) => [list.filter((f) => f.festival), list.filter((f) => !f.festival)];
const [[art, popular], [prized, known]] = [split(turkish), split(world)];
export const CATALOG = pages([art, prized, popular, known]);
const byKey = new Map(CATALOG.map((f) => [f.key, f]));
export const SHELVES = [
  { value: 'all', label: 'Önerilen', test: () => true },
  { value: 'tr', label: 'Türk filmleri', test: (f) => f.turkish },
  { value: 'festival', label: 'Festival ve sanat', test: (f) => f.festival },
  { value: 'bilimkurgu', label: 'Bilimkurgu' },
  { value: 'komedi', label: 'Komedi' },
  { value: 'dram', label: 'Dram', kinds: ['dram', 'tarih', 'muzik'] },
  { value: 'romantik', label: 'Romantik' },
  { value: 'gerilim', label: 'Gerilim', kinds: ['gerilim', 'suc'] },
  { value: 'animasyon', label: 'Animasyon' },
  { value: 'aksiyon', label: 'Aksiyon', kinds: ['aksiyon', 'kahraman', 'macera'] },
  { value: 'fantastik', label: 'Fantastik' },
  { value: 'korku', label: 'Korku' }
].map((s) => ({ ...s, test: s.test || ((f) => (s.kinds || [s.value]).includes(f.kind)) }));
// Önce adı tam tutan, sonra aranan harflerle başlayanlar, sonra içinde o kelime geçenler.
export function search(text) {
  const q = titleKey(text);
  const rank = (f) => (f.key === q ? -1 : f.key.startsWith(q) ? 0 : ` ${f.words}`.includes(` ${q}`) ? 1 : q.length > 3 && f.words.includes(q) ? 2 : 9);
  return q ? CATALOG.map((f) => [rank(f), f]).filter(([r]) => r < 9).sort((x, y) => x[0] - y[0]).map(([, f]) => f) : [];
}

/* ---- çizimler: 100×80 kutu; renkleri kart belirler (m ana, a vurgu, d ayrıntı, z zemin) ---- */
const spark = (x, y, r, c = 'a') => `<path class="${c}" d="M${x} ${y - r}l${r * 0.28} ${r * 0.72} ${r * 0.72} ${r * 0.28}-${r * 0.72} ${r * 0.28}-${r * 0.28} ${r * 0.72}-${r * 0.28}-${r * 0.72}-${r * 0.72}-${r * 0.28} ${r * 0.72}-${r * 0.28}z"/>`;
const ART = {
  gezegen: `${spark(15, 18, 8)}${spark(86, 62, 7)}<circle class="a" cx="82" cy="14" r="2.500"/><circle class="a" cx="22" cy="66" r="2.500"/><g transform="rotate(-18 50 42)"><path class="la" d="M10 42a40 11 0 0 1 80 0" stroke-width="6"/><circle class="m" cx="50" cy="42" r="24"/><path class="d" d="M38 27a24 24 0 0 1 23-6q-4 8-23 6zM34 58q18-9 35-1a24 24 0 0 1-35 1z"/><path class="la" d="M10 42a40 11 0 0 0 80 0" stroke-width="6"/></g>`,
  roket: `${spark(18, 22, 8)}${spark(84, 50, 7)}<circle class="a" cx="76" cy="14" r="2.500"/><g transform="rotate(38 50 40)"><path class="a" d="M42 64q8 26 16 0z"/><path class="d" d="M34 46l-10 14v8l14-8zM66 46l10 14v8l-14-8z"/><path class="m" d="M50 2c12 10 17 24 17 38 0 9-2 17-5 24H38c-3-7-5-15-5-24C33 26 38 12 50 2z"/><circle class="z" cx="50" cy="32" r="8.500"/><circle class="a" cx="50" cy="32" r="4.500"/></g>`,
  sahne: `<path class="a" d="M42 -10h16l32 80H10z"/><ellipse class="a" cx="50" cy="70" rx="40" ry="8"/><path class="m" d="M42 52h4v15h-4zM54 52h4v15h-4zM31 52h5v22h-5zM64 52h5v22h-5zM35 45h30l4 8H31zM37 18a3 3 0 0 1 3-3h20a3 3 0 0 1 3 3v28H37z"/><path class="a" d="M42 21h5v20h-5zM53 21h5v20h-5z"/>`,
  pencere: `<rect class="m" x="22" y="6" width="56" height="66" rx="5"/><rect class="d" x="28" y="12" width="44" height="54" rx="2"/><path class="a" d="M59 20a11 11 0 1 0 5 17 13 13 0 0 1-5-17z"/><path class="lm" d="M50 12v54M28 41h44" stroke-width="4"/><path class="a" d="M14 2h26c0 28-8 46-24 58zM86 2H70c0 28 2 46 14 58z"/><rect class="m" x="8" y="0" width="84" height="6" rx="3"/>`,
  yol: `<circle class="a" cx="50" cy="32" r="22"/><path class="m" d="M-20 46q38-18 70-8t70-6v52H-20z"/><path class="d" d="M47 38h6c-1 8 13 11 11 20-1 8-10 14-12 26H16c4-18 29-19 30-29 0-6-1-10 1-17z"/><path class="lm" d="M50 45q1 5 4 8M54 62q-7 6-14 13" stroke-width="2.500"/>`,
  gozluk: `<path class="lm" d="M20 18q12-9 25-3M80 18q-12-9-25-3" stroke-width="7"/><circle class="a" cx="31" cy="36" r="15"/><circle class="a" cx="69" cy="36" r="15"/><g class="lm" stroke-width="6"><circle cx="31" cy="36" r="15"/><circle cx="69" cy="36" r="15"/><path d="M46 34h8M16 33L4 28M84 33l12-5"/></g><circle class="m" cx="34" cy="38" r="5"/><circle class="m" cx="66" cy="38" r="5"/><path class="d" d="M50 36c5 6 9 11 9 16a9 9 0 0 1-18 0c0-5 4-10 9-16z"/><path class="m" d="M50 60c-7-4-21-3-28 9 11 7 23 6 28-1 5 7 17 8 28 1-7-12-21-13-28-9z"/>`,
  cay: `<path class="la" d="M42 12q-4-5 0-10M50 12q-4-5 0-10M58 12q-4-5 0-10" stroke-width="3"/><ellipse class="m" cx="50" cy="71" rx="34" ry="7"/><path class="a" d="M33 15h34c-1 11-7 15-7 23s8 11 8 21c0 6-4 10-9 10H41c-5 0-9-4-9-10 0-10 8-13 8-21s-6-12-7-23z"/><path fill="#A60D18" d="M36 24h28c-2 5-7 8-7 14 0 9 8 12 8 21 0 5-3 7-7 7H42c-4 0-7-2-7-7 0-9 8-12 8-21 0-6-5-9-7-14z"/><rect class="a" x="74" y="60" width="10" height="8" rx="1.500" transform="rotate(12 79 64)"/>`,
  fincan: `<path class="a" d="M50 32C38 24 33 19 33 12a8.700 8.700 0 0 1 17-3 8.700 8.700 0 0 1 17 3c0 7-5 12-17 20z"/><circle class="lm" cx="17" cy="54" r="7" stroke-width="5"/><path class="m" d="M20 40h27v17a13 13 0 0 1-27 0z"/><circle class="ld" cx="83" cy="54" r="7" stroke-width="5"/><path class="d" d="M53 40h27v17a13 13 0 0 1-27 0z"/><path class="lm" d="M12 76h76" stroke-width="5"/>`,
  mektup: `<g transform="rotate(-7 50 46)"><rect class="m" x="14" y="24" width="72" height="48" rx="6"/><path class="lz" d="M18 29l32 25 32-25" stroke-width="4"/></g><path class="a" d="M50 60C36 50 30 44 30 36a10 10 0 0 1 20-4 10 10 0 0 1 20 4c0 8-6 14-20 24z"/>${spark(84, 14, 8, 'd')}`,
  araba: `<path class="la" d="M4 30h18M0 42h12M6 54h8" stroke-width="5"/><path class="m" d="M18 62V50c0-5 3-8 8-9l8-1 9-13c2-3 5-5 9-5h14c4 0 7 1 9 4l9 14 8 2c5 1 7 4 7 9v11z"/><path class="z" d="M43 39l6-9c1-2 3-3 5-3h4v12zM63 27h4c2 0 4 1 5 3l5 9H63z"/><circle class="d" cx="34" cy="62" r="11"/><circle class="d" cx="80" cy="62" r="11"/><circle class="a" cx="34" cy="62" r="4.500"/><circle class="a" cx="80" cy="62" r="4.500"/>`,
  saat: `<path class="la" d="M8 26h12M4 40h12M8 54h12" stroke-width="5"/><rect class="m" x="49" y="0" width="12" height="12" rx="3"/><rect class="m" x="76" y="11" width="10" height="9" rx="3" transform="rotate(42 81 15)"/><circle class="m" cx="55" cy="44" r="33"/><circle class="a" cx="55" cy="44" r="25"/><path class="d" d="M55 44V22a22 22 0 0 1 19 11z"/><path class="lm" d="M55 44l14-11" stroke-width="5"/><circle class="m" cx="55" cy="44" r="5"/>`,
  anahtar: `<rect class="m" x="27" y="2" width="46" height="74" rx="23"/><circle class="z" cx="50" cy="30" r="15"/><path class="z" d="M44 40h12l8 25H36z"/><path class="a" d="M36 30q14-14 28 0-14 14-28 0z"/><circle class="z" cx="50" cy="30" r="5"/>${spark(12, 20, 7)}${spark(88, 58, 7)}`,
  labirent: `<circle class="m" cx="50" cy="40" r="38"/><g class="lz" stroke-width="5"><path d="M50 10a30 30 0 1 0 28 19M50 21a19 19 0 1 0 17 11"/><path d="M50 10v11M31 40H20M61 55l8 8"/></g><circle class="a" cx="50" cy="40" r="8"/>`,
  buyutec: `<path class="lm" d="M62 54l22 20" stroke-width="11"/><circle class="a" cx="43" cy="35" r="26"/><circle class="lm" cx="43" cy="35" r="27" stroke-width="7"/><g class="ld" stroke-width="3.500"><path d="M30 42c-3-20 26-24 27-3 0 5 0 8-1 11M36 48c-2-7-3-19 7-19s9 13 7 22M43 37c1 6 0 11-1 16"/></g>`,
  ev: `<circle class="a" cx="68" cy="24" r="23"/><path class="m" d="M-20 84c14-13 34-17 70-17s56 4 70 17z"/><path class="m" d="M24 70V42l-5 1 19-21 13 14V20l-4 1L58 4l11 17-4-1v50z"/><path class="a" d="M31 46h9v10h-9zM54 28h7v9h-7zM54 46h7v24h-7z"/><path class="d" d="M6 22q6-6 10 0 4-6 10 0-4 0-5 4-3-3-5 1-2-4-5-1-1-4-5-4z"/>`,
  kalem: `<path class="la" d="M6 66c10-16 18 8 29-5s14-11 22-1 16 9 36-5" stroke-width="7"/><g transform="rotate(35 56 34)"><path class="m" d="M48 0h18v44H48z"/><path class="d" d="M48 0h18v-3a6 6 0 0 0-6-6h-6a6 6 0 0 0-6 6z"/><path class="d" d="M48 44h18l-9 16z"/><path class="m" d="M53.500 54h7L57 60z"/><path class="lz" d="M54 4v36M60 4v36" stroke-width="2"/></g>${spark(20, 22, 9)}`,
  ucurtma: `<path class="la" d="M8 18h18M2 26h16M74 62h20M82 70h14" stroke-width="5"/><g transform="rotate(24 54 30)"><path class="m" d="M54 0l20 24-20 34-20-34z"/><path class="d" d="M54 0l20 24H54zM54 24v34L34 24z"/></g><path class="lm" d="M42 56c-10 6 4 10-6 15s-14-2-20 5" stroke-width="3"/><path class="a" d="M38 62l-9-3 3 8zM24 72l-7-6-1 8z"/>`,
  kitap: `${spark(50, 17, 15)}${spark(24, 22, 8, 'd')}${spark(77, 14, 9, 'd')}<path class="d" d="M6 42v32c16-3 32-1 44 5 12-6 28-8 44-5V42l-6 1v24H12V43z"/><path class="m" d="M50 72C40 64 26 62 12 64V38c14-2 28 0 38 8 10-8 24-10 38-8v26c-14-2-28 0-38 8z"/><path class="lz" d="M50 47v24M20 46q12-1 22 5M20 54q12-1 22 5M80 46q-12-1-22 5M80 54q-12-1-22 5" stroke-width="2.500"/>`,
  maske: `${spark(50, 12, 10)}${spark(22, 16, 6)}${spark(78, 16, 6)}<path class="d" d="M12 40L0 34l3 14-3 12 14-6zM88 40l12-6-3 14 3 12-14-6z"/><path class="m" d="M10 34c12-9 27-7 40 1 13-8 28-10 40-1 2 19-8 34-20 34-9 0-14-6-20-12-6 6-11 12-20 12-12 0-22-15-20-34z"/><path class="z" d="M21 42c8-3 17 0 21 7-6 5-18 4-21-7zM79 42c-8-3-17 0-21 7 6 5 18 4 21-7z"/>`,
  kum: `<path class="a" d="M30 10h40c0 17-13 21-15 30 2 9 15 13 15 30H30c0-17 13-21 15-30-2-9-15-13-15-30z"/><path class="d" d="M35 22h30c-3 7-10 11-13 16v14c5 2 12 7 14 16H34c2-9 9-14 14-16V38c-3-5-10-9-13-16z"/><rect class="m" x="22" y="1" width="56" height="10" rx="5"/><rect class="m" x="22" y="69" width="56" height="10" rx="5"/><path class="lm" d="M27 10v60M73 10v60" stroke-width="3.500"/>`,
  mikrofon: `<g transform="rotate(35 46 40)"><path class="m" d="M36 32h20l-5 44H41z"/><circle class="a" cx="46" cy="17" r="17"/><path class="lz" d="M31 10h30M29 19h34M40 1v33M52 1v33" stroke-width="2"/><rect class="d" x="32" y="28" width="28" height="8" rx="4"/></g><path class="la" d="M76 58V36l14-4v20" stroke-width="4"/><circle class="a" cx="72" cy="59" r="5.500"/><circle class="a" cx="86" cy="53" r="5.500"/>`,
  dag: `<circle class="a" cx="74" cy="26" r="18"/><path class="d" d="M34 84l34-50 52 50z"/><path class="m" d="M-20 84L36 18l54 66z"/><path class="a" d="M36 18l16 20-8-2-7 6-7-6-9 2z"/><path class="lm" d="M36 18V2" stroke-width="3"/><path class="a" d="M37 1l14 5-14 6z"/>`,
  kisi: `${spark(16, 18, 8)}${spark(85, 24, 7)}<path class="m" d="M12 94c0-26 17-38 38-38s38 12 38 38z"/><circle class="a" cx="50" cy="32" r="20"/><path class="d" d="M30 30c0-14 9-22 20-22s20 8 20 22c-6-7-12-9-20-9s-14 2-20 9z"/>`,
  klaket: `<g transform="rotate(-14 16 32)"><rect class="m" x="12" y="14" width="76" height="14" rx="3"/><path class="a" d="M22 14h11l-7 14H15zM45 14h11l-7 14H38zM68 14h11l-7 14H61z"/></g><rect class="m" x="12" y="32" width="76" height="44" rx="5"/><path class="a" d="M42 42l20 12-20 12z"/>`
};
const KINDS = { bilimkurgu: ['gezegen', 'roket'], dram: ['sahne', 'pencere', 'yol'], komedi: ['gozluk', 'cay'], romantik: ['fincan', 'mektup'], aksiyon: ['araba', 'saat'], gerilim: ['anahtar', 'labirent'], suc: ['buyutec', 'anahtar'], korku: ['ev'], animasyon: ['kalem', 'ucurtma'], fantastik: ['kitap'], kahraman: ['maske'], tarih: ['kum'], muzik: ['mikrofon'], macera: ['dag'], kisi: ['kisi'], own: ['klaket'] };
export const ART_NAMES = Object.keys(ART);
const THEMES = 7;
// Aynı türün çizimleri ve renkleri sırayla değişir; yan yana iki kart birbirine benzemez.
const seen = {};
for (const [i, f] of CATALOG.entries()) {
  const n = (seen[f.kind] = (seen[f.kind] ?? -1) + 1);
  f.art = KINDS[f.kind][n % KINDS[f.kind].length];
  f.theme = (i * 3 + 1) % THEMES;
}
const sum = (s) => [...s].reduce((n, c) => n + c.codePointAt(0), 0);
// Bir filmi karta hazırlar: afişi varsa afiş, yoksa türünün çizimi görünür.
export function filmInfo(film) {
  const f = typeof film === 'string' ? { title: film } : film;
  const key = filmKey(f);
  const known = byKey.get(titleKey(f.title)) || NOW.find((n) => n.key === titleKey(f.title));
  const n = sum(titleKey(f.title));
  const arts = KINDS[f.kind] || KINDS.own;
  return { year: '', kind: 'own', art: arts[n % arts.length], theme: n % THEMES, ...known, ...f, key };
}
// Dar kartta tek satıra sığmayan uzun kelimeli adlar biraz küçülür.
const width = (word) => [...word].reduce((n, c) => n + ('iıljtfrIİ.,:’-'.includes(c) ? 0.55 : 'mwMWOÖ'.includes(c) ? 1.4 : 1), 0);
const isLong = (title) => title.split(/[\s-]/).some((word) => width(word) > 9.4);
export const Art = ({ name }) => html`<svg class="art" viewBox="-4 -10 108 94" aria-hidden="true" dangerouslySetInnerHTML=${{ __html: ART[name] }} />`;
function Poster({ path, person }) {
  const [bad, setBad] = useState('');
  return bad === path ? null : html`<img class="cover" src=${posterUrl(path, person ? 'h632' : 'w342')} alt="" loading="lazy" width="342" height="513" onError=${() => setBad(path)} />`;
}
// Çizimli kartta ad kartın içinde, gerçek afişte altında durur (under: çizimde de altında). Afiş açılmazsa yerinde çizim kalır.
export function FilmCard({ film, under, children }) {
  const text = html`<b class=${isLong(film.title) ? 'long' : ''}>${film.title}</b><small>${children || film.year || 'Film'}</small>`;
  return film.poster || under
    ? html`<span class="filmcard"><span class=${`poster t${film.theme}`}><${Art} name=${film.art} />${film.poster && html`<${Poster} path=${film.poster} person=${film.kind === 'kisi'} />`}</span><span class="cap">${text}</span></span>`
    : html`<span class=${`poster t${film.theme}`}><${Art} name=${film.art} />${text}</span>`;
}
