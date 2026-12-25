// ==========================================
// TASARIM ARAÇLARI — KATALOG
//
// Mağazadaki ölçüsü değişen ürünlerde müşteri bir iki
// kaydırıcı çeker. Buradaki ürünlerde ise ürünün kendisi
// kuruluyor: saksının dilim sayısı, kutunun kesitleri,
// lambanın üstündeki fotoğraf. Her biri kendi başına bir
// tasarım aracı ve modeli tarayıcıda, sıfırdan üretiyor.
//
// Araçlar public/tasarim-araclari altında duruyor ve mağaza
// sayfasının içinde bir çerçevede açılıyor. Aynı araç iki
// yüzle çalışır:
//
//   müşteri → yalnızca ürünü biçimlendiren kontroller
//   atölye  → STL, imalat paftası ve maliyet dâhil her şey;
//             yönetim panelinde, siparişin kaydıyla açılır
//
// Ürünler burada tanımlı, veritabanında değil — mobilyadaki
// gibi bunlar da satır değil üreteç. Sepetin bağlanacağı satır
// ensure.ts tarafından açılır.
// ==========================================

// Göreli yol: örnek sipariş betiği "@/" takma adını çözemiyor.
import { KOLEKSIYONLAR } from "../koleksiyonlar";
import { surumlu } from "../gorselSurumu";
import { aracGorseli } from "./aracAdresleri";
import { YILBASI, yilbasiAktif } from "../yilbasi";

export interface TasarimCiktisi {
  /** Yönetim panelindeki düğmenin adı */
  ad: string;
  /** Aracın içindeki düğmenin seçicisi — tıklanınca dosya iner */
  sec: string;
  /** stl: basılacak parça · belge: pafta ve tablo · cad: diğer biçimler */
  tur: "stl" | "belge" | "cad";
  /**
   * Üretim projesinde aynı adı taşıyan STL'ler tek nesnedir: aynı orijinde,
   * üst üste oturan renk parçaları (levha + kabartma yazı). Adsız STL
   * kendi başına bir parçadır, rengine göre ayrı tablaya dizilir.
   */
  nesne?: string;
  /**
   * Dosyanın tamamı tek filamenttir (fotoğraf araçlarında bir rengin bütün
   * bölgeleri). Rengi kabuk kabuk değil, dosyanın çoğunluğundan okunur:
   * binlerce küçük bölgede tek tek eşleştirme yanılabilir.
   */
  tekRenk?: boolean;
}

export interface TasarimAraci {
  /** Adres, klasör adı ve SKU'nun kaynağı */
  id: string;
  ad: string;
  /** Kartta ve listelerde tek satır */
  ozet: string;
  aciklama: string;
  /** Müşterinin neyi değiştirebildiği — kartta madde olarak */
  ayarlar: string[];
  /** Tercih sırasıyla mağaza kategorileri; hiçbiri yoksa ortak kategori */
  kategoriler: string[];
  /**
   * Mağaza ve Üret'in dışında ayrıca listelendiği bölümler.
   * "mobilya": Mobilya sayfasında da gösterilir (oda ve mobilya maketi).
   */
  bolumler?: "mobilya"[];
  malzeme: string;
  /** Araçta malzeme seçimi yoksa: ürün sayfası "değiştirilebilir" demesin */
  malzemeSabit?: boolean;
  /** Varsayılan yapılandırmanın ölçümü — başlangıç fiyatı buradan */
  varsayilan: { kutleG: number; sureSaat: number };
  /**
   * Müşterinin seçebileceği en ucuz kurulumun ölçümü (scripts/arac-en-ucuz.py):
   * kartlarda ve ürün sayfasında gösterilen "başlayan" fiyat bundan.
   */
  enUcuz?: { kutleG: number; sureSaat: number };
  /** Aracın üretebildiği en küçük ve en büyük parça */
  sinir: { kutleG: [number, number]; sureSaat: [number, number] };
  /** Filament dışı parçalar: duy, ampul, NFC etiketi, pirinç yuva (₺, maliyet) */
  ekMaliyet?: number;
  ekMaliyetAciklamasi?: string;
  /** En uzun kenar 25 cm'i geçiyorsa büyük makine ücreti uygulanır */
  enUzunMm?: number;
  /**
   * Varsayılan kurulumun KDV dâhil satış fiyatı (₺): Türkiye'de benzer
   * 3B baskı ürünlerin ortalama fiyatına göre seçildi. Ölçü ya da
   * ayrıntı değişince fiyat maliyetle aynı oranda değişir (pricing.ts).
   */
  piyasaFiyati: number;
  /** Müşterinin dosya yüklemesi şart mı (litofanda fotoğraf) */
  dosyaGerekli?: { giris: string; uyari: string };
  teslim: string;
  /** Ürün sayfasında öne çıkan üç özellik */
  vurgular: { baslik: string; metin: string }[];
  /** Ürün sayfasındaki görsellerin altyazıları — sayısı kadar görsel aranır */
  gorseller: string[];
  /**
   * Özelleştirme animasyonu var mı (_gorsel/<id>.mp4): ayarlar değiştikçe
   * ürünün aldığı biçimler, ev ortamında çizilmiş kısa döngü
   * (scripts/urun-renderleri.py --animasyon).
   */
  animasyon?: boolean;
  ciktilar: TasarimCiktisi[];
  anahtarKelimeler: string[];
  /**
   * Ürün satırının bağlanacağı mağaza etiketleri (slug). Ör. yılbaşı
   * araçları "koleksiyon-yilbasi" ile yılbaşı koleksiyonunda ve ana
   * sayfa vitrininde görünür. Satır ilk açılırken bağlanır.
   */
  etiketler?: string[];
  /**
   * Model başka bir tasarımcının açık lisanslı eseriyse künyesi: ürün
   * sayfasında gösterilir (CC lisansları ad, bağlantı ve değişiklik
   * notu ister).
   */
  kaynak?: { eser: string; tasarimci: string; adres: string; lisans: string; lisansAdres: string; degisiklik: string };
}

/** Etiket ilk kez açılırken kullanılacak adlar */
export const ETIKET_ADLARI: Record<string, string> = Object.fromEntries(KOLEKSIYONLAR.map((k) => [k.slug, k.ad]));

/** Araçların ortak mağaza kategorisi — eşleşen kategori yoksa buraya düşer */
export const TASARIM_KATEGORISI = {
  slug: "kisiye-ozel-tasarim",
  ad: "Kendin Tasarla",
  aciklama:
    "Ölçüsünü, biçimini ve ayrıntılarını sizin belirlediğiniz ürünler. Tasarım aracında kurduğunuz model, atölyede birebir üretilir.",
};

/**
 * Renkli baskı çıktıları (public/tasarim-araclari/_adjy/renkli.js; atölye
 * kipinde, her araçta).
 *
 *   üretim projesi → basılan dosya. Aracın baskı yönündeki parça
 *           STL'lerinden kurulur (aşağıdaki "stl" çıktıları), sipariş
 *           adedi kadar dizilir. Tek tablaya sığıyorsa tek tabla (farklı
 *           renkte parçalar nesne nesne basılır); sığmıyorsa tek renkli
 *           parçalar rengine göre ayrı tablada, çok renkli nesneler
 *           ("nesne" adı aynı olan STL'ler) kendi tablasında. Filament
 *           renkleri ve yazıcı profili içinde.
 *   paket → modelin ekrandaki (montajlı) duruşu: renk başına STL + renk
 *           listesi. Bu duruş basılmaz; renkleri görmek içindir.
 */
export const RENKLI_3MF_SECICI = "#adjy-renkli-3mf";
export const RENKLI_PAKET_SECICI = "#adjy-renkli-paket";

const RENKLI_PAKET: TasarimCiktisi = {
  ad: "Renkli baskı paketi (3MF + renk STL'leri)",
  sec: RENKLI_PAKET_SECICI,
  tur: "stl",
};

const CAD_EKLERI = (onEk: string): TasarimCiktisi[] => [
  { ad: "OBJ", sec: `${onEk}obj`, tur: "cad" },
  { ad: "GLB", sec: `${onEk}glb`, tur: "cad" },
  { ad: "DXF", sec: `${onEk}dxf`, tur: "cad" },
  { ad: "OpenSCAD", sec: `${onEk}scad`, tur: "cad" },
];

export const TASARIM_ARACLARI: TasarimAraci[] = [
  {
    id: "saksi",
    ad: "Ölçüye Özel Burgulu Saksı",
    ozet: "Bitkinize göre çap ve boy; dilimleri ve burgusu sizden, alt tabağı yerine kilitlenir.",
    aciklama:
      "Dilimli, burgulu gövdesi ve yerine kilitlenen alt tabağıyla saksı. Çapı bitkinize, yüksekliği rafınıza göre ayarlayın; dilim sayısı ve burgu açısıyla dokuyu kendiniz kurun. Alt tabak fazla suyu tutar, gövdeye çevirerek oturur.",
    ayarlar: ["Çap ve yükseklik", "Dilim sayısı ve derinliği", "Burgu açısı", "Malzeme ve renk"],
    kategoriler: ["vazo-saksi-saksilar", "vazo-saksi"],
    malzeme: "PLA",
    varsayilan: { kutleG: 509, sureSaat: 8.4 },
    enUcuz: { kutleG: 101, sureSaat: 2 },
    sinir: { kutleG: [60, 2500], sureSaat: [1, 45] },
    piyasaFiyati: 1199,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Bitkinize göre ölçü", metin: "Çapı 8 ile 22, yüksekliği 8 ile 24 santim arasında santim santim seçersiniz; saksı rafınıza ve bitkinizin köküne göre üretilir." },
      { baslik: "Dokuyu siz kurarsınız", metin: "Dilim sayısı ve burgu açısı gövdenin karakterini belirler: düz yivli de olur, sarmal da." },
      { baslik: "Kilitlenen alt tabak", metin: "Alt tabak gövdeye çevrilerek oturur ve fazla suyu tutar; saksıyı taşırken düşmez." },
    ],
    gorseller: ["Evde: masanın üstünde, kırmızı", "Sarmal doku, gri", "Sık yivli doku, beyaz", "Büyük boy, siyah", "Orta boy, kırmızı"],
    animasyon: true,
    ciktilar: [
      { ad: "Saksı STL", sec: "#btn-stl-planter", tur: "stl" },
      { ad: "Alt tabak STL", sec: "#btn-stl-tray", tur: "stl" },
      RENKLI_PAKET,
      { ad: "İmalat anteti (SVG)", sec: "#btn-modal-download-svg", tur: "belge" },
      { ad: "Maliyet tablosu (CSV)", sec: "#btn-csv-export", tur: "belge" },
      ...CAD_EKLERI("#btn-exp-"),
    ],
    anahtarKelimeler: ["ölçüye özel saksı", "dokulu saksı", "alt tabaklı saksı", "3d baskı saksı"],
  },
  {
    id: "avize",
    ad: "Dalgalı Sarkıt Avize",
    ozet: "Işığı dalgalarından süzen sarkıt; çapı, burgusu ve duyu odanıza göre.",
    aciklama:
      "Işığı dilimlerinden süzen, tek parça basılan avize gövdesi. Çapı ve yüksekliği odanıza göre seçin; dalga sıklığı ve burgu açısı gölgenin karakterini belirler. E27 ya da E14 duya göre üretilir, ışığın nasıl görüneceğini sipariş vermeden önce modelde görürsünüz.",
    ayarlar: ["Çap ve yükseklik", "Dalga ve burgu", "Dilim sayısı", "E27 / E14 duy", "Malzeme"],
    kategoriler: ["aydinlatma-sarkit", "aydinlatma-masa-gece", "aydinlatma"],
    malzeme: "PLA",
    varsayilan: { kutleG: 216, sureSaat: 15.6 },
    enUcuz: { kutleG: 113.5, sureSaat: 9.56 },
    sinir: { kutleG: [60, 900], sureSaat: [3, 60] },
    ekMaliyet: 110,
    ekMaliyetAciklamasi: "Duy ve ampul",
    piyasaFiyati: 1399,
    teslim: "Sipariş sonrası üretilir, 4–6 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Işık dilimlerden süzülür", metin: "Gövde tek parça ve ince cidarlı basılır; ışık dalgaların arasından yumuşayarak geçer." },
      { baslik: "Odanıza göre ölçü", metin: "Çapı 14 ile 25, yüksekliği 15 ile 25 santim arasında seçersiniz; dalga ve burgu sizin elinizde." },
      { baslik: "Duyu ve ampulü birlikte", metin: "E27 ya da E14 duya göre üretilir; duy ve ampul kutudan çıkar." },
    ],
    gorseller: ["Evde: yemek masasının üstünde asılı", "Mimari plise, mutfakta", "Yalın silindir, başucunda", "Kompakt, E14, pencere önünde", "Klasik dalga, E27"],
    animasyon: true,
    ciktilar: [
      { ad: "Avize STL", sec: "#btn-export-stl", tur: "stl" },
      RENKLI_PAKET,
      { ad: "İmalat anteti (SVG)", sec: "#btn-export-svg", tur: "belge" },
      { ad: "Üretim reçetesi (CSV)", sec: "#btn-export-csv", tur: "belge" },
      ...CAD_EKLERI("#btn-export-"),
    ],
    anahtarKelimeler: ["ölçüye özel avize", "3d baskı avize", "sarkıt lamba", "dalgalı abajur"],
  },
  {
    id: "kelepce-askilik",
    ad: "Masa Kelepçeli Kulaklık Askısı",
    ozet: "Masayı delmeden kenarına sıkılır; raylarına kulaklık kancası, telefon standı, cep ve kablo tarağı takılır.",
    aciklama:
      "Masayı delmeden, kenarına kelepçeyle tutunan modüler bir istasyon. Masa kalınlığınızı girin, kelepçe ona göre açılsın. Yan paneldeki ve masa üstündeki raylara istediğiniz modülü sürün: kulaklık kancası, kablosuz kulaklık kutusuna göre ayarlanan cep, şarj kablosu boşluklu telefon standı, kablo tarağı, bardak tutucu, kalemlik, çanta kancası ve tepsi. Modüller sonradan çıkarılır, yeri değiştirilir, yenisi eklenir. Geniş baskı pabucu masayı çizmeden tutar.",
    ayarlar: ["Masa kalınlığı", "Masa kenarı kurgusu", "Modüller ve ölçüleri", "Model ve malzeme"],
    kategoriler: ["masa-ofis-standlar", "ofis-aksesuarlari"],
    malzeme: "PETG",
    // Varsayılan: Modüler Ray, yan panelde kulaklık + cep + kablo tarağı,
    // masa üstünde telefon standı
    varsayilan: { kutleG: 194, sureSaat: 5.2 },
    enUcuz: { kutleG: 165.7, sureSaat: 4.52 },
    sinir: { kutleG: [40, 700], sureSaat: [1, 18] },
    piyasaFiyati: 749,
    teslim: "Sipariş sonrası üretilir, 2–4 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Masanızı delmez", metin: "Kelepçe masanın kenarına vidayla sıkılır; iz bırakmadan sökülür, başka masaya taşınır." },
      { baslik: "Takılıp çıkarılan modüller", metin: "Kulaklık kancası, telefon standı, ayarlı cep ve kablo tarağı raylara yandan sürülür; modül ekler, çıkarır, sırasını değiştirirsiniz." },
      { baslik: "Masa kenarınıza göre", metin: "Yan panel masa kenarından sarkar, masa üstü ray tablanın üstünde kalır; ikisini birlikte ya da ayrı kullanırsınız." },
    ],
    gorseller: ["Evde: çalışma masasının kenarında, kulaklıkla", "Derin kancalı model, çanta askısıyla", "Kafes gövdeli model", "Stüdyo modeli", "Üst beşik ve alt kanca"],
    animasyon: true,
    ciktilar: [
      { ad: "Gövde STL", sec: "#btn-stl-body", tur: "stl" },
      { ad: "Vida STL", sec: "#btn-stl-screw", tur: "stl" },
      { ad: "Pabuç STL", sec: "#btn-stl-pad", tur: "stl" },
      { ad: "Modüller STL", sec: "#btn-stl-moduller", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Tüm set, tek tabla (STL)", sec: "#btn-stl-platter", tur: "cad" },
      { ad: "İmalat anteti (SVG)", sec: "#btn-export-svg", tur: "belge" },
      { ad: "Yük ve maliyet (CSV)", sec: "#btn-export-csv", tur: "belge" },
      ...CAD_EKLERI("#btn-export-"),
    ],
    anahtarKelimeler: ["kulaklık askısı", "masa kelepçesi", "masa altı askı", "çanta askısı"],
  },
  {
    id: "pcb-kutu",
    ad: "Ölçüye Özel Elektronik Kutusu",
    ozet: "Kartınızın ölçüsünde, USB ve güç kesitleri yerinde, vidalı kapaklı muhafaza.",
    aciklama:
      "Elektronik kartınız için vidalı kapaklı kutu. Kartın enini, boyunu ve gereken iç yüksekliği girin; USB, güç ve anten kesitlerini hangi duvarda istiyorsanız oraya yerleştirin. Pirinç vida yuvaları gövdeye gömülü gelir, kapak defalarca açılıp kapanabilir.",
    ayarlar: ["Kart ölçüsü ve iç yükseklik", "USB ve yan kesitler", "Havalandırma", "Vida yuvası ve malzeme"],
    kategoriler: ["teknik-parcalar", "ofis-aksesuarlari"],
    malzeme: "PETG",
    varsayilan: { kutleG: 76, sureSaat: 4.2 },
    enUcuz: { kutleG: 32.3, sureSaat: 1.79 },
    sinir: { kutleG: [15, 700], sureSaat: [0.8, 40] },
    ekMaliyet: 40,
    ekMaliyetAciklamasi: "Pirinç yuvalar, vidalar ve ayaklar",
    piyasaFiyati: 649,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Kartınıza göre ölçü", metin: "Kartın enini, boyunu ve gereken iç yüksekliği girersiniz; kutu tam ona göre çıkar." },
      { baslik: "Kesitler yerinde", metin: "USB, güç, anten ve ağ kesitlerini istediğiniz duvara, istediğiniz konuma yerleştirirsiniz." },
      { baslik: "Defalarca açılır", metin: "Kapak pirinç vida yuvalarına vidalanır; plastik diş gibi birkaç açışta sıyırmaz." },
    ],
    gorseller: ["Evde: çalışma masasında, kapağı kapalı", "Kompakt sensör kutusu", "Geniş denetleyici kutusu", "Güç kaynağı kutusu", "Kredi kartı boyutunda karta kutu"],
    animasyon: true,
    ciktilar: [
      { ad: "Alt kutu STL", sec: "#btn-dl-base-stl", tur: "stl" },
      { ad: "Kapak STL", sec: "#btn-dl-lid-stl", tur: "stl" },
      RENKLI_PAKET,
      { ad: "İmalat anteti (SVG)", sec: "#btn-dl-svg", tur: "belge" },
      { ad: "Malzeme listesi (CSV)", sec: "#btn-dl-csv", tur: "belge" },
      ...CAD_EKLERI("#btn-dl-"),
    ],
    anahtarKelimeler: ["pcb kutusu", "elektronik kutu", "raspberry pi kutu", "esp32 muhafaza"],
  },
  {
    id: "litofan-lamba",
    ad: "Fotoğraflı Litofan Lamba",
    ozet: "Kapalıyken düz beyaz; ışığı yakınca fotoğrafınız gövdenin içinden belirir.",
    aciklama: "Işık kapalıyken düz beyaz bir gövde; yanınca fotoğrafınız kabartmanın içinden belirir. Silindir, kavisli panel, altıgen ya da ay küre formunu seçin, altına isim ve tarih ekleyin, sonucu ışığı açıp kapatarak modelde görün. E14, E27 ya da USB LED duylu, çevirip kilitlenen tabanıyla gelir.",
    ayarlar: ["Fotoğrafınız", "Form: silindir, panel, altıgen, ay küre", "Alt yazı ve tarih", "Duy: E14, E27, USB LED", "Çap ve yükseklik"],
    kategoriler: ["aydinlatma-litofan", "aydinlatma"],
    malzeme: "PLA",
    varsayilan: { kutleG: 250, sureSaat: 9 },
    enUcuz: { kutleG: 94, sureSaat: 3.73 },
    sinir: { kutleG: [80, 900], sureSaat: [3, 40] },
    ekMaliyet: 145,
    ekMaliyetAciklamasi: "Duy (E14, E27 ya da USB LED), kablo ve ampul",
    piyasaFiyati: 1099,
    dosyaGerekli: {
      giris: "Fotograf_Yukle",
      uyari: "Lamba fotoğrafınızla üretilecek. Sepete eklemeden önce kendi fotoğrafınızı yükleyin.",
    },
    teslim: "Sipariş sonrası üretilir, 4–6 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Fotoğrafınız ışıkta belirir", metin: "Lamba kapalıyken düz beyaz bir gövdedir; yandığında fotoğrafınız kabartmanın içinden ortaya çıkar." },
      { baslik: "Sonucu önceden görürsünüz", metin: "Fotoğrafı yükleyip ışığı açar kapatırsınız; lamba nasıl görünecekse modelde öyle görünür." },
      { baslik: "Dört form, kendi ölçünüz", metin: "Silindir, panel, altıgen ya da ay küre; çevirip kilitlenen tabanla." },
    ],
    gorseller: ["Fotoğrafınız gece ışığında, yatak başucunda", "Işık kapalı ve açık hali", "Altıgen form, altı yüzü çepeçevre", "Kavisli panel, yatay fotoğraf için", "Ay küre form, çocuk odasında", "Kabartma yazı ve siyah taban", "Kutudan çıkanlar: gövde, taban, duy, ampul, kablo"],
    animasyon: true,
    ciktilar: [
      { ad: "Litofan gövde STL", sec: "#btn-dl-litho-stl", tur: "stl" },
      { ad: "Taban STL", sec: "#btn-dl-base-stl", tur: "stl" },
      RENKLI_PAKET,
      { ad: "İmalat anteti (SVG)", sec: "#btn-dl-antet-svg", tur: "belge" },
      { ad: "Metraj tablosu (CSV)", sec: "#btn-dl-metraj-csv", tur: "belge" },
      { ad: "OpenSCAD", sec: "#btn-dl-scad", tur: "cad" },
    ],
    etiketler: ["koleksiyon-kisiye-ozel"],
    anahtarKelimeler: ["litofan lamba", "fotoğraflı lamba", "kişiye özel gece lambası", "hediye lamba"],
  },
  {
    id: "nfc-qr",
    ad: "NFC'li QR Kod Standı",
    ozet: "Telefonu yaklaştırınca ya da kodu okutunca menünüz, Wi-Fi'niz ya da sosyal medya hesabınız açılır.",
    aciklama:
      "Telefonu yaklaştırınca ya da kodu okutunca bağlantınızı açan masa standı ve anahtarlık. Bağlantıyı ve yazıyı girin, gövde şeklini ve renk çiftini seçin; QR kod kabartma olarak, iki renkle basılır. Plaka yarıklı taban bloğuna oturur, NFC çıkartması arkadaki cebe yapışır. Kafe menüsü, otel Wi-Fi'si, sosyal medya için.",
    ayarlar: ["Bağlantı ve yazılar", "Logo (PNG, JPG, SVG)", "Stand ya da anahtarlık", "Stand tabanı: blok ya da iki ayak", "Gövde şekli ve ölçü", "Beş yıldız ve NFC simgesi", "Renk çifti"],
    kategoriler: ["masa-ofis-standlar", "ofis-aksesuarlari"],
    malzeme: "PLA",
    varsayilan: { kutleG: 62, sureSaat: 1.46 },
    enUcuz: { kutleG: 10, sureSaat: 0.24 },
    sinir: { kutleG: [8, 250], sureSaat: [0.2, 6] },
    ekMaliyet: 17,
    ekMaliyetAciklamasi: "NFC etiketi",
    piyasaFiyati: 399,
    teslim: "Sipariş sonrası üretilir, 2–4 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Yaklaştır ya da okut", metin: "İçine gömülü NFC etiketi telefon yaklaşınca, kabartma QR kod kamera tutulunca bağlantınızı açar." },
      { baslik: "Logonuz kabartma", metin: "Logonuzu yükleyin; QR ile, yazıyla ya da tek başına basılır." },
      { baslik: "Stand ya da anahtarlık", metin: "Masa standı; otel, kalkan ya da altıgen anahtarlık." },
    ],
    gorseller: ["Kafede: masanın üstünde, menü standı", "Otel madalyonu, altın ve siyah", "Anahtarlık, gri ve siyah", "Altıgen stand, mavi ve beyaz", "Yatay kart, beyaz ve siyah", "Kalkan üye kartı, altın ve siyah", "Kafe masası standı, siyah ve altın", "Klinik resepsiyonu: beyaz plaka, beyaz taban", "Anahtarlık koleksiyonu", "Yalnız logo: kemer stand ve anahtarlık, mor", "Anahtarlıklar ve içine konan NFC etiketleri", "Renk seçenekleri, taban bloklu"],
    animasyon: true,
    ciktilar: [
      { ad: "Tekil üretim STL", sec: "#btn-dl-stl-unit", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Tabla dizilimi STL", sec: "#btn-dl-stl-plate", tur: "cad" },
      { ad: "İmalat anteti (SVG)", sec: "#btn-dl-antet-svg", tur: "belge" },
      { ad: "Maliyet tablosu (CSV)", sec: "#btn-dl-b2b-csv", tur: "belge" },
      ...CAD_EKLERI("#btn-dl-"),
    ],
    anahtarKelimeler: ["nfc stand", "qr menü standı", "qr kodlu anahtarlık", "kafe menü qr", "logolu nfc anahtarlık", "otel anahtarlığı", "nfc kartvizit"],
  },
  {
    id: "lazer-uv-fikstur",
    ad: "Lazer ve UV Baskı Hizalama Fikstürü",
    ozet: "Ürününüzün ölçüsüne göre çok yuvalı, masaya oturan kalıp.",
    aciklama:
      "Lazer markalama ve UV baskıda ürünleri her seferinde aynı yere koymak için yuvalı tabla. Ürününüzün ölçüsünü girin ya da modelini yükleyin, satır ve sütun sayısını seçin; fikstür optik masanızın M6 delik aralığına göre üretilir. Kart, kalem, jeton ya da kendi parçanız için.",
    ayarlar: ["Ürün şekli ve ölçüsü", "Satır ve sütun", "Masa delik aralığı", "Kendi modeliniz", "Malzeme"],
    kategoriler: ["teknik-parcalar", "ofis-aksesuarlari"],
    malzeme: "PETG-CF",
    varsayilan: { kutleG: 97.3, sureSaat: 2.97 },
    enUcuz: { kutleG: 24.1, sureSaat: 0.75 },
    sinir: { kutleG: [24, 2500], sureSaat: [0.7, 60] },
    piyasaFiyati: 999,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Her seferinde aynı yer", metin: "Ürünler yuvalara oturur; markalama ya da baskı her parçada aynı noktaya düşer." },
      { baslik: "Ürününüze göre yuva", metin: "Kart, kalem, jeton için ölçü girersiniz; şekli farklıysa modelini yükler, yuvayı ondan çıkarırsınız." },
      { baslik: "Masanıza oturur", metin: "Tabla M6 delikli optik masaların 25 ve 50 mm aralığına göre delinir; vidalayıp çalışmaya başlarsınız." },
    ],
    gorseller: ["Atölyede: tezgâhın üstünde, kart fikstürü", "Kalem fikstürü, altı yuvalı", "Jeton fikstürü, dokuz yuvalı", "Matara fikstürü, iki yuvalı", "Kart fikstürü, ahşap kartlarla"],
    animasyon: true,
    ciktilar: [
      { ad: "Fikstür STL", sec: "#btnExportSTL", tur: "stl" },
      RENKLI_PAKET,
      { ad: "LightBurn şablonu (SVG)", sec: "#btnExportPureLB", tur: "belge" },
      { ad: "İmalat anteti + LightBurn (SVG)", sec: "#btnExportDualSVG", tur: "belge" },
      { ad: "Teklif tablosu (CSV)", sec: "#btnExportCSV", tur: "belge" },
      { ad: "DXF", sec: "#btnExportDXF", tur: "cad" },
      { ad: "OpenSCAD", sec: "#btnExportSCAD", tur: "cad" },
    ],
    anahtarKelimeler: ["lazer fikstür", "uv baskı kalıbı", "lazer markalama jig", "hizalama kalıbı"],
  },
  {
    id: "mimari-maket",
    ad: "Ölçekli Mimari Maket",
    ozet: "Binanızı ölçeğiyle, kat kat ayrılan bir maket olarak kurun.",
    aciklama:
      "Kat kat basılan, köşe pimleriyle üst üste oturan bina maketi. Binanın enini, boyunu, kat sayısını ve ölçeği girin; balkon çıkması ve pencere oranıyla cepheyi kurun. Kendi 3B modeliniz varsa yükleyin, aynı şekilde katlara ayrılsın. Sunum ve yarışma maketi için.",
    ayarlar: ["Ölçek", "Bina ölçüsü ve kat sayısı", "Balkon ve pencere oranı", "Kendi modeliniz"],
    kategoriler: ["maket-cagdas", "mimari-maket"],
    malzeme: "PLA",
    varsayilan: { kutleG: 644, sureSaat: 16.6 },
    enUcuz: { kutleG: 9.6, sureSaat: 0.2 },
    sinir: { kutleG: [9, 12500], sureSaat: [0.2, 320] },
    piyasaFiyati: 2699,
    teslim: "Sipariş sonrası üretilir; kat sayısına göre 5–10 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Kat kat ayrılır", metin: "Her kat ayrı basılır ve köşe pimleriyle üst üste oturur; maketi açıp içini gösterebilirsiniz." },
      { baslik: "Ölçek sizden", metin: "1:50'den 1:500'e ölçeği seçersiniz; bina ölçüsünü metre olarak girersiniz, maket ona göre küçülür." },
      { baslik: "Kendi modeliniz de olur", metin: "Revit, Rhino ya da SketchUp'tan çıkardığınız modeli yüklersiniz; aynı şekilde katlara bölünür." },
    ],
    gorseller: ["Mimarın masasında: konut bloğu", "Ofis kulesi, 1:500", "Pavyon, 1:100", "Karma kullanım, 1:200", "Konut bloğu, 1:200"],
    animasyon: true,
    ciktilar: [
      { ad: "Tüm katlar, ayrı ayrı (STL)", sec: "#btn-download-all-stl", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Tabla dizilimi, tek dosya (STL)", sec: "#btn-exp-plate-stl", tur: "cad" },
      { ad: "Tam istif, tek dosya (STL)", sec: "#btn-exp-stacked-stl", tur: "cad" },
      { ad: "İmalat anteti (SVG)", sec: "#btn-download-svg", tur: "belge" },
      { ad: "Teklif tablosu (CSV)", sec: "#btn-download-csv", tur: "belge" },
      ...CAD_EKLERI("#btn-exp-"),
    ],
    anahtarKelimeler: ["mimari maket", "ölçekli bina maketi", "3d baskı maket", "yarışma maketi"],
  },
  {
    id: "moduler-dolap",
    ad: "Oda ve Mobilya Maketi",
    ozet: "Mutfağınızı, salonunuzu ya da gardırobunuzu ölçekli maket olarak kurun.",
    aciklama:
      "Odanızın küçültülmüş hâli: duvarları, dolapları, tezgâhı ve sehpasıyla. Odayı seçin, ölçeği belirleyin, modülleri yerleştirip ölçülerini ayarlayın. Her dolap ayrı bir parça olarak basılır ve odaya oturur — mobilya planını elinizde tutarak görmek ya da bir projeyi sunmak için.",
    ayarlar: ["Oda tipi ve ölçek", "Dolap, tezgâh ve sehpa modülleri", "Modül ölçüleri ve yerleşimi", "Yüzey renkleri"],
    kategoriler: ["mimari-maket"],
    bolumler: ["mobilya"],
    malzeme: "PLA",
    varsayilan: { kutleG: 288, sureSaat: 6.3 },
    enUcuz: { kutleG: 142.1, sureSaat: 3.52 },
    sinir: { kutleG: [20, 3000], sureSaat: [0.5, 80] },
    piyasaFiyati: 1099,
    teslim: "Sipariş sonrası üretilir; modül sayısına göre 4–8 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Odanız avucunuzda", metin: "Mutfağı, salonu ya da gardırobu ölçekli olarak kurarsınız; mobilya planını elinizde çevirerek görürsünüz." },
      { baslik: "Modül modül", metin: "Dolap, tezgâh ve sehpaları tek tek ekler, ölçülerini ayarlar, odaya yerleştirirsiniz." },
      { baslik: "Her parça ayrı", metin: "Dolaplar odadan ayrı basılır ve yerine oturur; yerlerini değiştirip başka bir dizilimi deneyebilirsiniz." },
    ],
    gorseller: ["Evde: masanın üstünde, mutfak maketi", "Salon ve sehpa", "Yatak odası ve gardırop", "Çalışma odası ve kitaplık", "Mutfak"],
    animasyon: true,
    ciktilar: [
      { ad: "Tam set STL", sec: "#btnExportAllSTL", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Dolap gövdeleri STL", sec: "#btnExportCabinetsSTL", tur: "cad" },
      { ad: "Sehpa ve tezgâh STL", sec: "#btnExportTablesSTL", tur: "cad" },
      { ad: "Zemin ve duvarlar STL", sec: "#btnExportRoomShellSTL", tur: "cad" },
      { ad: "İmalat paftası (SVG)", sec: "#btnExportSVG", tur: "belge" },
      { ad: "Modül ve maliyet (CSV)", sec: "#btnExportCSV", tur: "belge" },
      { ad: "1:1 kesim listesi (CSV)", sec: "#btnExportCutlistCSV", tur: "belge" },
      { ad: "Proje dosyası (JSON)", sec: "#btnExportConfigJson", tur: "cad" },
    ],
    anahtarKelimeler: ["oda maketi", "mutfak maketi", "mobilya maketi", "ölçekli dolap maketi"],
  },
  {
    id: "organizator",
    ad: "Çekmece Düzenleyici ve Duvar Izgarası",
    ozet: "Çekmecenizin iç ölçüsüne milimetresine oturan, kutuları kaymayan düzen sistemi.",
    aciklama:
      "Çekmecenizin iç genişliğini ve derinliğini girin; taban ızgarası o ölçüye göre kurulur, kutular ızgaradaki yuvalarına oturur ve çekmeceyi açıp kapatırken kaymaz. Kutuların yerini, boyunu ve iç bölmelerini modelin üstünde kendiniz düzenlersiniz. Büyük çekmecelerde taban birkaç parça hâlinde basılır ve papyon kilitlerle birbirine geçer. Aynı sistemin duvar tipi de var: duvara vidalanan ızgara panolar ve üstüne asılan kutular.",
    ayarlar: ["Çekmece ya da duvar ölçüsü", "Kutu yüksekliği", "Kutu yerleşimi ve iç bölmeler", "Hücre boyu"],
    kategoriler: ["duzen-kutular", "duzen-depolama", "masa-ofis-duzenleyiciler"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 2817, sureSaat: 56.5 },
    enUcuz: { kutleG: 165.8, sureSaat: 3.33 },
    // En küçük: 15 × 15 cm taban, kutusuz. En büyük: 120 × 90 cm duvar, tam dolu.
    sinir: { kutleG: [25, 27000], sureSaat: [0.5, 520] },
    piyasaFiyati: 5699,
    teslim: "Sipariş sonrası üretilir; ölçüye ve kutu sayısına göre 5–15 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Milimetresine oturur", metin: "Çekmecenizin iç ölçüsünü milimetre olarak girersiniz; taban o ölçüye göre üretilir, kenarda kalan boşluk kör şeritlerle kapatılır." },
      { baslik: "Kutular kaymaz", metin: "Her kutu tabandaki yuvasına oturur; çekmeceyi hızlı çekseniz de yerinde kalır. Yerlerini dilediğiniz zaman değiştirirsiniz." },
      { baslik: "Yerleşimi siz kurarsınız", metin: "Kutuları tek tek ekler, siler, içlerine bölme koyarsınız; büyük, küçük ve bölmeli kutular aynı çekmecede yan yana durur." },
    ],
    gorseller: ["Evde: komodinin çekmecesinde", "Evde: duvar ızgarası, tezgâhın üstünde", "Üstten: kutu yerleşimi", "Duvar ızgarası ve askılı kutular", "Küçük çekmece, 33 × 28 cm", "Çekmece organizeri, 59 × 48 cm"],
    animasyon: true,
    ciktilar: [
      { ad: "Tabla ve kilit STL", sec: "#exPlates", tur: "stl" },
      { ad: "Kutular STL", sec: "#exBins", tur: "stl" },
      RENKLI_PAKET,
      { ad: "İmalat anteti (SVG)", sec: "#exSvg", tur: "belge" },
      { ad: "Parça listesi (CSV)", sec: "#exCsv", tur: "belge" },
      { ad: "Ürün görseli (PNG)", sec: "#exPng", tur: "cad" },
    ],
    anahtarKelimeler: ["çekmece organizeri", "ölçüye özel çekmece düzenleyici", "çekmece içi kutu", "duvar ızgarası", "askılı kutu"],
  },
  {
    id: "araba-yolu",
    ad: "Oyuncak Araba Pisti",
    ozet: "Virajı, rampası ve loopingi sizden: tek parça yol ya da uç uca eklenen bütün bir pist.",
    aciklama:
      "Kutudan çıkan 1:64 ölçekli oyuncak arabalar için yol parçası. Viraj, düz yol, rampa ya da looping seçin; virajın yarıçapını, dönüş açısını, ne kadar yükselip ineceğini, dış kenarın ne kadar yatacağını ve korkuluğunu, loopingin çapını siz belirleyin. Parçaları uç uca ekleyip çıkararak, sırasını değiştirerek kendi pistinizi kurabilir ya da oval, dört köşe, tepe ve looping atlayışı gibi hazır yollardan biriyle başlayabilirsiniz. Uçlar her parçada düz kalır: parçaları birbirine kilitleyen bağlantı parçaları da yolla birlikte basılır (isterseniz yedekleriyle) ya da geçmeli uçla parçalar doğrudan birbirine geçer. Yükselen ve yatık parçalar kendi ayaklarıyla masada durur.",
    ayarlar: ["Hazır yol ya da tek parça", "Kendi yolun: parça ekleme, çıkarma, sıralama, geri alma (12 parçaya kadar)", "Viraj, düz, rampa ya da looping", "Yarıçap, açı, uzunluk, looping çapı", "Yükselme, iniş, yan yatış ve dış kenar korkuluğu", "Kenar yüksekliği ve bağlantı", "Bağlantı parçaları ve yedek adedi", "Renk"],
    kategoriler: ["koleksiyon-kisiye-ozel", "hediye"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 24, sureSaat: 0.8 },
    enUcuz: { kutleG: 6.1, sureSaat: 0.35 },
    // En küçük: 60 mm düz, alçak kenar. Tek parçanın en büyüğü Ø240 looping (142 g, 3,7 sa);
    // uç uca en çok 12 parça: hazır yollar 47–193 g, 12 büyük parça ≈ 1,5 kg.
    sinir: { kutleG: [5, 1700], sureSaat: [0.3, 48] },
    piyasaFiyati: 299,
    teslim: "Sipariş sonrası üretilir, 2–4 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Pistinizi siz çizin", metin: "Parçaları uç uca ekleyip bütün pisti ekranda kurarsınız; virajın yarıçapını ve açısını derece derece seçer, pistin kapanıp kapanmadığını hemen görürsünüz." },
      { baslik: "Virajdan fırlamaz", metin: "Dış kenar yarış pistlerindeki gibi yatar, kenarlar yükseltilebilir; hızlı giren araba yolda kalır." },
      { baslik: "Uçlar her zaman oturur", metin: "Parça ne kadar yükselse ya da yatsa da uçları düzdür: diğer parçalara takılır, yükselen ucu kendi ayaklarıyla durur." },
    ],
    gorseller: ["Evde: çocuk odasında, halının üstünde", "Oval pist: 4 parça, kendi üstüne kapanır", "Eğimli viraj, 90°", "Sarmal: dönerek yükselen viraj", "Tepe: çıkış, düz yol, iniş, siyah", "Korkuluklu viraj: dış kenar ortada yükselir", "Looping atlayışı: iniş, düz yol ve Ø200 mm looping"],
    animasyon: true,
    ciktilar: [
      { ad: "Yol parçaları STL (çok parçada ZIP)", sec: "#hw-stl", tur: "stl" },
      { ad: "Bağlantı parçaları STL", sec: "#hw-baglayici-stl", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Parça bilgisi (CSV)", sec: "#hw-csv", tur: "belge" },
    ],
    etiketler: ["koleksiyon-oyun-odasi"],
    anahtarKelimeler: ["oyuncak araba yolu", "hot wheels yol parçası", "hot wheels viraj", "araba pisti", "1:64 araba yolu", "rampa", "looping", "araba yolu looping"],
  },
  // ---------------- YILBAŞI ----------------
  {
    id: "isimli-yilbasi-susu",
    ad: "İsimli Yılbaşı Süsü",
    ozet: "Adı yazılı, iki renkli ağaç süsü; şekli ve renkleri sizden.",
    aciklama:
      "Ağaca, kapıya ya da hediye paketinin üstüne kişiye özel yılbaşı süsü. Top, yıldız, çam ağacı, çan ya da kalp şeklini seçin; ismi ve alt satıra yılı ya da kısa bir sözü yazın. Yazı süsün içine kendiliğinden sığar, Türkçe harfler olduğu gibi basılır; yuvarlak, el yazısı ve modern yazı tipleri arasından seçebilirsiniz. Gövde ve kabartma yazı ayrı renkte basılır; isterseniz kenarı da yazı renginde bir çerçeveyle çevrilir. Asmak için halka ya da delik; masada durması için ayrı basılan ayak. Bölmeli kutuda süs seti için Yılbaşı Hediye Kutusu'na bakın.",
    ayarlar: ["Top, yıldız, çam, çan, kalp, madalyon, rozet ya da aile çelengi", "Motif: yıldız, geyik, çam, kar tanesi, hediye, pati", "Kendi logonuz ya da çiziminiz", "İsim ve alt satır, sürükleyerek yerleştirme", "Askı: halka, delik ya da masa ayağı", "Gövde ve yazı rengi"],
    kategoriler: ["yilbasi-susler", "yilbasi", "hediye-yilbasi", "hediye"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 28.8, sureSaat: 1.03 },
    enUcuz: { kutleG: 3.4, sureSaat: 0.32 },
    // En küçük: 50 mm yıldız, 2,4 mm; üst sınır atölyedeki eski kutulu setler için
    sinir: { kutleG: [3, 320], sureSaat: [0.3, 10] },
    piyasaFiyati: 279,
    teslim: "Sipariş sonrası üretilir, 1–3 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "İsim süsün içine sığar", metin: "Yazıyı yazdıkça süs kendini ayarlar: harfler şeklin içine, çerçeveye değmeden yerleşir. Türkçe harfler olduğu gibi basılır." },
      { baslik: "İki renk, kabartma yazı", metin: "Gövde ve yazı ayrı renkte basılır; yazı ve çerçeve gövdenin üstünde kabarık durur, dokununca hissedilir." },
      { baslik: "Hediyenin üstüne de olur", metin: "Halkasıyla ağaca, deliğiyle kurdeleye; askısız seçerseniz hediye paketinin üstüne ya da masaya." },
    ],
    gorseller: ["Evde: masanın üstünde, kırmızı ve altın", "Yıldız: ilk yılbaşı, mor yazı", "Çam ağacı: Mutlu Yıllar", "Kalp: iki isim, el yazısı", "Kemer süs: el yazısıyla aile adı, altın yazı", "Ağaçta: kar taneli isim süsü"],
    animasyon: true,
    ciktilar: [
      { ad: "Gövde STL", sec: "#yb-stl-govde", tur: "stl", nesne: "Süs" },
      { ad: "Yazı ve çerçeve STL", sec: "#yb-stl-yazi", tur: "stl", nesne: "Süs" },
      RENKLI_PAKET,
      { ad: "Tek parça, tek renk STL", sec: "#yb-stl-tek", tur: "cad" },
      { ad: "Set kutusu STL", sec: "#yb-stl-kutu", tur: "stl", nesne: "Kutu" },
      { ad: "Set kapağı STL", sec: "#yb-stl-kapak", tur: "stl", nesne: "Kapak" },
      { ad: "Masa ayağı STL", sec: "#yb-stl-ayak", tur: "stl", nesne: "Ayak" },
      { ad: "Süs bilgisi (CSV)", sec: "#yb-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["isimli yılbaşı süsü", "kişiye özel yılbaşı süsü", "isimli ağaç süsü", "yılbaşı hediyesi", "isimli top süs", "yeni yıl süsü"],
    etiketler: ["koleksiyon-yilbasi"],
  },
  {
    // Ölçüm: Anycubic Slicer Next, Kobra S1, 0,2 mm, 2 çevre, %10 dolgu, desteksiz —
    // Dağ Evi 79 g / 3 sa 20 dk (12 renk tablası). Beş topla oturtulan formülün sapması
    // gramda en çok %1, sürede %5. Maliyet ~220 TL (askı ipi, yapıştırıcı ve elde
    // birleştirme dahil); 499 TL onun 2,3 katı.
    id: "dioramali-sus",
    ad: "Sahneli Yılbaşı Topu",
    ozet: "Önü açık top süsün içinde küçük bir kış sahnesi; öğeleri, ismi ve renkleri siz seçin.",
    aciklama:
      "İçinde gerçek derinliği olan bir yılbaşı topu. Önü açık topun içinde karla kaplı bir zemin, arkada dağlar, orman ya da köy, üstünde ay ve yıldızlar var. Sol, orta ve sağ yere dağ evi, çam, kardan adam, hediyeler, sokak feneri ya da köprü koyun. Topun önündeki panele isim ya da aile adı ile yılı yazın; yazı kabartma basılır. Yüzeyi dilimli, burgulu, yıldızlı ya da düz, çapı 8–12 cm olabilir. Altın ipiyle ağaca asılır; masa ayağı eklerseniz sehpada da durur. Bütün parçalar kendi renginde basılır, boyasızdır ve birleştirilmiş gelir.",
    ayarlar: ["Hazır sahne", "Sol, orta ve sağ öğe: ev, çam, kardan adam, hediye, fener, köprü", "Fon: dağ, orman, köy", "Gökyüzü: ay, kuyruklu yıldız, kar taneleri", "İsim ve yıl, dört yazı tipi", "Top yüzeyi: dilimli, burgulu, yıldızlı, düz", "Çap 8–12 cm", "Asılı ya da masa ayaklı", "Top, çerçeve, yazı, gök, fon ve atkı renkleri"],
    kategoriler: ["yilbasi-susler", "yilbasi", "hediye-yilbasi", "hediye"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 78.6, sureSaat: 3.33 },
    // En küçük: 8 cm düz top, boş sahne
    enUcuz: { kutleG: 52.4, sureSaat: 1.67 },
    // En büyük: 12 cm burgulu, üç ev, köy fonu, ayaklı
    sinir: { kutleG: [50, 170], sureSaat: [1.6, 6.5] },
    ekMaliyet: 40,
    ekMaliyetAciklamasi: "Askı ipi, yapıştırıcı ve elde birleştirme",
    piyasaFiyati: 499,
    teslim: "Sipariş sonrası üretilir, 1–3 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Bakınca içine giren sahne", metin: "Öğeler, fon ve gökyüzü üç ayrı derinlikte durur. Evin pencereleri sarı, çatısı karla kaplı." },
      { baslik: "Sahneyi siz kurun", metin: "Üç yerin her birine altı öğeden birini koyun, fonu ve göğü seçin. İki kardan adam, tek çam, köprülü orman: hepsi olur." },
      { baslik: "İsim ve yıl önünde", metin: "Aile adı, iki isim ya da bebeğin ilk yılbaşı; yazı panele kendiliğinden sığar, Türkçe harfler olduğu gibi basılır." },
    ],
    gorseller: ["Dağ Evi, ağaçta asılı", "Köy Meydanı, masa ayağıyla", "Dağ Evi yakından: ev, çam ve kardan adam", "İlk Yılbaşı, mor", "Orman Köprüsü, Kardan Adamlar ve Sade Çam", "Dağ Evi'nin parçaları"],
    animasyon: true,
    ciktilar: [
      { ad: "Topun arkası STL", sec: "#ds-stl-top", tur: "stl" },
      { ad: "Çerçeve ve ayak STL", sec: "#ds-stl-cerceve", tur: "stl" },
      { ad: "İsim paneli STL", sec: "#ds-stl-panel", tur: "stl", nesne: "Panel" },
      { ad: "Panel yazısı STL", sec: "#ds-stl-yazi", tur: "stl", nesne: "Panel" },
      { ad: "Gökyüzü STL", sec: "#ds-stl-gok", tur: "stl", nesne: "Gökyüzü" },
      { ad: "Gök kabartması STL", sec: "#ds-stl-yildiz", tur: "stl", nesne: "Gökyüzü" },
      { ad: "Fon STL", sec: "#ds-stl-siluet", tur: "stl" },
      { ad: "Kar parçaları STL", sec: "#ds-stl-kar", tur: "stl" },
      { ad: "Yeşil parçalar STL", sec: "#ds-stl-cam", tur: "stl" },
      { ad: "Ahşap parçalar STL", sec: "#ds-stl-ahsap", tur: "stl" },
      { ad: "Renkli parçalar STL", sec: "#ds-stl-vurgu", tur: "stl" },
      { ad: "Askı ve ışıklar STL", sec: "#ds-stl-altin", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Top bilgisi (CSV)", sec: "#ds-csv", tur: "belge" },
    ],
    etiketler: ["koleksiyon-yilbasi", "koleksiyon-kisiye-ozel"],
    anahtarKelimeler: ["sahneli yılbaşı topu", "dioramalı süs", "isimli yılbaşı topu", "3 boyutlu ağaç süsü", "bebeğin ilk yılbaşısı", "aile yılbaşı süsü", "kardan adamlı süs", "yılbaşı hediyesi"],
  },
  {
    id: "yilbasi-hediye-kutusu",
    ad: "Yılbaşı Hediye Kutusu",
    ozet: "Bölmeli kutuda 2, 4 ya da 6 isimli süs ve kabartma isim plakası.",
    aciklama:
      "Her biri ayrı isimli yılbaşı süsleri, krem iç yastıklı bölmeli bir hediye kutusunda. Süs sayısını seçin; her süsün biçimini, ismini, alt satırını, motifini ve rengini ayrı ayrı belirleyin. Yazıları süsün üstünde sürükleyerek yerleştirebilirsiniz. Her süs kendi yastığındaki biçimine uygun yuvaya yatar. Kapak arkadan menteşeli ya da kalkıp oturan geçme kapak olabilir. Kutunun önüne konan kabartma plakaya iki satır yazı yazılır. Kurumsal kutuda madalyonlara kendi logonuz basılır.",
    ayarlar: ["2, 4 ya da 6 süs", "Her süse ayrı biçim, isim ve renk", "Madalyon, yıldız, çan, rozet, kalp, top, çam", "Motif ya da kendi logonuz", "Yazıları sürükleyerek yerleştirme", "Menteşeli ya da geçme kapak", "İki satırlı isim plakası", "Kutu, iç yastık ve plaka rengi"],
    kategoriler: ["yilbasi-susler", "yilbasi", "hediye-yilbasi", "hediye"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 457.1, sureSaat: 13.71 },
    enUcuz: { kutleG: 166.3, sureSaat: 5.57 },
    // Araçtan: en küçük 2 kalp, 60 mm, geçme (142,7 g); en büyük 4 madalyon, 100 mm, geçme (655,3 g); 6 süs en çok 527 g
    sinir: { kutleG: [140, 670], sureSaat: [4.8, 19.8] },
    piyasaFiyati: 1199,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Her süs ayrı isimle", metin: "Kutudaki her süsün biçimi, ismi ve rengi ayrı. Türkçe harfler olduğu gibi basılır." },
      { baslik: "Yuvasına oturan süsler", metin: "Her süs, krem yastıktaki kendi biçimindeki yuvaya yatar; kutu sallansa da yerinden oynamaz." },
      { baslik: "Kapaklı, plakalı kutu", metin: "Arkadan açılan menteşeli ya da geçme kapak; önde iki satırlı kabartma isim plakası." },
    ],
    gorseller: ["Dörtlü aile kutusu: menteşeli kapak, isim plakası", "Kutudan çıkanlar: dört süs, plaka, yuvalı kutu", "İkili çift kutusu: mor, altın yazı", "Altılı aile kutusu: herkese ayrı süs", "Kurumsal: kendi logonuz madalyonlarda", "Yakından: yuvasına oturan süsler"],
    animasyon: true,
    ciktilar: [
      { ad: "Kutu STL", sec: "#hk-stl-kutu", tur: "stl", nesne: "Kutu" },
      { ad: "Kapak STL", sec: "#hk-stl-kapak", tur: "stl", nesne: "Kapak" },
      { ad: "İç yastıklar STL", sec: "#hk-stl-yastik", tur: "stl", nesne: "Yastık" },
      { ad: "Süs gövdeleri STL", sec: "#hk-stl-sus-govde", tur: "stl", nesne: "Süsler" },
      { ad: "Süs yazıları STL", sec: "#hk-stl-sus-yazi", tur: "stl", nesne: "Süsler" },
      { ad: "Plaka STL", sec: "#hk-stl-plaka", tur: "stl", nesne: "Plaka" },
      { ad: "Plaka yazısı STL", sec: "#hk-stl-plaka-yazi", tur: "stl", nesne: "Plaka" },
      RENKLI_PAKET,
      { ad: "Kutu bilgisi (CSV)", sec: "#hk-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["yılbaşı hediye kutusu", "isimli süs seti", "kişiye özel yılbaşı hediyesi", "aile yılbaşı süsü", "kurumsal yılbaşı hediyesi", "isimli ağaç süsü kutusu"],
    etiketler: ["koleksiyon-yilbasi"],
  },
  {
    id: "kar-tanesi-susu",
    ad: "Kar Tanesi Süsü",
    ozet: "Dallarını, merkezini ve desenini kendiniz kurduğunuz altı kollu kar tanesi.",
    aciklama:
      "Her biri ayrı desende, altı kollu kar tanesi süsü. Hazır desenlerden biriyle başlayın ya da ✦ Yeni desen ile kendinize özgü bir kar tanesi üretin; dal sayısını, açısını ve uzunluğunu, kol uçlarını (kristal, yuvarlak, çatal) ve merkezi (altıgen, daire, yıldız, halka) siz belirleyin. İç halka kolları ortada birbirine bağlar, dantel gibi görünür ve süsü sağlamlaştırır. Ağaca halkasıyla asılır; büyük boyları cama ve kapıya da yakışır.",
    ayarlar: ["Hazır desen ya da desen numarası", "Dal sayısı, açısı ve uzunluğu", "Kol ucu: kristal, yuvarlak, çatal, düz", "Merkez ve iç halka", "Çap, kol kalınlığı ve kalınlık", "Askı ve renk"],
    kategoriler: ["yilbasi-susler", "yilbasi", "hediye-yilbasi", "hediye"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 5.5, sureSaat: 0.35 },
    enUcuz: { kutleG: 0.4, sureSaat: 0.16 },
    sinir: { kutleG: [1, 60], sureSaat: [0.1, 3.5] },
    piyasaFiyati: 229,
    teslim: "Sipariş sonrası üretilir, 1–3 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Her desen bir kez", metin: "Desen numarası dalların yerini ve açısını değiştirir; doksan dokuz desenin her biri ayrı bir kar tanesi. Beğendiğiniz numarayı tekrar seçtiğinizde aynısı gelir." },
      { baslik: "İnce ama sağlam", metin: "Kollar en az 1,6 mm kalınlıkta basılır; iç halka kolları ortada birbirine bağlar, ağaçtan düşse kırılmaz." },
      { baslik: "Ağaçtan cama", metin: "6–9 cm ağaç süsü, 12 cm ve üstü cam, kapı ve hediye paketi süsü olarak." },
    ],
    gorseller: ["Evde: hediye paketinin önünde, beyaz", "Dantel: iç halkalı, dört dal, mor", "Kristal: yıldız göbek, kırmızı", "Yalın: uzun kollar, mavi", "Klasik: üç dal, kristal uçlar"],
    animasyon: true,
    ciktilar: [
      { ad: "Kar tanesi STL", sec: "#kt-stl", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Süs bilgisi (CSV)", sec: "#kt-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["kar tanesi süsü", "yılbaşı kar tanesi", "kar tanesi ağaç süsü", "3d baskı kar tanesi", "yılbaşı süsü"],
    etiketler: ["koleksiyon-yilbasi"],
  },
  {
    id: "burgulu-yilbasi-agaci",
    ad: "Burgulu Yılbaşı Ağacı",
    ozet: "Boyunu, kollarını ve burgusunu sizin belirlediğiniz, isterseniz ışıklı masaüstü ağacı.",
    aciklama:
      "Yıldız kesitli kollarıyla dönerek yükselen masaüstü yılbaşı ağacı. Kat kat klasik çam, düz konik ya da ince tepeli kavisli biçimden birini seçin; yüksekliğini, taban çapını, kol sayısını, kolların derinliğini ve ne kadar döneceğini siz belirleyin. LED yuvalı seçerseniz ağaç içi boş basılır, alttan konan pilli mum LED gövdeyi içten aydınlatır. Tepe yıldızı ayrı renkte basılır ve ağacın tepesindeki yuvaya geçer.",
    ayarlar: ["Kat kat, konik ya da kavisli biçim", "Yükseklik ve taban çapı", "Kol sayısı ve derinliği", "Burgu", "LED yuvası (içi boş, ışıklı)", "Tepe yıldızı ve boyu", "Ağaç ve yıldız rengi"],
    kategoriler: ["yilbasi-dekorasyon", "yilbasi", "aydinlatma-masa-gece", "ev-dekorasyon"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 126, sureSaat: 3.8 },
    enUcuz: { kutleG: 16.9, sureSaat: 0.72 },
    sinir: { kutleG: [15, 900], sureSaat: [0.7, 28] },
    piyasaFiyati: 649,
    teslim: "Sipariş sonrası üretilir, 2–4 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Kolları siz döndürün", metin: "Kol sayısı, derinliği ve burgusu ağacın dokusunu belirler: sakin bir çamdan sarmal bir heykele kadar." },
      { baslik: "İçten ışıklı", metin: "LED yuvalı ağaç içi boş basılır; alttan konan mum LED kolların arasından yumuşak bir ışık verir." },
      { baslik: "Desteksiz, temiz yüzey", metin: "Katların altı 45° pahla açılır, iç boşluğun tavanı konidir: ağaç destek izi olmadan, tek parça basılır." },
    ],
    gorseller: ["Evde: masanın üstünde, yeşil", "Işıklı: içi boş, mum LED'li, beyaz", "Modern: kavisli, altın", "Mini: masaüstü, kırmızı", "Klasik: beş kat, altın yıldız"],
    animasyon: true,
    ciktilar: [
      { ad: "Ağaç STL", sec: "#ag-stl", tur: "stl", nesne: "Ağaç" },
      { ad: "Yıldız STL", sec: "#ag-stl-yildiz", tur: "stl" },
      { ad: "Süs topları STL", sec: "#ag-stl-toplar", tur: "stl", nesne: "Ağaç" },
      RENKLI_PAKET,
      { ad: "Ağaç bilgisi (CSV)", sec: "#ag-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["masaüstü yılbaşı ağacı", "3d baskı yılbaşı ağacı", "ışıklı yılbaşı ağacı", "led yılbaşı ağacı", "burgulu çam ağacı", "yılbaşı dekorasyon"],
    etiketler: ["koleksiyon-yilbasi"],
  },
  {
    // Fiyat tahmindir (piyasa taraması yapılmadı): Masa boyu 699 ₺; Büyük ve Dev
    // malzeme ve süreyle orantılı. Ölçüm: Anycubic Slicer Next,
    // Kobra S1, 0,2 mm: Masa 120 g / 5,3 sa, Büyük 877 g / 26,5 sa, Dev 3085 g / 79,2 sa.
    // enUzunMm verilmez: Dev boyda da her baskı parçası 240 mm'nin altında.
    id: "findikkiran-asker",
    ad: "Fındıkkıran Asker",
    ozet: "Masanıza 24 cm ya da kapınıza 95 cm: renkleri, şapkası, sakalı ve ismi sizden.",
    aciklama:
      "Ahşap fındıkkıran askerlerin geleneğinde, baştan sona özgün çizilmiş yılbaşı askeri. Masa boyundan kapı yanında duran neredeyse bir metrelik Dev boya üç ölçüden birini seçin; kırmızı, pembe-altın, lacivert, orman yeşili ya da beyaz-gümüş takımla başlayıp istediğiniz bölgenin rengini değiştirin. Kalpak, taç ya da tüylü miğfer takın; sakalını, elindekini ve kaidesini belirleyin, altındaki plakaya isim ve yıl yazın. Apoletler, düğmeler, bıyık ve gözler boya değil, ayrı renkte basılmış parçalardır. Büyük boylar içi boş, pimle hizalanan parçalardan birleşir. Süs figürüdür, fındık kırmaz.",
    ayarlar: ["Hazır asker", "Boy: Masa, Büyük, Dev", "Renk takımı ya da bölge başına renk", "Şapka: kalpak, taç, tüylü miğfer", "Sakal biçimi ve al yanaklar", "Elinde asa, kılıç, fener ya da boş", "Kaide biçimi, isim ve yıl"],
    kategoriler: ["yilbasi-dekorasyon", "yilbasi", "hediye-yilbasi", "ev-dekorasyon"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 125.7, sureSaat: 5.36 },
    // En ucuz: Masa boyu, taçlı, eli boş, sakalsız, al yanaksız
    enUcuz: { kutleG: 116.6, sureSaat: 5.07 },
    // En büyük: Dev boy, kalpaklı, asalı, uzun sakallı
    sinir: { kutleG: [110, 3300], sureSaat: [4.8, 84] },
    piyasaFiyati: 699,
    teslim: "Sipariş sonrası üretilir: Masa boyu 3–5 iş günü, Büyük boy 1–2 hafta, Dev boy 2–3 hafta içinde kargoya verilir.",
    vurgular: [
      { baslik: "Masadan kapıya üç boy", metin: "Masa yaklaşık 24, Büyük 56, Dev 95 cm. Önizlemede üç boyu yan yana, bir insan boyuyla karşılaştırırsınız." },
      { baslik: "Boya değil, renkli parça", metin: "Ceket, düğme, apolet, bıyık ve göz ayrı renkte basılır. Altın ve gümüş ipek parlaklığında." },
      { baslik: "İsmi kaidesinde", metin: "Plakaya isim, yıl ya da karşılama yazısı; Türkçe harfler olduğu gibi. Yazıyı sürükleyerek yerleştirirsiniz." },
    ],
    gorseller: ["Masa boyu, yılbaşı ağacının yanında", "Yüzü, apoletleri ve düğmeleri yakından", "Mor-Altın Dev, kapının yanında", "Beş renk takımı yan yana", "Büyük boyun pimle birleşen parçaları", "Kaidede isim ve yıl"],
    animasyon: true,
    ciktilar: [
      { ad: "Kaide STL", sec: "#fa-stl-kaide", tur: "stl" },
      { ad: "Plaka STL", sec: "#fa-stl-plaka", tur: "stl" },
      { ad: "Çizme ve pantolon STL", sec: "#fa-stl-bacak", tur: "stl" },
      { ad: "Gövde STL", sec: "#fa-stl-govde", tur: "stl" },
      { ad: "Kol ve apolet STL", sec: "#fa-stl-kol", tur: "stl" },
      { ad: "Baş ve saç STL", sec: "#fa-stl-bas", tur: "stl" },
      { ad: "Yüz, göğüs ve arma STL", sec: "#fa-stl-yuz", tur: "stl" },
      { ad: "Şapka STL", sec: "#fa-stl-sapka", tur: "stl" },
      { ad: "Elindeki STL", sec: "#fa-stl-nesne", tur: "stl" },
      { ad: "Pimler STL", sec: "#fa-stl-pim", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Asker bilgisi ve parça listesi (CSV)", sec: "#fa-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["fındıkkıran asker", "fındıkkıran", "nutcracker", "yılbaşı askeri", "yılbaşı dekorasyon", "kapı önü yılbaşı süsü", "büyük fındıkkıran", "isimli yılbaşı hediyesi"],
    etiketler: ["koleksiyon-yilbasi", "koleksiyon-figur"],
  },
  // ---------------- KUM TEPESİ / ÇÖL ----------------
  {
    id: "kum-tepesi-pano",
    ad: "Kum Tepesi Kabartma Pano",
    ozet: "Rüzgârını, tepelerini ve dokusunu sizin kurduğunuz çöl manzarası kabartma pano.",
    aciklama:
      "Rüzgârın biçimlendirdiği kum tepeleri, duvara ya da rafa kabartma pano olarak. Rüzgârın yönünü, tepelerin aralığını, sırtların ne kadar kıvrılacağını ve kayma yüzlerinin dikliğini siz belirleyin; ✦ Yeni çöl ile her biri ayrı tepeler üretin. İnce kum dalgacıkları rüzgâr yüzünde belirir, yandan gelen ışıkta tepeler gölgeleriyle canlanır. İsterseniz kenarı düz bir pervazla çevrilir.",
    ayarlar: ["Hazır manzara ya da desen numarası", "Rüzgâr yönü ve tepe aralığı", "Sırt kıvrımı ve kayma yüzü dikliği", "Genişlik, derinlik ve tepe yüksekliği", "Kum dalgacıkları ve çerçeve", "Renk"],
    kategoriler: ["dekor-duvar", "ev-dekorasyon"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 60, sureSaat: 2.2 },
    enUcuz: { kutleG: 18.9, sureSaat: 0.9 },
    sinir: { kutleG: [15, 420], sureSaat: [0.6, 14] },
    piyasaFiyati: 449,
    teslim: "Sipariş sonrası üretilir, 2–4 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Kendi çölünüz", metin: "Doksan dokuz desen, rüzgârın her yönü: aynı numara hep aynı tepeleri verir, beğendiğinizi saklarsınız." },
      { baslik: "Gerçek kum tepesi gibi", metin: "Rüzgâr yüzü yumuşak yükselir, kayma yüzü dik iner; ince dalgacıklar rüzgâra dik uzanır." },
      { baslik: "Işıkla değişir", metin: "Yandan vuran güneşte tepeler uzun gölgeler bırakır; gün boyu başka görünür." },
    ],
    gorseller: ["Evde: duvarda, beyaz", "Kum denizi: sık, paralel sırtlar, mavi", "Kıvrık sırtlar, kırmızı", "Tek tepe, çerçevesiz, gri", "Hilal tepeler, beyaz"],
    animasyon: true,
    ciktilar: [
      { ad: "Pano STL", sec: "#kp-stl", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Pano bilgisi (CSV)", sec: "#kp-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["kum tepesi pano", "çöl temalı dekor", "dune dekor", "kabartma duvar panosu", "3d baskı manzara", "çöl manzarası"],
    etiketler: ["koleksiyon-kum-tepesi"],
  },
  {
    id: "col-kurdu-kalemlik",
    ad: "Çöl Kurdu Kalemlik",
    ozet: "Boğumlarını, dişlerini ve duruşunu sizin belirlediğiniz çöl kurdu kalemlik ya da saksı.",
    aciklama:
      "Kumdan yükselen dev bir kurt: boğum boğum gövdesi ve dişlerle çevrili ağzıyla kalemlik, fırçalık ya da küçük saksı. Yüksekliğini, çapını ve gövdenin ne kadar eğileceğini, boğumların sayısını ve derinliğini, dişlerin sayısını, boyunu ve ağzın içine ne kadar eğileceğini siz belirleyin. Dişler içe doğru eğildiği için kalemler dışarı taşmaz; gövde tek parça, desteksiz basılır.",
    ayarlar: ["Hazır biçim", "Yükseklik, çap ve gövde eğriliği", "Boğum sayısı, derinliği ve pullu doku", "Diş sayısı, boyu ve içe eğimi", "Renk"],
    kategoriler: ["masa-ofis-duzenleyiciler", "ofis-aksesuarlari"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 74, sureSaat: 2.45 },
    enUcuz: { kutleG: 34.2, sureSaat: 1.27 },
    sinir: { kutleG: [25, 320], sureSaat: [0.8, 11] },
    piyasaFiyati: 429,
    teslim: "Sipariş sonrası üretilir, 2–4 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Kumdan yükselir", metin: "Gövde tabandan yukarı doğru bir yana eğilir; boğumlar halka halka belirir, pullu doku ışığı yakalar." },
      { baslik: "Dişler kalemi tutar", metin: "Ağzın dişleri içe doğru eğilir: kalemler, fırçalar ve makaslar dik durur, dışarı devrilmez." },
      { baslik: "Desteksiz, tek parça", metin: "Boğumların altı 45°'yi aşmaz, dişler 40°'den fazla eğilmez; kurt destek izi olmadan basılır." },
    ],
    gorseller: ["Evde: çalışma masasında, gri", "Yaşlı kurt: derin boğumlar, siyah", "Yavru: kısa, küçük dişler, sarı", "Kurt saksı: geniş gövde, beyaz", "Çöl kurdu: açık ağız, 18 diş"],
    animasyon: true,
    ciktilar: [
      { ad: "Kalemlik STL", sec: "#ck-stl", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Kalemlik bilgisi (CSV)", sec: "#ck-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["çöl kurdu kalemlik", "kum kurdu kalemlik", "dune temalı kalemlik", "ilginç kalemlik", "3d baskı kalemlik", "dişli saksı"],
    etiketler: ["koleksiyon-kum-tepesi", "koleksiyon-figur"],
  },
  {
    id: "kum-dalgasi-kase",
    ad: "Kum Dalgası Kase",
    ozet: "Ölçüsünü, dalgalarını ve burgusunu sizin kurduğunuz kum dokulu kase ya da vazo.",
    aciklama:
      "Rüzgârın kumda bıraktığı dalgacıklar gibi bir yüzü yumuşak, öbür yüzü dik inen sırtlarla dokulu kase. Meyve kasesinden anahtar tabağına, derin kaseden yüksek bir kum vazosuna: profili, ağız çapını, yüksekliği ve taban genişliğini, dalgaların sayısını, derinliğini, eğikliğini ve gövde boyunca ne kadar döneceğini siz belirleyin. İsterseniz ağzın kenarı da dalgalarla iner çıkar. Duvar hiçbir yerde 45°'den fazla açılmaz: kase desteksiz basılır.",
    ayarlar: ["Hazır kase ve profil (kase, lale, düz)", "Ağız çapı, yükseklik ve taban oranı", "Dalga sayısı, derinliği ve eğikliği", "Burgu ve dalgalı ağız", "Renk"],
    kategoriler: ["dekor-kase", "ev-dekorasyon"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 97, sureSaat: 3 },
    enUcuz: { kutleG: 8.4, sureSaat: 0.48 },
    sinir: { kutleG: [8, 480], sureSaat: [0.4, 16] },
    piyasaFiyati: 449,
    teslim: "Sipariş sonrası üretilir, 2–4 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Kumun dokusu", metin: "Dalgalar gerçek kum dalgacıkları gibi asimetrik: bir yüzü yumuşak, öbürü dik; burgu onları gövde boyunca döndürür." },
      { baslik: "Kaseden vazoya", metin: "Profil, ağız çapı ve yükseklikle aynı araçtan meyve kasesi, anahtar tabağı ya da yüksek bir vazo çıkar." },
      { baslik: "Desteksiz açılır", metin: "Duvarın açılması 45°'yi geçmeyecek şekilde sınırlanır; istenen ağız çapı sığmazsa araç söyler." },
    ],
    gorseller: ["Evde: masanın üstünde, meyvelerle", "Anahtar tabağı, dalgalı ağız, siyah", "Derin kase, kırmızı", "Kum vazosu: yüksek, burgulu, gri", "Meyve kasesi, beyaz"],
    animasyon: true,
    ciktilar: [
      { ad: "Kase STL", sec: "#kd-stl", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Kase bilgisi (CSV)", sec: "#kd-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["kum dokulu kase", "dalgalı kase", "dekoratif kase", "3d baskı kase", "meyve kasesi", "çöl temalı dekor"],
    etiketler: ["koleksiyon-kum-tepesi"],
  },
  // ---------------- YILBAŞI (2) ----------------
  {
    id: "kurabiye-kalibi",
    ad: "Yılbaşı Kurabiye Kalıbı",
    ozet: "Şeklini, ölçüsünü ve derinliğini sizin seçtiğiniz yılbaşı kurabiye kalıbı.",
    aciklama:
      "Yıldız, çam, kardan adam, çan, kurabiye adam, eldiven, şeker baston, kalp, ev ya da kar tanesi: on yılbaşı şeklinden birini seçin, kurabiyenin boyunu ve kesme derinliğini belirleyin. Kalıbın bıçağı şeklin hemen dışında durur, kurabiye tam seçtiğiniz ölçüde kesilir; bıçağın ucu incelir, hamuru temiz keser. Üstteki tutma kenarı bastırırken parmağınızı korur; isterseniz kalıpları bir ipe dizip asmak için delik eklenir. Elde ılık suyla yıkayın; bulaşık makinesine ve sıcak fırına koymayın.",
    ayarlar: ["On yılbaşı şekli", "Kurabiye boyu", "Kesme derinliği", "Tutma kenarı ve asma deliği", "Renk"],
    kategoriler: ["mutfak", "yilbasi", "hediye"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 8, sureSaat: 0.5 },
    enUcuz: { kutleG: 1.9, sureSaat: 0.27 },
    sinir: { kutleG: [1, 40], sureSaat: [0.2, 2.5] },
    piyasaFiyati: 229,
    teslim: "Sipariş sonrası üretilir, 1–3 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Tam ölçüde keser", metin: "Bıçak şeklin dışında durur: 75 mm seçtiyseniz kurabiye 75 mm çıkar." },
      { baslik: "Keskin, temiz kenar", metin: "Bıçağın son 3 mm'si incelir; hamur yırtılmadan, kenarları düzgün kesilir." },
      { baslik: "Parmağı korur", metin: "Geniş tutma kenarı bastırırken avucunuza oturur; deliğiyle kalıplar bir ipe dizilip asılır." },
    ],
    gorseller: ["Mutfakta: açılmış hamurun üstünde", "Kurabiye adam, mor", "Kardan adam, beyaz", "Kar tanesi, mavi", "Yıldız, kırmızı"],
    animasyon: true,
    ciktilar: [
      { ad: "Kalıp STL", sec: "#kk-stl", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Kalıp bilgisi (CSV)", sec: "#kk-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["yılbaşı kurabiye kalıbı", "kurabiye kalıbı", "kurabiye adam kalıbı", "yıldız kurabiye kalıbı", "kişiye özel kurabiye kalıbı", "3d baskı kurabiye kalıbı"],
    etiketler: ["koleksiyon-yilbasi"],
  },
  {
    id: "isimli-sofra-karti",
    ad: "İsimli Yılbaşı Sofra Kartı",
    ozet: "Misafirin adı, motif ve renkleriyle ayaklı yılbaşı sofra kartı.",
    aciklama:
      "Yılbaşı sofrasında her tabağın başında misafirin adı. İsmi ve alt satırı yazın, yuvarlak, el yazısı ya da modern yazı tipini, çam, yıldız, kar tanesi, çan ya da hediye motifini seçin. Kart, yazı ve ayak ayrı renkte basılabilir; yazı ve motif kartın üstünde kabarır, kart ayağın yuvasına dik oturur. Sofradan sonra misafirinize küçük bir hatıra.",
    ayarlar: ["Hazır kart", "İsim ve alt satır", "Yazı tipi", "Motif ve kenar çerçevesi", "Genişlik ve yükseklik, ayak", "Kart, yazı ve ayak rengi"],
    kategoriler: ["yilbasi", "hediye-yilbasi", "hediye"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 24, sureSaat: 1.05 },
    enUcuz: { kutleG: 6.8, sureSaat: 0.5 },
    sinir: { kutleG: [6, 60], sureSaat: [0.4, 2.5] },
    piyasaFiyati: 249,
    teslim: "Sipariş sonrası üretilir, 1–3 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Her misafire bir kart", metin: "İsimler Türkçe harfleriyle basılır; yazı kartın içine kendiliğinden sığar." },
      { baslik: "Üç renk", metin: "Kart, kabartma yazı ve ayak ayrı renkte: çam yeşiline altın, kırmızıya beyaz." },
      { baslik: "Sofradan sonra hatıra", metin: "Kart ayağından çıkar; misafiriniz evine götürür, ağaca ya da rafa koyar." },
    ],
    gorseller: ["Yılbaşı sofrasında: tabağın üstünde", "Yıldızlı: siyah ve altın", "Kar tanesi: beyaz ve mavi", "Kırmızı çan", "Klasik: çam, el yazısı, altın"],
    animasyon: true,
    ciktilar: [
      { ad: "Kart STL", sec: "#sk-stl-kart", tur: "stl", nesne: "Kart" },
      { ad: "Yazı ve motif STL", sec: "#sk-stl-yazi", tur: "stl", nesne: "Kart" },
      { ad: "Ayak STL", sec: "#sk-stl-ayak", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Kart bilgisi (CSV)", sec: "#sk-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["isimli sofra kartı", "yılbaşı sofra kartı", "isimlik", "masa isimliği", "yılbaşı masa süsü", "kişiye özel isimlik"],
    etiketler: ["koleksiyon-yilbasi"],
  },
  {
    id: "isikli-yilbasi-feneri",
    ad: "Işıklı Yılbaşı Feneri",
    ozet: "Pencereleri desenli, çatılı ve isim plakalı, içine çay mumu LED konan İskandinav fener.",
    aciklama: "Taban, dört dikme, çatı ve dört desenli panodan kurulan İskandinav yılbaşı feneri. Kar tanesi, yıldız, geyik, çam ormanı ya da yıldızlı gece motifini ve kemer, kare ya da sivri pencereyi seçin; ışık kesiklerden süzülür, isterseniz buzlu iç perde ışığı yumuşatır. Ön panodaki plakaya isim ve alt satır yazılır, Türkçe harfler olduğu gibi basılır. Pilli çay mumu LED tabandaki yuvaya oturur; çatıdaki halkayla asılabilir.",
    ayarlar: ["Hazır fener", "Motif: kar, yıldız, geyik, orman, gece", "Pencere biçimi ve buzlu perde", "İsim plakası, yazı tipi ve yazının yeri", "Gövde: klasik ya da nordik", "Genişlik ve yükseklik", "Renk"],
    kategoriler: ["aydinlatma-masa-gece", "aydinlatma", "yilbasi"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 151, sureSaat: 5.11 },
    enUcuz: { kutleG: 89, sureSaat: 3.25 },
    sinir: { kutleG: [80, 175], sureSaat: [3.1, 5.8] },
    ekMaliyet: 60,
    ekMaliyetAciklamasi: "Pilli mum LED",
    piyasaFiyati: 779,
    teslim: "Sipariş sonrası üretilir, 2–4 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Gerçek bir fener", metin: "Taban, dikmeler, pencereli panolar ve çatı; pimle geçer." },
      { baslik: "Işık pencereden süzülür", metin: "Kar tanesi, geyik ya da çam kesiklerinden ışık geçer." },
      { baslik: "İsim plakası", metin: "Ön panoda kabartma isim; Türkçe harfler olduğu gibi." },
    ],
    gorseller: ["Masada: geyikli fener, ışık yanınca", "Kar tanesi penceresi, beyaz", "Yıldızlı gece, hilal ay, mavi", "Geyik, kırmızı fener", "Çam ormanı, yeşil fener"],
    animasyon: true,
    ciktilar: [
      { ad: "Fener parçaları STL (tek tabla)", sec: "#yf-stl", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Fener bilgisi (CSV)", sec: "#yf-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["iskandinav fener", "çay mumu fener", "geyikli fener", "yılbaşı feneri", "led mumluk", "ışıklı yılbaşı süsü", "isimli fener", "yılbaşı dekorasyon"],
    etiketler: ["koleksiyon-yilbasi"],
  },
  // ---------------- OYUN ODASI, ÇÖL UFKU, ÇELENK (çok renkli, katmanlı) ----------------
  {
    id: "neon-sahil-tabela",
    ad: "Retro Gün Batımı İsimlik",
    ozet: "Adınız şeritli güneşin ve palmiyelerin önünde: dört renkli, masada duran isimlik.",
    aciklama:
      "Seksenlerin sahil şeridinden bir tabela: gün batımında doğan şeritli güneş, kenarlarda palmiyeler ve önünde el yazısıyla adınız. Oyun odasına, yayın masasına ya da kapıya; yazıyı ve alt satırı siz yazın, yazı tipini, güneşin şerit sayısını, palmiyelerin yerini ve neon çerçeveyi siz seçin. Zemin, güneş, palmiye ve yazı ayrı renkte, tek seferde basılır; renkler üst üste binmez, aralarında zemin renginde ince bir kontur kalır. Masada eğik ayağıyla durur ya da iki delikten duvara asılır.",
    ayarlar: ["Hazır tabela", "Yazı, alt satır ve yazı tipi", "Logo (PNG, JPG, SVG; isteğe bağlı)", "Şeritli güneş ve palmiyeler", "Neon çerçeve", "Genişlik, yükseklik ve duruş (masa ayağı, duvar)", "Zemin, güneş, palmiye, yazı ve logo rengi"],
    kategoriler: ["masa-ofis-standlar", "ofis-aksesuarlari", "koleksiyon-kisiye-ozel", "hediye"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 69, sureSaat: 2.32 },
    enUcuz: { kutleG: 16, sureSaat: 0.68 },
    sinir: { kutleG: [12, 200], sureSaat: [0.5, 7] },
    piyasaFiyati: 449,
    teslim: "Sipariş sonrası üretilir, 2–4 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Dört renk, tek baskı", metin: "Zemin, güneş, palmiye ve yazı ayrı filamentle aynı baskıda çıkar; boya ya da yapıştırma yok." },
      { baslik: "Yazı kendini sığdırır", metin: "Adınızı yazdıkça harfler tabelaya göre büyür ya da küçülür; Türkçe harfler olduğu gibi basılır." },
      { baslik: "Masada da duvarda da", metin: "Eğik yarıklı ayağına oturur, 12° geriye yaslanır; isterseniz iki vida deliğiyle duvara asılır." },
    ],
    gorseller: ["Evde: duvarda, beyaz zemin", "Neon gece: mor güneş, mavi palmiye", "Öğlen sahili: beyaz zemin, duvar delikli", "Yalnız yazı: çerçeve ve palmiyeler", "Gün batımı: sarı güneş, kırmızı yazı"],
    animasyon: true,
    ciktilar: [
      { ad: "Zemin STL", sec: "#ns-stl-zemin", tur: "stl", nesne: "Tabela" },
      { ad: "Güneş STL", sec: "#ns-stl-gunes", tur: "stl", nesne: "Tabela" },
      { ad: "Palmiye STL", sec: "#ns-stl-palmiye", tur: "stl", nesne: "Tabela" },
      { ad: "Yazı ve çerçeve STL", sec: "#ns-stl-yazi", tur: "stl", nesne: "Tabela" },
      { ad: "Logo STL", sec: "#ns-stl-logo", tur: "stl", nesne: "Tabela" },
      { ad: "Masa ayağı STL", sec: "#ns-stl-ayak", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Tabela bilgisi (CSV)", sec: "#ns-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["isimli masa tabelası", "oyun odası tabelası", "retro neon isimlik", "palmiyeli gün batımı tabela", "yayıncı masa isimliği", "çok renkli 3d baskı"],
    etiketler: ["koleksiyon-oyun-odasi", "koleksiyon-kisiye-ozel"],
  },
  {
    id: "kahraman-amblemi",
    ad: "Baş Harfli Kahraman Amblemi",
    ozet: "Baş harfinizle kurulan, patlama yıldızlı çizgi roman amblemi.",
    aciklama:
      "Kendi süper kahramanınızın amblemi: daire, kalkan, altıgen ya da elmas biçiminde; ortasında baş harfiniz, bir yıldırım ya da taç. Simgenin arkasında elle çizilmiş gibi düzensiz dişli bir patlama yıldızı, zeminde eski çizgi roman baskılarındaki gibi aşağı doğru büyüyen noktalar, kenarda kalın bir bordür durur. Üç renk tek seferde basılır; simge patlamanın, patlama noktaların üstünde kabarır ve aralarında mürekkep konturu gibi zemin rengi kalır. Küçük ölçüde anahtarlık ve çanta süsü, büyük ölçüde duvar ya da kapı amblemi.",
    ayarlar: ["Hazır amblem", "Biçim: daire, kalkan, altıgen, elmas", "Simge: baş harf, yıldırım ya da taç", "Patlama yıldızı, baskı noktaları ve bordür", "Genişlik ve askı halkası", "Zemin, bordür ve simge rengi"],
    kategoriler: ["koleksiyon-kisiye-ozel", "hediye", "dekor-duvar", "ev-dekorasyon"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 23, sureSaat: 0.96 },
    enUcuz: { kutleG: 5.3, sureSaat: 0.3 },
    sinir: { kutleG: [4, 180], sureSaat: [0.3, 6] },
    piyasaFiyati: 299,
    teslim: "Sipariş sonrası üretilir, 1–3 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Amblem sizin", metin: "Baş harfiniz, biçiminiz, renkleriniz: hazır bir kahramanın değil, sizin kahramanınızın işareti." },
      { baslik: "Çizgi roman baskısı gibi", metin: "Düzensiz dişli patlama, aşağı doğru büyüyen noktalar ve renklerin arasında kalan kontur; kâğıttaki mürekkep hissi." },
      { baslik: "Üç renk, üç kat", metin: "Bordür, patlama ve simge ayrı yükseklikte kabarır; ışıkta gölgesiyle, elde dokusuyla seçilir." },
    ],
    gorseller: ["Evde: duvarda, şimşek", "Baş harf: kalkan, mavi ve beyaz", "Kral: altıgen, taç, mor ve sarı", "Gece bekçisi: elmas, siyah ve sarı", "Şimşek: daire, kırmızı ve sarı"],
    animasyon: true,
    ciktilar: [
      { ad: "Zemin STL", sec: "#ka-stl-zemin", tur: "stl", nesne: "Amblem" },
      { ad: "Bordür ve patlama STL", sec: "#ka-stl-ikinci", tur: "stl", nesne: "Amblem" },
      { ad: "Simge STL", sec: "#ka-stl-simge", tur: "stl", nesne: "Amblem" },
      RENKLI_PAKET,
      { ad: "Amblem bilgisi (CSV)", sec: "#ka-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["süper kahraman amblemi", "baş harfli amblem", "çizgi roman dekoru", "kişiye özel anahtarlık", "çocuk odası duvar süsü", "çok renkli 3d baskı"],
    etiketler: ["koleksiyon-oyun-odasi", "koleksiyon-kisiye-ozel"],
  },
  {
    id: "lav-catlagi-zar-tepsisi",
    ad: "Lav Çatlağı Zar Tepsisi",
    ozet: "Çatlak taş zemininden lav görünen, rün halkalı iki renkli zar tepsisi.",
    aciklama:
      "Masaüstü oyunlar için cehennem kapısından çıkma bir zar tepsisi: çatlamış taş zeminin altından lav parlar, ortada iki çemberin arasına dizili rünler ve üçgen bir mühür durur. Altıgen, sekizgen ya da daire biçimini, çapı ve duvar yüksekliğini, taşların sayısını ve çatlakların genişliğini siz belirleyin; desen numarası çatlak ağını baştan kurar, aynı numara hep aynı tepsiyi verir. Köşelerden basamaklı sivri taşlar yükselir. Lav ve taş ayrı renkte, tek seferde basılır: turuncu lav, asit yeşili ya da plazma mavisi.",
    ayarlar: ["Hazır tepsi", "Biçim: altıgen, sekizgen, daire", "Çap ve duvar yüksekliği", "Taş sayısı, çatlak genişliği ve desen numarası", "Rün halkası, merkez mühür ve köşe dişleri", "Taş ve lav rengi"],
    kategoriler: ["dekor-kase", "dekorasyon-kase-tepsi", "ev-dekorasyon", "hediye"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 74, sureSaat: 2.32 },
    enUcuz: { kutleG: 26.5, sureSaat: 0.97 },
    sinir: { kutleG: [26, 380], sureSaat: [0.9, 14] },
    piyasaFiyati: 449,
    teslim: "Sipariş sonrası üretilir, 2–4 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Çatlaklardan lav görünür", metin: "Taş katı boydan boya çatlaktır; altındaki lav katı ayrı renkte basılır ve her çatlaktan parlar." },
      { baslik: "Her tepsi başka", metin: "Doksan dokuz desen: çatlak ağı ve rünler numaraya göre kurulur, beğendiğinizi saklarsınız." },
      { baslik: "Zarlar içeride kalır", metin: "Duvar düz yükselir, zemin düzdür; zarlar yuvarlanır, masadan düşmez. Anahtar ve bozukluk tepsisi olarak da durur." },
    ],
    gorseller: ["Evde: masanın üstünde, gri altıgen", "Volkan ağzı: daire, sık çatlak", "Plazma çekirdeği: sekizgen, mavi", "Gece kuyusu: altıgen, siyah, mor çatlak", "Cehennem kapısı: altıgen, rün halkası"],
    animasyon: true,
    ciktilar: [
      { ad: "Taş STL", sec: "#lt-stl-tas", tur: "stl", nesne: "Tepsi" },
      { ad: "Lav katı STL", sec: "#lt-stl-lav", tur: "stl", nesne: "Tepsi" },
      RENKLI_PAKET,
      { ad: "Tepsi bilgisi (CSV)", sec: "#lt-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["zar tepsisi", "frp zar tepsisi", "masaüstü oyun aksesuarı", "lav temalı tepsi", "rünlü zar tepsisi", "çok renkli 3d baskı"],
    etiketler: ["koleksiyon-oyun-odasi"],
  },
  {
    id: "col-ufku-pano",
    ad: "Çöl Ufku Katmanlı Pano",
    ozet: "Kat kat kum tepeleri ve gökte iki ay: dört renkli, katmanlı duvar panosu.",
    aciklama:
      "Uzak bir çöl gezegeninin ufku, kat kat kesilmiş kâğıt gibi: en arkada gök ve iki ay, önde her biri bir öncekinden biraz daha kabarık kum tepeleri. Kemer, dikdörtgen ya da daire biçimini, ölçüyü, kat sayısını ve tepelerin yüksekliğini siz belirleyin; desen numarası her seferinde başka bir çöl kurar. İsterseniz tepelerden birinin sırtına pelerinli, asalı küçük bir gezgin yerleşir. Gök, ay ve iki kum tonu ayrı renkte, tek seferde basılır; gün batımı, gece, baharat ve kemik paletleri hazır.",
    ayarlar: ["Hazır manzara", "Biçim: kemer, dikdörtgen, daire", "Genişlik, yükseklik, çerçeve ve askı", "Kat sayısı, tepe yüksekliği ve desen numarası", "Tek ay, iki ay ve çöl gezgini", "Dört renkli palet"],
    kategoriler: ["dekor-duvar", "ev-dekorasyon"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 105, sureSaat: 3.33 },
    enUcuz: { kutleG: 16.7, sureSaat: 0.78 },
    sinir: { kutleG: [16, 700], sureSaat: [0.7, 24] },
    piyasaFiyati: 649,
    teslim: "Sipariş sonrası üretilir, 2–4 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Kat kat derinlik", metin: "Her kum katı bir öncekinin önünde ve bir kat daha yüksek durur; yandan gelen ışıkta katlar birbirine gölge düşürür." },
      { baslik: "Dört renk, tek baskı", metin: "Gök, ay ve iki kum tonu ayrı filamentle aynı baskıda çıkar; boya yok, renk solmaz." },
      { baslik: "Kendi çölünüz", metin: "Doksan dokuz desen: aynı numara hep aynı ufku verir. İki ayı, gezgini ve paleti siz seçersiniz." },
    ],
    gorseller: ["Evde: duvarda, kemer", "Gece yürüyüşü: gezgin, siyah gök", "Baharat vadisi: daire, kırmızı ay", "Sessiz çöl: gri, beyaz ve siyah, çerçevesiz", "İki ay: kemer, gün batımı"],
    animasyon: true,
    ciktilar: [
      { ad: "Gök levhası STL", sec: "#cu-stl-gok", tur: "stl", nesne: "Pano" },
      { ad: "Aylar STL", sec: "#cu-stl-ay", tur: "stl", nesne: "Pano" },
      { ad: "Açık kum STL", sec: "#cu-stl-acik", tur: "stl", nesne: "Pano" },
      { ad: "Koyu kum ve çerçeve STL", sec: "#cu-stl-koyu", tur: "stl", nesne: "Pano" },
      RENKLI_PAKET,
      { ad: "Pano bilgisi (CSV)", sec: "#cu-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["katmanlı duvar panosu", "çöl manzarası pano", "iki aylı çöl", "dune dekor", "bilim kurgu duvar süsü", "çok renkli 3d baskı"],
    etiketler: ["koleksiyon-kum-tepesi"],
  },
  {
    id: "isimli-yilbasi-celengi",
    ad: "İsimli Yılbaşı Çelengi",
    ozet: "Ortasındaki şeride aile adınızı yazdığınız, kokinalı ve fiyonklu dört renkli çelenk.",
    aciklama:
      "Kapıya, duvara ya da ağacın tepesine isimli yılbaşı çelengi. Üst üste binen yapraklar halkayı doldurur, aralarında damarlı kabartma yapraklar ve kokina salkımları durur; altta ya da üstte bir fiyonk, ortada kırlangıç uçlu şeritte aile adınız ya da kısa bir dileğiniz. Çapı, yaprakların sıklığını, kokina salkımlarının sayısını ve fiyongun yerini siz belirleyin; yazı şeride kendiliğinden sığar, Türkçe harfler olduğu gibi basılır. Yaprak, kokina, şerit ve yazı ayrı renkte, tek seferde basılır. Şeritsiz seçerseniz yalın bir çelenk olur.",
    ayarlar: ["Hazır çelenk", "İsim şeridi ve yazı tipi", "Çap, yaprak sıklığı ve kokina salkımı", "Fiyonk: altta, üstte ya da yok", "Askı halkası", "Yaprak, kokina, şerit ve yazı rengi"],
    kategoriler: ["yilbasi-dekorasyon", "yilbasi-susler", "yilbasi", "hediye-yilbasi", "hediye"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 43, sureSaat: 1.53 },
    enUcuz: { kutleG: 10.3, sureSaat: 0.44 },
    sinir: { kutleG: [10, 140], sureSaat: [0.4, 5.5] },
    piyasaFiyati: 349,
    teslim: "Sipariş sonrası üretilir, 1–3 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Aile adınız ortasında", metin: "İsim şeridin içine kendiliğinden sığar; şerit çelengin iki yanına oturur, harfler şeridin üstünde kabarır." },
      { baslik: "Dört renk, tek baskı", metin: "Yaprak, kokina ve fiyonk, şerit ve yazı ayrı filamentle aynı baskıda çıkar." },
      { baslik: "Kat kat kabartma", metin: "Damarlı yapraklar tabanın, kubbe gibi kokinalar yaprakların üstünde durur; çelenk düz değil, dokuludur." },
    ],
    gorseller: ["Evde: kapıda, kırmızı fiyonk", "Altın: yeşil yaprak, altın fiyonk ve kokina", "Karlı: beyaz yaprak, kırmızı kokina", "Yalnız çelenk: şeritsiz, fiyonk üstte", "Klasik: yeşil yaprak, kırmızı fiyonk"],
    animasyon: true,
    ciktilar: [
      { ad: "Taban ve yapraklar STL", sec: "#yc-stl-yaprak", tur: "stl", nesne: "Çelenk" },
      { ad: "Kokina ve fiyonk STL", sec: "#yc-stl-meyve", tur: "stl", nesne: "Çelenk" },
      { ad: "Şerit STL", sec: "#yc-stl-serit", tur: "stl", nesne: "Çelenk" },
      { ad: "Yazı STL", sec: "#yc-stl-yazi", tur: "stl", nesne: "Çelenk" },
      RENKLI_PAKET,
      { ad: "Çelenk bilgisi (CSV)", sec: "#yc-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["isimli yılbaşı çelengi", "kişiye özel kapı süsü", "yılbaşı kapı çelengi", "aile isimli çelenk", "yılbaşı hediyesi", "çok renkli 3d baskı"],
    etiketler: ["koleksiyon-yilbasi"],
  },
  {
    id: "foto-yapboz",
    ad: "Fotoğraflı Yapboz",
    ozet: "Kendi fotoğrafınızdan, gerçek geçmeli parçalı, çok renkli yapboz; çerçevesi ve ayağıyla.",
    aciklama:
      "Fotoğrafınızı yükleyin, yapboza dönüşsün. Fotoğraf iki, üç ya da dört filament rengine ayrılır; parçalar gerçek yapboz gibi birbirine geçer: her kenarda yönü ve duruşu farklı bir çıkıntı vardır, iki yapboz birbirinin aynısı olmaz. Biçimi (yatay, dikey, kare), uzun kenarı ve parça sayısını siz seçersiniz: 12 parçalık çocuk yapbozundan 100 parçalık portreye. Renkler baskının içindedir; boya, çıkartma ya da kâğıt yok, ıslanınca soyulmaz. Parçalar yuvalı çerçevesine dizilir; çerçevenin alt bandına bir isim ya da tarih yazabilir, kalp ya da yıldız kabartması ekleyebilirsiniz. İki ayağıyla rafta 15° yatık durur.",
    ayarlar: ["Kendi fotoğrafınız: yakınlaştırma ve kaydırma", "Biçim, uzun kenar ve parça sayısı", "2–4 filament rengi, renkli ya da siyah beyaz", "Kesim deseni", "Çerçeve: düz, kalpli, yıldızlı; alt bantta yazı", "Masa ayağı"],
    kategoriler: ["hediye", "koleksiyon-kisiye-ozel", "ev-dekorasyon", "masa-ofis-standlar"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 176, sureSaat: 5.4 },
    enUcuz: { kutleG: 20.6, sureSaat: 0.83 },
    sinir: { kutleG: [20, 300], sureSaat: [0.8, 10] },
    piyasaFiyati: 749,
    dosyaGerekli: {
      giris: "fy-foto",
      uyari: "Yapboz fotoğrafınızla üretilecek. Sepete eklemeden önce kendi fotoğrafınızı yükleyin.",
    },
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Gerçek geçmeli parçalar", metin: "Her kenarda dar boyunlu, geniş başlı bir geçme: parçalar yerine oturur, yapboz kaldırınca dağılmaz." },
      { baslik: "Renk baskının içinde", metin: "Fotoğraf dört filamentle parçanın kendisine basılır; kâğıt, çıkartma ya da boya yok, yıpranmaz." },
      { baslik: "Çerçevesiyle sergilenir", metin: "Tamamlanan yapboz yuvalı çerçevesinde durur; alt bandına adınızı ya da tarihi yazarsınız." },
    ],
    gorseller: ["Evde: rafta, ayaklı çerçevede", "Portre: 100 parça, siyah beyaz", "Şehir manzarası: 48 parça, ayaklı", "Mini: 16 parça, çerçevesiz", "Balonlar: 48 parça, kalpli çerçeve"],
    animasyon: true,
    ciktilar: [
      { ad: "Yapboz · renk 1 STL", sec: "#fy-stl-r1", tur: "stl", nesne: "Yapboz", tekRenk: true },
      { ad: "Yapboz · renk 2 STL", sec: "#fy-stl-r2", tur: "stl", nesne: "Yapboz", tekRenk: true },
      { ad: "Yapboz · renk 3 STL", sec: "#fy-stl-r3", tur: "stl", nesne: "Yapboz", tekRenk: true },
      { ad: "Yapboz · renk 4 STL", sec: "#fy-stl-r4", tur: "stl", nesne: "Yapboz", tekRenk: true },
      { ad: "Çerçeve STL", sec: "#fy-stl-cerceve", tur: "stl", nesne: "Çerçeve" },
      { ad: "Çerçeve yazısı STL", sec: "#fy-stl-cerceve-yazi", tur: "stl", nesne: "Çerçeve" },
      { ad: "Masa ayağı STL", sec: "#fy-stl-ayak", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Yapboz bilgisi (CSV)", sec: "#fy-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["fotoğraflı yapboz", "kişiye özel puzzle", "fotoğraftan yapboz", "isimli çerçeveli yapboz", "sevgiliye hediye yapboz", "çok renkli 3d baskı"],
    etiketler: ["koleksiyon-kisiye-ozel"],
  },
  {
    id: "foto-duvar-panosu",
    ad: "Fotoğraflı Duvar Panosu",
    ozet: "Fotoğrafınızdan çok renkli basılan ince, hafif duvar panosu; istenirse iki ya da üç panelde.",
    aciklama:
      "Bir fotoğrafı duvara asılacak çok renkli bir panoya çevirin. Fotoğraf iki, üç ya da dört gerçek filament rengine ayrılır; öneriyi beğenmezseniz her rengi tek tek değiştirirsiniz. Pano yalnızca iki milimetre kalınlığındadır; arkasındaki kasnak onu düz tutar ve çentiğiyle tek bir çiviye asılır, pano duvarın biraz önünde durur. İsterseniz arkası düz basılır ve çift taraflı bantla, delik açmadan yapışır. Tablaya sığmayan genişlikte iki ya da üç panele bölünür ve fotoğraf panellerin üstünden kesintisiz geçer; 70 santime kadar üçlü pano kurabilirsiniz. Köşe yuvarlaklığını ve kenarlığı siz ayarlarsınız. Tek panelde iki küçük ayağıyla masada da durur.",
    ayarlar: ["Kendi fotoğrafınız: yakınlaştırma ve kaydırma", "Biçim: yatay, dikey, kare, geniş", "Toplam genişlik ve panel sayısı (1–3)", "2–4 filament rengi, renkli ya da siyah beyaz", "Köşe yuvarlaklığı ve kenarlık", "Duruş: çiviye asılan arka kasnak, bant ya da masa ayağı"],
    kategoriler: ["dekor-duvar", "ev-dekorasyon", "hediye", "koleksiyon-kisiye-ozel"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 82, sureSaat: 2.76 },
    enUcuz: { kutleG: 12.1, sureSaat: 0.6 },
    sinir: { kutleG: [12, 700], sureSaat: [0.5, 22] },
    piyasaFiyati: 479,
    dosyaGerekli: {
      giris: "fp-foto",
      uyari: "Pano fotoğrafınızla üretilecek. Sepete eklemeden önce kendi fotoğrafınızı yükleyin.",
    },
    teslim: "Sipariş sonrası üretilir, 2–4 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Kasnaklı, çiviye asılır", metin: "Arka kasnak panoyu burulmaya karşı düz tutar; üstündeki çentik çiviye oturur. Bantla, delik açmadan da yapışır." },
      { baslik: "Üç panele kadar", metin: "Geniş fotoğraflar iki ya da üç panele bölünür; görüntü panelden panele kesintisiz devam eder." },
      { baslik: "Gerçek filament renkleri", metin: "Ekranda gördüğünüz renk, makineye takılan filamentin rengidir; solmaz, soyulmaz." },
    ],
    gorseller: ["Evde: duvarda, balonlar", "Üçlü pano: 45 cm, gün batımı", "Kare portre: siyah beyaz", "Masa panosu: dikey, ayaklı", "Balonlar: tek pano, kenarlıklı"],
    animasyon: true,
    ciktilar: [
      { ad: "Panel 1 · renk 1 STL", sec: "#fp-stl-p1-r1", tur: "stl", nesne: "Panel 1", tekRenk: true },
      { ad: "Panel 1 · renk 2 STL", sec: "#fp-stl-p1-r2", tur: "stl", nesne: "Panel 1", tekRenk: true },
      { ad: "Panel 1 · renk 3 STL", sec: "#fp-stl-p1-r3", tur: "stl", nesne: "Panel 1", tekRenk: true },
      { ad: "Panel 1 · renk 4 STL", sec: "#fp-stl-p1-r4", tur: "stl", nesne: "Panel 1", tekRenk: true },
      { ad: "Panel 2 · renk 1 STL", sec: "#fp-stl-p2-r1", tur: "stl", nesne: "Panel 2", tekRenk: true },
      { ad: "Panel 2 · renk 2 STL", sec: "#fp-stl-p2-r2", tur: "stl", nesne: "Panel 2", tekRenk: true },
      { ad: "Panel 2 · renk 3 STL", sec: "#fp-stl-p2-r3", tur: "stl", nesne: "Panel 2", tekRenk: true },
      { ad: "Panel 2 · renk 4 STL", sec: "#fp-stl-p2-r4", tur: "stl", nesne: "Panel 2", tekRenk: true },
      { ad: "Panel 3 · renk 1 STL", sec: "#fp-stl-p3-r1", tur: "stl", nesne: "Panel 3", tekRenk: true },
      { ad: "Panel 3 · renk 2 STL", sec: "#fp-stl-p3-r2", tur: "stl", nesne: "Panel 3", tekRenk: true },
      { ad: "Panel 3 · renk 3 STL", sec: "#fp-stl-p3-r3", tur: "stl", nesne: "Panel 3", tekRenk: true },
      { ad: "Panel 3 · renk 4 STL", sec: "#fp-stl-p3-r4", tur: "stl", nesne: "Panel 3", tekRenk: true },
      { ad: "Masa ayağı STL", sec: "#fp-stl-ayak", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Pano bilgisi (CSV)", sec: "#fp-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["fotoğraf duvar panosu", "kişiye özel duvar süsü", "fotoğraftan tablo", "üçlü pano", "çok renkli 3d baskı tablo", "hediye duvar dekoru"],
    etiketler: ["koleksiyon-kisiye-ozel"],
  },
  {
    id: "foto-kutu",
    ad: "Fotoğraflı Hediye Kutusu",
    ozet: "Kapağı fotoğrafınızdan basılmış, bölmeli takı ve hatıra kutusu.",
    aciklama:
      "Kapağında fotoğrafınız olan bir kutu: takı, mektup, hatıra ya da hediyenin kendisi için. Fotoğraf kapağa dört filament rengiyle basılır ve seçtiğiniz renkte bir kenarlıkla çerçevelenir. Genişliği, derinliği ve yüksekliği siz belirlersiniz; iç ölçü modelin üstünde yazar. Kutu omuzludur: kapak gövdenin boynuna dıştan geçer ve dış yüzeyle aynı hizada kapanır, ne sallanır ne sıkışır. Duvarı yivli ya da düz seçersiniz; yivler duvara gömülüdür, kutunun dış ölçüsü değişmez. İçine iki, üç ya da dört gözlü bölme ekleyebilirsiniz. Kapak ve kutu, fotoğrafın renklerinden biriyle basılır; fazladan filament gerekmez.",
    ayarlar: ["Kendi fotoğrafınız: yakınlaştırma ve kaydırma", "Genişlik, derinlik, yükseklik", "Köşe yuvarlaklığı", "İç bölme: 2, 3 ya da 4 göz", "Yivli ya da düz duvar", "2–4 filament rengi ve fotoğraf kenarlığı", "Kapak ve kutu rengi"],
    kategoriler: ["hediye", "duzen-kutular", "koleksiyon-kisiye-ozel", "ev-dekorasyon"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 101, sureSaat: 3.31 },
    enUcuz: { kutleG: 38.9, sureSaat: 1.35 },
    sinir: { kutleG: [30, 520], sureSaat: [1, 16] },
    piyasaFiyati: 649,
    dosyaGerekli: {
      giris: "fk-foto",
      uyari: "Kutu fotoğrafınızla üretilecek. Sepete eklemeden önce kendi fotoğrafınızı yükleyin.",
    },
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Fotoğraf kapağın kendisinde", metin: "Görüntü kapağa filamentle basılır; yapıştırma ya da kaplama yok, kenarından kalkmaz." },
      { baslik: "Omuzlu kapak", metin: "Kapak boynun üstüne geçer ve gövdeyle aynı hizada kapanır; açarken hafifçe direnir, kendiliğinden düşmez." },
      { baslik: "İçi sizin düzeninizde", metin: "İki, üç ya da dört göz: yüzük, küpe, kalem ya da kartlar ayrı durur." },
    ],
    gorseller: ["Evde: masanın üstünde, çiçekli kapak", "Takı kutusu: kare, dört göz", "Uzun kutu: üç göz, düz duvar", "Klasik: siyah beyaz, düz duvar", "Hatıra kutusu: çiçekli kapak, yivli duvar"],
    animasyon: true,
    ciktilar: [
      { ad: "Kapak · renk 1 STL", sec: "#fk-stl-kapak-r1", tur: "stl", nesne: "Kapak", tekRenk: true },
      { ad: "Kapak · renk 2 STL", sec: "#fk-stl-kapak-r2", tur: "stl", nesne: "Kapak", tekRenk: true },
      { ad: "Kapak · renk 3 STL", sec: "#fk-stl-kapak-r3", tur: "stl", nesne: "Kapak", tekRenk: true },
      { ad: "Kapak · renk 4 STL", sec: "#fk-stl-kapak-r4", tur: "stl", nesne: "Kapak", tekRenk: true },
      { ad: "Kutu gövdesi STL", sec: "#fk-stl-govde", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Kutu bilgisi (CSV)", sec: "#fk-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["fotoğraflı kutu", "kişiye özel hediye kutusu", "takı kutusu", "hatıra kutusu", "fotoğraflı takı kutusu", "çok renkli 3d baskı"],
    etiketler: ["koleksiyon-kisiye-ozel"],
  },
  {
    id: "ses-dalgasi-plaketi",
    ad: "Ses Dalgası Plaketi",
    ozet: "Bir \"seni seviyorum\", bir kahkaha, bebeğin ilk kelimesi: sesinizin dalgası elde tutulan bir plakete dönüşür.",
    aciklama:
      "Birkaç saniyelik bir sesi elinizde tutabileceğiniz bir plakete çevirin: \"seni seviyorum\", bir kahkaha, bebeğinizin ilk kelimesi ya da şarkınızın nakaratı. Sesi tarayıcıda kaydedin ya da bir ses dosyası seçin; dalga anında plaketin üstünde belirir. Ses cihazınızdan çıkmaz, hiçbir yere gönderilmez: siparişe yalnız dalganın biçimi yazılır. Dalgayı çubuk, dolu dalga ya da halka olarak kurabilir, altına bir söz ya da tarih yazabilirsiniz. Zemin, dalga ve yazı ayrı renkte, tek seferde basılır. Masada eğik ayağıyla durur ya da iki delikten duvara asılır.",
    ayarlar: ["Ses kaydı ya da ses dosyası", "Dalga biçimi: çubuk, dolu dalga, halka", "Çubuk sayısı", "Yazı ve yazı tipi", "Genişlik, yükseklik ve duruş (masa ayağı, duvar)", "Zemin, dalga ve yazı rengi"],
    kategoriler: ["hediye", "koleksiyon-kisiye-ozel", "masa-ofis-standlar", "ev-dekorasyon"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 62, sureSaat: 2.06 },
    enUcuz: { kutleG: 15, sureSaat: 0.57 },
    sinir: { kutleG: [15, 190], sureSaat: [0.5, 6.5] },
    piyasaFiyati: 449,
    teslim: "Sipariş sonrası üretilir, 2–4 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Dalga sizin sesiniz", metin: "Hazır bir desen değil: kaydınızın her hecesi çubukların boyunda okunur, iki plaket aynı olmaz." },
      { baslik: "Ses sizde kalır", metin: "Kayıt tarayıcınızda çözülür ve hiçbir yere yüklenmez; siparişe yalnız dalganın biçimi girer." },
      { baslik: "Üç renk, tek baskı", metin: "Zemin, dalga ve yazı ayrı filamentle aynı baskıda çıkar; kabartma elde hissedilir." },
    ],
    gorseller: ["Evde: duvarda, siyah ve sarı", "İlk kelime: dolu dalga, mavi", "Ses halkası: kare, duvar, mavi", "Bizim şarkı: uzun, 90 çubuk", "Seni seviyorum: çubuk dalga, masa ayağı"],
    animasyon: true,
    ciktilar: [
      { ad: "Zemin STL", sec: "#sd-stl-zemin", tur: "stl", nesne: "Plaket" },
      { ad: "Dalga STL", sec: "#sd-stl-dalga", tur: "stl", nesne: "Plaket" },
      { ad: "Yazı STL", sec: "#sd-stl-yazi", tur: "stl", nesne: "Plaket" },
      { ad: "Masa ayağı STL", sec: "#sd-stl-ayak", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Plaket bilgisi (CSV)", sec: "#sd-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["ses dalgası plaketi", "ses kaydından hediye", "sevgiliye kişiye özel hediye", "bebek ilk kelime hatırası", "şarkı dalgası tablo", "çok renkli 3d baskı"],
    etiketler: ["koleksiyon-kisiye-ozel"],
  },
  {
    id: "dalgali-vazo",
    ad: "Dalgalı Vazo",
    ozet: "Su tutan yivli vazo: dalgaların yönünü, yerini ve sıklığını siz seçersiniz.",
    aciklama:
      "Geniş bir karından ince bir boyna süzülen ve ağızda yeniden açılan, zambak soğanı biçiminde bir vazo. Gövdesini saran yivleri siz kurarsınız: dikey durabilir, sağa ya da sola burulabilir, yatay halkalara dönebilir; bütün gövdeyi sarabilir ya da yalnızca karında, boyunda ya da ağızda kalabilir. Dalga sayısını ve derinliğini, boyu ve en geniş çapı siz belirlersiniz; lilyum, lale ve sütun olmak üzere üç biçim vardır. Dalgalar içe doğrudur: seçtiğiniz çap değişmez. Yüzeyi pürüzsüz bırakabilir ya da mat, kumlu bir dokuyla pürüzlü seçebilirsiniz. Vazo su tutar: duvarı ve tabanı tam dolu basılır, canlı çiçek koyabilirsiniz. Ağız kenarı yuvarlatılmıştır; tek parça, desteksiz basılır.",
    ayarlar: ["Hazır vazo", "Biçim: lilyum, lale, sütun", "Boy ve en geniş çap", "Dalganın yönü: dikey, sağa burgu, sola burgu, yatay", "Dalganın yeri: bütün gövde, karın, boyun, ağız", "Dalga sayısı ve derinliği", "Renk", "Yüzey: pürüzsüz ya da pürüzlü"],
    kategoriler: ["vazo-saksi-vazolar", "vazo-saksi", "vazo-saksi-saksilar", "ev-dekorasyon", "hediye"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 196, sureSaat: 7.06 },
    enUcuz: { kutleG: 31, sureSaat: 1.27 },
    sinir: { kutleG: [30, 380], sureSaat: [1.1, 14] },
    piyasaFiyati: 849,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Dalgayı siz yönlendirin", metin: "Aynı vazo düz yivli, burgulu ya da halkalı olabilir; dalga gövdenin tamamında ya da yalnız bir bölümünde durur." },
      { baslik: "Su tutar", metin: "Duvar ve taban tam dolu basılır, katmanlar arasında boşluk kalmaz: canlı çiçek için su koyabilirsiniz." },
      { baslik: "Tek parça, desteksiz", metin: "Biçim, baskının taşıyabileceği eğimde kalacak şekilde kurulur; yüzeyde destek izi olmaz." },
    ],
    gorseller: ["Evde: masanın üstünde, beyaz", "Burgulu: sağa dönen 16 yiv, kırmızı", "Halkalı lale: yatay dalga, mavi", "Yalın sütun: pürüzlü yüzey, siyah", "Lilyum: Ø160 × 240 mm, 24 düz yiv"],
    animasyon: true,
    ciktilar: [
      { ad: "Vazo STL", sec: "#dv-stl", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Vazo bilgisi (CSV)", sec: "#dv-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["dalgalı vazo", "yivli vazo", "kişiye özel vazo", "burgulu vazo", "su geçirmez 3d baskı vazo", "dekoratif vazo"],
  },
  {
    id: "isimli-anahtarlik",
    ad: "İsimli Anahtarlık",
    ozet: "Adı yazılı, iki renkli anahtarlık; biçimi, yazısı ve renkleri sizden.",
    aciklama:
      "Anahtarınıza, çantanıza ya da bavulunuza kişiye özel anahtarlık. Dikdörtgen, oval, kalp, etiket biçimini seçin ya da harflerin kendisi anahtarlık olsun. İsmi ve isterseniz alt satıra telefon, şehir ya da kısa bir söz yazın; yazı anahtarlığın içine kendiliğinden sığar, Türkçe harfler olduğu gibi basılır. Yazı kabarık ve ayrı renkte ya da gövdeye oyulmuş olabilir. Arkasına yapışkanlı NFC etiketi için yuva açtırırsanız telefonu yaklaştırınca bağlantınız açılır. Firmalar için isimli toplu siparişe uygundur.",
    ayarlar: ["Dikdörtgen, oval, kalp, etiket ya da yalnız yazı", "İsim ve alt satır", "Yuvarlak, el yazısı ya da modern yazı tipi", "Kabarık ya da oyma yazı, yazı derinliği", "Uzunluk, kalınlık, köşe yuvarlaklığı, halka deliği", "NFC etiketi yuvası (Ø25 / Ø30 mm)", "Gövde ve yazı rengi"],
    kategoriler: ["koleksiyon-kisiye-ozel", "hediye"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 3.8, sureSaat: 0.3 },
    enUcuz: { kutleG: 0.8, sureSaat: 0.13 },
    sinir: { kutleG: [1, 16], sureSaat: [0.1, 0.75] },
    piyasaFiyati: 129,
    teslim: "Sipariş sonrası üretilir, 1–3 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "İsim içine sığar", metin: "Yazdıkça harfler anahtarlığın içine yerleşir; Türkçe harfler olduğu gibi basılır, ince çizgiler kendiliğinden kalınlaşır." },
      { baslik: "İki renk, kabarık yazı", metin: "Gövde ve yazı ayrı renkte basılır; yazı dokununca hissedilir. İsterseniz tek renk, oyma yazı." },
      { baslik: "Telefonla okutulur", metin: "Arkadaki yuvaya NFC etiketi yapışır: telefonu yaklaştırınca kartvizitiniz ya da iletişim bilginiz açılır." },
    ],
    gorseller: ["Evde: anahtarların yanında, mavi", "Kalp: iki isim, el yazısı", "Çanta etiketi: NFC yuvalı, sarı", "Yalnız yazı: harfler anahtarlık, mor", "Klasik isimli, mavi-beyaz"],
    animasyon: true,
    ciktilar: [
      { ad: "Gövde STL", sec: "#an-stl-govde", tur: "stl", nesne: "Anahtarlık" },
      { ad: "Kabarık yazı STL", sec: "#an-stl-yazi", tur: "stl", nesne: "Anahtarlık" },
      RENKLI_PAKET,
      { ad: "Tek parça, tek renk STL", sec: "#an-stl-tek", tur: "cad" },
      { ad: "Tabla dizilimi STL", sec: "#an-dizi", tur: "cad" },
      { ad: "Anahtarlık bilgisi (CSV)", sec: "#an-csv", tur: "belge" },
    ],
    etiketler: ["koleksiyon-kisiye-ozel"],
    anahtarKelimeler: ["isimli anahtarlık", "kişiye özel anahtarlık", "isim yazılı anahtarlık", "nfc anahtarlık", "çanta etiketi", "bavul etiketi", "toplu anahtarlık"],
  },
  {
    id: "mama-kabi-standi",
    ad: "İsimli Yükseltilmiş Mama Kabı Standı",
    ozet: "Kabınıza ölçülen, önünde evcil dostunuzun adı yazan yükseltilmiş mama ve su kabı standı.",
    aciklama:
      "Kedi ve köpekler için mama ve su kabını yükselten stand: boynunu eğmeden, rahat yer. Kendi paslanmaz çelik kabınızın gövde ve kenar çapını girin; delik kabınıza göre açılır, kap kenarıyla oturur. Tek ya da iki kap, küçük, orta ve büyük hazır yükseklikler; kap dibi yere değmesin diye yükseklik kabın derinliğine göre ayarlanır. Önündeki levhada evcil dostunuzun adı kabartma ya da oyma, iki yanında pati, kemik ya da balık. Geniş, pahlı taban ve kaymaz pedler devrilmeyi ve kaymayı önler.",
    ayarlar: ["Tek ya da iki kap", "Kabın gövde, kenar çapı ve derinliği", "Yükseklik: küçük, orta, büyük ya da serbest", "Ön yüzde isim ve yazı tipi", "Kabartma ya da oyma yazı", "Pati, kemik ya da balık simgesi", "Stand ve yazı rengi"],
    kategoriler: ["mutfak", "koleksiyon-kisiye-ozel", "hediye"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 328, sureSaat: 6.6 },
    enUcuz: { kutleG: 226.9, sureSaat: 4.74 },
    sinir: { kutleG: [100, 600], sureSaat: [2.5, 11.2] },
    ekMaliyet: 10,
    ekMaliyetAciklamasi: "4 adet kaymaz silikon ped",
    piyasaFiyati: 749,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Kabınıza göre ölçülür", metin: "Kabınızın gövde ve kenar çapını girin; delik tam ona göre açılır, kap kenarıyla oturur, oynamaz." },
      { baslik: "Doğru yükseklik", metin: "Küçük, orta ve büyük hazır yükseklikler; kabın ağzı göğüs hizasına gelir, kap dibi yere değmez." },
      { baslik: "Önünde onun adı", metin: "İsim iki renkli levhada kabartma ya da oyma; yanında pati, kemik ya da balık. Geniş taban ve kaymaz pedlerle devrilmez." },
    ],
    gorseller: ["Evde: mutfakta, mama ve su kabıyla", "İki kaplı stand, gri", "Oyma isim: siyah, sarı çerçeve", "Kedi için alçak stand, balık simgeli", "Büyük köpek için yüksek stand"],
    animasyon: true,
    ciktilar: [
      { ad: "Üst tabla STL", sec: "#mk-stl-tabla", tur: "stl" },
      { ad: "Gövde STL", sec: "#mk-stl-govde", tur: "stl" },
      { ad: "İsim levhası STL", sec: "#mk-stl-levha", tur: "stl", nesne: "isim-levhasi" },
      { ad: "Yazı / ön kat STL (2. renk)", sec: "#mk-stl-yazi", tur: "stl", nesne: "isim-levhasi" },
      RENKLI_PAKET,
      { ad: "Stand bilgisi (CSV)", sec: "#mk-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["yükseltilmiş mama kabı standı", "isimli mama kabı", "köpek mama standı", "kedi mama kabı standı", "kişiye özel mama kabı", "yükseltilmiş su kabı"],
  },
  {
    id: "kapi-tabelasi",
    ad: "Kapı Numarası ve İsimlik Tabelası",
    ozet: "Numarası, aile adı, biçimi ve renkleri sizden; kapıya ya da bahçe girişine dayanıklı tabela.",
    aciklama:
      "Eve, daireye ya da bahçe kapısına kapı numarası ve isimlik. Dikdörtgen, oval, kemer, ev biçimi ya da yalnız rakamlardan oluşan tabela; büyük numaranın altına aile adınızı, \"Hoş geldiniz\" ya da kısa bir söz yazın. Yazı ve numara tabelaya kendiliğinden sığar, Türkçe harfler olduğu gibi basılır. Yaprak, ev, kalp ya da pati simgesi ekleyin. Plaka ve kabarık yazı iki ayrı renkte, tek seferde basılır; renk önerisi uzaktan en iyi okunan eşleşmeyi gösterir. Vidayla, bantla ya da önden hiçbir şey görünmeyen gizli askıyla takılır. Güneşe ve yağmura dayanıklı malzemeden; yeni ev ve taşınma hediyesi olarak da.",
    ayarlar: ["Hazır tabela ya da biçim: dikdörtgen, oval, kemer, ev, yalnız numara", "Kapı numarası ve 1–2 satır yazı, yerleşim ve yazı tipi", "Yaprak, ev, kalp ya da pati simgesi", "Genişlik, yükseklik, kalınlık, kabartma ve çerçeve", "Vida, bant ya da gizli askı", "Plaka ve yazı rengi, kapıda önizleme"],
    kategoriler: ["koleksiyon-kisiye-ozel", "hediye", "ev-dekorasyon", "dekor-duvar"],
    malzeme: "PETG",
    malzemeSabit: true,
    varsayilan: { kutleG: 70, sureSaat: 1.81 },
    enUcuz: { kutleG: 16.6, sureSaat: 0.62 },
    sinir: { kutleG: [15, 200], sureSaat: [0.5, 5] },
    piyasaFiyati: 449,
    teslim: "Sipariş sonrası üretilir, 2–4 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Uzaktan okunur", metin: "Numara tabelayı doldurur, kabarık yazı güneşte gölge yapar; renk önerisi en okunur eşleşmeyi gösterir." },
      { baslik: "Kapınıza göre", metin: "Beş biçim, iki renk, yaprak, kalp ya da pati simgesi; kapınızın önünde nasıl duracağını görerek seçin." },
      { baslik: "Dışarıda dayanır", metin: "Güneşte solmayan, yağmurdan etkilenmeyen malzeme; vidayla, bantla ya da gizli askıyla takılır." },
    ],
    gorseller: ["Evde: kapıda, mavi", "Klasik: mavi plaka, beyaz numara", "Bahçe kapısı: kemer, yaprak, kırmızı", "Yeni yuva: ev biçimi, kalp", "Yalnız numara: gri zemin, siyah numara"],
    animasyon: true,
    ciktilar: [
      { ad: "Plaka STL", sec: "#kt-stl-plaka", tur: "stl", nesne: "Tabela" },
      { ad: "Yazı ve numara STL", sec: "#kt-stl-yazi", tur: "stl", nesne: "Tabela" },
      RENKLI_PAKET,
      { ad: "Tek dosya STL (tüm parçalar)", sec: "#kt-stl-tum", tur: "cad" },
      { ad: "Tabela bilgisi (CSV)", sec: "#kt-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["kapı numarası", "kapı isimliği", "ev numarası tabelası", "kişiye özel kapı tabelası", "taşınma hediyesi", "bahçe kapısı numarası", "çok renkli 3d baskı"],
  },
  {
    id: "harita-kabartma",
    ad: "Adres Kabartma Harita",
    ozet: "Evinizin, doğduğunuz sokağın ya da düğün yerinizin çok renkli kabartma haritası.",
    aciklama:
      "Seçtiğiniz yer, çevresindeki sokaklar ve binalarla birlikte kabartma harita olarak: binalar gerçek yüksekliklerine göre yükselir, yollar zeminden kabarır, deniz, göl ve ırmaklar çukurda ayrı renkte durur. Ortada yeri bir kalp, yıldız ya da konum iğnesi işaretler; altta yer adı ve bir tarih ya da kısa bir söz kabartma yazılır. Adresi yazıp listeden seçmeniz yeter; alanın genişliğini, binaların belirginliğini, kare ya da yuvarlak biçimi ve renkleri siz belirleyin.",
    ayarlar: ["Adres araması ya da enlem/boylam", "Gösterilen alan (150–600 m)", "Bina yüksekliği", "Parklar ve yeşil alanlar", "Kalp, yıldız ya da iğne işareti", "Yer adı ve tarih yazısı, yazı tipi", "Kare ya da daire, 10–20 cm", "Zemin, bina, su ve işaret rengi"],
    kategoriler: ["hediye", "koleksiyon-kisiye-ozel", "dekor-duvar", "ev-dekorasyon"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 93.36, sureSaat: 5.57 },
    enUcuz: { kutleG: 21.18, sureSaat: 1.01 },
    sinir: { kutleG: [21, 380], sureSaat: [1, 18] },
    piyasaFiyati: 1329,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Sizin yeriniz", metin: "İlk evinizin, tanıştığınız sokağın, düğün yerinin gerçek sokakları ve binaları; ortasında kalple işaretli." },
      { baslik: "Gerçek haritadan", metin: "Binalar gerçek yüksekliklerine göre yükselir; yollar kabarık, deniz ve göller çukurda ayrı renkte." },
      { baslik: "Altında sizin sözünüz", metin: "Yer adı ve bir tarih ya da kısa bir söz, çerçevenin alt bandında kabartma yazılır." },
    ],
    gorseller: ["Evde: rafta, siyah zemin", "Moda, Kadıköy: gri ve beyaz, kırmızı kalp", "Gece: siyah zemin, kırmızı yıldız", "Yuvarlak, konum iğnesi", "Kâğıt: beyaz zemin, gri binalar"],
    animasyon: true,
    ciktilar: [
      { ad: "Taban, çerçeve ve yollar STL", sec: "#hk-stl-taban", tur: "stl", nesne: "Harita" },
      { ad: "Binalar STL", sec: "#hk-stl-bina", tur: "stl", nesne: "Harita" },
      { ad: "Su STL", sec: "#hk-stl-su", tur: "stl", nesne: "Harita" },
      { ad: "Yeşil alan STL", sec: "#hk-stl-park", tur: "stl", nesne: "Harita" },
      { ad: "İşaret ve yazı STL", sec: "#hk-stl-isaret", tur: "stl", nesne: "Harita" },
      RENKLI_PAKET,
      { ad: "Harita bilgisi (CSV)", sec: "#hk-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["adres kabartma harita", "kişiye özel harita hediye", "3d şehir haritası", "evimizin haritası", "düğün yeri hediyesi", "çok renkli 3d baskı"],
  },
  {
    id: "labirent-kutu",
    ad: "Labirentli Hediye Kutusu",
    ozet: "Kapağı gizli bir labirentle açılan isimli hediye kutusu: içine para, hediye kartı ya da yüzük koyun.",
    aciklama:
      "Parayı, hediye kartını ya da yüzüğü doğrudan vermek yerine bir bulmacanın içine saklayın. Kapak, gövdeye oyulmuş gizli bir labirentte yürüyen pimle açılır: kapağı çevirip kaldırarak doğru yolu el yordamıyla bulan hediyesine ulaşır. Her kutunun labirenti başkadır; labirent numarasını siz seçer ya da tek düğmeyle yenisini çizersiniz. Kolay, orta ya da zor; isterseniz iç içe iki labirent: ilk kapağı açan ikinci bir kilitle karşılaşır. İç ölçüyü hediyenize göre girin ya da rulo para, hediye kartı ve yüzük için hazır ölçülerden birini seçin. Kapağın üstüne isim ve kısa bir not kabarık yazılır, Türkçe harfler olduğu gibi basılır. Kapağın yüzü düz, tırtıllı ya da dalgalı; gövde, kapak ve yazı ayrı renklerde. Kapak en altta tık diye oturur ve dönmez; taşırken kendiliğinden açılmaz.",
    ayarlar: ["Hazır kutu: para, hediye kartı, yüzük, iki kat kilit", "Zorluk: kolay, orta, zor", "Tek ya da iç içe iki labirent", "Labirent numarası ve yeni labirent düğmesi", "İç çap 30–80 mm, iç yükseklik 40–110 mm", "Kapakta isim ve kısa not, yazı tipi", "Kapak dokusu: düz, tırtıl, dalga", "Gövde, kapak ve yazı rengi"],
    kategoriler: ["hediye", "koleksiyon-kisiye-ozel", "duzen-kutular"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 93, sureSaat: 3.48 },
    enUcuz: { kutleG: 40.2, sureSaat: 1.54 },
    sinir: { kutleG: [35, 420], sureSaat: [1.3, 15.5] },
    piyasaFiyati: 349,
    teslim: "Sipariş sonrası üretilir, 2–4 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Hediye bir bulmacada", metin: "Kapak gövdedeki gizli labirentte yürüyen pimle açılır; doğru yolu bulan hediyesine ulaşır." },
      { baslik: "Her kutu başka", metin: "Labirent her numarada yeniden çizilir; zorluğu, iç ölçüyü ve iç içe ikinci kilidi siz seçersiniz." },
      { baslik: "Kapağında adı", metin: "İsim ve kısa not kapağın üstünde kabarık, ayrı renkte; kapak en altta tık diye oturur." },
    ],
    gorseller: ["Masada: hediye kutusu, siyah ve mavi", "Para hediyesi: siyah ve mavi", "Hediye kartı: siyah gövde, tırtıllı gri kapak", "Yüzük kutusu: kırmızı ve mor", "İki kat kilit: iç içe iki labirent"],
    animasyon: true,
    ciktilar: [
      { ad: "Gövde STL", sec: "#lk-stl-govde", tur: "stl" },
      { ad: "Kapak STL", sec: "#lk-stl-kapak", tur: "stl", nesne: "Kapak" },
      { ad: "Kapak yazısı STL", sec: "#lk-stl-yazi", tur: "stl", nesne: "Kapak" },
      { ad: "İç kutu STL (iki katta)", sec: "#lk-stl-ic", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Tek dosya STL (tüm parçalar)", sec: "#lk-stl-tum", tur: "cad" },
      { ad: "Kutu bilgisi (CSV)", sec: "#lk-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["labirentli hediye kutusu", "bulmacalı para kutusu", "para hediye kutusu", "hediye kartı kutusu", "yüzük kutusu bulmaca", "kişiye özel hediye kutusu", "isimli hediye kutusu"],
  },
  {
    id: "surekli-takvim",
    ad: "Sürekli Masa Takvimi",
    ozet: "Halkalarını çevirerek yıllarca kullanılan, ortasında firma adınız ya da logonuz olan masa takvimi.",
    aciklama:
      "İç içe döner halkalı, yıllarca kullanılan masa takvimi: gün, ay ve isterseniz haftanın günü ayrı halkalarda döner, tepedeki işaretin altında bir hizada okunur. Halkalar yerinde döner ama çıkmaz; her günde hafif bir tıkla yerine oturur, tırtıklı kenarlarından parmakla kolayca çevrilir. Ortada firma adınız, logonuz, bir isim ya da yalnız yıl; altta isterseniz kısa bir söz. Ay ve gün adları kısa ya da tam, Türkçe ya da İngilizce; rakamlar ikinci renkte kabarık ya da yüzle bir. Eğik duran ayaklı takvim ya da kaideli dik disk, 9–20 cm. Arkaya takılan stand takvimi masada sabit tutar. Firmaların toplu yılbaşı hediyesi için de uygun.",
    ayarlar: ["Hazır takvim ya da biçim: eğik ayaklı, dik disk", "Çap (90–200 mm) ve eğim (60–75°)", "Haftanın günü halkası, kısa ya da tam adlar, Türkçe ya da İngilizce", "Ortada isim/söz, logo ya da yıl; alt kenar yazısı; yazı tipi", "Kabarık ya da yüzle bir rakamlar, tırtık, tık", "Takvim ve yazı rengi, önizlemede tarih"],
    kategoriler: ["ofis-aksesuarlari", "hediye", "koleksiyon-kisiye-ozel", "ev-dekorasyon"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 98, sureSaat: 3.2 },
    enUcuz: { kutleG: 33.3, sureSaat: 1.32 },
    sinir: { kutleG: [28, 175], sureSaat: [1.2, 5.6] },
    piyasaFiyati: 499,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Yıllarca kullanılır", metin: "Halkaları çevirin: gün, ay ve haftanın günü tepedeki işaretin altında okunur; her yıl yeniden alınmaz." },
      { baslik: "Yerinde döner, tıkla oturur", metin: "Halkalar tek parça basılır, çıkmaz; her günde hafif bir tıkla yerine oturur, kendiliğinden kaymaz." },
      { baslik: "Ortada sizin adınız", metin: "Firma adı, logo, isim ya da yıl; ikinci renkte kabarık. Toplu kurumsal hediye için ideal." },
    ],
    gorseller: ["Evde: masada, beyaz", "Masa takvimi: beyaz, mavi rakamlar", "Firma adıyla: dik disk, kaidede söz", "Yılın takvimi: siyah ve altın, tam ay adları", "Küçük: 10 cm, kırmızı"],
    animasyon: true,
    ciktilar: [
      { ad: "Takvim ve halkalar STL", sec: "#tk-stl-govde", tur: "stl", nesne: "Takvim" },
      { ad: "Rakamlar ve yazılar STL (2. renk)", sec: "#tk-stl-yazi", tur: "stl", nesne: "Takvim" },
      { ad: "Stand STL", sec: "#tk-stl-stand", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Tek dosya STL (takvim, iki renk)", sec: "#tk-stl-tum", tur: "cad" },
      { ad: "Takvim bilgisi (CSV)", sec: "#tk-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["sürekli takvim", "masa takvimi", "döner halkalı takvim", "logolu takvim", "kurumsal yılbaşı hediyesi", "kişiye özel takvim", "3d baskı takvim"],
  },
  {
    id: "yildiz-haritasi-lamba",
    ad: "Yıldız Haritası Gece Lambası",
    ozet: "Seçtiğiniz gece, seçtiğiniz yerden görünen gökyüzü; ışık yanınca yıldızlar tavana ve duvarlara düşer.",
    aciklama:
      "Doğduğunuz, evlendiğiniz ya da ilk karşılaştığınız gecenin gökyüzü, bir gece lambasının kubbesinde. Tarihi, saati ve yeri girin; o anda o yerden görünen yıldızlar parlaklıklarına göre irili ufaklı deliklerle kubbeye işlenir, takımyıldız çizgileri kubbenin içine ince oluk olarak çizilir. LED yanınca her yıldız tavanda ve duvarlarda gerçek yerine düşer. Kaidenin üstünde, pusula çizgilerinin arasında isimler ve tarih ayrı renkte kabarık basılır. Kubbe kaideye çevrilerek kilitlenir; USB ile çalışır.",
    ayarlar: ["Tarih, saat ve yer (81 il ve dünya şehirleri ya da enlem/boylam)", "Yıldız yoğunluğu ve takımyıldız çizgileri", "Kaide yazısı: isim ve tarih", "Kubbe çapı (100–200 mm)", "Kubbe, kaide ve yazı rengi"],
    kategoriler: ["aydinlatma-masa-gece", "aydinlatma", "hediye"],
    malzeme: "PLA",
    varsayilan: { kutleG: 236, sureSaat: 6.9 },
    enUcuz: { kutleG: 136.9, sureSaat: 4.02 },
    sinir: { kutleG: [130, 455], sureSaat: [3.7, 13.5] },
    ekMaliyet: 85,
    ekMaliyetAciklamasi: "1 W LED yıldız kart, anahtarlı USB kablo ve direnç",
    piyasaFiyati: 899,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "O gecenin gerçek gökyüzü", metin: "Tarih, saat ve yere göre hesaplanır: kubbedeki her delik o anda ufkun üstünde olan bir yıldız, parlak olan büyük." },
      { baslik: "Tavana yıldız düşer", metin: "LED yanınca ışık deliklerden geçer; lambanın arkası kuzeye bakarken yıldızlar odada gerçek yerlerine düşer." },
      { baslik: "İsim ve tarih kaidede", metin: "Pusula çizgilerinin arasında, ayrı renkte kabarık yazı; Türkçe harfler olduğu gibi." },
    ],
    gorseller: ["Evde: komodinin üstünde, siyah", "Evlendiğimiz gece, İzmir: siyah", "Doğduğu sabah, İstanbul: siyah kubbe, beyaz taban", "İlk buluşma: Ankara, kırmızı", "Çocuk odası, büyük kubbe, mavi"],
    animasyon: true,
    ciktilar: [
      { ad: "Kubbe STL", sec: "#yh-stl-kubbe", tur: "stl" },
      { ad: "Kaide STL", sec: "#yh-stl-kaide", tur: "stl", nesne: "Kaide" },
      { ad: "Kaide yazısı ve pusula STL", sec: "#yh-stl-yazi", tur: "stl", nesne: "Kaide" },
      RENKLI_PAKET,
      { ad: "Lamba bilgisi ve lisanslar (CSV)", sec: "#yh-csv", tur: "belge" },
    ],
    etiketler: ["koleksiyon-kisiye-ozel"],
    anahtarKelimeler: ["yıldız haritası lamba", "kişiye özel gece lambası", "doğum günü yıldız haritası", "evlilik yıl dönümü hediyesi", "projeksiyon gece lambası", "takımyıldız lambası"],
  },
  {
    id: "eklemli-ejderha",
    ad: "İsimli Eklemli Ejderha",
    ozet: "Tek parça basılan, kutudan oynar çıkan eklemli ejderha, yılan ya da kertenkele; sırtında isim.",
    aciklama:
      "Tek parçada basılan, kutudan çıktığı anda her boğumu yana kıvrılan eklemli bir oyuncak. Ejderha, yılan ya da kertenkele seçin; boğum sayısını ve boyunu belirleyin. Ejderhanın kafası yontu gibi işlenir: uzun ağız, kaş kemerleri, geriye kalkan boynuzlar, dişler, burun delikleri ve ayrı renkte, bebeği oyulmuş gözler. Boğumlar önden arkaya yükselir, bindirmeli zırh gibi dizilir. Sırt dikenleri sivri, yaprak ya da yüzgeç; gövde pullu ya da zırhlı; gözler ejder, yuvarlak, badem ya da uykulu. Sırt plakalarına her birinde bir harf olmak üzere isim kabartılır; Türkçe harfler olduğu gibi basılır. Tek renk, gövde ve sırt iki renk ya da isim ve gözler de ayrı renk olmak üzere üç renk. Ejderha ile kertenkelede pençeli bacaklar. Masada süs, çocuklara oyuncak, elde stres oyuncağı.",
    ayarlar: ["Ejderha, yılan ya da kertenkele", "8–24 boğum ve boy", "Sırt dikenleri: yok, sivri, yaprak, yüzgeç", "Gövde dokusu: düz, pul, zırh", "Göz biçimi", "Sırt plakalarında isim (12 harfe dek)", "Tek, iki ya da üç renk"],
    kategoriler: ["koleksiyon-kisiye-ozel", "hediye", "ev-dekorasyon"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 69.01, sureSaat: 6.64 },
    enUcuz: { kutleG: 6.3, sureSaat: 0.34 },
    sinir: { kutleG: [6, 150], sureSaat: [0.3, 11] },
    piyasaFiyati: 569,
    teslim: "Sipariş sonrası üretilir, 2–4 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Kutudan oynar çıkar", metin: "Montaj yok: her boğum tek parça basılan menteşesiyle iki yana kıvrılır, yılan gibi süzülür." },
      { baslik: "Sırtında onun adı", metin: "Her sırt plakasında bir harf; Türkçe harfler olduğu gibi, ayrı renkte kabarık." },
      { baslik: "Sizin yaratığınız", metin: "Tür, boy, diken, pul, göz ve üç renge kadar seçim; her biri ayrı tasarlanır." },
    ],
    gorseller: ["Evde: masada, yeşil", "Zümrüt ejderha: altın plakalar, beyaz isim", "Ateş ejderhası: kırmızı, siyah yüzgeç", "Gece yılanı: mor ve beyaz", "Bahçe kertenkelesi: mavi, sarı sırt"],
    animasyon: true,
    ciktilar: [
      { ad: "Gövde STL", sec: "#ej-stl-govde", tur: "stl", nesne: "Ejderha" },
      { ad: "Sırt plakaları STL", sec: "#ej-stl-plaka", tur: "stl", nesne: "Ejderha" },
      { ad: "İsim harfleri STL", sec: "#ej-stl-yazi", tur: "stl", nesne: "Ejderha" },
      { ad: "Gözler STL", sec: "#ej-stl-goz", tur: "stl", nesne: "Ejderha" },
      RENKLI_PAKET,
      { ad: "Tek parça STL (tek renk)", sec: "#ej-stl-tek", tur: "cad" },
      { ad: "Model bilgisi (CSV)", sec: "#ej-csv", tur: "belge" },
    ],
    etiketler: ["koleksiyon-figur"],
    anahtarKelimeler: ["eklemli ejderha", "isimli ejderha", "flexi ejderha", "oynar eklemli yılan", "kişiye özel oyuncak", "çocuk hediyesi", "çok renkli 3d baskı"],
  },
  {
    // Ölçüm: Anycubic Slicer Next, Kobra S1, 0,2 mm — 40 mm daire 12,8 g / 35 dk;
    // 25 mm oval 5,4 g / 25 dk. Malzemeye göre derinlik/açı sabit (araçta gizli).
    id: "uretici-damgasi",
    ad: "Üretici Damgası (Sabun, Seramik, Mum)",
    ozet: "Markanız ya da logonuzla sabun, kil ve mum için saplı damga.",
    aciklama:
      "El yapımı sabun, seramik ya da mum üretenler için kendi damganız. Ne damgalayacağınızı seçin; kabartmanın derinliği ve kenar açısı o malzemeye göre ayarlanır. Daire, kare, dikdörtgen, oval, altıgen ya da sekizgen yüze marka adınızı, bir simgeyi ya da kendi logonuzu koyun; yazıyı logonun altına ya da çevresine dizin, sürükleyerek yerleştirin. Yazı damgada aynalı kabarır, basınca düz okunur. Yazı ve logo başka renkte basılabilir. Sap ayrı basılır, damganın arkasındaki kanala kayarak oturur.",
    ayarlar: ["Sabun, seramik ya da mum", "Daire, kare, dikdörtgen, oval, altıgen, sekizgen", "Marka adı ve yazı tipi", "Hazır simge ya da logonuz", "Sürükleyerek yerleşim", "Baş, yazı ve sap rengi"],
    kategoriler: ["koleksiyon-kisiye-ozel", "hediye", "ofis-aksesuarlari"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 12.8, sureSaat: 0.6 },
    enUcuz: { kutleG: 5.4, sureSaat: 0.42 },
    sinir: { kutleG: [5, 25], sureSaat: [0.4, 0.9] },
    piyasaFiyati: 299,
    teslim: "Sipariş sonrası üretilir, 1–3 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Malzemenize göre", metin: "Sabun, kil ve mum için ayrı derinlik ve kenar açısı." },
      { baslik: "Basınca düz okunur", metin: "Yazı ve logo aynalı kabarır; izi önizlemede görürsünüz." },
      { baslik: "Geçmeli sap", metin: "Sap arkadaki kanala kayarak oturur; vida, yapıştırıcı yok." },
    ],
    gorseller: ["Atölyede: sabun damgası", "Seramik: kil tablette imza", "Mum ve sabun: sekizgen damga", "Geçmeli sap ve farklı başlar"],
    animasyon: true,
    ciktilar: [
      { ad: "Damga başı STL", sec: "#ud-stl-bas", tur: "stl" },
      { ad: "Sap STL", sec: "#ud-stl-sap", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Tek dosya STL (iki parça)", sec: "#ud-stl-tum", tur: "cad" },
      { ad: "Damga bilgisi (CSV)", sec: "#ud-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["sabun damgası", "sabun mührü", "kişiye özel sabun damgası", "seramik imza damgası", "mum damgası", "logolu damga", "el yapımı sabun logosu"],
  },
  {
    // Ölçüm: Anycubic Slicer Next, Kobra S1, 0,2 mm (üretim projesi) — Ex Libris
    // 46 × 62 16,0 g / 34 dk; iki renkli plakada her katta değişim (30 değişim,
    // 2 sa 11 dk). Kâğıt payı, kabartma, plaka ve menteşe ölçüleri araçta gizli.
    // Fiyat: hazır metal kabartma mühürler 1.000 ₺'nin üstünde; kişiye özel PLA
    // mühür bandın alt ucunda (600–1.200 ₺), 16 g'lık varsayılan kurulumun
    // maliyetinin çok üstünde: tasarım ve tek parça menteşe işçiliği değeri.
    id: "kagit-kabartma-muhru",
    ad: "Kağıt Kabartma Mührü",
    ozet: "Kitap, davetiye ve kurumsal kâğıtlar için kişiye özel, menteşeli kabartma mührü.",
    aciklama:
      "Kâğıdı iki plakanın arasına koyup bastırın: yazınız, simgeniz ya da logonuz kâğıtta kabarık çıkar. Kitaplarınız için Ex Libris, düğün davetiyesi için monogram, şirket evrakı için daire mühür ya da ürün etiketiniz için marka mührü; hazır bir mühürle başlayın, yazıyı ve simgeyi sürükleyerek yerleştirin. Kendi logonuzu da yükleyebilirsiniz. İnce kâğıt, davetiye kartonu ya da kalın karton seçin; kalıbın payı ve kabartma yüksekliği ona göre ayarlanır. Kapağın üstüne de bir yazı gömülür. Mühür menteşesiyle tek parça basılır; vida, yapıştırıcı yok.",
    ayarlar: ["Hazır mühür: Ex Libris, kurumsal, düğün, zanaat, şirket", "İki satır yazı ve yazı tipi", "Hazır simge ya da kendi logonuz", "Yazıyı ve simgeyi sürükleyerek yerleşim", "Kutu ya da daire çerçeve, çevre yazısı", "Ölçü, kâğıt kalınlığı ve giriş yönü", "Kapak yazısı ve plaka rengi"],
    kategoriler: ["koleksiyon-kisiye-ozel", "hediye", "ofis-aksesuarlari"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 16.4, sureSaat: 0.56 },
    // En küçük: 30 × 30 mm, çerçevesiz, tek renk
    enUcuz: { kutleG: 5.5, sureSaat: 0.32 },
    // En büyük: 110 × 110 mm, iki renkli plaka
    sinir: { kutleG: [5, 85], sureSaat: [0.3, 3.4] },
    piyasaFiyati: 649,
    teslim: "Sipariş sonrası üretilir, 1–3 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Kâğıdınıza göre", metin: "İnce kâğıt, davetiye kartonu ya da kalın karton: kalıbın payı ve kabartma yüksekliği seçiminize göre." },
      { baslik: "Kâğıtta düz okunur", metin: "Kalıplar karşılıklı aynalı; kabartmayı önizlemede kâğıdın üstünde görürsünüz. Türkçe harfler olduğu gibi basılır." },
      { baslik: "Tek parça menteşe", metin: "İki plaka menteşesiyle birlikte basılır; vida, yapıştırıcı, montaj yok." },
    ],
    gorseller: ["Kapalı mühür ve kabartılmış Ex Libris kartı", "Açık: alt plakada kabarık, kapakta çukur kalıp", "Ex Libris: kâğıtta kabartma", "Düğün monogramı: davetiye kartında", "Daire şirket mührü", "Beyaz düğün mührü ve davetiye kartı"],
    animasyon: true,
    ciktilar: [
      { ad: "Alt plaka STL", sec: "#km-stl-alt", tur: "stl", nesne: "Mühür" },
      { ad: "Üst plaka STL", sec: "#km-stl-ust", tur: "stl", nesne: "Mühür" },
      RENKLI_PAKET,
      { ad: "Tek parça STL (menteşeli iki plaka)", sec: "#km-stl-tek", tur: "cad" },
      { ad: "Mühür bilgisi (CSV)", sec: "#km-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["kabartma mühür", "kağıt kabartma mührü", "ex libris mühür", "kitap mührü", "davetiye kabartma", "monogram mühür", "şirket kabartma mührü", "logolu kabartma mühür"],
    etiketler: ["koleksiyon-kisiye-ozel"],
  },
  {
    // Fiyat tahmindir (piyasa taraması yapılmadı): üçlü raf 899 ₺; öteki boylar
    // malzeme ve süreyle orantılı, dokuz şişelik kule ~2.280 ₺.
    id: "moduler-sarap-rafi",
    ad: "Modüler Şarap Rafı",
    ozet: "Üst üste kilitlenen oluklu modüller: 2–9 şişe, dilediğiniz renklerde.",
    aciklama:
      "Dalga kesitli modüller üst üste gelir, yarım adım kayar ve kilitlenir; vida ve yapıştırıcı yok. Bordo, Burgonya ya da Şampanya şişesine göre yuva, iki ile dokuz şişe arasında petek ya da kule dizilim seçin. Her modül ayrı renkte olabilir; dış yüz oluklu, düz, dalgalı ya da elmas dokulu basılır. Küçük raflara taşıma kulpu, ön yüze isim ya da kısa bir yazı eklenir. Şişeler görselde örnek içindir, ürüne dâhil değildir.",
    ayarlar: ["Hazır raf", "Şişe tipi: Bordo, Burgonya, Şampanya", "2–9 şişe; petek ya da kule dizilim", "Dış doku ve derinlik", "Taşıma kulpu", "Ön yüze isim ya da kısa yazı", "Modül başına renk"],
    kategoriler: ["mutfak", "ev-dekorasyon", "hediye"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 272.6, sureSaat: 7.88 },
    // En küçük: iki Bordo şişesi, düz doku, 7 cm derin, kulpsuz
    enUcuz: { kutleG: 120.3, sureSaat: 3.49 },
    // En büyük: dokuz Şampanya şişesi, elmas doku, 16 cm derin, isimlikli
    sinir: { kutleG: [115, 1650], sureSaat: [3.3, 47] },
    piyasaFiyati: 899,
    teslim: "Sipariş sonrası üretilir, 2–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Üst üste kilitlenir", metin: "Modülü arkadan indirin, öne itin: sağa, sola ve yukarı oynamaz. Vida ve yapıştırıcı yok." },
      { baslik: "Şişenize göre yuva", metin: "Bordo, Burgonya ve Şampanya şişeleri için ayrı yuva çapı; ağırlık tabanın içinde kalacak derinlik kendiliğinden ayarlanır." },
      { baslik: "Renk ve isim sizden", metin: "Her modül ayrı renkte; ön yüzdeki isim ikinci renkte gömülür, Türkçe harfler olduğu gibi basılır." },
    ],
    gorseller: ["Tezgâhta: altılı petek, mavi ve beyaz", "Üst modül kilide inerken", "Üçlü masa rafı, kulplu", "İsimli hediye: ön yüzde gömme yazı", "Modüller ayrı ayrı", "Dokuz şişelik kule", "Şampanya ikilisi, elmas doku"],
    animasyon: true,
    ciktilar: [
      { ad: "1. modül (taban) STL", sec: "#sr-stl-1", tur: "stl", nesne: "Taban modülü" },
      { ad: "Gömme yazı STL", sec: "#sr-stl-yazi", tur: "stl", nesne: "Taban modülü" },
      { ad: "2. modül STL", sec: "#sr-stl-2", tur: "stl" },
      { ad: "3. modül STL", sec: "#sr-stl-3", tur: "stl" },
      { ad: "4. modül STL", sec: "#sr-stl-4", tur: "stl" },
      { ad: "5. modül STL", sec: "#sr-stl-5", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Raf bilgisi (CSV)", sec: "#sr-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["modüler şarap rafı", "şarap şişesi rafı", "şaraplık", "tezgah üstü şaraplık", "petek şarap rafı", "şampanya rafı", "isimli şarap rafı", "3d baskı şaraplık"],
    etiketler: ["koleksiyon-kisiye-ozel"],
  },
  {
    // Ölçüm: Anycubic Slicer Next, Kobra S1, 0,2 mm — Tek Koni 61 g / 3 sa 36 dk,
    // Üçlü Gün Batımı 123 g / 7 sa 51 dk (renk başına ayrı tabla), desteksiz.
    // Fiyat: kablosu ve duyu içinde tek abajurlu 3B baskı sarkıtlar 700–1.200 ₺;
    // üç abajurlu takım ~1.300 ₺ ile küçük tasarım sarkıtların alt bandında.
    id: "moduler-sarkit-lamba",
    ad: "Modüler Sarkıt Lamba",
    ozet: "Tek duya bir, iki ya da üç delikli abajur: biçimi, yönü ve rengi sizden.",
    aciklama:
      "Tek E27 duya üst üste takılan bir, iki ya da üç abajur. Koni, çan, kâse, tabak, disk ya da silindir seçin; her abajurun yönünü, ölçüsünü, delik desenini ve rengini ayrı ayrı belirleyin. Abajurlar duyun halkasına dizilir, duyun kendi bileziği hepsini sıkar; vida ve yapıştırıcı yok, sonradan yeri değişir ya da yenisi eklenir. Işığı yakıp desenin odada nasıl göründüğünü sipariş vermeden görürsünüz. Yalnız LED ampulle, en çok 9 W kullanılır.",
    ayarlar: ["Hazır lamba", "Bir, iki ya da üç abajur", "Altı biçim: koni, çan, kâse, tabak, disk, silindir", "Yukarı ya da aşağı yön", "Çap ve yükseklik", "Delik deseni ve boyu", "Abajur başına renk, kablo rengi"],
    kategoriler: ["aydinlatma-sarkit", "aydinlatma-masa-gece", "aydinlatma"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 62.3, sureSaat: 3.68 },
    // En küçük: 8 cm çapında tek abajur
    enUcuz: { kutleG: 9.6, sureSaat: 0.41 },
    // En büyük: 21 × 20 cm üç deliksiz silindir
    sinir: { kutleG: [9, 730], sureSaat: [0.4, 40] },
    ekMaliyet: 110,
    ekMaliyetAciklamasi: "Duy, kablo ve ampul",
    piyasaFiyati: 899,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Tek duy, üç abajur", metin: "Abajurlar aynı duya dizilir, duyun bileziği hepsini sıkar. Canınız isteyince sırasını değiştirin ya da birini çıkarın." },
      { baslik: "Işık desenden süzülür", metin: "Baklava, damla ya da yarık: delikler duvara ve tavana vurur. Işık açık önizlemede görürsünüz." },
      { baslik: "Duyu ve ampulü birlikte", metin: "E27 duy, kablo ve LED ampul kutudan çıkar. Yalnız LED ampul, en çok 9 W." },
    ],
    gorseller: ["Üçlü Gün Batımı, yemek masasının üstünde", "Nordik İkili, gündüz ışığında", "Çan + Tabak: delik deseni duvarda", "Tek Koni, yakından", "Yalın Disk", "Üç abajur, duy ve ampul"],
    animasyon: true,
    ciktilar: [
      { ad: "1. abajur STL", sec: "#ms-stl-1", tur: "stl" },
      { ad: "2. abajur STL", sec: "#ms-stl-2", tur: "stl" },
      { ad: "3. abajur STL", sec: "#ms-stl-3", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Lamba bilgisi (CSV)", sec: "#ms-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["modüler sarkıt lamba", "3d baskı sarkıt", "delikli abajur", "renkli abajur", "üç katlı sarkıt lamba", "E27 abajur", "nordik sarkıt"],
  },
  {
    // Ölçüm: Anycubic Slicer Next, Kobra S1, dış saksı 0,28 mm / 4 çevre —
    // Fitilli Ø14,5 × 13: 299 g / 8 sa 05 dk, Ayaklı Ø18 × 16: 588 g / 15 sa 40 dk; desteksiz.
    // Fiyat: mağazanın eski sabit saksıları 399–449 ₺ idi (tek kap, hazne ve ayak yok).
    id: "sulamali-saksi",
    ad: "Kendinden Sulamalı Saksı",
    ozet: "Altındaki gizli su haznesiyle bitkinizi kendi kendine sular; kabartmasını ve ayağını siz seçersiniz.",
    aciklama:
      "İki katlı saksı: içtekinde bitki, dıştakinin altında su haznesi. Su, haznenin içine inen toprak dolu kaptan köke doğru yürür; bitki ihtiyacı kadarını çeker. Yandaki ağızdan su doldurursunuz, ağızdaki su haznedekiyle aynı düzeydedir: içindeki çizgiye kadar doldurun, azalınca ekleyin. Dış yüzeyi düz, fitilli, berberi motifli, elmas ya da dalgalı seçin; çapı ve yüksekliği bitkinize göre ayarlayın, isterseniz üç ayaklı standa oturtun. Kesit görünümünde hazneyi, suyu ve toprağı sipariş vermeden görürsünüz.",
    ayarlar: ["Hazır saksı", "Beş yüzey: düz, fitilli, berberi, elmas, dalga", "Çap ve yükseklik, 9–20 cm", "Ayaksız, alçak ya da yüksek üç ayak", "Dış saksı, iç saksı ve ayak rengi"],
    kategoriler: ["vazo-saksi-saksilar", "vazo-saksi"],
    malzeme: "PETG",
    malzemeSabit: true,
    varsayilan: { kutleG: 298, sureSaat: 8.17 },
    // En küçük: Ø9 × 9 cm düz, ayaksız
    enUcuz: { kutleG: 113.2, sureSaat: 2.22 },
    // En büyük: Ø20 × 20 cm fitilli, yüksek ayak
    sinir: { kutleG: [100, 800], sureSaat: [2, 23] },
    piyasaFiyati: 699,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Suyunu kendi çeker", metin: "Kök, haznedeki suyu toprak dolu kaptan alır. Hazne saksının boyuna göre büyür; kaç mililitre olduğunu ayarlarken görürsünüz." },
      { baslik: "Yandan doldurulur", metin: "Su ağzı aynı zamanda göstergedir: ağızda gördüğünüz su, haznedeki suyun düzeyidir." },
      { baslik: "Kabartması ve ayağı sizden", metin: "Beş yüzey, üç ayrı renk. Yerde duracaksa üç ayaklı standı ekleyin." },
    ],
    gorseller: ["Fitilli, pencere önünde", "Ayaklı büyük boy, salonda", "İskandinav, Fesleğen ve Elmas mutfakta", "Berberi kabartma, yakından", "Kesit: hazne, su ve toprak", "Kutudan çıkanlar"],
    animasyon: true,
    ciktilar: [
      { ad: "Hazneli dış saksı STL", sec: "#sl-stl-dis", tur: "stl" },
      { ad: "İç saksı STL", sec: "#sl-stl-ic", tur: "stl" },
      { ad: "Toprak kabı STL", sec: "#sl-stl-fitil", tur: "stl" },
      { ad: "Ayak tablası STL", sec: "#sl-stl-tabla", tur: "stl" },
      { ad: "Üç ayak STL", sec: "#sl-stl-bacak", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Saksı bilgisi (CSV)", sec: "#sl-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["kendinden sulamalı saksı", "su hazneli saksı", "ayaklı saksı", "berberi saksı", "kabartmalı saksı", "3d baskı saksı", "otomatik sulamalı saksı"],
  },
  {
    id: "mantar-lamba",
    ad: "Mantar Masa Lambası",
    ozet: "Şapkasını, gövdesini ve üç rengini sizin seçtiğiniz masa ve gece lambası.",
    aciklama:
      "Işığı şapkasından süzen masa lambası. Şapka sivri, kubbe, yassı ya da çan olur; yüzeyi düz, plise, dalgalı ya da kabartma benekli, eteği düz ya da fistolu. Gövde biçimini, çapı, boyu ve üç parçanın rengini ayrı ayrı seçin; ışığı yakıp sonucu sipariş vermeden görün. Kablo gövdenin içinden geçip kaidenin arkasından çıkar. Gövde kaideye çevrilip kilitlenir, şapka üstüne oturur; yapıştırıcı yok, ampul şapka kaldırılınca değişir. Ara anahtarlı kablo, E14 duy ve LED mum ampul birlikte gelir. Yalnız LED ampul, en çok 6 W kullanılır.",
    ayarlar: ["Hazır lamba", "Şapka: sivri, kubbe, yassı, çan", "Yüzey: düz, plise, dalga, benek", "Dilim sayısı, fistolu etek", "Şapka çapı ve lamba boyu", "Gövde: konik, boğumlu, bombeli", "Şapka, gövde ve kaide rengi"],
    kategoriler: ["aydinlatma-masa-gece", "aydinlatma"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 286.1, sureSaat: 9.26 },
    // En küçük: Ø13 cm düz sivri şapka, 18 cm boy
    enUcuz: { kutleG: 121.8, sureSaat: 3.52 },
    // En büyük: Ø23,5 cm dalgalı fistolu kubbe, 34 cm boy (413 g, 13 sa) ve atölye payı
    sinir: { kutleG: [115, 480], sureSaat: [3.3, 16] },
    ekMaliyet: 130,
    ekMaliyetAciklamasi: "Duy, ara anahtarlı kablo ve ampul",
    piyasaFiyati: 929,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Şapka ışığı yumuşatır", metin: "Açık tonlu şapka ışığı süzer, altından masaya sıcak bir halka vurur. Işık açık önizlemede görürsünüz." },
      { baslik: "Devrilmeyen kaide", metin: "Kaide, seçtiğiniz çapa ve boya göre genişler; kenarı yüksek tabağı yüzük ve anahtar da tutar." },
      { baslik: "Tak, çalıştır", metin: "Ara anahtarlı kablo, duy ve LED ampul kutudan çıkar. Yalnız LED ampul, en çok 6 W." },
    ],
    gorseller: ["Pliseli Sivri, gece başucunda", "Yuvarlak Kubbe, gündüz konsolda", "Dört hazır lamba yan yana", "Plise dokusu, yakından", "Benekli Orman: benekler ışıkta belirir", "Fistolu Etek, çalışma masasında", "Şapka, gövde, kaide, duy, ampul ve anahtarlı kablo"],
    animasyon: true,
    ciktilar: [
      { ad: "Şapka STL", sec: "#mn-stl-sapka", tur: "stl" },
      { ad: "Gövde STL", sec: "#mn-stl-govde", tur: "stl" },
      { ad: "Kaide STL", sec: "#mn-stl-kaide", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Lamba bilgisi (CSV)", sec: "#mn-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["mantar lamba", "mantar masa lambası", "gece lambası", "başucu lambası", "plise abajur", "3d baskı lamba", "E14 masa lambası"],
  },
  {
    // Ölçüm: Anycubic Slicer Next, Kobra S1, 0,2 mm — İnce Alev 136 g / 4 sa 22 dk,
    // Nervürlü Damla 211 g / 8 sa 23 dk; desteksiz. Dilim ve boy aralığının tamamında
    // (108 kurulum) ampulle duvar arası en az 15 mm, devrilme açısı en az 30°.
    // Fiyat: TR 3D baskı masa lambası 700–1.000 ₺ (Aralık 2026).
    id: "alev-lamba",
    ad: "Alev Masa Lambası",
    ozet: "Alev, damla ya da sarmal: biçiminin içinden ışık veren heykelsi lamba.",
    aciklama:
      "Yandığında biçimi ortaya çıkan masa lambası. Alev, kıvrılıp sivrilen dilimlerden kurulur ve ışık aradaki yarıktan süzülür. Damlanın nervürleri arasında duvar incelir, ışık çizgi çizgi görünür. Sarmalın şeritleri salınıp birleşir, aralarında açıklıklar bırakır. Dilim sayısını, burguyu, boyu, genişliği ve iki rengi seçin; ışığı yakıp sonucu sipariş vermeden görün. Gövde kaideye çevrilip kilitlenir, yapıştırıcı yok; ampul gövde kaldırılınca değişir. Ara anahtarlı kablo, E14 duy ve LED mum ampul birlikte gelir. Yalnız LED ampul, en çok 6 W kullanılır.",
    ayarlar: ["Hazır lamba", "Biçim: alev, damla, sarmal", "Dilim sayısı", "Burgu", "Boy, 20–25 cm", "Genişlik, 10–14 cm", "Gövde ve kaide rengi"],
    kategoriler: ["aydinlatma-masa-gece", "aydinlatma"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 136.8, sureSaat: 4.38 },
    // En küçük: dört dilimli burgusuz alev, 10 cm genişlik
    enUcuz: { kutleG: 122.7, sureSaat: 3.9 },
    // En büyük: 25 cm boyunda, 14 cm genişlikte sık nervürlü damla (255 g, 11 sa) ve atölye payı
    sinir: { kutleG: [115, 290], sureSaat: [3.7, 12.8] },
    ekMaliyet: 130,
    ekMaliyetAciklamasi: "Duy, ara anahtarlı kablo ve ampul",
    piyasaFiyati: 849,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Işık biçimin içinden gelir", metin: "Yarıklardan parlak, ince duvardan yumuşak ışık süzülür. Işık açık önizlemede görürsünüz." },
      { baslik: "Sönükken de heykel", metin: "Gündüz masada küçük bir heykel gibi durur. Kaide rengini gövdeyle aynı ya da zıt seçin." },
      { baslik: "Tak, çalıştır", metin: "Ara anahtarlı kablo, duy ve LED ampul kutudan çıkar. Yalnız LED ampul, en çok 6 W." },
    ],
    gorseller: ["İnce Alev, akşam konsolda", "Nervürlü Damla, gündüz", "Dört hazır lamba yan yana", "İki Yapraklı Kor: ışık yarıktan süzülür", "Beyaz gövde, kırmızı kaide: çalışma masasında", "Gövde, duy ayağı, kaide, ampul ve anahtarlı kablo"],
    animasyon: true,
    ciktilar: [
      { ad: "Gövde STL", sec: "#av-stl-govde", tur: "stl" },
      { ad: "Duy ayağı STL", sec: "#av-stl-ayak", tur: "stl" },
      { ad: "Kaide STL", sec: "#av-stl-kaide", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Lamba bilgisi (CSV)", sec: "#av-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["alev lamba", "heykelsi masa lambası", "dekoratif masa lambası", "gece lambası", "başucu lambası", "3d baskı lamba", "E14 masa lambası"],
  },
  {
    // Ölçüm: Anycubic Slicer Next, Kobra S1, 0,2 mm — Siyah Sarmal 225 g / 7 sa 56 dk,
    // Beyaz Lotus 293 g / 10 sa 7 dk; desteksiz. Çap ve boy aralığının tamamında (72 kurulum)
    // ampulle küre arası en az 15 mm, devrilme açısı en az 16°.
    // Fiyat: TR ay lamba 290–1.350 ₺, 3D baskı masa lambası 700–1.000 ₺ (Aralık 2026).
    id: "ay-kureli-lamba",
    ad: "Ay Küreli Lamba",
    ozet: "Kraterleri ışıkta beliren ay, heykelsi bir ayağın üstünde.",
    aciklama:
      "Gündüz pürüzlü bir küre, yakınca dolunay: kürenin duvarı koyu düzlüklerde kalın, kraterlerin çevresinde incedir, bu yüzden desen ışıkta belirir. Ay, üç ayaktan birinin üstünde durur: iki ya da üç bantlı sarmal, ortası boş halka, küreyi kavrayan yapraklar. Ayın çapını, lambanın boyunu, ayın tonunu ve ayağın rengini seçin; isterseniz kaideye isim ya da tarih yazdırın. Kablo ayağın içinden geçer, kaidenin arkasından çıkar. Ay yuvasına oturur, ampul küre kaldırılınca değişir. Ara anahtarlı kablo, E14 duy ve LED mum ampul birlikte gelir. Yalnız LED ampul, en çok 6 W kullanılır.",
    ayarlar: ["Hazır lamba", "Ayak: sarmal, halka, yapraklar", "Bant ya da yaprak sayısı", "Ay çapı, 11–18 cm", "Lamba boyu, 24–33 cm", "Ay tonu ve ayak rengi", "Kaidede isim ya da tarih"],
    kategoriler: ["aydinlatma-masa-gece", "aydinlatma"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 222.3, sureSaat: 7.76 },
    // En küçük: Ø11 cm ay, 24 cm boy, iki bantlı sarmal
    enUcuz: { kutleG: 187.9, sureSaat: 6.52 },
    // En büyük: Ø18 cm ay, 33 cm boy, beş yaprak (426 g, 14 sa 50 dk) ve atölye payı
    sinir: { kutleG: [180, 470], sureSaat: [6.2, 16.5] },
    ekMaliyet: 130,
    ekMaliyetAciklamasi: "Duy, ara anahtarlı kablo ve ampul",
    piyasaFiyati: 1119,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Desen ışıkta belirir", metin: "Koyu düzlükler ve kraterler boya değil, duvarın kalınlığıdır. Işık açık önizlemede görürsünüz." },
      { baslik: "Kablo ayağın içinde", metin: "Kablo kolun içinden geçip kaidenin arkasından çıkar; önden görünmez." },
      { baslik: "Kaidesine yazdırın", metin: "İsim ya da tarih kaidenin ön yüzüne oyulur. Boş bırakırsanız kaide düz kalır." },
    ],
    gorseller: ["Siyah Sarmal, gece başucunda", "Dolunay Yaprak, gündüz konsolda", "Dört hazır lamba yan yana", "Beyaz Lotus: kraterler ve küreyi kavrayan yapraklar", "Gece Halkası, çalışma masasında", "Ay, ayak, duy borusu, ampul ve anahtarlı kablo"],
    animasyon: true,
    ciktilar: [
      { ad: "Ay STL", sec: "#ak-stl-ay", tur: "stl" },
      { ad: "Ayak STL", sec: "#ak-stl-ayak", tur: "stl" },
      { ad: "Duy borusu STL", sec: "#ak-stl-duy", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Lamba bilgisi (CSV)", sec: "#ak-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["ay lamba", "ay küre lamba", "ay gece lambası", "isimli lamba", "dolunay lamba", "3d baskı ay lamba", "E14 masa lambası"],
  },
  {
    // Ölçüm: Anycubic Slicer Next, Kobra S1, 0,2 mm, 2 çevre, %10 dolgu — Çalışma
    // Masası 300 g / 8 sa 30 dk, Yalnız Kulaklık 115 g / 2 sa 40 dk; desteksiz.
    // Fiyat: mağazanın eski kulaklık standlı masa düzenleyicisi 649 ₺, oyun kolu
    // standı 299 ₺, tablet standı 249 ₺ idi; istasyon üçünü tek tabanda toplar.
    id: "masa-istasyonu",
    ad: "Modüler Masa İstasyonu",
    ozet: "Kulaklık, oyun kolu, telefon, kalem: modülleri tek tabana siz dizin.",
    aciklama:
      "Masada duran tek taban, üstünde bir ile dört yuva. Her yuvaya kulaklık direği, bir ya da iki oyun kolu tutucu, telefon veya tablet yuvası, kalemlik ya da tepsi seçin; modüller kızakla arkadan sürülür, yerine oturur, alet ve yapıştırıcı istemez. Şarj kablosu telefonun altındaki kanaldan arkaya geçer. Taban, modül ve vurgu renklerini ayrı seçin, isterseniz ön yüze kabartma isim yazdırın. Geniş dizilimlerde taban iki ya da daha çok parça basılır, alttan geçmeyle birleşir. Kulaklık, telefon ve diğer eşyalar ürüne dâhil değildir.",
    ayarlar: ["Hazır istasyon", "1–4 yuva", "Yuva başına modül: kulaklık, oyun kolu, iki oyun kolu, telefon, tablet, kalemlik, tepsi", "Taban, modül ve vurgu rengi", "Ön yüzde isim ve yazı tipi"],
    kategoriler: ["masa-ofis-duzenleyiciler", "ofis-aksesuarlari", "masa-ofis-standlar"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 301.4, sureSaat: 8.46 },
    // En küçük: tek yuva, oyun kolu tutucu
    enUcuz: { kutleG: 81.4, sureSaat: 1.82 },
    // En büyük: dört tablet yuvası ya da dört ikili oyun kolu, isimli
    sinir: { kutleG: [80, 590], sureSaat: [1.8, 17.5] },
    piyasaFiyati: 699,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Dizilimi siz kurarsınız", metin: "Yedi modülden istediğinizi istediğiniz yuvaya koyun. Modelde modüle dokunun, yerine başkasını seçin." },
      { baslik: "Kızakla geçer, tık diye oturur", metin: "Modüller tabana arkadan sürülür; vida, yapıştırıcı, alet yok. İleride yerlerini değiştirebilirsiniz." },
      { baslik: "Kulaklık takılıyken devrilmez", metin: "Taban derinliği 350 gramlık kulaklık ve dolu oyun kolu tutucu hesabıyla belirlendi." },
    ],
    gorseller: ["Çalışma Masası, sabah ışığında", "Oyuncu: kulaklık ve iki oyun kolu", "Modüller ve renkler, boş hâliyle", "Ön yüzde kabartma isim", "Giriş Tepsisi, kapı yanında", "Tablet + Kalem, mutfakta", "Kızakla geçen parçalar"],
    animasyon: true,
    ciktilar: [
      ...[1, 2, 3, 4].map((n): TasarimCiktisi => ({ ad: `Taban, ${n}. parça STL`, sec: `#mi-stl-t${n}`, tur: "stl" })),
      ...[1, 2, 3, 4].flatMap((n): TasarimCiktisi[] => [
        { ad: `${n}. modül STL`, sec: `#mi-stl-m${n}`, tur: "stl" },
        { ad: `${n}. modülün vurgu parçası STL`, sec: `#mi-stl-v${n}`, tur: "stl" },
      ]),
      { ad: "İsimlik levhası STL", sec: "#mi-stl-isimlik", tur: "stl", nesne: "İsimlik" },
      { ad: "İsimlik harfleri STL", sec: "#mi-stl-harf", tur: "stl", nesne: "İsimlik" },
      RENKLI_PAKET,
      { ad: "İstasyon bilgisi (CSV)", sec: "#mi-csv", tur: "belge" },
    ],
    etiketler: ["koleksiyon-oyun-odasi"],
    anahtarKelimeler: ["masa düzenleyici", "kulaklık standı", "oyun kolu standı", "telefon standı", "tablet standı", "modüler masa düzenleyici", "isimli kulaklık standı", "kalemlik"],
  },
  {
    // Ölçüm: Anycubic Slicer Next, Kobra S1, 0,2 mm, 3 çevre — Elmas 161 g / 7 sa 05 dk,
    // Teras 195 g / 5 sa 10 dk, Lamel 360 g / 13 sa 15 dk; tek parça, desteksiz.
    // Fiyat: mağazanın eski sabit sarkıt abajurları 899–1.149 ₺ idi.
    id: "desenli-sarkit-abajur",
    ad: "Desenli Sarkıt Abajur",
    ozet: "Sekiz desen, dört form: masanızın üstüne kendi sarkıtınızı kurun.",
    aciklama:
      "Tek parça sarkıt abajur; deseni, formu, ölçüsü ve rengi sizden. Elmas kafes, yumuşak teras, dönen burgu, dik lamel, şevron, pileli yelpaze, hasır örgü ya da pul: her desenin sıklığını, derinliğini ve burgusunu ayarlayın, ışığı açıp odada nasıl göründüğüne sipariş vermeden bakın. Kafes desen duvara gölge düşürür, dolu desenler açık renklerde ışığı yumuşatarak geçirir. Duy, kablo ve LED ampul kutudan çıkar. Yalnız LED ampulle, en çok 9 W kullanılır.",
    ayarlar: ["Hazır abajur", "Dört form: koni, kubbe, çan, fener", "Çap ve yükseklik", "Sekiz desen", "Desen sıklığı ve derinliği", "Burgu", "Abajur ve kablo rengi"],
    kategoriler: ["aydinlatma-sarkit", "aydinlatma-masa-gece", "aydinlatma"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 164.1, sureSaat: 7.38 },
    // En küçük: Ø16 × 12 cm burgu
    enUcuz: { kutleG: 80.4, sureSaat: 2.15 },
    // En büyük: Ø23,6 × 23,5 cm, sık ve derin lamel
    sinir: { kutleG: [75, 1150], sureSaat: [2, 43] },
    ekMaliyet: 110,
    ekMaliyetAciklamasi: "Duy, kablo ve ampul",
    piyasaFiyati: 999,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Sekiz desen, tek abajur", metin: "Elmas, teras, burgu, lamel, şevron, yelpaze, hasır, pul. Sıklığını ve derinliğini siz ayarlarsınız." },
      { baslik: "Işığı önce görün", metin: "Işık açık önizlemede desenin odada nasıl belirdiğini, kafesin duvara düşen gölgesini görürsünüz." },
      { baslik: "Duyu ve ampulü birlikte", metin: "E27 duy, kablo ve LED ampul kutudan çıkar. Yalnız LED ampul, en çok 9 W." },
    ],
    gorseller: ["Elmas, yemek masasının üstünde", "Yelpaze, gündüz ışığında", "Lamel, Teras ve Burgu bir arada", "Elmas: kafesin gölgesi duvarda", "Kozalak, yakından", "Şevron, okuma köşesinde", "On hazır abajur"],
    animasyon: true,
    ciktilar: [
      { ad: "Abajur STL", sec: "#da-stl", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Abajur bilgisi (CSV)", sec: "#da-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["sarkıt abajur", "avize", "3d baskı abajur", "elmas desenli abajur", "lamel sarkıt", "yemek masası lambası", "E27 abajur", "nordik sarkıt"],
  },
  {
    // Ölçüm: Anycubic Slicer Next, Kobra S1, 0,2 mm, 2 çevre, %8 dolgu — Sonsuz Halka
    // 88 g / 4 sa 10 dk, Çifte Burgu 76 g / 3 sa 15 dk, Uzun Konsol 185 g / 7 sa 20 dk;
    // desteksiz. Heykelin en dik sarkması 47°, araç her biçimde ağdan ölçer.
    id: "soyut-heykel",
    ad: "Soyut Masa Heykeli",
    ozet: "Sonsuzluk, alev, burgu ya da kıvrım: konsolunuza kendi heykeliniz.",
    aciklama:
      "Kaide üstünde duran soyut heykel. Dört biçimden birini seçin: burulan sonsuzluk halkası, kıvrılan alev, birbirine sarılan burgu ya da tek şeritle yükselen kıvrım. Kol sayısını, burulmayı, yüzeyi ve boyu ayarlayın; heykelin ve kaidenin rengini ayrı seçin. Gövde 15 cm'den 34 cm'e kadar uzar; 23 cm'den uzun gövde iki parça basılıp pimle birleşir. Kaidenin önüne iki satır kabartma yazı ekleyip ödül, teşekkür ya da yıl dönümü hediyesi yapabilirsiniz. Heykel kaideye oturur, çevrilince kilitlenir; yapıştırıcı istemez.",
    ayarlar: ["Hazır heykel", "Biçim: sonsuzluk, alev, burgu, kıvrım", "Halka, dil ya da kol sayısı", "Burulma", "Yüzey: düz, çizgili, fasetli", "Gövde boyu, 15–34 cm", "Kaide: blok, basamaklı, yuvarlak, altıgen", "Kaidede iki satır yazı ve yazı tipi", "Heykel, kaide ve yazı rengi"],
    kategoriler: ["dekorasyon-biblo-heykel", "ev-dekorasyon", "ofis-aksesuarlari", "hediye"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 88.7, sureSaat: 4.09 },
    // En küçük: 15 cm fasetli kıvrım, yuvarlak kaide
    enUcuz: { kutleG: 31.1, sureSaat: 1.8 },
    // En büyük: 34 cm çizgili halka, basamaklı kaide, iki satır yazı
    sinir: { kutleG: [30, 310], sureSaat: [1.7, 11] },
    piyasaFiyati: 599,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Dört biçim, sizin yorumunuz", metin: "Kolları çoğaltın, burulmayı artırın, yüzeyi çizgili ya da fasetli yapın; heykel siz ayarladıkça değişir." },
      { baslik: "Kaidede sizin yazınız", metin: "İki satır kabartma yazı: ödül, teşekkür, isim ya da tarih. Yazı ayrı renkte basılır." },
      { baslik: "Çevirince kilitlenir", metin: "Heykel kaideye oturur, çevrilince tık diye kilitlenir. Kaide, boya göre genişler; kolay devrilmez." },
    ],
    gorseller: ["Sonsuz Halka, konsolda", "Üç Dilli Alev, kitaplıkta", "Teşekkür Ödülü: kaidede kabartma yazı", "Yıl Dönümü, iki isim ve tarihle", "Dört biçim yan yana", "Uzun Konsol: 32 cm gövde", "Heykel, kaide ve yazı plaketi"],
    animasyon: true,
    ciktilar: [
      { ad: "Heykel STL", sec: "#sh-stl-govde", tur: "stl" },
      { ad: "Heykelin üst yarısı STL", sec: "#sh-stl-ust", tur: "stl" },
      { ad: "Kaide STL", sec: "#sh-stl-kaide", tur: "stl" },
      { ad: "Plaket STL", sec: "#sh-stl-plaket", tur: "stl", nesne: "Plaket" },
      { ad: "Plaket harfleri STL", sec: "#sh-stl-harf", tur: "stl", nesne: "Plaket" },
      RENKLI_PAKET,
      { ad: "Heykel bilgisi (CSV)", sec: "#sh-csv", tur: "belge" },
    ],
    etiketler: ["koleksiyon-figur"],
    anahtarKelimeler: ["soyut heykel", "masa heykeli", "konsol heykeli", "sonsuzluk heykeli", "dekoratif heykel", "teşekkür ödülü", "yıl dönümü hediyesi", "öğretmen ödülü", "ofis dekorasyonu"],
  },
  {
    // Ölçüm: Anycubic Slicer Next, Kobra S1, 0,2 mm, 3 çevre, %10 yıldırım dolgu, desteksiz —
    // dört kurulumda dilimlenen parçalara oturtuldu (bkz. kafatasi-standi/src/main.js)
    id: "kafatasi-standi",
    ad: "Kuru Kafa Oyuncu Standı",
    ozet: "Kulaklığınız başında, oyun kolunuz önünde: masanızın bekçisi kuru kafa.",
    aciklama:
      "Kulaklığı tepesinde, oyun kolunu önündeki yuvada taşıyan kuru kafa stand. Yüzeyi yalın kemik, keskin fasetli ya da çiçek oymalı olur; çeneyi açık ya da kapalı seçin. Kafa gerçek kulaklık ölçüsüne göre yapıldı: bant tepeye oturur, yastıklar yanlara yaslanır. Oyun kolu yuvası isteğe bağlıdır, kaidenin önündeki raya geçer. Kaideye isminizi ya da oyuncu adınızı ekleyin; kafa, kaide, yuva ve yazı ayrı renkte basılır. Kulaklık ve oyun kolu ürüne dahil değildir.",
    ayarlar: ["Hazır stand", "Yüzey: yalın, fasetli, çiçek oymalı", "Çene: kapalı ya da açık", "Stand boyu, 20–23 cm", "Oyun kolu yuvası", "Kaide: oval, köşeli", "İsim plakası ve yazı tipi", "Kafa, kaide, yuva ve yazı rengi"],
    kategoriler: ["masa-ofis-standlar", "dekorasyon-biblo-heykel", "ofis-aksesuarlari", "hediye"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 258.9, sureSaat: 6.73 },
    // En küçük: 20 cm yalın, çene kapalı, oval kaide, yuvasız ve yazısız
    enUcuz: { kutleG: 185.3, sureSaat: 4.94 },
    // En büyük: 23 cm çiçek oymalı, köşeli kaide, kol yuvası ve yazı
    sinir: { kutleG: [180, 340], sureSaat: [4.8, 11.2] },
    piyasaFiyati: 899,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Kulaklık tam oturur", metin: "Kafanın eni ve tepesi baş üstü kulaklık ölçüsüne göre çizildi; bant gerilmeden durur." },
      { baslik: "Üç yüzey, iki çene", metin: "Yalın kemik, düşük poligonlu faset ya da yaprak ve sarmal oymalar; dişleri kapalı ya da açık." },
      { baslik: "Yüklüyken de sağlam", metin: "Geniş ve ağır kaide, kulaklık ve oyun kolu takılıyken bile standı dik tutar." },
    ],
    gorseller: ["Kemik Klasik, çalışma masasında", "Kızıl Faset: açık çene, köşeli kaide", "Çiçek Oymalı, yakından", "Altın Tören: kaidede isim plakası", "Gece Nöbeti, oyun masasında", "Kafa, kaide, kol yuvası ve plaka"],
    animasyon: true,
    ciktilar: [
      { ad: "Kafa STL", sec: "#kk-stl-kafa", tur: "stl" },
      { ad: "Kaide STL", sec: "#kk-stl-kaide", tur: "stl" },
      { ad: "Kol yuvası STL", sec: "#kk-stl-yuva", tur: "stl" },
      { ad: "İsim plakası STL", sec: "#kk-stl-plaket", tur: "stl", nesne: "Plaka" },
      { ad: "Plaka harfleri STL", sec: "#kk-stl-harf", tur: "stl", nesne: "Plaka" },
      RENKLI_PAKET,
      { ad: "Stand bilgisi (CSV)", sec: "#kk-csv", tur: "belge" },
    ],
    etiketler: ["koleksiyon-figur", "koleksiyon-oyun-odasi"],
    anahtarKelimeler: ["kuru kafa", "kafatası kulaklık standı", "kulaklık standı", "oyun kolu standı", "oyuncu hediyesi", "gamer hediye", "oyun odası dekorasyonu", "kafatası heykeli", "masa düzeni"],
  },
  {
    // Ölçüm: Anycubic Slicer Next, Kobra S1, 0,2 mm, 3 çevre, %10 yıldırım dolgu, desteksiz —
    // dört kurulumda dilimlenen parçalara oturtuldu (bkz. desenli-kedi/src/main.js)
    id: "desenli-kedi",
    ad: "Desenli Kedi Heykeli",
    ozet: "Gövdesi yaprak, sarmal ya da petek kafesle açılmış, oturan bir kedi.",
    aciklama:
      "Gövdesi delikli bir desenle örülmüş, oturan kedi heykeli. Yaprak, sarmal, petek ya da organik deseni seçin, sıklığını ayarlayın. Kulakların duruşu, gözler ve kuyruk da size kalmış: öne sarılı, yana uzanan ya da havada. LED mum yerini açarsanız mum alttan girer, desen akşamları duvara vurur. Kaideye kedinizin adını yazın; gövde, baş, çanlı tasma ve kaide ayrı renkte basılır. LED mum ürüne dahil değildir; gerçek mum kullanmayın.",
    ayarlar: ["Hazır kedi", "Desen: yaprak, sarmal, petek, organik", "Desen sıklığı", "Kulaklar: dik, yana açık, kısa", "Gözler: açık, uykulu", "Kuyruk: öne sarılı, yana, havada", "Kedi boyu, 15–23 cm", "LED mum yeri", "İsim plakası ve yazı tipi", "Gövde, baş, tasma, kaide ve yazı rengi"],
    kategoriler: ["dekorasyon-biblo-heykel", "ev-dekorasyon", "aydinlatma-masa-gece", "hediye"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 156.2, sureSaat: 7.61 },
    // En küçük: 15 cm, seyrek sarmal, kısa kulak, havada kuyruk, LED yeri, yazısız
    enUcuz: { kutleG: 84.9, sureSaat: 4.13 },
    // En büyük: 23 cm, sık yaprak, öne sarılı kuyruk, isim plakası
    sinir: { kutleG: [82, 295], sureSaat: [4, 13.4] },
    piyasaFiyati: 699,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Desen gövdeyle büyür", metin: "Pencereler boyunda küçük, karında iri; kedinin biçimini izler, patilere yaklaşınca kapanır." },
      { baslik: "İçinden ışık sızar", metin: "Standart LED mum alttan yerine oturur; desenin gölgesi duvara düşer." },
      { baslik: "Sizin kediniz", metin: "Kulak, göz, kuyruk ve renkleri ona benzetin, adını kaideye yazın." },
    ],
    gorseller: ["Sarman, yaprak desenli", "Gece Feneri: içinde LED mum", "Uykucu Pamuk, adı kaidede", "Altın Sarmal, yakından", "Siyam, Orman Uykusu ve Duman", "Gövde, baş, tasma, kaide ve plaka"],
    animasyon: true,
    ciktilar: [
      { ad: "Gövde STL", sec: "#dk-stl-govde", tur: "stl" },
      { ad: "Baş STL", sec: "#dk-stl-bas", tur: "stl" },
      { ad: "Tasma STL", sec: "#dk-stl-tasma", tur: "stl" },
      { ad: "Kaide STL", sec: "#dk-stl-kaide", tur: "stl" },
      { ad: "İsim plakası STL", sec: "#dk-stl-plaket", tur: "stl", nesne: "Plaka" },
      { ad: "Plaka harfleri STL", sec: "#dk-stl-harf", tur: "stl", nesne: "Plaka" },
      RENKLI_PAKET,
      { ad: "Heykel bilgisi (CSV)", sec: "#dk-csv", tur: "belge" },
    ],
    etiketler: ["koleksiyon-figur"],
    anahtarKelimeler: ["kedi heykeli", "kedi biblosu", "desenli kedi", "kedi figürü", "kedi lambası", "led mumluk", "kedi sevenlere hediye", "isimli kedi heykeli", "voronoi kedi", "dekoratif biblo"],
  },
  {
    // Ölçüm: Anycubic Slicer Next, Kobra S1, 0,2 mm, 2 çevre, %10 dolgu, desteksiz —
    // Bilge Kulesi 155 g / 6 sa 35 dk (sekiz tabla). Dokuz kuleyle oturtulan formülün
    // sapması gramda en çok %2, sürede %6 (yalnız Kedili Kule %14 fazla gösterir).
    // Maliyet ~320 TL (elde birleştirme dahil); 749 TL onun 2,3 katı.
    id: "kule-kalemlik",
    ad: "Taş Kule Kalemlik",
    ozet: "Taş örgülü masal kulesi: çevresine kitap, iksir, fener ya da kedi yerleştirin.",
    aciklama:
      "Masanızda duran küçük bir taş kule; içi kalemlik. Kuleyi yuvarlak, sekizgen ya da burçlu yapın; kesme taş, moloz ya da tuğla örgüsünü ve tepesini seçin. Çevresindeki beş yere kitap yığını, iksir şişeleri, sokak feneri, fıçı, merdiven, sarmaşık, mantar ya da kedi yerleştirin, istemediğiniz yeri boş bırakın. Kapının üstündeki tabelaya isminizi ya da kısa bir yazı ekleyin. Kalem gözü iki ya da üç bölmeye ayrılabilir. Taş, zemin, ahşap ve eşyaların rengi ayrı ayrı seçilir; boya gerekmez. Eşyalar yuvalarına yapıştırılmış, kullanıma hazır gelir.",
    ayarlar: ["Hazır kule", "Kule biçimi: yuvarlak, sekizgen, burçlu", "Taş örgüsü: kesme taş, moloz, tuğla", "Tepe: mazgallı, düz, yıkık", "Kule çapı 7–11 cm, boyu 9–15 cm", "Beş yere eşya seçimi", "Kalem gözünü bölme", "Kapı tabelasına yazı", "Taş, zemin, ahşap ve eşya renkleri"],
    kategoriler: ["ofis-aksesuarlari", "dekorasyon-biblo-heykel", "ev-dekorasyon", "hediye"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 155.2, sureSaat: 6.61 },
    // En küçük: 74 × 95 mm yuvarlak, yıkık tepe, eşyasız
    enUcuz: { kutleG: 81.7, sureSaat: 2.98 },
    // En büyük: 112 × 150 mm burçlu, üç bölmeli, beş eşyalı
    sinir: { kutleG: [80, 340], sureSaat: [2.9, 14] },
    ekMaliyet: 25,
    ekMaliyetAciklamasi: "Yapıştırıcı ve elde birleştirme",
    piyasaFiyati: 749,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Taş taş örülmüş", metin: "Her taşın kenarı ayrı kırık, derzleri derin. Kemerli pencereler, demir halkalı ahşap kapı ve mazgallar gerçek kabartma." },
      { baslik: "Çevresini siz kurun", metin: "Beş yerin her birine sekiz eşyadan birini koyun ya da boş bırakın; aynı kuleden iki tane olmaz." },
      { baslik: "Gerçekten kalemlik", metin: "Standart kurşun kalem, tükenmez ve boya kalemi rahatça sığar. Geniş zemini kuleyi dengede tutar." },
    ],
    gorseller: ["Bilge Kulesi, çalışma masasında", "Yıkık Orman Kulesi, boya kalemleriyle", "Kapı, tabela ve kitap yığını yakından", "Simya Atölyesi, Kedili Kule, Yalın Taş ve Yıkık Orman", "Burçlu Kale, siyah taşla", "Bilge Kulesi'nin parçaları"],
    animasyon: true,
    ciktilar: [
      { ad: "Kule STL", sec: "#kk-stl-tas", tur: "stl" },
      { ad: "Zemin STL", sec: "#kk-stl-zemin", tur: "stl" },
      { ad: "Ahşap parçalar STL", sec: "#kk-stl-ahsap", tur: "stl" },
      { ad: "Tabela STL", sec: "#kk-stl-tabela", tur: "stl", nesne: "Tabela" },
      { ad: "1. renk eşyalar STL", sec: "#kk-stl-vurgu", tur: "stl" },
      { ad: "2. renk eşyalar STL", sec: "#kk-stl-vurgu2", tur: "stl" },
      { ad: "Krem parçalar STL", sec: "#kk-stl-krem", tur: "stl" },
      { ad: "Sarmaşık STL", sec: "#kk-stl-yesil", tur: "stl" },
      { ad: "Tabela harfleri STL", sec: "#kk-stl-yazi", tur: "stl", nesne: "Tabela" },
      RENKLI_PAKET,
      { ad: "Kule bilgisi (CSV)", sec: "#kk-csv", tur: "belge" },
    ],
    etiketler: ["koleksiyon-figur", "koleksiyon-kisiye-ozel"],
    anahtarKelimeler: ["kule kalemlik", "kale kalemlik", "taş kule", "isimli kalemlik", "masal kulesi", "fantastik kalemlik", "masa düzenleyici", "çocuk odası kalemlik", "öğretmen hediyesi", "kitap sever hediyesi"],
  },
  {
    id: "tasiyici-heykel",
    ad: "Taşıyıcı Heykel",
    ozet: "Başının üstünde kase, saksı ya da telefonunuzu taşıyan figür; duruşu, yüzeyi ve kaide yazısı sizin.",
    aciklama:
      "Kıvrımlı entarisiyle ayakta duran ya da diz çökmüş bir figür, yükünü başının üstünde elleriyle dengeler. Meyve ve anahtar için kase, çiçek için saksı ya da telefon rafı taşır. Yüzeyi yumuşak kumaş kıvrımlı ya da yontma taş gibi fasetli olabilir. Kabın çapını 8–13 cm arasında, desenini beş çeşitten seçin; kaidenin önüne isim ya da kısa bir söz yazdırın. Kaide, taşıdığı yüke göre genişler. Parçalar kendi renginde basılır, boyasızdır ve birleştirilmiş gelir. Saksıya çiçeği kendi iç saksısıyla koyun.",
    ayarlar: ["Hazır heykel", "Taşıdığı: kase, saksı, telefon rafı", "Duruş: ayakta, diz çökmüş", "İki eliyle ya da tek eliyle", "Yüzey: yumuşak, fasetli", "Kap deseni: düz, yivli, burgulu, fasetli, dalgalı", "Kap çapı 8–13 cm", "Büyüklük", "Kaide biçimi ve iki satır yazı", "Figür, kap, kaide ve yazı renkleri"],
    kategoriler: ["dekorasyon-biblo-heykel", "ev-dekorasyon", "vazo-saksi", "hediye"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 104.4, sureSaat: 4.85 },
    // En küçük: diz çökmüş, %80, 8 cm düz kase, yazısız
    enUcuz: { kutleG: 54.6, sureSaat: 2.31 },
    // En büyük: ayakta, %120, 13 cm yivli saksı, kare kaide, iki satır
    sinir: { kutleG: [52, 250], sureSaat: [2.2, 9.8] },
    ekMaliyet: 30,
    ekMaliyetAciklamasi: "Yapıştırıcı ve elde birleştirme",
    piyasaFiyati: 589,
    teslim: "Sipariş sonrası üretilir, 1–3 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Gerçekten taşır", metin: "Kap baştaki yuvaya ve avuçlara oturur. Kaide genişliği, taşıdığı yüke göre hesaplanır." },
      { baslik: "İki ayrı yüzey", metin: "Yumuşak yüzeyde entarinin kıvrımları görünür; fasetli yüzey yontma taş gibi ışık alır." },
      { baslik: "Kaidede sizin sözünüz", metin: "İsim, tarih ya da kısa bir söz öndeki levhaya kabartma yazılır. Boş bırakırsanız kaide düz kalır." },
    ],
    gorseller: ["Hasat, yivli kasede limonlar", "Bahçe, diz çökmüş ve saksılı", "Gece Nöbetçisi, telefon rafıyla", "Hasat yakından: yüz, eller ve kumaş", "Nilüfer, Taş Yontu ve Siyah Kupa", "Hasat'ın parçaları"],
    animasyon: true,
    ciktilar: [
      { ad: "Figür STL", sec: "#th-stl-figur", tur: "stl" },
      { ad: "Taşıdığı STL", sec: "#th-stl-yuk", tur: "stl" },
      { ad: "Kaide STL", sec: "#th-stl-kaide", tur: "stl" },
      { ad: "Kaide levhası STL", sec: "#th-stl-plaket", tur: "stl", nesne: "Levha" },
      { ad: "Kaide yazısı STL", sec: "#th-stl-yazi", tur: "stl", nesne: "Levha" },
      RENKLI_PAKET,
      { ad: "Heykel bilgisi (CSV)", sec: "#th-csv", tur: "belge" },
    ],
    etiketler: ["koleksiyon-figur", "koleksiyon-kisiye-ozel"],
    anahtarKelimeler: ["taşıyıcı heykel", "heykel kase", "figürlü saksı", "heykel telefon standı", "kase taşıyan heykel", "isimli heykel", "dekoratif meyvelik", "low poly heykel"],
  },
  {
    id: "duktur-bocek",
    ad: "Duktur Böcek",
    ozet: "Duktur yok mu duktur? Önlüğünü ya da taraftar formasını giydirin, balonuna sözünüzü yazın.",
    aciklama:
      "“Lülülü, duktur yok mu duktur?” diye bağıran Diva ile çağrıya koşan Duktur: hamam böceği mizahından masanıza gelen iki figür. Duktur'u doktor önlüğü, stetoskop ve alın aynasıyla ya da istediğiniz iki renkte taraftar formasıyla giydirin; çubuklu, parçalı, bantlı ya da düz. Sırtına isim ve numara, balonuna kendi sözünüzü yazın. Kavisli, yaylı, sargılı ya da kalpli antenini seçin, altına yuvarlak kaide ya da en büyük korkusu olan terliği koyun. İkisini yan yana da alabilirsiniz. Her renk ayrı basılır, boya gerektirmez; parçalar atölyede birleştirilir, figür kurulu gelir. Formalarda kulüp adı ve arması kullanılmaz. Antenler incedir ve küçük parçalar içerir; 14 yaş ve üstü için masaüstü figürüdür, oyuncak değildir.",
    ayarlar: ["Hazır böcek", "Karakter: Duktur, Diva, ikisi birden", "Kıyafet: doktor önlüğü, taraftar forması, sade", "Forma deseni ve iki rengi", "Sırt ismi, numara ve göğüs yazısı", "Anten: kavisli, yaylı, sargılı, kalpli", "Konuşma balonu", "Kaide: yuvarlak, köşeli, terlik", "Kaide yazısı ve yazı tipi", "Büyüklük", "Gövde, kanat, atkı, kaide ve yazı rengi"],
    kategoriler: ["dekorasyon-biblo-heykel", "hediye", "ofis-aksesuarlari"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 78.1, sureSaat: 5.92 },
    // En küçük: sade Duktur, %90, balonsuz, yazısız
    enUcuz: { kutleG: 37.4, sureSaat: 2.88 },
    // En büyük: ikisi birden, %130, çubuklu forma, terlik kaide, bütün yazılar
    sinir: { kutleG: [35, 212], sureSaat: [2.7, 14.8] },
    ekMaliyet: 45,
    ekMaliyetAciklamasi: "Birleştirme işçiliği",
    piyasaFiyati: 599,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Formasını siz seçin", metin: "İki renk, dört desen; sırtına isim ve numara. Takım arkadaşınıza, maç gecesine, ofise." },
      { baslik: "Balonunda sizin sözünüz", metin: "“Geldim geldim!” ya da aranızdaki espri: iki satıra kadar yazın." },
      { baslik: "Boyasız, kurulu gelir", metin: "Gövde, kıyafet, göz ve yazılar kendi renginde basılır, atölyede birleştirilir." },
    ],
    gorseller: ["Yetişin Duktur: önlük, stetoskop, alın aynası", "Lülülü Seti: Diva çağırır, Duktur koşar", "Taraftar formaları, isim ve numaralı", "Diva: taç, atkı, kalpli anten", "Terlikten Kurtulan, anteni sargılı", "Ayrı basılan parçalar"],
    animasyon: true,
    ciktilar: [
      { ad: "Gövde STL", sec: "#db-stl-govde", tur: "stl" },
      { ad: "Kanat, başlık, anten STL", sec: "#db-stl-kabuk", tur: "stl" },
      { ad: "Göz STL", sec: "#db-stl-goz", tur: "stl" },
      { ad: "Göz bebeği STL", sec: "#db-stl-bebek", tur: "stl" },
      { ad: "Diva yüzü STL", sec: "#db-stl-yuz", tur: "stl" },
      { ad: "Dudak STL", sec: "#db-stl-dudak", tur: "stl" },
      { ad: "Atkı STL", sec: "#db-stl-boa", tur: "stl" },
      { ad: "Taç STL", sec: "#db-stl-tac", tur: "stl" },
      { ad: "Önlük STL", sec: "#db-stl-onluk", tur: "stl" },
      { ad: "Stetoskop STL", sec: "#db-stl-stetoskop", tur: "stl" },
      { ad: "Alın aynası STL", sec: "#db-stl-ayna", tur: "stl" },
      { ad: "Forma 1. renk STL", sec: "#db-stl-forma1", tur: "stl", nesne: "Forma" },
      { ad: "Forma 2. renk STL", sec: "#db-stl-forma2", tur: "stl", nesne: "Forma" },
      { ad: "İsim levhası STL", sec: "#db-stl-isimlik", tur: "stl", nesne: "İsim levhası" },
      { ad: "İsim yazısı STL", sec: "#db-stl-isimyazi", tur: "stl", nesne: "İsim levhası" },
      { ad: "Kaide STL", sec: "#db-stl-kaide", tur: "stl", nesne: "Kaide" },
      { ad: "Kaide yazısı STL", sec: "#db-stl-kaideyazi", tur: "stl", nesne: "Kaide" },
      { ad: "Terlik bandı STL", sec: "#db-stl-kayis", tur: "stl" },
      { ad: "Balon STL", sec: "#db-stl-balon", tur: "stl", nesne: "Balon" },
      { ad: "Balon yazısı STL", sec: "#db-stl-balonyazi", tur: "stl", nesne: "Balon" },
      RENKLI_PAKET,
      { ad: "Figür bilgisi (CSV)", sec: "#db-csv", tur: "belge" },
    ],
    etiketler: ["koleksiyon-figur", "koleksiyon-oyun-odasi", "koleksiyon-kisiye-ozel"],
    anahtarKelimeler: ["duktur", "duktur yok mu duktur", "lülülü", "hamam böceği figürü", "komik hediye", "taraftar hediyesi", "forma figürü", "isimli forma", "doktora hediye", "komik biblo", "ofis hediyesi"],
  },
  {
    id: "suslu-kedi",
    ad: "Süslü Kedi Heykeli",
    ozet: "Gövdesi baştan ayağa oymalı kıvrımlarla örülü, oturan bir kedi. Adı kaidede.",
    aciklama:
      "Kulak ucundan patisine kadar iç içe geçen oymalı kıvrımlardan örülmüş, ağırbaşlı bir kedi. 12 ile 20 cm arasında boyunu seçin, oval ya da köşeli kaideye kedinizin adını yazın; kaidesiz de alabilirsiniz. Gri taş gibi, siyah ağırbaşlı, altın ipek filament ise kıvrımların kenarını parlatır. Kedi tek parça basılır; kaide ve yazı ayrı renktedir. Oymaların içinden küçük destek izleri görülebilir. Kulak uçları ve ince kıvrımlar kırılgandır: dekorasyon ürünüdür, oyuncak değildir.",
    ayarlar: ["Hazır kedi", "Kedi boyu, 12–20 cm", "Kaide: oval, köşeli, kaidesiz", "Kaide yazısı ve yazı tipi", "Kedi, kaide ve yazı rengi"],
    kategoriler: ["dekorasyon-biblo-heykel", "ev-dekorasyon", "hediye"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 149.7, sureSaat: 9.81 },
    // En küçük: 12 cm, kaidesiz
    enUcuz: { kutleG: 72.9, sureSaat: 6.04 },
    // En büyük: 20 cm, köşeli kaide, uzun yazı
    sinir: { kutleG: [70, 275], sureSaat: [5.8, 16.3] },
    ekMaliyet: 25,
    ekMaliyetAciklamasi: "Destek temizliği",
    piyasaFiyati: 849,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Kıvrım kıvrım oyma", metin: "Yüzü, yelesi ve kuyruğu iç içe geçen dallarla örülü; ışık aralarından geçer." },
      { baslik: "Adı kaidede", metin: "Kedinizin adını dört yazı tipinden biriyle yazdırın." },
      { baslik: "Bibloya da, vitrine de", metin: "12 cm'lik masa biblosundan 20 cm'lik vitrin heykeline kadar boyunu siz seçin." },
    ],
    gorseller: ["Duman: gri kedi, siyah kaide", "Kraliçe: altın ipek, yakından", "Pamuk, adı kaidede", "Gece: siyah kedi, 18 cm", "Üç boy: 12, 15 ve 18 cm", "Kedi ve isimli kaide ayrı basılır"],
    animasyon: true,
    ciktilar: [
      { ad: "Kedi STL", sec: "#sk-stl-kedi", tur: "stl" },
      { ad: "Kaide STL", sec: "#sk-stl-kaide", tur: "stl", nesne: "Kaide" },
      { ad: "Kaide yazısı STL", sec: "#sk-stl-yazi", tur: "stl", nesne: "Kaide" },
      RENKLI_PAKET,
      { ad: "Heykel bilgisi (CSV)", sec: "#sk-csv", tur: "belge" },
    ],
    etiketler: ["koleksiyon-figur"],
    kaynak: {
      eser: "Ornate Cat",
      tasarimci: "OverdoseCreative",
      adres: "https://makerworld.com/tr/models/3402371-ornate-guardian-cat-voronoi-cat",
      lisans: "ticari üyelik",
      lisansAdres: "https://www.patreon.com/OverdoseCreative",
      degisiklik: "Kaide ve yazı ADJY tarafından eklendi.",
    },
    anahtarKelimeler: ["kedi heykeli", "oymalı kedi", "süslü kedi biblosu", "kedi sevenlere hediye", "isimli kedi heykeli", "dekoratif kedi", "altın kedi heykeli", "voronoi kedi"],
  },
  {
    id: "suslu-hayvan",
    ad: "Süslü Hayvan Heykeli",
    ozet: "Kurt, ayı, aslan başı, at, geyik ya da ceylan: gövdesi oymalı kıvrımlarla örülü. Adı kaidede.",
    aciklama:
      "Süslü Kedi'nin kardeşleri: kuyruğunu ayağına dolamış bir kurt, ağır oturan bir ayı, yelesi alev gibi açılan bir aslan başı, boynu kavisli asil bir at, çatal boynuzlu bir geyik büstü ve bacaklarını toplayıp oturmuş bir ceylan. Hepsinin gövdesi iç içe geçen oymalı kıvrımlardan örülü, yüzleri düz ve sakin; ışık aralarından geçer. 12 ile 20 cm arasında boyunu seçin (geyik 15 cm'den başlar), oval ya da köşeli kaideye isim yazın; kaidesiz de alabilirsiniz. Heykel tek parça basılır; kaide ve yazı ayrı renktedir. Oymaların içinden küçük destek izleri görülebilir. Boynuzlar, kulak uçları ve ince kıvrımlar kırılgandır: dekorasyon ürünüdür, oyuncak değildir.",
    ayarlar: ["Hayvan: kurt, ayı, aslan başı, at, geyik, ceylan", "Heykel boyu, 12–20 cm", "Kaide: oval, köşeli, kaidesiz", "Kaide yazısı ve yazı tipi", "Heykel, kaide ve yazı rengi"],
    kategoriler: ["dekorasyon-biblo-heykel", "ev-dekorasyon", "hediye"],
    malzeme: "PLA",
    malzemeSabit: true,
    // Kurt, 15 cm, oval kaide, "Alp"
    varsayilan: { kutleG: 169.3, sureSaat: 10.65 },
    // En küçük: ceylan, 12 cm, kaidesiz
    enUcuz: { kutleG: 43.5, sureSaat: 4.00 },
    // En büyük: ayı, 20 cm, köşeli kaide, uzun yazı
    sinir: { kutleG: [40, 440], sureSaat: [3.7, 25] },
    ekMaliyet: 25,
    ekMaliyetAciklamasi: "Destek temizliği",
    piyasaFiyati: 899,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Altı hayvan, tek motif", metin: "Kurt, ayı, aslan başı, at, geyik ve ceylan aynı oymalı kıvrımlarla örülü; yan yana takım gibi durur." },
      { baslik: "Adı kaidede", metin: "Bir isim ya da kısa bir söz yazdırın; dört yazı tipi var." },
      { baslik: "Bibloya da, vitrine de", metin: "12 cm'lik masa biblosundan 20 cm'lik vitrin heykeline kadar boyunu siz seçin." },
    ],
    gorseller: ["Kurt: gri, siyah kaide", "Aslan başı: altın ipek, yakından", "At: siyah, gri kaide", "Geyik: kırmızı, 18 cm", "Ceylan: beyaz, altın kaide", "Ayı: beyaz, adı kaidede", "Altı hayvan yan yana", "Heykel ve isimli kaide ayrı basılır"],
    animasyon: true,
    ciktilar: [
      { ad: "Heykel STL", sec: "#sh-stl-heykel", tur: "stl" },
      { ad: "Kaide STL", sec: "#sh-stl-kaide", tur: "stl", nesne: "Kaide" },
      { ad: "Kaide yazısı STL", sec: "#sh-stl-yazi", tur: "stl", nesne: "Kaide" },
      RENKLI_PAKET,
      { ad: "Heykel bilgisi (CSV)", sec: "#sh-csv", tur: "belge" },
    ],
    etiketler: ["koleksiyon-figur"],
    anahtarKelimeler: ["kurt heykeli", "aslan başı heykeli", "at heykeli", "geyik heykeli", "ceylan biblosu", "ayı biblosu", "oymalı hayvan heykeli", "dekoratif aslan", "isimli hayvan heykeli", "süslü biblo"],
  },
  {
    // Ölçüm: Anycubic Slicer Next, Kobra S1, 0,16 mm, %8 dolgu — Raf Modeli (1:50,
    // kaidesiz) 76 g / 4 sa 10 dk; 1:72 31 g / 2 sa 5 dk, 1:35 178 g / 8 sa 20 dk.
    // Altı parça ayrı basılır; yalnız makineli tüfek ağaç destek ister. Maliyet
    // ~235 TL; 549 TL onun 2,3 katı.
    id: "tank-maketi",
    ad: "Tank Maketi: Object 268",
    ozet: "Ölçeğini, kaidesini, rengini ve kule numarasını seçin; adınız kaideye yazılsın.",
    aciklama:
      "1950'lerin prototip ağır tankı Object 268'in ayrıntılı maketi. Üç ölçekten birini seçin: 1:72 yaklaşık 13 cm, 1:50 yaklaşık 19 cm, 1:35 yaklaşık 27 cm. Kuleye dört karaktere kadar numara verin, kule makineli tüfeğini takın ya da çıkarın. Maket tek başına durur; isterseniz düz, palet izli arazi ya da taş yol kaide ekleyip önüne iki satır yazı yazdırın. Gövde, palet, kaide ve yazı ayrı renkte basılır, boya gerektirmez. Parçalar atölyede birleştirilir, maket kurulu gelir. Kule ve paletler sabittir, dönmez. Küçük parçalar içerir; 14 yaş ve üstü için sergi maketidir, oyuncak değildir.",
    ayarlar: ["Hazır maket", "Ölçek: 1:72, 1:50, 1:35", "Kule numarası", "Kule makineli tüfeği", "Kaide: yok, düz, arazi, taş yol", "Kaidede iki satır yazı ve yazı tipi", "Gövde, palet, kaide ve yazı rengi"],
    kategoriler: ["dekorasyon-biblo-heykel", "ev-dekorasyon", "hediye", "ofis-aksesuarlari"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 76.4, sureSaat: 4.2 },
    // En küçük: 1:72, kaidesiz, makineli tüfeksiz
    enUcuz: { kutleG: 30.5, sureSaat: 1.95 },
    // En büyük: 1:35, düz kaide, iki satır yazı ve pay
    sinir: { kutleG: [29, 290], sureSaat: [1.8, 12.5] },
    ekMaliyet: 45,
    ekMaliyetAciklamasi: "Birleştirme işçiliği",
    piyasaFiyati: 549,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Boyasız, dört renk", metin: "Gövde, paletler, kaide ve yazı kendi renginde basılır. Zeytin, kum, kar beyazı ya da kendi birliğinizin rengi." },
      { baslik: "Kaidesi hikâyesiyle", metin: "Palet izli toprak, taş yol ya da sade kaide. Önüne isim, tarih ya da kısa bir söz yazdırın." },
      { baslik: "Kurulu gelir", metin: "Altı parça ayrı ayrı, en temiz duruşunda basılır ve atölyede birleştirilir. Kutudan çıkarıp rafa koyun." },
    ],
    gorseller: ["Arazi kaidesinde, konsolda", "Çöl rengi, yakından", "İsimli hediye kaidesi", "Üç ölçek: 1:72, 1:50 ve 1:35", "Kar Altında: beyaz gövde, taş yol", "Ayrı basılan parçalar"],
    animasyon: true,
    ciktilar: [
      { ad: "Gövde STL", sec: "#tm-stl-ust", tur: "stl" },
      { ad: "Karın STL", sec: "#tm-stl-karin", tur: "stl" },
      { ad: "Sol palet takımı STL", sec: "#tm-stl-sol", tur: "stl" },
      { ad: "Sağ palet takımı STL", sec: "#tm-stl-sag", tur: "stl" },
      { ad: "Namlu STL", sec: "#tm-stl-namlu", tur: "stl" },
      { ad: "Makineli tüfek STL", sec: "#tm-stl-mg", tur: "stl" },
      { ad: "Montaj pimleri STL", sec: "#tm-stl-pim", tur: "stl" },
      { ad: "Kaide STL", sec: "#tm-stl-kaide", tur: "stl", nesne: "Kaide" },
      { ad: "Kaide yazısı STL", sec: "#tm-stl-harf", tur: "stl", nesne: "Kaide" },
      RENKLI_PAKET,
      { ad: "Maket bilgisi (CSV)", sec: "#tm-csv", tur: "belge" },
    ],
    etiketler: ["koleksiyon-figur", "koleksiyon-oyun-odasi"],
    kaynak: {
      eser: "Object 268",
      tasarimci: "pongespob_paresquants",
      adres: "https://www.thingiverse.com/thing:7404679",
      lisans: "CC BY-SA 4.0",
      lisansAdres: "https://creativecommons.org/licenses/by-sa/4.0/deed.tr",
      degisiklik: "Parçalara bölündü, ölçeklendi; pim yuvaları, numara ve kaide eklendi. Uyarlanan model aynı lisansla sunulur.",
    },
    anahtarKelimeler: ["tank maketi", "object 268", "3d baskı tank", "askeri maket", "maket tank hediye", "koleksiyon maketi", "isimli tank maketi", "1:35 tank maketi", "1:72 tank"],
  },
  {
    // Ölçüm: Anycubic Slicer Next, Kobra S1, 0,2 mm, %10 dolgu — Sıcak Dalga
    // 276 g / 11 sa 10 dk (10 tabla), Ay Tutulması 324 g / 11 sa 50 dk; desteksiz,
    // her parça sırtı düz yatar. Maliyet ~556 TL; 1.249 TL onun 2,2 katı.
    id: "katmanli-duvar-panosu",
    ad: "Katmanlı Yuvarlak Duvar Panosu",
    ozet: "Üst üste kabaran 3–6 katman; her katın rengini siz seçin.",
    aciklama:
      "Üst üste binen kabartma katlardan kurulan yuvarlak duvar panosu. Dört biçimden birini seçin: güneşin çevresinde dolanan dalga, kayan hilallerle ay tutulması, ortası açık ağaç halkası ya da altın damarlı çatlak. Her katın rengi ayrı; yüzey düz, ahşap damarlı ya da fırça izli olur. Desen numarasını değiştirdikçe hatlar yeniden çizilir, çevirdikçe pano döner. Çap 20 ile 46 cm arasında. Büyük panoların katları parçalı basılır; ek yerleri kattan kata kaydırılıp birbirini örter. Pano atölyede birleştirilmiş gelir: arkasındaki gizli çember onu duvardan 8 mm önde tutar, iki vidaya asılır.",
    ayarlar: ["Hazır pano", "Biçim: dalga, tutulma, halka, çatlak", "Yüzey: düz, ahşap damarı, fırça izi", "Çap, 20–46 cm", "Kat sayısı, 3–6", "Desen numarası ve çevirme", "Kat başına renk"],
    kategoriler: ["dekor-duvar", "ev-dekorasyon"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 276.4, sureSaat: 10.83 },
    // En küçük: Ø20 cm, üç katlı düz ay tutulması
    enUcuz: { kutleG: 124.8, sureSaat: 3.96 },
    // En büyük: Ø46 cm, altı katlı çatlak ve ağaç halkası (848 g, 35 sa) ve atölye payı
    sinir: { kutleG: [118, 900], sureSaat: [3.7, 37] },
    ekMaliyet: 90,
    ekMaliyetAciklamasi: "Birleştirme işçiliği, yapıştırıcı, vida, dübel ve delme şablonu",
    piyasaFiyati: 1249,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Gerçek derinlik", metin: "Resim değil, üst üste binen kabartma katlar. Gölge gün boyu yer değiştirir." },
      { baslik: "Her kat ayrı renk", metin: "Üç ile altı kat, on dört renk. Koltuğunuza ya da duvarınıza uyan tonu önizlemede deneyin." },
      { baslik: "Kurulu gelir, iki vidaya asılır", metin: "Katlar atölyede birleşir. Vida, dübel ve gerçek boy delme şablonu kutudan çıkar." },
    ],
    gorseller: ["Sıcak Dalga, konsolun üstünde", "Ay Tutulması, akşam ışığında", "Dalga dokusu ve kat kenarları, yakından", "Dört hazır pano bir duvarda", "Altın Damar, siyah taş görünümü", "Katlar ve arkadaki askı çemberi"],
    animasyon: true,
    ciktilar: [
      { ad: "1. kat STL", sec: "#kd-stl-1", tur: "stl" },
      { ad: "2. kat STL", sec: "#kd-stl-2", tur: "stl" },
      { ad: "3. kat STL", sec: "#kd-stl-3", tur: "stl" },
      { ad: "4. kat STL", sec: "#kd-stl-4", tur: "stl" },
      { ad: "5. kat STL", sec: "#kd-stl-5", tur: "stl" },
      { ad: "6. kat STL", sec: "#kd-stl-6", tur: "stl" },
      { ad: "Askı çemberi STL", sec: "#kd-stl-cember", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Delme şablonu (PDF)", sec: "#kd-sablon", tur: "belge" },
      { ad: "Pano bilgisi (CSV)", sec: "#kd-csv", tur: "belge" },
    ],
    anahtarKelimeler: ["katmanlı duvar panosu", "yuvarlak duvar panosu", "3 boyutlu duvar dekoru", "rölyef pano", "ahşap görünümlü pano", "ay tutulması pano", "ağaç halkası duvar dekoru"],
  },
  {
    // Ölçüm: Anycubic Slicer Next, Kobra S1, 0,2 mm, %8 dolgu — Altın ve Kömür
    // 226 g / 7 sa 50 dk, Üç Akıntı 397 g / 13 sa 20 dk, Mini İkili 131 g / 5 sa 5 dk;
    // desteksiz, en dik sarkma 45°, her parça tablada en az 6° devrilme paylı.
    // Maliyet ~418 TL; 929 TL onun 2,2 katı.
    id: "serit-duvar-heykeli",
    ad: "Dalga Duvar Heykeli",
    ozet: "Duvarınızda kıvrılıp burulan bir, iki ya da üç şerit.",
    aciklama:
      "Duvarda kıvrılırken kendi ekseninde burulan şeritlerden bir heykel. Bir, iki ya da üç şerit seçin; boyu 40 ile 90 cm arasında, genişliği, kıvrımı ve burgusu sizin elinizde. Şeritler dikey ya da yatay durur, her birinin rengi ayrıdır. Her şerit birkaç parça gelir; parçalar içeride kalan pimlerle birleşir. Her şeridin arkasındaki iki gizli ayak heykeli duvardan 10 mm önde tutar, gölge şeridin çevresinde dolanır. Gerçek boy delme şablonu, vida ve dübel kutudadır.",
    ayarlar: ["Hazır heykel", "Şerit sayısı, 1–3", "Boy, 40–90 cm", "Kıvrım", "Burgu: yok, yarım tur, tam tur", "Şerit genişliği", "Yön: dikey, yatay", "Şerit başına renk"],
    kategoriler: ["dekor-duvar", "dekorasyon-biblo-heykel", "ev-dekorasyon"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 226.4, sureSaat: 7.71 },
    // En küçük: tek şerit, 40 cm, dar ve burgusuz
    enUcuz: { kutleG: 56.2, sureSaat: 2.48 },
    // En büyük: üç şerit, 90 cm, en geniş, tam tur burgu (639 g, 18,7 sa) ve atölye payı
    sinir: { kutleG: [52, 680], sureSaat: [2.3, 20] },
    ekMaliyet: 40,
    ekMaliyetAciklamasi: "Vida, dübel, yapıştırıcı ve delme şablonu",
    piyasaFiyati: 929,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Yürüdükçe değişir", metin: "Şerit kıvrılırken burulur; önünden geçerken yüzü döner, duvardaki gölgesi uzar." },
      { baslik: "Askısı görünmez", metin: "Arkadaki iki küçük ayak vidaya oturur ve şeridi duvardan 10 mm önde tutar." },
      { baslik: "Şablonla tek seferde", metin: "Gerçek boy delme şablonunu duvara bantlayın, artıları delin, şeritleri asın." },
    ],
    gorseller: ["Altın ve Kömür, konsolun üstünde", "Üç Akıntı, tam tur burgulu", "Yatay Ufuk, 75 cm", "Burgu, yakından", "Mini İkili ve Sakin Kıvrım", "Arkadan: parçalar, gizli pimler ve askı ayakları"],
    animasyon: true,
    ciktilar: [
      { ad: "1. şerit STL", sec: "#sh-stl-1", tur: "stl" },
      { ad: "2. şerit STL", sec: "#sh-stl-2", tur: "stl" },
      { ad: "3. şerit STL", sec: "#sh-stl-3", tur: "stl" },
      { ad: "Askı ayakları STL", sec: "#sh-stl-ayak", tur: "stl" },
      { ad: "Pimler STL", sec: "#sh-stl-pim", tur: "stl" },
      RENKLI_PAKET,
      { ad: "Delme şablonu (PDF)", sec: "#sh-sablon", tur: "belge" },
      { ad: "Heykel bilgisi (CSV)", sec: "#sh-csv", tur: "belge" },
    ],
    etiketler: ["koleksiyon-figur"],
    anahtarKelimeler: ["duvar heykeli", "dalga duvar dekoru", "şerit duvar heykeli", "modern duvar dekoru", "3 boyutlu duvar heykeli", "salon duvar dekoru", "yatak odası duvar dekoru"],
  },
  {
    // Ölçüm: Anycubic Slicer Next, Kobra S1, 0,2 mm, %5 dolgu (kaide %10) — Orman
    // Muhafızı 303 g / 11 sa 20 dk, Kızıl Öfke 345 g / 12 sa 20 dk; desteksiz. Ampulle
    // duvar arası en az 7,8 mm, devrilme açısı en az 24°. Maliyet ~614 TL; 1.399 TL
    // onun 2,3 katı.
    id: "ejderha-lamba",
    ad: "Ejderha Başlı Lamba",
    ozet: "Işığı ağzından, gözünden ve boyun yarıklarından veren ejderha.",
    aciklama:
      "Yandığında ağzının içi kor gibi parlayan ejderha başı. Işık yalnız ağızdan, ışık geçiren gözlerden ve isterseniz boyundaki yarıklardan çıkar; duvarları ışık sızdırmaz. Boynuzunu kıvrık, koç, taç ya da dallı seçin; ağız açıklığını, deriyi, yeleyi, boyu ve dört rengi ayarlayın, kaidesine isim yazdırın. Işığı yakıp sonucu sipariş vermeden görün. Kablo kaidenin içinden geçip arkadan çıkar. Baş kaideye çevrilip kilitlenir; ampul, baş çıkarılınca değişir. Lamba kurulu gelir; ara anahtarlı kablo, E14 duy ve LED mum ampul kutudadır. Yalnız LED mum ampul (C35), en çok 4 W kullanılır.",
    ayarlar: ["Hazır ejderha", "Boynuz: kıvrık, koç, taç, dallı", "Boynuz boyu", "Ağız açıklığı", "Deri: pul, zırh, çakıl", "Yele: diken, yelken, yok", "Boyun yarıkları", "Boy, 19–22 cm", "Kaide biçimi ve isim", "Ejderha, boynuz, göz ve kaide rengi"],
    kategoriler: ["aydinlatma-masa-gece", "aydinlatma", "hediye", "dekorasyon-biblo-heykel"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 291.6, sureSaat: 11.09 },
    // En küçük: 19,4 cm, kısa taç boynuz, yelesiz, yarıksız, yuvarlak kaide, isimsiz
    enUcuz: { kutleG: 256.2, sureSaat: 9.91 },
    // En büyük: 22,2 cm, uzun koç boynuzu, çakıl deri, yelken, isimli taş kaide (389 g, 13,8 sa) ve atölye payı
    sinir: { kutleG: [245, 440], sureSaat: [9.4, 16] },
    ekMaliyet: 130,
    ekMaliyetAciklamasi: "Duy, ara anahtarlı kablo ve ampul",
    piyasaFiyati: 1399,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Işık ağzından gelir", metin: "Dişler ve dil ışıkta belirir, boyun yarıkları çizgi çizgi parlar. Işık açık önizlemede görürsünüz." },
      { baslik: "Sönükken de heykel", metin: "Pul pul deri, tek tek dişler, ayrı renkte boynuzlar. Kaidesine isim yazdırın." },
      { baslik: "Tak, çalıştır", metin: "Kurulu gelir; ara anahtarlı kablo, duy ve LED ampul kutudan çıkar. Yalnız LED ampul, en çok 4 W." },
    ],
    gorseller: ["Kızıl Öfke, gece konsolda", "Buz Ejderi, gündüz ve sönük", "Gece Ejderi: ağız, dişler ve göz, yakından", "Dört hazır ejderha yan yana", "Kadim Taş, oyun masasında", "Basılan parçalar, duy, ampul ve kablo"],
    animasyon: true,
    ciktilar: [
      { ad: "Sol yarım STL", sec: "#el-stl-sol", tur: "stl" },
      { ad: "Sağ yarım STL", sec: "#el-stl-sag", tur: "stl" },
      { ad: "Boynuzlar STL", sec: "#el-stl-boynuz", tur: "stl" },
      { ad: "Dişlikler STL", sec: "#el-stl-dis", tur: "stl" },
      { ad: "Gözler STL", sec: "#el-stl-goz", tur: "stl" },
      { ad: "Kaide STL", sec: "#el-stl-kaide", tur: "stl" },
      { ad: "Duy ayağı ve pimler STL", sec: "#el-stl-ayak", tur: "stl" },
      { ad: "İsim levhası STL", sec: "#el-stl-levha", tur: "stl", nesne: "İsimlik" },
      RENKLI_PAKET,
      { ad: "Lamba bilgisi (CSV)", sec: "#el-csv", tur: "belge" },
    ],
    etiketler: ["koleksiyon-figur", "koleksiyon-oyun-odasi"],
    anahtarKelimeler: ["ejderha lamba", "ejderha başı lamba", "ejderha gece lambası", "fantastik masa lambası", "oyuncu odası lambası", "ejderha hediye", "3d baskı ejderha", "E14 masa lambası"],
  },
  {
    // Ölçüm: Anycubic Slicer Next, Kobra S1, 0,2 mm, %8 dolgu — Uyuyan Kor 139 g /
    // 5 sa 5 dk, Altın Tüy 144 g / 5 sa 40 dk; desteksiz. 230 g telefonla devrilme
    // açısı en az 20°. Maliyet ~254 TL; 599 TL onun 2,4 katı.
    id: "ejderha-telefon-standi",
    ad: "Ejderha Telefon Standı",
    ozet: "Telefonunuzu kanatlarına yaslayan, uyuyan ya da nöbet tutan ejderha.",
    aciklama:
      "Kaya tabanına kıvrılmış bir ejderha telefonunuzu bekler: telefon öndeki taş yuvaya oturur, arkasından kanatlara yaslanır. Ejderha uyusun ya da başını kaldırıp nöbet tutsun; kanadını, boynuzunu, derisini ve sırtını seçin. Yuva, telefonun kılıfıyla ölçtüğünüz kalınlığına göre açılır; dik ya da yatay kullanım için ayrı kurulur. Şarj kablosu yuvanın altından girip arkadaki oluktan çıkar. Önündeki levhaya isim yazdırın. Beş parça ayrı renkte basılır, boya yoktur; stant kurulu gelir.",
    ayarlar: ["Hazır ejderha", "Duruş: uyuyan, nöbetçi", "Deri: pul, zırh, çakıl", "Sırt: diken, yelken, yok", "Kanat: yarasa, tüylü, kristal", "Boynuz: kıvrık, koç, taç, dallı", "Telefon: dik ya da yatay", "Kılıfıyla kalınlık, 8–14 mm", "İsim levhası", "Ejderha, kanat, boynuz, göz ve kaya rengi"],
    kategoriler: ["masa-ofis-standlar", "dekorasyon-biblo-heykel", "ofis-aksesuarlari", "hediye"],
    malzeme: "PLA",
    malzemeSabit: true,
    varsayilan: { kutleG: 135.9, sureSaat: 4.9 },
    // En küçük: dik, 8 mm yuva, kristal kanat, dikensiz sırt, isimsiz
    enUcuz: { kutleG: 123.8, sureSaat: 4.53 },
    // En büyük: yatay, 14 mm yuva, tüylü kanat, yelken, isimli (150 g, 5,3 sa) ve atölye payı
    sinir: { kutleG: [118, 170], sureSaat: [4.3, 6.4] },
    piyasaFiyati: 599,
    teslim: "Sipariş sonrası üretilir, 3–5 iş günü içinde kargoya verilir.",
    vurgular: [
      { baslik: "Telefonunuza göre", metin: "Kılıfıyla kalınlığını girin, yuva ona göre açılsın. Dik ya da yatay." },
      { baslik: "Şarj olurken durur", metin: "Kablo yuvanın altından girer, arkadaki oluktan çıkar; telefon düz oturur." },
      { baslik: "Boyasız, beş renk", metin: "Ejderha, kanat, boynuz, göz ve kaya kendi renginde basılır. Önüne isim yazdırın." },
    ],
    gorseller: ["Uyuyan Kor, çalışma masasında", "Orman Nöbetçisi, akşam", "Film Keyfi: yatay telefon", "Altın Tüy, yakından", "Dört hazır ejderha, telefonsuz", "Ayrı basılan parçalar"],
    animasyon: true,
    ciktilar: [
      { ad: "Kaya STL", sec: "#et-stl-kaya", tur: "stl" },
      { ad: "Ejderha STL", sec: "#et-stl-ejder", tur: "stl" },
      { ad: "Baş STL", sec: "#et-stl-bas", tur: "stl" },
      { ad: "Kanatlar STL", sec: "#et-stl-kanat", tur: "stl" },
      { ad: "Boynuzlar STL", sec: "#et-stl-boynuz", tur: "stl" },
      { ad: "Gözler STL", sec: "#et-stl-goz", tur: "stl" },
      { ad: "İsim levhası STL", sec: "#et-stl-levha", tur: "stl", nesne: "İsimlik" },
      RENKLI_PAKET,
      { ad: "Stant bilgisi (CSV)", sec: "#et-csv", tur: "belge" },
    ],
    etiketler: ["koleksiyon-figur", "koleksiyon-oyun-odasi"],
    anahtarKelimeler: ["ejderha telefon standı", "ejderha telefon tutucu", "masaüstü telefon standı", "fantastik masa aksesuarı", "oyuncu masası aksesuarı", "isimli telefon standı", "ejderha hediye"],
  },
];

/**
 * Öne çıkan ürünler, sırasıyla: listelerin başında durur, mağazada
 * "Öne çıkanlar" işaretini alır. İlki ızgaranın başındaki büyük kart.
 *
 * Seçim ölçütü (24 Aralık 2026 pazar taraması): ışıklı lamba, vazo,
 * isimli tabela ve anahtarlık, dekoratif heykel, askı ve stant türleri
 * pazar yerlerinde en çok talep görenler. Fiyatı maliyetinin iki katına
 * varmayan ürünler (mantar lamba, sulamalı saksı, masa istasyonu) sonda:
 * "1 alana 1 bedava" kampanyasında çift satılınca zarar ettiriyorlar.
 * Yılbaşı ürünlerinin ana sayfada kendi bölümü var. Gerçek satış
 * birikince mağazada çok satanlar bu listenin önüne geçer (cokSatan.ts).
 */
const ONE_CIKAN_SIRASI: string[] = [
  "ay-kureli-lamba",
  "duktur-bocek",
  "litofan-lamba",
  "ejderha-lamba",
  "dalgali-vazo",
  "neon-sahil-tabela",
  "alev-lamba",
  "kule-kalemlik",
  "suslu-kedi",
  "suslu-hayvan",
  "soyut-heykel",
  "kafatasi-standi",
  "desenli-sarkit-abajur",
  "isimli-anahtarlik",
  "kelepce-askilik",
  "ses-dalgasi-plaketi",
  "foto-kutu",
  "desenli-kedi",
  "ejderha-telefon-standi",
  "eklemli-ejderha",
  "katmanli-duvar-panosu",
  "moduler-sarkit-lamba",
  "foto-yapboz",
  "serit-duvar-heykeli",
  "moduler-sarap-rafi",
  "tank-maketi",
  "tasiyici-heykel",
  "foto-duvar-panosu",
  "dioramali-sus",
  "findikkiran-asker",
  "isimli-yilbasi-susu",
  "isikli-yilbasi-feneri",
  "mantar-lamba",
  "sulamali-saksi",
  "masa-istasyonu",
];

/** Yılbaşı koleksiyonundan mı (dönem bitince öne çıkarılmaz) */
export function yilbasiAraciMi(arac: TasarimAraci): boolean {
  return arac.etiketler?.includes(YILBASI.koleksiyon) ?? false;
}

/** Şu an öne çıkan ürünler: yılbaşı araçları yalnızca dönem içinde */
export function oneCikanlar(): string[] {
  const aktif = yilbasiAktif();
  return ONE_CIKAN_SIRASI.filter((id) => {
    const arac = aracBul(id);
    return arac !== null && (aktif || !yilbasiAraciMi(arac));
  });
}

/**
 * Ürün sayfasının altındaki öneriler: aynı koleksiyondan, sonra aynı
 * kategoriden; eşitlikte liste sırası. Yılbaşı ürünleri dönem dışında
 * yalnızca başka bir yılbaşı ürününün yanında önerilir.
 */
export function benzerAraclar(arac: TasarimAraci, adet: number): TasarimAraci[] {
  const mevsim = yilbasiAktif() || yilbasiAraciMi(arac);
  const puan = (a: TasarimAraci) =>
    (a.etiketler?.filter((e) => arac.etiketler?.includes(e)).length ?? 0) * 3 +
    (a.kategoriler[0] && arac.kategoriler.includes(a.kategoriler[0]) ? 2 : 0) +
    (arac.kategoriler[0] && a.kategoriler.includes(arac.kategoriler[0]) ? 2 : 0);
  return vitrinSirasi(TASARIM_ARACLARI)
    .filter((a) => a.id !== arac.id && (mevsim || !yilbasiAraciMi(a)))
    .map((a, i) => ({ a, i, p: puan(a) }))
    .sort((x, y) => y.p - x.p || x.i - y.i)
    .slice(0, adet)
    .map(({ a }) => a);
}

/** Izgaranın başında büyük duran ürün */
export const VITRIN_ARACI = oneCikanlar()[0];

/**
 * Listeleme sırası: önce öne çıkanlar (yukarıdaki sırayla), sonra
 * özelleştirme animasyonu olanlar, en sonda diğerleri. Grup içinde
 * katalog sırası korunur.
 */
export function vitrinSirasi(araclar: TasarimAraci[]): TasarimAraci[] {
  const one = oneCikanlar();
  const puan = (a: TasarimAraci) => {
    const i = one.indexOf(a.id);
    if (i >= 0) return i;
    return a.animasyon ? 100 : 200;
  };
  return araclar
    .map((a, i) => ({ a, i }))
    .sort((x, y) => puan(x.a) - puan(y.a) || x.i - y.i)
    .map(({ a }) => a);
}

/** Belirli bir bölümde (ör. Mobilya) ayrıca listelenen araçlar */
export function bolumAraclari(bolum: "mobilya"): TasarimAraci[] {
  return TASARIM_ARACLARI.filter((a) => a.bolumler?.includes(bolum));
}

export function aracBul(id: string | null | undefined): TasarimAraci | null {
  if (!id) return null;
  return TASARIM_ARACLARI.find((a) => a.id === id) ?? null;
}

export { aracAdresi, aracGorseli, aracKaynagi, aracOzellestirmeAdresi, aracUretimKaynagi } from "./aracAdresleri";

/**
 * Ürün sayfasındaki görseller, altyazılarıyla. İlki kart görseliyle
 * aynı dosya ve ürünü bir ev ortamında gösterir (masada, duvarda);
 * sonrakiler "-2", "-3"… ekiyle durur ve boş stüdyoda çekilmiştir. Hepsi
 * aracın kurduğu modelin kendisinden, ışın izlemeyle çizildi
 * (scripts/urun-renderleri.py): her biri gerçekten üretilebilen bir
 * yapılandırmayı gösterir.
 */
export function aracGorselleri(arac: TasarimAraci): { adres: string; altyazi: string }[] {
  return arac.gorseller.map((altyazi, i) => ({
    adres:
      i === 0
        ? aracGorseli(arac.id)
        : `/tasarim-araclari/_gorsel/${arac.id}-${i + 1}.jpg`,
    altyazi,
  }));
}

/** Özelleştirme animasyonunun adresi; araçta yoksa null */
export function aracAnimasyonu(arac: TasarimAraci): string | null {
  return arac.animasyon ? surumlu(`/tasarim-araclari/_gorsel/${arac.id}.mp4`) : null;
}

/** Veritabanındaki ürünün adres parçası */
export function tasarimUrunSlug(aracId: string): string {
  return `tasarla-${aracId}`;
}

/** Slug bir tasarım aracı ürününe mi ait — ürün sayfası yönlendirmesi için */
export function slugdanAracId(slug: string): string | null {
  if (!slug.startsWith("tasarla-")) return null;
  const id = slug.slice("tasarla-".length);
  return TASARIM_ARACLARI.some((a) => a.id === id) ? id : null;
}
