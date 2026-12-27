// Favoriler: profildeki küçük, eğlenceli başlıklar. Hepsi isteğe bağlıdır.
//   pick     aranarak seçilir: 'kisi' (oyuncu, yönetmen) ya da 'film'
//   options  hazır cevaplardan biri seçilir
//   short    profil kartının altına sığan kısa hali
// Kısa adlar (yonetmen, uyku...) veritabanında saklanır; değiştirme, yalnızca yenisini ekle.
export const FAVS = [
  { id: 'yonetmen', label: 'Favori yönetmenim', pick: 'kisi', first: 'yonetmen' },
  { id: 'oyuncu', label: 'Favori oyuncum', pick: 'kisi', first: 'oyuncu' },
  { id: 'crush', label: 'Celebrity crush’ım', pick: 'kisi', adults: true },
  { id: 'benioynar', label: 'Hayatım bir film olsa beni oynayacak kişi', short: 'Hayatım film olsa beni oynar', pick: 'kisi', first: 'oyuncu' },
  { id: 'defalarca', label: 'Defalarca izlediğim film', pick: 'film' },
  { id: 'aglatan', label: 'Beni ağlatan film', pick: 'film' },
  { id: 'klasik', label: 'Herkesin bildiği, benim hiç sevmediğim klasik', short: 'Hiç sevmediğim klasik', pick: 'film' },
  { id: 'itiraf', label: 'Sevdiğimi itiraf edemediğim film', short: 'İtiraf edemediğim', pick: 'film' },
  { id: 'uyudum', label: 'Herkes bayıldı, ben uyudum', pick: 'film' },
  { id: 'tur', label: 'Hayatım bir film olsa türü', options: { romkom: 'Romantik komedi', absurt: 'Absürt dram', gerilim: 'Düşük bütçeli gerilim', dizi: 'Sezonu bitmeyen dizi', belgesel: 'Kimsenin izlemediği belgesel' } },
  { id: 'sinemada', label: 'Sinemada ben', options: { misir: 'Mısırı film başlamadan bitiririm', fisilti: 'Filmi fısıldayarak anlatırım', uyku: 'İlk on dakikada uyurum', kim: '“Bu kimdi ya?” diye sorarım', jenerik: 'Jenerik bitmeden kalkmam' } },
  { id: 'aglama', label: 'Ağlama seviyem', options: { tas: 'Taş gibiyim', toz: 'Gözüme toz kaçtı', mendil: 'Mendil paketiyle gelirim' } },
  { id: 'tat', label: 'Mısır tarafım', options: { tuzlu: 'Tuzlu', karamel: 'Karamelli', karisik: 'Karışık, kimseye hesap vermem', yok: 'Mısır sesi duymak istemem' } },
  { id: 'bitince', label: 'Film bitince', options: { bes: 'Beş dakika konuşurum', iki: 'İki saat konuşurum', susmam: 'Eve kadar susmam', sessiz: 'Önce biraz sessizlik isterim' } }
];
export const favText = (fav, value) => (fav.options ? fav.options[value] : value?.title) || '';
export const filled = (favs) => FAVS.filter((f) => favText(f, favs?.[f.id]));
// Aynı başlıkta aynı kişiyi ya da filmi seçmişlerse
export const commonFavs = (a, b) => FAVS.filter((f) => f.pick && a?.[f.id]?.id && a[f.id].id === b?.[f.id]?.id).map((f) => a[f.id].title);
// Yalnızca gösterilecek alanlar saklanır.
export const favValue = ({ id, title, year = '', poster = '', kind = '' }) => ({ title: title.trim().slice(0, 90), ...(id && { id, year, poster, kind }) });
