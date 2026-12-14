/* Masa kelepçeli askı — mağaza köprüsü ayarı */
window.ADJY_ARAC = {
  id: "kelepce-askilik",
  // Yük taşıyan parçalar: 3 çevre, %20 dolgu (bkz. ../_adjy/renkli.js).
  // Vida dik basılır, eğilmede katman çizgisinden yüklenir: diş dibi
  // çekirdeği 6 çevreyle neredeyse dolu çıksın, içi %40.
  baski: [
    { ad: "Vida", sinif: "saglam", ayar: { wall_loops: "6", sparse_infill_density: "40%" } },
    { ad: ".", sinif: "saglam" },
  ],

  // Geniş ekranda model ortada, ayarlar iki yanda (bkz. kopru.css)
  yerlesim: { kap: ".workspace-grid", panel: ".panel-left", sahne: ".viewport-stage" },

  // Ayarlar numaralı adımlara ayrılır. yer: adımın modelin neresinde duracağı
  // (sol | sag | alt). sec: o adıma taşınan öğeler. ad: rehber çubuğundaki kısa ad.
  adimlar: [
    {"ad":"Model","baslik":"Model","ipucu":"Askının gövde biçimi.","yer":"sol","sec":[".panel-left .arch-grid"],"odak":[0.3,0.85,0.5]},
    {"ad":"Modül","baslik":"Modüller","ipucu":"Modül ekleyin, sırasını değiştirin.","yer":"sag","sec":["#panel-moduller"],"odak":[0.85,0.55,0.5]},
    {"ad":"Masa","baslik":"Masanız","ipucu":"Masa tablasının kalınlığını girin.","yer":"sol","sec":[".param-row:has(#rng-Maks_Masa_Kalinligi_mm)",".param-row:has(#rng-Aparat_Eni_mm)"],"odak":[0.25,0.45,0.5]},
    {"ad":"Askı","baslik":"Askı ölçüsü","ipucu":"Kol uzunluğu ve kanca derinliği.","yer":"sag","sec":[".param-row:has(#rng-Aski_Kolu_Uzunlugu_mm)","#row-Alt_J_Derinlik_mm"],"odak":[0.6,0.05,0.5]},
    {"ad":"Malzeme","baslik":"Malzeme","ipucu":"PETG darbeye ve ısıya dayanıklı.","yer":"alt","sec":[".sub-grid:has(#sel-material)"],"odak":[0.15,0.7,0.5]},
  ],

  // Aracın şablon listesi bir açılır kutu; tek tıkla tam askı olarak sunulur.
  // Vida, cidar ve boşluk şablondan gelir; masa kalınlığı her pakette açıkça
  // yazılır ki aynı şablona dönen paket de onu geri alsın.
  hazirlar: [
    { ad: "Modüler ray", alt: "Kulaklık, cep, kablo", alanlar: { "preset-selector": "moduler_istasyon", "num-Maks_Masa_Kalinligi_mm": 42 } },
    { ad: "Çift kanca", alt: "Kulaklık ve çanta", alanlar: { "preset-selector": "cift_j_istasyon", "num-Maks_Masa_Kalinligi_mm": 42 } },
    { ad: "Çanta kancası", alt: "Derin alt kanca", alanlar: { "preset-selector": "derin_canta_j", "num-Maks_Masa_Kalinligi_mm": 45 } },
    { ad: "Kafes askı", alt: "Ağır yük", alanlar: { "preset-selector": "aero_truss_agir", "num-Maks_Masa_Kalinligi_mm": 55 } },
    { ad: "Kulaklık askısı", alt: "Tek kulaklık", alanlar: { "preset-selector": "standart_studyo", "num-Maks_Masa_Kalinligi_mm": 42 } },
    { ad: "İnce masa", alt: "22 mm tabla", alanlar: { "preset-selector": "ince_masa_kompakt", "num-Maks_Masa_Kalinligi_mm": 22 } },
  ],

  // Başlık ve düğmelerdeki teknik adlar — okunur adla gösterilir
  ceviri: {
      "Askı Gövde Mimarisi Seçimi": "Model",
      "C-Gövde & Askı Parametreleri": "Ölçüler",
      "Montaj Hareketi & Üretim Girdisi": "Malzeme",
      "ŞABLON": "Hazır model",
  },

  gizle: [
    ".status-cluster",
    ".mode-switch-group",
    ".param-row:has(#num-Kelepce_Et_Kalinligi_mm)",
    ".param-row:has(#num-Ic_Kose_Radyus_mm)",
    ".panel-section:has(#num-Dis_Bosluk_Toleransi_mm)",
    ".dual-inline-fields",
    "#btn-reset-defaults",
    '#sel-material option[value="alu6061"]',
    '#sel-material option[value="ss304"]',
    ".hud-top-left",
    ".hud-bottom-left",
    ".hud-bottom-right",
    '[data-display="blueprint"]',
    '[data-display="xray"]',
    '[data-display="wireframe"]',
    ".panel-right",
    "#antet-modal",
    // Sadeleştirme: kamera, kesit ve gösterim araçları müşteriye kapalı
    ".topbar-controls .seg-group",
    ".hud-top-right",
    ".param-row:has(#rng-Sikma_Pozisyonu_pct)",
    // Masa kalınlığı hazır paketten gelir (42 mm; "İnce masa" 22 mm); müşteri ölçmesin
    ".param-row:has(#rng-Maks_Masa_Kalinligi_mm)",
    ".toggle-grid",
    ".param-desc",
    ".section-idx",
    // Şablon listesi yerine hazır paketler
    ".preset-wrap",
    // Başlık çubuğunda müşteriye kalan bir şey yok
    ".topbar",
  ],

  // Sade görünümde kapalı duran ayrıntı ayarları. Müşteri "Tüm ayarlar"
  // derse açılır; atölye kipinde hep açıktır ve sipariş metnine her
  // durumda girer.
  gelismis: [
    ".param-row:has(#num-Aparat_Eni_mm)",
    // Gövde biçimi hazır paketlerle seçilir; elle değiştirmek ayrıntı
    ".arch-grid",
  ],

  gruplar: [{ kap: ".arch-grid", oz: "data-style", etiket: "Model" }],

  durumHaric: ["preset-selector"],

  etiketler: {
    Maks_Masa_Kalinligi_mm: "Masa kalınlığı (en fazla)",
    Aparat_Eni_mm: "Gövde genişliği",
    Aski_Kolu_Uzunlugu_mm: "Askı kolu uzunluğu",
    Alt_J_Derinlik_mm: "Alt kanca derinliği",
    Sikma_Pozisyonu_pct: "Sıkma konumu (önizleme)",
    material: "Malzeme",
    Kenar_Kurgusu: "Masa kenarı kurgusu",
    Telefon_Yonu: "Telefon standı yönü",
    Cep_Ic_Genislik_mm: "Cep iç eni",
    Cep_Ic_Derinlik_mm: "Cep iç derinliği",
    Cep_Ic_Yukseklik_mm: "Cep iç yüksekliği",
    Telefon_Kalinlik_mm: "Telefon kalınlığı (kılıflı)",
    Telefon_Genislik_mm: "Telefon eni (kılıflı)",
    Telefon_Aci_deg: "Telefon standı eğimi",
    Kablo_Sayisi: "Kablo yuvası sayısı",
    Kablo_Capi_mm: "Kablo kalınlığı",
    Kulaklik_Kol_mm: "Kulaklık kancası boyu",
    Kulaklik_Eni_mm: "Kulaklık kancası eni",
    Bardak_Capi_mm: "Bardak çapı",
    Pano_Genislik_mm: "Pano eni",
    Saat_Sarj_Capi_mm: "Saat şarj diski çapı",
  },
  birimler: {
    Maks_Masa_Kalinligi_mm: "mm",
    Aparat_Eni_mm: "mm",
    Aski_Kolu_Uzunlugu_mm: "mm",
    Alt_J_Derinlik_mm: "mm",
    Cep_Ic_Genislik_mm: "mm",
    Cep_Ic_Derinlik_mm: "mm",
    Cep_Ic_Yukseklik_mm: "mm",
    Telefon_Kalinlik_mm: "mm",
    Telefon_Genislik_mm: "mm",
    Telefon_Aci_deg: "°",
    Kablo_Sayisi: "adet",
    Kablo_Capi_mm: "mm",
    Kulaklik_Kol_mm: "mm",
    Kulaklik_Eni_mm: "mm",
    Bardak_Capi_mm: "mm",
    Pano_Genislik_mm: "mm",
    Saat_Sarj_Capi_mm: "mm",
  },
  gorunenEtiket: ".param-code",

  // Modül ölçüleri her modülün kendi satırında (ozetEk); genel değerler yazılmaz
  ozetHaric: ["Sikma_Pozisyonu_pct", "desk-preview", "exploded", "Cep_Ic_Genislik_mm", "Cep_Ic_Derinlik_mm", "Cep_Ic_Yukseklik_mm", "Telefon_Kalinlik_mm", "Telefon_Genislik_mm", "Telefon_Aci_deg", "Kablo_Sayisi", "Kablo_Capi_mm", "Kulaklik_Kol_mm", "Kulaklik_Eni_mm", "Bardak_Capi_mm", "Saat_Sarj_Capi_mm"],

  olcum: {
    kutleG: { sec: "#val-total-cost", desen: "([\\d.]+)\\s*g" },
    sureSaat: { sec: "#val-total-cost", desen: "([\\d.]+)\\s*dk", carpan: 1 / 60 },
  },

  // Modül listesi form alanında durmaz: kayıtla ayrıca taşınır, özete yazılır
  durumOku: function () {
    var k = window.__ADJY_KELEPCE;
    return k ? k.durum() : null;
  },
  durumYaz: function (ek) {
    var k = window.__ADJY_KELEPCE;
    if (k) k.yaz(ek);
    return new Promise(function (r) { setTimeout(r, 150); });
  },
  ozetEk: function () {
    var k = window.__ADJY_KELEPCE;
    return k ? k.ozet() : [];
  },

  hazirMi: function () {
    var el = document.getElementById("val-safe-load");
    return !!el && el.textContent.indexOf("N)") !== -1;
  },
};

// Ölçü çizgileri (../_adjy/olcu.js): ölçülecek model
window.ADJY_ARAC = window.ADJY_ARAC || {};
window.ADJY_ARAC.olcuCizgisi = {
    kok: function (sahne) {
      var gruplar = sahne.children.filter(function (c) { return c.isGroup; });
      return gruplar[gruplar.length - 1] || null;
    },
  };
