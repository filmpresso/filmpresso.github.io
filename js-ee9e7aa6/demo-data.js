// Deneme sürümünün örnek kişileri ve buluşmaları. Hiçbiri gerçek değil.
import { nextWeekday } from './rules.js';

const f = (title, stars) => ({ title, stars });
const kisi = (title) => ({ title, kind: 'kisi' }), film = (title) => ({ title });
export const PEOPLE = [
  { id: 'deniz', name: 'Deniz', age: 27, district: 'Muratpaşa', color: 'yellow', verified: true, bio: 'Bilimkurguyu büyük perdede severim. Film bitince hemen kalkmam, kahve eşliğinde konuşalım.',
    habits: ['Altyazılı izler', 'Arka sıra', 'Filmden sonra kahve', 'Yeni arkadaşlar arıyor'],
    films: [f('Arrival', 5), f('Interstellar', 5), f('Kış Uykusu', 4), f('Parasite', 4), f('Her', 5), f('Vizontele', 4)],
    favs: { yonetmen: kisi('Denis Villeneuve'), defalarca: film('Arrival'), klasik: film('Titanik'), sinemada: 'jenerik', aglama: 'toz', bitince: 'iki' }, stats: { met: 4, again: 3, tags: { sohbet: 3, dakik: 2 } } },
  { id: 'ece', name: 'Ece', age: 31, district: 'Konyaaltı', color: 'green', verified: true, bio: 'Kahve bende, film önerisi sizde. Fırsat buldukça altyazılı seansa giderim.',
    habits: ['Altyazılı izler', 'Orta sıra', 'Filmden sonra kahve'],
    films: [f('Parasite', 5), f('Whiplash', 5), f('Amélie', 4), f('Ahlat Ağacı', 4)],
    favs: { yonetmen: kisi('Nuri Bilge Ceylan'), aglatan: film('Babam ve Oğlum'), sinemada: 'kim', tat: 'karisik' }, stats: { met: 7, again: 6, tags: { sohbet: 5, bilgi: 4, nazik: 2 } } },
  { id: 'mert', name: 'Mert', age: 24, district: 'Kepez', color: 'blue', verified: true, bio: 'Yeşilçam’dan bugüne Türk sinemasında ne varsa izlerim.',
    habits: ['Jeneriği sonuna kadar izler', 'Yeni arkadaşlar arıyor'],
    films: [f('Vizontele', 5), f('Eşkıya', 5), f('G.O.R.A.', 4), f('Ahlat Ağacı', 3)] },
  { id: 'selin', name: 'Selin', age: 26, district: 'Muratpaşa', color: 'blue', verified: true, bio: 'Serilerin ilk filmini izlemeden ikincisine gitmem.',
    habits: ['Altyazılı izler', 'Orta sıra', 'Jeneriği sonuna kadar izler'],
    films: [f('Arrival', 4), f('Interstellar', 5), f('Her', 5), f('Whiplash', 4)], ask: 'Önceki filmleri de sinemada izledim. Bana da yer var mı?' },
  { id: 'kaan', name: 'Kaan', age: 29, district: 'Kepez', color: 'yellow', verified: true, bio: 'Antalya’ya yeni taşındım, film konuşacak arkadaş arıyorum.',
    habits: ['Dublajlı izler', 'Yeni arkadaşlar arıyor'],
    films: [f('Parasite', 4), f('Vizontele', 5), f('Inception', 5)], ask: 'Antalya’ya yeni taşındım, film konuşacak arkadaş arıyorum.' },
  { id: 'zeynep', name: 'Zeynep', age: 33, district: 'Konyaaltı', color: 'green', verified: true, bio: 'Süper kahraman filmlerinde arka sırada beni bulursun.',
    habits: ['Dublajlı izler', 'Arka sıra', 'Filmden sonra kahve'],
    films: [f('Inception', 4), f('G.O.R.A.', 5), f('Interstellar', 4)], ask: 'Filmden sonra kahveye de varım.' }
];


export const REPLIES = {
  hello: { deniz: 'Selam! Kabul ettim, iyi ki yazdın. Orta sıradan yer bakıyorum, uyar mı?', ece: 'Hoş geldin! Biz iki kişiydik, seninle üç olduk.', mert: 'Selam! Filmi birlikte seçelim, senin aklında ne var?', zeynep: 'Merhaba, aramıza hoş geldin! Mısırlar bende.' },
  guest: { selin: 'Selam! Kabul ettiğin için teşekkürler.', kaan: 'Selam, çok sevindim! Kaçta orada olayım?', zeynep: 'Teşekkürler! Girişte görüşürüz o zaman.' },
  more: ['Süper, anlaştık.', 'Tamamdır, sinema girişinde bekliyorum.', 'Harika, o gün görüşürüz!']
};

const M = (id, tone, host, film, venue, at, seats, members, treats, note) => ({ id, tone, host, film, venue, at, seats, members: [host, ...members], ...treats, note, sample: true });
export function sampleMeetups(now) {
  const stamp = Math.floor(now / 864e5);
  return [
    M(`s1-${stamp}`, 'red', 'deniz', 'Dune', 'Migros AVM', nextWeekday(now, 6, 20, 0), 2, [], { ticket: 'host', popcorn: 'guest', coffee: 'own' }, 'Film bitince hemen kalkmayalım, kahveye geçelim.'),
    M(`s2-${stamp}`, 'ink', 'ece', 'Dune', 'MarkAntalya', nextWeekday(now, 0, 17, 30), 4, ['kaan'], { ticket: 'own', popcorn: 'own', coffee: 'host' }, 'Üçüncü filmi konuşacak bir masa kuruyoruz.'),
    M(`s3-${stamp}`, 'yellow', 'mert', 'Türk filmi gecesi', 'TerraCity', nextWeekday(now, 2, 19, 15), 3, ['selin'], { ticket: 'own', popcorn: 'own', coffee: 'own' }, 'Filmi sohbette birlikte seçeriz.'),
    M(`s4-${stamp}`, 'leaf', 'zeynep', 'Avengers: Doomsday', 'Özdilekpark', nextWeekday(now, 5, 19, 0), 3, [], { ticket: 'own', popcorn: 'host', coffee: 'own' }, 'Büyük mısır alıyorum, tek başıma bitmez.')
  ].sort((a, b) => a.at - b.at);
}
