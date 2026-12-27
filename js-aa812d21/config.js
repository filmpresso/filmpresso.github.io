// Uygulamanın bağlandığı servisler.
// Bu dosyayı uygulamayı açan herkes okuyabilir, buraya gizli anahtar yazma.
export const CONTACT = 'filmpressoapp@gmail.com'; // kullanıcıların yazacağı adres

// Gerçek sunucu. null yapılırsa uygulama yalnızca cihazda çalışan deneme sürümü olarak açılır.
// "publishable" anahtar herkese açık olmak üzere verilir; veriyi veritabanındaki satır kuralları korur.
// google: Google Cloud'daki "Web application" istemcisinin numarası (Client ID, gizli değildir). Boşsa Google düğmesi görünmez.
export const SERVER = { url: 'https://lustcmtzoivxjtvriqby.supabase.co', key: 'sb_publishable_Je_IHu85cLGb4BS8HoqECA_mGytQ9nL', google: '' };

// Gerçek afişler ve film bilgileri. Boşsa uygulama kendi film listesiyle çalışır.
export const FILM_API = SERVER ? `${SERVER.url}/functions/v1/filmler` : '';
