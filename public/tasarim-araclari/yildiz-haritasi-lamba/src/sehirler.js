/* ==========================================================================
   YILDIZ HARİTASI — ŞEHİRLER (gömülü, ağsız)

   Türkiye'nin 81 il merkezi (plaka sırasıyla) ve bir dizi dünya şehri:
   [anahtar, ad, enlem (°K +), boylam (°D +), saat dilimi (IANA)].
   Konumlar il merkezinin yaklaşık koordinatı (±0,05°): gökyüzünde bu fark
   görünmez (1° konum farkı yıldızları 1°'den az kaydırır).
   ========================================================================== */

const TR = "Europe/Istanbul";

export const ILLER = [
  ["adana", "Adana", 37.0, 35.32], ["adiyaman", "Adıyaman", 37.76, 38.28], ["afyonkarahisar", "Afyonkarahisar", 38.76, 30.54],
  ["agri", "Ağrı", 39.72, 43.05], ["amasya", "Amasya", 40.65, 35.83], ["ankara", "Ankara", 39.93, 32.86],
  ["antalya", "Antalya", 36.89, 30.71], ["artvin", "Artvin", 41.18, 41.82], ["aydin", "Aydın", 37.85, 27.84],
  ["balikesir", "Balıkesir", 39.65, 27.88], ["bilecik", "Bilecik", 40.14, 29.98], ["bingol", "Bingöl", 38.88, 40.5],
  ["bitlis", "Bitlis", 38.4, 42.11], ["bolu", "Bolu", 40.74, 31.61], ["burdur", "Burdur", 37.72, 30.29],
  ["bursa", "Bursa", 40.19, 29.06], ["canakkale", "Çanakkale", 40.15, 26.41], ["cankiri", "Çankırı", 40.6, 33.62],
  ["corum", "Çorum", 40.55, 34.95], ["denizli", "Denizli", 37.78, 29.09], ["diyarbakir", "Diyarbakır", 37.91, 40.24],
  ["edirne", "Edirne", 41.68, 26.56], ["elazig", "Elazığ", 38.67, 39.22], ["erzincan", "Erzincan", 39.75, 39.49],
  ["erzurum", "Erzurum", 39.9, 41.27], ["eskisehir", "Eskişehir", 39.78, 30.52], ["gaziantep", "Gaziantep", 37.07, 37.38],
  ["giresun", "Giresun", 40.91, 38.39], ["gumushane", "Gümüşhane", 40.46, 39.48], ["hakkari", "Hakkari", 37.58, 43.74],
  ["hatay", "Hatay", 36.2, 36.16], ["isparta", "Isparta", 37.76, 30.55], ["mersin", "Mersin", 36.81, 34.64],
  ["istanbul", "İstanbul", 41.01, 28.98], ["izmir", "İzmir", 38.42, 27.14], ["kars", "Kars", 40.6, 43.1],
  ["kastamonu", "Kastamonu", 41.38, 33.78], ["kayseri", "Kayseri", 38.73, 35.48], ["kirklareli", "Kırklareli", 41.73, 27.22],
  ["kirsehir", "Kırşehir", 39.15, 34.16], ["kocaeli", "Kocaeli", 40.77, 29.92], ["konya", "Konya", 37.87, 32.48],
  ["kutahya", "Kütahya", 39.42, 29.98], ["malatya", "Malatya", 38.35, 38.31], ["manisa", "Manisa", 38.61, 27.43],
  ["kahramanmaras", "Kahramanmaraş", 37.58, 36.94], ["mardin", "Mardin", 37.31, 40.74], ["mugla", "Muğla", 37.22, 28.36],
  ["mus", "Muş", 38.74, 41.49], ["nevsehir", "Nevşehir", 38.62, 34.71], ["nigde", "Niğde", 37.97, 34.68],
  ["ordu", "Ordu", 40.98, 37.88], ["rize", "Rize", 41.02, 40.52], ["sakarya", "Sakarya", 40.78, 30.4],
  ["samsun", "Samsun", 41.29, 36.33], ["siirt", "Siirt", 37.93, 41.94], ["sinop", "Sinop", 42.03, 35.15],
  ["sivas", "Sivas", 39.75, 37.02], ["tekirdag", "Tekirdağ", 40.98, 27.51], ["tokat", "Tokat", 40.31, 36.55],
  ["trabzon", "Trabzon", 41.0, 39.72], ["tunceli", "Tunceli", 39.11, 39.55], ["sanliurfa", "Şanlıurfa", 37.16, 38.79],
  ["usak", "Uşak", 38.68, 29.41], ["van", "Van", 38.49, 43.38], ["yozgat", "Yozgat", 39.82, 34.81],
  ["zonguldak", "Zonguldak", 41.45, 31.79], ["aksaray", "Aksaray", 38.37, 34.03], ["bayburt", "Bayburt", 40.26, 40.23],
  ["karaman", "Karaman", 37.18, 33.22], ["kirikkale", "Kırıkkale", 39.85, 33.51], ["batman", "Batman", 37.89, 41.13],
  ["sirnak", "Şırnak", 37.52, 42.46], ["bartin", "Bartın", 41.64, 32.34], ["ardahan", "Ardahan", 41.11, 42.7],
  ["igdir", "Iğdır", 39.92, 44.04], ["yalova", "Yalova", 40.66, 29.27], ["karabuk", "Karabük", 41.2, 32.62],
  ["kilis", "Kilis", 36.72, 37.12], ["osmaniye", "Osmaniye", 37.07, 36.25], ["duzce", "Düzce", 40.84, 31.16],
].map(([k, ad, enlem, boylam]) => [k, ad, enlem, boylam, TR]);

export const DUNYA = [
  ["lefkosa", "Lefkoşa", 35.19, 33.38, "Asia/Nicosia"],
  ["baku", "Bakü", 40.41, 49.87, "Asia/Baku"],
  ["saraybosna", "Saraybosna", 43.86, 18.41, "Europe/Sarajevo"],
  ["uskup", "Üsküp", 41.99, 21.43, "Europe/Skopje"],
  ["atina", "Atina", 37.98, 23.73, "Europe/Athens"],
  ["roma", "Roma", 41.9, 12.5, "Europe/Rome"],
  ["paris", "Paris", 48.86, 2.35, "Europe/Paris"],
  ["londra", "Londra", 51.51, -0.13, "Europe/London"],
  ["amsterdam", "Amsterdam", 52.37, 4.9, "Europe/Amsterdam"],
  ["bruksel", "Brüksel", 50.85, 4.35, "Europe/Brussels"],
  ["berlin", "Berlin", 52.52, 13.4, "Europe/Berlin"],
  ["munih", "Münih", 48.14, 11.58, "Europe/Berlin"],
  ["viyana", "Viyana", 48.21, 16.37, "Europe/Vienna"],
  ["stockholm", "Stockholm", 59.33, 18.07, "Europe/Stockholm"],
  ["moskova", "Moskova", 55.76, 37.62, "Europe/Moscow"],
  ["kahire", "Kahire", 30.04, 31.24, "Africa/Cairo"],
  ["dubai", "Dubai", 25.2, 55.27, "Asia/Dubai"],
  ["tokyo", "Tokyo", 35.68, 139.69, "Asia/Tokyo"],
  ["new-york", "New York", 40.71, -74.01, "America/New_York"],
  ["toronto", "Toronto", 43.65, -79.38, "America/Toronto"],
  ["los-angeles", "Los Angeles", 34.05, -118.24, "America/Los_Angeles"],
  ["rio", "Rio de Janeiro", -22.91, -43.17, "America/Sao_Paulo"],
  ["sidney", "Sidney", -33.87, 151.21, "Australia/Sydney"],
];

/** Saat dilimleri: [IANA, görünen ad]. Kendi konumunu girene seçim listesi. */
export const DILIMLER = [
  ["Europe/Istanbul", "Türkiye saati"],
  ["Europe/London", "Londra (Batı Avrupa)"],
  ["Europe/Berlin", "Orta Avrupa"],
  ["Europe/Athens", "Doğu Avrupa"],
  ["Europe/Moscow", "Moskova"],
  ["Asia/Baku", "Bakü"],
  ["Asia/Dubai", "Körfez"],
  ["Asia/Tokyo", "Tokyo"],
  ["America/New_York", "ABD Doğu"],
  ["America/Chicago", "ABD Orta"],
  ["America/Los_Angeles", "ABD Batı"],
  ["America/Sao_Paulo", "Brezilya"],
  ["Australia/Sydney", "Sidney"],
  ["UTC", "UTC (evrensel saat)"],
];

export const SEHIRLER = [...ILLER, ...DUNYA];
export const sehirBul = (k) => SEHIRLER.find((s) => s[0] === k) || null;
