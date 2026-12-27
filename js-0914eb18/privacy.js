// Gizlilik metni: hangi bilgi, kim görür, nerede durur.
// Uygulamadaki Gizlilik ekranı da herkese açık gizlilik.html ve hesap-silme.html sayfaları da (scripts/site.mjs) buradan yazılır.
export const PRIVACY = [
  ['Hangi bilgilerini tutuyoruz?', 'Google ile girersen e-posta adresin, telefonla girersen numaran. Doğum tarihin, adın, ilçen, tanıtım yazın, izlediğin filmler, buluşmaların, mesajların, engellediklerin ve şikâyetlerin. Eklersen fotoğrafın, favorilerin, film yorumların ve arkadaşların.'],
  ['Google ile girersen', 'Google bize yalnızca e-posta adresini ve hesabını tanımamıza yarayan bir kod iletir. Bunları seni içeri almak ve gerekirse sana ulaşmak için kullanırız, kimseyle paylaşmayız. Google’dan şifreni, adını, kişilerini ve fotoğraflarını almayız.'],
  ['Diğer üyeler ne görür?', 'Adını, yaşını, ilçeni ve profilinde yazdıklarını. E-posta adresini, telefon numaranı ve doğum tarihini göremezler.'],
  ['Fotoğrafını kim görür?', 'Eklemek isteğe bağlı. Filmpresso ekibi onaylayana kadar yalnızca sen ve ekip görür, sonra diğer üyeler de görür. Engellediğin kişi göremez. Değiştirince ya da kaldırınca eskisi silinir.'],
  ['Değerlendirmeler ve arkadaşlar', 'Film sonrası verilen işaretlerin profilde yalnızca sayısı görünür, kimin verdiği yazmaz. “Gelmedi” bilgisini yalnızca Filmpresso ekibi görür. Arkadaş listeni yalnızca sen görürsün.'],
  ['Mesajlarını kim okur?', 'Yalnızca aynı buluşmaya katılanlar. Bir şikâyet gelirse Filmpresso ekibi şikâyet eden ile edilen arasındaki son mesajlara bakar. Şikâyet kapanınca bu mesajlar silinir.'],
  ['Kimlik doğrulama', 'Kimliğinin fotoğrafını ve numarasını saklamayız. Yalnızca doğum tarihin ve doğrulandığı bilgisi kalır. Doğrulama istersen ekibimiz sana ulaşabilmek için telefon numaranı görür. Google ile girdiysen yazdığın numara, doğrulama bitince silinir.'],
  ['Bilgilerin nerede durur?', 'Supabase adlı hizmetin Almanya’daki sunucularında. Film afişleri ve oyuncu fotoğrafları TMDB adlı siteden yüklenir.'],
  ['Hesabını silersen', 'Profilin, fotoğrafın, buluşmaların ve mesajların hemen silinir. Hakkında açık bir şikâyet varsa inceleme bitene kadar saklanır.'],
  ['Reklam ve satış', 'Reklam yok. Bilgilerini kimseye satmayız.']
];

// Uygulamayı silmiş ya da hesabına giremeyen kişi için (Google Play böyle bir sayfa ister)
export const DELETION = [
  ['Uygulamadan sil', 'Filmpresso’yu aç, Profil’e gir ve en alttaki “Hesabımı sil” yazısına dokun. Onaylayınca hesabın hemen silinir.'],
  ['Uygulamaya giremiyorsan', 'Aşağıdaki adrese “Hesabımı silin” yaz. Google ile kaydolduysan aynı e-posta adresinden gönder, telefonla kaydolduysan numaranı ekle. Hesabın sana ait olduğunu doğrulayıp en geç 30 gün içinde sileriz.'],
  ['Neler silinir?', 'E-posta adresin ya da telefon numaran, doğum tarihin, profilin, fotoğrafın, film listen ve yorumların, favorilerin, kurduğun buluşmalar, mesajların, arkadaşların ve değerlendirmelerin.'],
  ['Neler saklanır?', 'Hakkında açık bir şikâyet varsa şikâyetle ilgili kayıtlar inceleme bitene kadar durur, sonra onlar da silinir.']
];
