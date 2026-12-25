/* Alev masa lambası — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_LAMBA; }

  window.ADJY_ARAC = {
    id: "alev-lamba",
    // 7 temel rengin yanında bu ürüne özel kalanlar
    renkEk: ["Krem", "Pudra pembe", "Buz mavi"],
    ad: "Alev Masa Lambası",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir lambayla başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Biçim", baslik: "Alev, damla ya da sarmal", ipucu: "Dilimleri ve dönüşünü ayarlayın; ışığı açıp bakın.", yer: "sol", sec: ["#grup-bicim .param-row"], odak: [0.5, 0.2, 0.62], ag: "^govde" },
      { ad: "Ölçü", baslik: "Boy ve genişlik", ipucu: "Kaide, lamba devrilmeyecek genişlikte kendiliğinden kurulur.", yer: "sag", sec: ["#grup-olcu .param-row"], odak: [0.9, 0.5, 0.5] },
      { ad: "Renk", baslik: "Gövde ve kaide rengi", ipucu: "Açık tonlar ışığı geçirir; koyu tonlarda ışık yalnız yarıklardan çıkar.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.5, 0.2, 0.05], ag: "^kaide" },
    ],
    hazirSecici: "[data-hazir]",

    // Atölye paneli (et kalınlığı, geçme payı, ampul boşluğu, STL) müşteriye kapalı
    gizle: [".yb-atolye"],
    devreDisiAtla: true,
    etiketler: {
      "av-bicim": "Biçim", "av-dilim": "Dilim sayısı", "av-burgu": "Burgu", "av-boy": "Lamba boyu", "av-en": "Genişlik",
      "av-renk-govde": "Gövde rengi", "av-renk-kaide": "Kaide rengi",
    },
    birimler: { "av-burgu": "%", "av-boy": "mm", "av-en": "mm" },

    // İnce gövde: 3 çevre, dolgusuz
    baski: [{ ad: "govde", sinif: "kap" }, { ad: "kaide", ayar: { sparse_infill_density: "10%" } }],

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
