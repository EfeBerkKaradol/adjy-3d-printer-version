/* Ay küreli lamba — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_LAMBA; }

  window.ADJY_ARAC = {
    id: "ay-kureli-lamba",
    renkDar: true,
    ad: "Ay Küreli Lamba",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir lambayla başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Ayak", baslik: "Ayak biçimi", ipucu: "Kablo ayağın içinden geçer.", yer: "sol", sec: ["#grup-ayak .param-row"], odak: [0.5, 0.35, 0.35], ag: "^ayak" },
      { ad: "Ölçü", baslik: "Ay çapı ve boy", ipucu: "Kaide, lamba devrilmeyecek genişlikte kendiliğinden kurulur.", yer: "sag", sec: ["#grup-olcu .param-row"], odak: [0.95, 0.5, 0.78], ag: "^ay$" },
      { ad: "Renk", baslik: "Ay tonu ve ayak rengi", ipucu: "Kraterler ışık açılınca belirginleşir.", yer: "sag", sec: ["#grup-renk .param-row"], odak: [0.6, 0.3, 0.2] },
      { ad: "Yazı", baslik: "Kaideye isim ya da tarih", ipucu: "Ön yüze oyulur. Boş bırakabilirsiniz.", yer: "alt", sec: ["#grup-yazi .param-row"], odak: [0.5, 0.004, 0.03], yazilar: ["ak-yazi"] },
    ],
    hazirSecici: "[data-hazir]",

    // Atölye paneli (et kalınlığı, geçme payı, STL) müşteriye kapalı
    gizle: [".yb-atolye"],
    devreDisiAtla: true,
    etiketler: {
      "ak-ayak": "Ayak biçimi", "ak-bant": "Bant sayısı", "ak-kanat": "Yaprak sayısı", "ak-cap": "Ay çapı", "ak-boy": "Lamba boyu",
      "ak-renk-ay": "Ay tonu", "ak-renk-ayak": "Ayak rengi", "ak-yazi": "Kaide yazısı",
    },
    birimler: { "ak-cap": "mm", "ak-boy": "mm" },

    // Ay: ince kabuk, 3 çevre, dolgusuz. Ayak: %10 dolgu
    baski: [{ ad: "(^|_)ay(_|$)", sinif: "kap" }, { ad: "ayak", ayar: { sparse_infill_density: "10%" } }],

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Lamba ölçüsü", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    // Ölçü çizgileri ve renkli baskı paketi: sahnedeki "model" grubu
    // (duy, ampul, kablo ve gece odası bu grubun dışında, basılmaz)
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
