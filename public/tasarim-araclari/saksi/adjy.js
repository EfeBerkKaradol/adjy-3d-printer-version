/* Dokulu saksı — mağaza köprüsü ayarı */
window.ADJY_ARAC = {
  id: "saksi",

  // Geniş ekranda model ortada, ayarlar iki yanda (bkz. kopru.css)
  yerlesim: { kap: ".studio-grid", panel: ".panel-left", sahne: ".viewport-panel" },

  // Ayarlar numaralı adımlara ayrılır. yer: adımın modelin neresinde duracağı
  // (sol | sag | alt). sec: o adıma taşınan öğeler. ad: rehber çubuğundaki kısa ad.
  adimlar: [
    {"ad":"Hazır","baslik":"Hazır bir saksı seçin","ipucu":"Beğendiğinizi seçin, sonra ince ayar yapın.","yer":"sol","sec":[".panel-left .preset-row"]},
    {"ad":"Ölçü","baslik":"Ölçü","ipucu":"Çap bitkiye, yükseklik rafa göre.","yer":"sol","sec":[".param-control:has(#rng-Saksi_Capi_mm)",".param-control:has(#rng-Saksi_Yuksekligi_mm)",".param-control:has(#rng-Alt_Tabak_Yukseklik_mm)"],"odak":[[0.5,0.97,1],[0.5,0.05,1]]},
    {"ad":"Doku","baslik":"Doku","ipucu":"Dilim sayısı ve burgu gövdeyi değiştirir.","yer":"sag","sec":[".param-control:has(#rng-Doku_Kanat_Sayisi)",".param-control:has(#rng-Kanat_Derinligi_mm)",".param-control:has(#rng-Burulma_Acisi_Derece)"],"odak":[1,0.55,0.5]},
    {"ad":"Renk","baslik":"Renk","ipucu":"Bir renge dokunun.","yer":"alt","sec":[".panel-left .mat-row"],"odak":[0.15,0.35,0.85]},
  ],

  // Aracın kendi hazır boyları: köprü küçük resimleri bu sırayla bağlar
  hazirSecici: ".preset-row .preset-btn",

  tema: { oznitelik: "data-theme", acik: "light", koyu: "dark", ilk: "dark", dugme: "#btn-theme-toggle" },

  // Müşterinin görmediği her şey: üretim çıktıları, maliyet, tolerans
  gizle: [
    ".header-telemetry",
    ".param-control:has(#num-Kilit_Toleransi_mm)",
    ".param-control:has(#num-Cidar_Kalinligi_mm)",
    "#twist-dfm-note",
    "#vp-lock-readout",
    "#vp-drain-readout",
    '[data-disp="dfm"]',
    '[data-disp="blueprint"]',
    '[data-disp="xray"]',
    '[data-disp="wire"]',
    '[data-asm="sml"]',
    "#sml-overlay-container",
    ".clip-controls",
    ".panel-right",
    "#svg-modal",
    ".range-minmax",
    // Sadeleştirme: kamera, kesit ve gösterim araçları müşteriye kapalı
    ".vp-bar-top",
    ".vp-bar-bottom",
  ],

  // Sade görünümde kapalı duran ayrıntı ayarları. Müşteri "Tüm ayarlar"
  // derse açılır; atölye kipinde hep açıktır ve sipariş metnine her
  // durumda girer.
  gelismis: [
    ".param-control:has(#num-Kanat_Derinligi_mm)",
    ".param-control:has(#num-Alt_Tabak_Yukseklik_mm)",
  ],

  gruplar: [
    { kap: ".preset-row", oz: "data-preset", yazma: true },
    { kap: "#swatch-group", oz: "data-finish", etiket: "Renk" },
    { kap: "#assembly-mode-group", oz: "data-asm", gorunum: true, yazma: true },
    { kap: "#display-mode-group", oz: "data-disp", gorunum: true, yazma: true },
  ],

  etiketler: {
    Saksi_Capi_mm: "Saksı çapı",
    Saksi_Yuksekligi_mm: "Saksı yüksekliği",
    Doku_Kanat_Sayisi: "Dilim sayısı",
    Kanat_Derinligi_mm: "Dilim derinliği",
    Burulma_Acisi_Derece: "Burgu açısı",
    Alt_Tabak_Yukseklik_mm: "Alt tabak yüksekliği",
    material: "Malzeme",
  },
  gorunenEtiket: ".param-tr",

  metinler: [
    { sec: ".panel-left > .panel-section:nth-child(1) .mono-label", metin: "Hazır boylar" },
    { sec: ".controls-scroll > .section-header:first-child .mono-label", metin: "Ölçü ve doku" },
    { sec: ".controls-scroll > .section-header.mt-sm .mono-label", metin: "Malzeme ve renk" },
    { sec: "#btn-reset-params", metin: "Sıfırla" },
    // Hazır saksılar: kısa ad ve ölçü
    { sec: '[data-preset="S"] strong', metin: "Küçük" },
    { sec: '[data-preset="M"] strong', metin: "Orta" },
    { sec: '[data-preset="L"] strong', metin: "Büyük" },
    { sec: '[data-preset="SPIRAL"] strong', metin: "Burgulu" },
    { sec: '[data-preset="PLEATED"] strong', metin: "Yivli" },
  ],

  ozetHaric: ["section", "section-axis", "section-offset", "sale-price", "filament-kg", "pack-cost"],

  olcum: {
    kutleG: { sec: "#kpi-mass", desen: "([\\d.]+)\\s*g" },
    sureSaat: { sec: "#kpi-mass-split", desen: "~\\s*([\\d.]+)\\s*sa" },
  },

  // Hazır saksı tam bir ürün: boyla birlikte rengi de gelir
  hazir: function (o) {
    if (o.uretim) return;
    var RENK = { S: "bone", M: "terracotta", L: "sage", SPIRAL: "charcoal", PLEATED: "mavi" };
    Array.prototype.forEach.call(document.querySelectorAll(".preset-row .preset-btn"), function (b) {
      b.addEventListener("click", function () {
        var r = document.querySelector('#swatch-group [data-finish="' + RENK[b.getAttribute("data-preset")] + '"]');
        if (r) r.click();
      });
    });
  },

  // Sayfadaki ilk değerler örnek metin; gerçek ölçüm model kurulunca yazılır
  hazirMi: function () {
    var el = document.getElementById("inp-sale-price");
    return !!el && /^Oto: \d/.test(el.placeholder || "");
  },
};
