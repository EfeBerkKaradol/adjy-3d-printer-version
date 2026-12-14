/* PCB elektronik kutusu — mağaza köprüsü ayarı */
window.ADJY_ARAC = {
  id: "pcb-kutu",
  // Devre kutusu: ölçü önemli, yüzey değil (bkz. ../_adjy/renkli.js)
  baski: [{ ad: ".", sinif: "islev", ayar: { sparse_infill_density: "15%" } }],

  // Geniş ekranda model ortada, ayarlar iki yanda (bkz. kopru.css)
  yerlesim: { kap: ".studio-grid", panel: ".left-panel", sahne: ".viewport-stage" },

  // Ayarlar numaralı adımlara ayrılır. yer: adımın modelin neresinde duracağı
  // (sol | sag | alt). sec: o adıma taşınan öğeler. ad: rehber çubuğundaki kısa ad.
  adimlar: [
    {"ad":"Kart","baslik":"Kartınızın ölçüsü","ipucu":"Kartın eni, boyu ve en yüksek parçası.","yer":"sol","sec":[".param-control:has(#rng-pcb-en)",".param-control:has(#rng-pcb-boy)",".param-control:has(#rng-ic-yukseklik)"],"odak":[[1,0.5,0.5],[0.5,1,0.5]]},
    {"ad":"Hava ve USB","baslik":"Havalandırma ve USB","ipucu":"Izgara ve USB deliğini açıp kapatın.","yer":"sag","sec":[".left-panel label.toggle-row","#usb-config-box"],"odak":[[0.5,0.97,0.35],[0.5,0.3,1]]},
    {"ad":"Delikler","baslik":"Yan delikler","ipucu":"Güç, anten ya da düğme deliği ekleyin.","yer":"sag","sec":[".left-panel .io-builder"],"odak":[0.3,0.3,0]},
    {"ad":"Malzeme","baslik":"Malzeme","ipucu":"Kutunun basılacağı malzeme.","yer":"alt","sec":[".material-row"],"odak":[0.08,0.2,0.92]},
  ],

  // Aracın şablon listesi bir açılır kutu; tek tıkla tam kutu olarak sunulur.
  // Ölçüler her pakette açıkça yazılır: aynı şablona dönen paket de ölçüyü geri alsın.
  hazirlar: [
    { ad: "Mini sensör", alt: "52×38 mm kart", alanlar: { "preset-select": "esp32_sensor", "num-pcb-en": 52, "num-pcb-boy": 38, "num-ic-yukseklik": 24 } },
    { ad: "Küçük kart", alt: "69×54 mm kart", alanlar: { "preset-select": "rpi_iot", "num-pcb-en": 69, "num-pcb-boy": 54, "num-ic-yukseklik": 28 } },
    { ad: "Orta kart", alt: "85×56 mm kart", alanlar: { "preset-select": "rpi_iot", "num-pcb-en": 85, "num-pcb-boy": 56, "num-ic-yukseklik": 32 } },
    { ad: "Ethernetli kutu", alt: "120×80 mm kart", alanlar: { "preset-select": "stm32_plc", "num-pcb-en": 120, "num-pcb-boy": 80, "num-ic-yukseklik": 44 } },
    { ad: "Güç kutusu", alt: "150×105 mm kart", alanlar: { "preset-select": "power_psu", "num-pcb-en": 150, "num-pcb-boy": 105, "num-ic-yukseklik": 56 } },
  ],

  // Düğmelerdeki değişken adları — iki kipte de okunur adla gösterilir
  ceviri: {
      "Pirinc_Insert_Tipi": "Vida yuvası",
      "TÜRKÇE CAD PARAMETRELERİ": "Kart ve kutu ölçüsü",
      "DFM PANJUR & G/Ç KESİTLERİ": "Havalandırma ve kesitler",
      "ŞABLON": "Hazır model",
  },

  tema: { oznitelik: "data-theme", acik: "paper", koyu: "dark", ilk: "dark", dugme: "#btn-theme-toggle" },

  // Açma düğmelerinin teknik açıklamaları kısa ve sade
  metinler: [
    { sec: 'label[for="chk-havalandirma"] .toggle-desc', metin: "Kapakta ve yanlarda hava delikleri" },
    { sec: 'label[for="chk-usb"] .toggle-desc', metin: "Kablo için USB deliği" },
  ],

  // Malzeme seçimi üretici panelinde duruyor ama müşterinin seçimi
  musteriAlanlari: ["sel-material"],

  gizle: [
    "#dfm-status-pill",
    "#sku-pill",
    "#btn-theme-toggle",
    "#btn-reset-wall",
    "#dfm-warnings-box",
    ".viewport-telemetry",
    "#btn-inspect-insert",
    '[data-mode="blueprint"]',
    '[data-mode="xray"]',
    '[data-mode="wireframe"]',
    ".right-panel",
    "#blueprint-modal",
    '#sel-material option[value="AL6061"]',
    // Sadeleştirme: kamera, kesit ve gösterim araçları müşteriye kapalı
    ".cad-toolbar.top-overlay",
    ".cad-rig-bar.bottom-overlay",
    ".section-idx",
    "#insert-bore-badge",
    // Şablon listesi yerine hazır paketler; duvar, vida yuvası ve delik
    // mesafesi şablondan gelir, müşteri değiştirmez
    ".preset-group",
    // Ölçü ipuçları teknik. .topbar gizlenmez: sayfa ızgarasında satırı ayrılı,
    // gizlenince sahne 0 yüksekliğe çöker.
    ".param-control .param-hint",
    ".param-control:has(#num-duvar)",
    ".param-control:has(#insert-type-group)",
    ".param-control:has(#num-kenar-mesafe)",
  ],

  // Sade görünümde kapalı duran ayrıntı ayarları. Müşteri "Tüm ayarlar"
  // derse açılır; atölye kipinde hep açıktır ve sipariş metnine her
  // durumda girer.
  gelismis: [
    ".io-builder",
  ],

  gruplar: [{ kap: "#insert-type-group", oz: "data-insert", etiket: "Vida yuvası" }],

  durumHaric: ["preset-select", "sel-io-preset"],

  etiketler: {
    "pcb-en": "Kart genişliği",
    "pcb-boy": "Kart derinliği",
    "ic-yukseklik": "İç yükseklik",
    duvar: "Duvar kalınlığı",
    "kenar-mesafe": "Vida deliği kenar mesafesi",
    havalandirma: "Havalandırma ızgarası",
    usb: "USB kesiti",
    "usb-wall": "USB duvarı",
    "usb-offset": "USB kayması",
    material: "Malzeme",
  },
  birimler: {
    "pcb-en": "mm",
    "pcb-boy": "mm",
    "ic-yukseklik": "mm",
    duvar: "mm",
    "kenar-mesafe": "mm",
    "usb-offset": "mm",
  },
  kutularHep: true,

  ozetHaric: ["explode", "section"],

  // Yan G/Ç kesitleri form alanı değil, bir liste
  durumOku: function () {
    return window.__ADJY_PCB ? { portlar: window.__ADJY_PCB.portlar() } : null;
  },
  durumYaz: function (ek) {
    if (window.__ADJY_PCB && ek && Array.isArray(ek.portlar)) window.__ADJY_PCB.portlariYaz(ek.portlar);
  },
  ozetEk: function () {
    if (!window.__ADJY_PCB) return [];
    var duvar = { front: "ön", back: "arka", left: "sol", right: "sağ" };
    return window.__ADJY_PCB.portlar().map(function (p, i) {
      return {
        ad: "Yan kesit " + (i + 1),
        deger:
          p.label + " — " + (duvar[p.wall] || p.wall) + " duvar, kayma " + p.offsetMm + " mm, " +
          p.width + " × " + p.height + " mm",
      };
    });
  },

  olcum: {
    kutleG: {
      oku: function () {
        var toplam = 0;
        ["m-base-vol", "m-lid-vol"].forEach(function (id) {
          var el = document.getElementById(id);
          var m = el && /([\d.]+)\s*g/.exec(el.textContent);
          if (m) toplam += parseFloat(m[1]);
        });
        return toplam > 0 ? toplam : null;
      },
    },
    // Araç süre yazmıyor; kendi maliyet hesabındaki hızı kullanıyor (18 g/saat)
    sureSaat: {
      oku: function () {
        var k = window.ADJY_ARAC.olcum.kutleG.oku();
        return k ? k / 18 : null;
      },
    },
  },

  hazirMi: function () {
    var el = document.getElementById("m-base-vol");
    return !!el && /\d\s*g/.test(el.textContent) && !!window.__ADJY_PCB;
  },

  // Malzeme seçimi maliyet panelinde duruyor; müşteri için sol panele taşınır
  hazir: function (o) {
    if (o.uretim) return;
    var satir = document.querySelector(".material-row");
    var sol = document.querySelector(".left-panel .panel-section");
    if (satir && sol) sol.appendChild(satir);
  },
};

// Renkli baskı paketi (../_adjy/renkli.js): devre kartı tertibatı
// (kart, bileşenler) basılmaz; yalnız kutu ve kapak.
window.ADJY_ARAC = window.ADJY_ARAC || {};
window.ADJY_ARAC.renkliPaket = {
  haric: function (o) {
    for (var n = o; n; n = n.parent) if (n.name === "PCB_Tertibati") return true;
    return false;
  },
};
