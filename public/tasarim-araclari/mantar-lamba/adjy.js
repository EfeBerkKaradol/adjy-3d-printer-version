/* Mantar masa lambası — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_MN; }

  window.ADJY_ARAC = {
    id: "mantar-lamba",
    // 7 temel rengin yanında bu ürüne özel kalanlar
    renkEk: ["Krem", "Pudra pembe", "Buz mavi"],
    ad: "Mantar Masa Lambası",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir lambayla başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Şapka", baslik: "Şapkanın biçimi", ipucu: "Biçim, yüzey ve etek.", yer: "sol", sec: ["#grup-sapka .param-row"], odak: [0.5, 0.2, 0.86], ag: "^sapka" },
      { ad: "Ölçü", baslik: "Çap ve boy", ipucu: "Kaide, lamba devrilmeyecek genişlikte kendiliğinden kurulur.", yer: "sag", sec: ["#grup-olcu .param-row"], odak: [0.96, 0.5, 0.62] },
      { ad: "Gövde", baslik: "Gövde biçimi", ipucu: "Kablo içinden geçer.", yer: "sag", sec: ["#grup-govde .param-row"], odak: [0.5, 0.42, 0.34], ag: "^govde" },
      { ad: "Renk", baslik: "Üç parça, üç renk", ipucu: "Şapka renkleri ışığı geçiren açık tonlardır.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.5, 0.2, 0.04], ag: "^kaide" },
    ],
    hazirSecici: "[data-hazir]",

    // Atölye paneli (et kalınlığı, geçme payı, ampul boşluğu, STL) müşteriye kapalı
    gizle: [".yb-atolye"],
    devreDisiAtla: true,
    etiketler: {
      "mn-bicim": "Şapka biçimi", "mn-yuzey": "Şapka yüzeyi", "mn-dilim": "Dilim sayısı", "mn-etek": "Etek", "mn-cap": "Şapka çapı", "mn-boy": "Lamba boyu",
      "mn-govde": "Gövde biçimi", "mn-renk-sapka": "Şapka rengi", "mn-renk-govde": "Gövde rengi", "mn-renk-kaide": "Kaide rengi",
    },
    birimler: { "mn-cap": "mm", "mn-boy": "mm" },

    // İnce şapka: 3 çevre, dolgusuz. Kaide: ağırlık için %25 dolgu
    baski: [{ ad: "sapka", sinif: "kap" }, { ad: "kaide", ayar: { sparse_infill_density: "25%" } }],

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
