/* Fotoğraflı litofan lamba — mağaza köprüsü ayarı */
window.ADJY_ARAC = {
  id: "litofan-lamba",
  // Litofan duvarı tam dolu basılır: seyrek dolgu ışıkta desen olarak görünür
  baski: [{ ad: "Litofan", sinif: "dolu" }],

  // Geniş ekranda model ortada, ayarlar iki yanda (bkz. kopru.css)
  yerlesim: { kap: ".workspace-grid", panel: ".panel-controls .controls-scroll", sahne: ".viewport-3d-pane", gecis: [".panel-controls"] },

  // Ayarlar numaralı adımlara ayrılır. yer: adımın modelin neresinde duracağı
  // (sol | sag | alt). sec: o adıma taşınan öğeler. ad: rehber çubuğundaki kısa ad.
  // odak: modelin dünya kutusunda [x, y, z] kesirleri (y yukarı, z önü).
  adimlar: [
    {"ad":"Fotoğraf","baslik":"Fotoğrafınızı yükleyin","ipucu":"Kendi fotoğrafınız ya da örneklerden biri.","yer":"sol","sec":[".ctrl-group:has(#Fotograf_Yukle)"],"odak":[0.5,0.6,1.0]},
    {"ad":"Biçim","baslik":"Lambanın biçimi","ipucu":"Silindir, kavisli panel, altıgen ya da ay küre.","yer":"sag","sec":[".segmented-form"],"odak":[1.0,0.75,0.5]},
    {"ad":"Yazı","baslik":"Alt yazı ve tarih","ipucu":"Işık yanınca fotoğrafın altında okunur.","yer":"sol","sec":[".yazi-grubu"],"odak":[0.5,0.2,1.0],"yazilar":["Alt_Yazi","Alt_Tarih"]},
    {"ad":"Ölçü","baslik":"Ölçüyü ayarlayın","ipucu":"Çap ve yükseklik.","yer":"sag","sec":[".controls-scroll > .ctrl-group:has(> .param-field)"],"odak":[0.0,0.5,0.5]},
    {"ad":"Işık","baslik":"Işık ve duy","ipucu":"Duyu seçin, ışığı açıp kapatarak bakın.","yer":"alt","sec":[".backlight-box",".duy-satiri",".dual-mini-grid"],"odak":[0.5,0.05,0.9]},
  ],

  // Tek tıkla tam ürünler (biçim düğmesi önce basılır, alanlar sonra yazılır)
  hazirlar: [
    { ad: "Ay lambası", alt: "Ay yüzeyi", tikla: ['.seg-btn[data-form="Moon_Sphere"]'],
      alanlar: { "preset-specimen-select": "ay_yuzeyi", Duy_Tipi: "USB", Capi_veya_En_mm: 140, Alt_Yazi: "", Alt_Tarih: "", Foto_X: 0, Foto_Y: 0, Foto_Olcek: 100, Yazi_X: 0, Yazi_Olcek: 100 } },
    { ad: "Doğum günü", alt: "Portre silindir", tikla: ['.seg-btn[data-form="Cylinder"]'],
      alanlar: { "preset-specimen-select": "rembrandt_portrait", Duy_Tipi: "E14", Capi_veya_En_mm: 120, Yukseklik_mm: 160, Alt_Yazi: "İyi ki doğdun", Alt_Tarih: "14.12.2026", Foto_X: 0, Foto_Y: 0, Foto_Olcek: 100, Yazi_X: 0, Yazi_Olcek: 100 } },
    { ad: "İstanbul hatırası", alt: "Altıgen fener", tikla: ['.seg-btn[data-form="Hexagon"]'],
      alanlar: { "preset-specimen-select": "galata_bosphorus", Duy_Tipi: "E27", Capi_veya_En_mm: 140, Yukseklik_mm: 170, Alt_Yazi: "İstanbul", Alt_Tarih: "", Foto_X: 0, Foto_Y: 0, Foto_Olcek: 100, Yazi_X: 0, Yazi_Olcek: 100 } },
    { ad: "Dağ manzarası", alt: "Kavisli panel", tikla: ['.seg-btn[data-form="Curved_Panel"]'],
      alanlar: { "preset-specimen-select": "kackar_alpine", Duy_Tipi: "USB", Capi_veya_En_mm: 160, Yukseklik_mm: 130, Alt_Yazi: "Kaçkar", Alt_Tarih: "", Foto_X: 0, Foto_Y: 0, Foto_Olcek: 100, Yazi_X: 0, Yazi_Olcek: 100 } },
    { ad: "Anı küresi", alt: "Fotoğraflı ay", tikla: ['.seg-btn[data-form="Moon_Sphere"]'],
      alanlar: { "preset-specimen-select": "rembrandt_portrait", Duy_Tipi: "E27", Capi_veya_En_mm: 150, Alt_Yazi: "Sevgiyle", Alt_Tarih: "2026", Foto_X: 0, Foto_Y: 0, Foto_Olcek: 100, Yazi_X: 0, Yazi_Olcek: 100 } },
  ],

  // Düğmelerdeki değişken adları — iki kipte de okunur adla gösterilir
  ceviri: {
      "Form_Tipi": "Form",
      "Cylinder": "Silindir",
      "Curved_Panel": "Kavisli panel",
      "Hexagon": "Altıgen",
      "Moon_Sphere": "Ay küre",
      "Ic_Isik_Test_Slider": "Işık önizlemesi",
      "Fotograf_Yukle": "Fotoğrafınız",
      "01 · PARAMETRİK KONTROLLER": "Lambanızı kurun",
  },

  gizle: [
    ".topbar",
    "#build-ms-tag",
    "#active-photo-stats",
    ".param-field:has(#Min_Cidar_mm)",
    ".param-field:has(#Maks_Cidar_mm)",
    ".param-field:has(#Cerceve_Kalinlik_mm)",
    ".param-field:has(#Taban_Gecme_Toleransi_mm)",
    ".dual-mini-grid > div:has(#sel-mesh-quality)",
    ".vp-hud-bottom .hud-chip:nth-child(2)",
    ".vp-hud-bottom .hud-chip:nth-child(3)",
    '.vp-btn[data-view="joint"]',
    ".sheet-bom-pane",
    "#antet-modal",
    "#render-modal",
    '#sel-render-mode option[value="cad_edges"]',
    '#sel-render-mode option[value="xray"]',
    '#sel-render-mode option[value="wireframe"]',
    "label:has(#chk-section-cut)",
    "#rng-section-offset",
    // Sadeleştirme: kamera, kesit ve gösterim araçları müşteriye kapalı
    ".vp-toolbar",
    ".vp-subbar",
    ".kelvin-pills",
    ".param-sub",
    ".lf-yer-satir",
  ],

  // 2B yerleşim: fotoğrafı lambanın önden açınımında sürükleme / büyütme,
  // alt yazıyı bantta kaydırma / büyütme (alanlar main.js'te sınırlanır)
  yerlesim2b: {
    adim: "Fotoğraf",
    baslik: "Fotoğrafı sürükleyin, köşeden büyütün",
    yuz: function () {
      var L = window.__ADJY_LITOFAN;
      var y = L && L.yerlesim && L.yerlesim();
      return y ? { w: y.w, h: y.h, kontur: y.kontur, guvenli: y.guvenli } : null;
    },
    ogeler: (function () {
      function kutu(ad) {
        return function () {
          var L = window.__ADJY_LITOFAN;
          var y = L && L.yerlesim && L.yerlesim();
          return y && y.ogeler[ad] ? y.ogeler[ad].kutu : null;
        };
      }
      function deger(id) { var e = document.getElementById(id); return e ? e.value : ""; }
      return [
        { id: "foto", ad: "Fotoğraf", x: "Foto_X", y: "Foto_Y", s: "Foto_Olcek", kutu: kutu("foto"), metin: "Fotoğraf" },
        { id: "yazi", ad: "Alt yazı", x: "Yazi_X", s: "Yazi_Olcek", yazi: "Alt_Yazi", kutu: kutu("yazi"),
          metin: function () { return (deger("Alt_Yazi") || deger("Alt_Tarih")).toLocaleUpperCase("tr"); } },
      ];
    })(),
  },

  // Sade görünümde kapalı duran ayrıntı ayarları. Müşteri "Tüm ayarlar"
  // derse açılır; atölye kipinde hep açıktır ve sipariş metnine her
  // durumda girer.
  gelismis: [
    ".micro-toggles",
    ".sub-ctrl-row:has(#sel-wrap-mode)",
  ],

  gruplar: [{ kap: ".segmented-form", oz: "data-form", etiket: "Form" }],

  // Müşterinin fotoğrafı: sipariş kaydına girer, atölyede geri yüklenir
  dosyaGirisi: "Fotograf_Yukle",
  // Fotoğraf yüklendiyse örnek seçici yazılmaz; yazılırsa araç örneği
  // yeniden yükleyip müşterinin fotoğrafının üstüne koyar.
  dosyaVarkenAtla: ["preset-specimen-select"],
  // Ay lambası fotoğrafsız üretilir (yüzey koddan): sepette fotoğraf istenmez
  dosyaGereksiz: function () {
    var s = document.getElementById("preset-specimen-select");
    return !!s && s.value === "ay_yuzeyi";
  },

  etiketler: {
    Fotograf_Yukle: "Fotoğraf",
    Capi_veya_En_mm: "Çap / genişlik",
    Yukseklik_mm: "Yükseklik",
    Duy_Tipi: "Duy",
    Alt_Yazi: "Alt yazı",
    Alt_Tarih: "Tarih",
    Foto_X: "Fotoğraf yatay konum (mm)",
    Foto_Y: "Fotoğraf dikey konum (mm)",
    Foto_Olcek: "Fotoğraf boyutu (%)",
    Yazi_X: "Yazı yatay konum (mm)",
    Yazi_Olcek: "Yazı boyutu (%)",
    "wrap-mode": "Fotoğraf yerleşimi",
    "invert-image": "Negatif görüntü",
    "image-contrast": "Kontrast",
    "smooth-pass": "Keskinlik",
    material: "Malzeme",
  },
  birimler: { Capi_veya_En_mm: "mm", Yukseklik_mm: "mm" },

  ozetHaric: [
    "preset-specimen-select",
    "Ic_Isik_Test_Slider",
    "render-mode",
    "studio-lighting",
    "assembly-mode",
    "show-grid",
    "section-cut",
    "section-offset",
  ],

  olcum: {
    kutleG: { sec: "#hud-filament-time", desen: "([\\d.]+)\\s*g" },
    // "5 sa 12 dk" ya da "38 dk"
    sureSaat: {
      oku: function () {
        var el = document.getElementById("hud-filament-time");
        if (!el) return null;
        var t = el.textContent;
        var sa = /(\d+)\s*sa/.exec(t);
        var dk = /(\d+)\s*dk/.exec(t);
        if (!sa && !dk) return null;
        return (sa ? parseInt(sa[1], 10) : 0) + (dk ? parseInt(dk[1], 10) : 0) / 60;
      },
    },
  },

  // İlk model, örnek fotoğraf yüklendikten sonra kurulur
  hazirMi: function () {
    var el = document.getElementById("hud-filament-time");
    return !!el && /\d/.test(el.textContent) && el.textContent.indexOf("--") === -1;
  },

  hazir: function () {
    // Müşteri örnek fotoğrafa dönerse kendi fotoğrafı siparişe girmemeli
    var ornek = document.getElementById("preset-specimen-select");
    if (ornek) {
      ornek.addEventListener("change", function () {
        if (window.ADJY) window.ADJY.dosyalariBirak("Fotograf_Yukle");
      });
    }
  },
};

// Ölçü çizgileri (../_adjy/olcu.js): ölçülecek model. Stüdyo fonu
// (siklorama) ve zemin ilk grupta; lamba son grupta.
window.ADJY_ARAC = window.ADJY_ARAC || {};
window.ADJY_ARAC.olcuCizgisi = {
  kok: function (sahne) {
    var gruplar = sahne.children.filter(function (c) { return c.isGroup; });
    return gruplar.length > 1 ? gruplar[gruplar.length - 1] : null;
  },
};
