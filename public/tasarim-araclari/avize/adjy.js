/* Parametrik avize — mağaza köprüsü ayarı */
window.ADJY_ARAC = {
  id: "avize",

  // Geniş ekranda model ortada, ayarlar iki yanda (bkz. kopru.css)
  yerlesim: { kap: ".main-grid", panel: ".left-rail", sahne: "#viewport-container" },

  // Ayarlar numaralı adımlara ayrılır. yer: adımın modelin neresinde duracağı
  // (sol | sag | alt). sec: o adıma taşınan öğeler. ad: rehber çubuğundaki kısa ad.
  adimlar: [
    {"ad":"Ölçü","baslik":"Ölçü","ipucu":"Çapı ve boyu odanıza göre seçin.","yer":"sol","sec":[".param-row:has(#rng-Avize_Capi_mm)",".param-row:has(#rng-Avize_Yuksekligi_mm)"],"odak":[1,0.45,0.5]},
    {"ad":"Duy","baslik":"Duy ve malzeme","ipucu":"Ampulünüze uyan duyu seçin.","yer":"sol","sec":[".left-rail > .panel-section:nth-child(2) > .param-row",".left-rail > .adjy-malzeme"],"odak":[0.5,1,0.5]},
    {"ad":"Biçim","baslik":"Biçim","ipucu":"Dalga, burgu ve dilim sayısı.","yer":"sag","sec":[".param-row:has(#rng-Dalga_Frekansi)",".param-row:has(#rng-Burulma_Derecesi)",".param-row:has(#rng-Kanat_Sayisi)"],"odak":[0.5,0.4,1]},
    {"ad":"Işık","baslik":"Işığı deneyin","ipucu":"Yalnız önizleme: yanınca nasıl görünür?","yer":"alt","sec":[".left-rail .dual-toggles",".param-row:has(#rng-light-power)"],"odak":[0.5,0.5,0.5]},
  ],

  // Tek tıkla bitmiş avize: ölçü, biçim, duy ve malzeme birlikte
  hazirlar: [
    { ad: "Klasik", alt: "Dalgalı, E27", tikla: ['[data-duy="E27_40mm"]'], alanlar: { "rng-Avize_Capi_mm": 195, "rng-Avize_Yuksekligi_mm": 205, "rng-Dalga_Frekansi": 2.0, "rng-Burulma_Derecesi": 110, "rng-Kanat_Sayisi": 36, "material-selector": "PLA_WARM" } },
    { ad: "Başucu", alt: "Küçük, E14", tikla: ['[data-duy="E14_28mm"]'], alanlar: { "rng-Avize_Capi_mm": 148, "rng-Avize_Yuksekligi_mm": 165, "rng-Dalga_Frekansi": 1.5, "rng-Burulma_Derecesi": 75, "rng-Kanat_Sayisi": 24, "material-selector": "PLA_WARM" } },
    { ad: "Plise", alt: "Büyük, sık dilim", tikla: ['[data-duy="E27_40mm"]'], alanlar: { "rng-Avize_Capi_mm": 236, "rng-Avize_Yuksekligi_mm": 235, "rng-Dalga_Frekansi": 2.5, "rng-Burulma_Derecesi": 145, "rng-Kanat_Sayisi": 54, "material-selector": "PLA_SILK_PEARL" } },
    { ad: "Fener", alt: "Sade silindir", tikla: ['[data-duy="E27_40mm"]'], alanlar: { "rng-Avize_Capi_mm": 170, "rng-Avize_Yuksekligi_mm": 220, "rng-Dalga_Frekansi": 1.0, "rng-Burulma_Derecesi": 45, "rng-Kanat_Sayisi": 20, "material-selector": "PETG_TRANSLUCENT" } },
    { ad: "Burgu", alt: "Sert dönüş", tikla: ['[data-duy="E27_40mm"]'], alanlar: { "rng-Avize_Capi_mm": 210, "rng-Avize_Yuksekligi_mm": 200, "rng-Dalga_Frekansi": 3.0, "rng-Burulma_Derecesi": 220, "rng-Kanat_Sayisi": 30, "material-selector": "PLA_WARM" } },
  ],
  hazirIpucu: "Tek tıkla hazır avize.",

  // Düğmelerdeki değişken adları — iki kipte de okunur adla gösterilir
  ceviri: {
      "Duy_Tipi": "Duy tipi",
      "01 / GEOMETRİ PARAMETRELERİ": "Ölçü ve biçim",
      "02 / DUY BİLEZİĞİ & TERMAL TAHLİYE": "Duy",
      "03 / İÇ AYDINLATMA & KESİT ANALİZİ": "Işık önizlemesi",
      "ŞABLON": "Hazır model",
  },

  // Malzeme seçimi üretici panelinde duruyor ama müşterinin seçimi
  musteriAlanlari: ["material-selector"],

  gizle: [
    // Eski şablon seçimi yerine hazirlar. .topbar gizlenmez: .workbench-shell
    // ızgarasının ilk satırı (52px) ona ayrılı, gizlenince sahne o satıra çöker.
    ".preset-wrap",
    ".status-cluster",
    '[data-view="bed"]',
    ".param-row:has(#num-Cidar_Kalinligi_mm)",
    ".param-row:has(#num-Isi_Tahliye_Delik_Sayisi)",
    "#collar-fitment-readout",
    ".toggle-line:has(#chk-support-free-lock)",
    ".toggle-line:has(#chk-clip-enable)",
    ".param-row:has(#rng-clip-offset)",
    '[data-mode="overhang"]',
    '[data-mode="xray"]',
    '[data-mode="wire"]',
    ".telemetry-hud",
    ".right-rail",
    "#antet-modal",
    // Sadeleştirme: kamera, kesit ve gösterim araçları müşteriye kapalı
    ".topbar-controls .seg-group",
    ".viewport-mode-bar",
    ".range-ticks",
    ".mono-sub",
    ".mono-unit",
  ],

  // Sade görünümde kapalı duran ayrıntı ayarları. Müşteri "Tüm ayarlar"
  // derse açılır; atölye kipinde hep açıktır ve sipariş metnine her
  // durumda girer.
  gelismis: [
    ".param-row:has(#num-Kanat_Sayisi)",
    ".panel-section:has(#chk-light-on)",
  ],

  gruplar: [{ kap: ".duy-selector", oz: "data-duy", etiket: "Duy tipi" }],

  // Hazır şablon kaydedilmez: değerleri alanların kendisi taşıyor ve
  // şablon elle değişiklikten sonra da eski adını göstermeye devam ediyor.
  durumHaric: ["preset-selector"],

  etiketler: {
    Avize_Capi_mm: "Avize çapı",
    Avize_Yuksekligi_mm: "Avize yüksekliği",
    Dalga_Frekansi: "Dalga sıklığı",
    Burulma_Derecesi: "Burgu açısı",
    Kanat_Sayisi: "Dilim sayısı",
    "material-selector": "Malzeme",
  },
  birimler: {
    Avize_Capi_mm: "mm",
    Avize_Yuksekligi_mm: "mm",
    Dalga_Frekansi: "x",
    Burulma_Derecesi: "°",
    Kanat_Sayisi: "adet",
  },
  gorunenEtiket: ".param-label",

  ozetHaric: ["light-power", "clip-offset", "light-on", "show-fixture", "clip-enable", "support-free-lock"],

  olcum: {
    kutleG: { sec: "#bom-net-mass", desen: "([\\d.]+)\\s*g" },
    sureSaat: { sec: "#bom-print-time", desen: "([\\d.]+)\\s*saat" },
  },

  hazirMi: function () {
    var el = document.getElementById("bom-net-mass");
    var m = document.getElementById("material-selector");
    return !!el && /\d/.test(el.textContent) && !!m && m.options.length > 0;
  },

  // Malzeme seçimi üretim reçetesinin içinde duruyor; müşteri için sol
  // raya taşınır. Düğümün kendisi taşındığı için dinleyicileri korunur.
  hazir: function (o) {
    if (o.uretim) return;
    var secim = document.getElementById("material-selector");
    var sol = document.querySelector(".left-rail");
    if (!secim || !sol) return;
    var kutu = document.createElement("div");
    kutu.className = "panel-section adjy-malzeme";
    var baslik = document.createElement("label");
    baslik.setAttribute("for", "material-selector");
    baslik.className = "adjy-etiket";
    baslik.textContent = "Malzeme";
    kutu.appendChild(baslik);
    kutu.appendChild(secim);
    sol.insertBefore(kutu, sol.children[2] || null);
  },
};

// Ölçü çizgileri (../_adjy/olcu.js): ölçülecek model
window.ADJY_ARAC = window.ADJY_ARAC || {};
window.ADJY_ARAC.olcuCizgisi = {
    kok: function (sahne) {
      var gruplar = sahne.children.filter(function (c) { return c.isGroup; });
      var kok = gruplar[gruplar.length - 1];
      if (!kok) return null;
      return kok.children.find(function (c) { return c.isMesh && !c.isLineSegments; }) || kok;
    },
  };
