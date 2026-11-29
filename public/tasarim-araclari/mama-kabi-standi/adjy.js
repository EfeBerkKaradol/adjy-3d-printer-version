/* İsimli yükseltilmiş mama kabı standı — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_MK; }

  window.ADJY_ARAC = {
    id: "mama-kabi-standi",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Kaplar", baslik: "Kabınızı ölçün", ipucu: "Tek ya da iki kap seçin. Kabın gövdesini, kenarını ve derinliğini cetvelle ölçüp girin; delik kaba göre açılır, kap kenarıyla standın üstüne oturur.", yer: "sol", sec: ["#grup-kap .param-row"] },
      { ad: "Yükseklik", baslik: "Yüksekliği seçin", ipucu: "Hayvanınızın boyuna uygun hazır yüksekliklerden birini seçin ya da kendiniz ayarlayın. Kabın ağzı göğüs hizasına gelmeli.", yer: "sag", sec: ["#grup-yukseklik .yb-hazirlar", "#grup-yukseklik .param-row"] },
      { ad: "İsim", baslik: "İsmini yazın", ipucu: "İsim standın önündeki levhaya yazılır. Yazı tipini, kabartma ya da oyma olmasını ve iki yanındaki simgeyi seçin.", yer: "sag", sec: ["#grup-isim .param-row"] },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Stand bir renkte, isim ve simgeler ikinci renkte basılır.", yer: "alt", sec: ["#grup-renk .param-row"] },
    ],

    gizle: [".yb-atolye"],
    devreDisiAtla: true,
    kutularHep: true,
    etiketler: {
      "mk-kap-sayi": "Kap sayısı",
      "mk-govde": "Kabın gövde çapı",
      "mk-dudak": "Kabın kenar çapı",
      "mk-derinlik": "Kabın derinliği",
      "mk-yukseklik": "Stand yüksekliği",
      "mk-isim": "İsim",
      "mk-yazi-tipi": "Yazı tipi",
      "mk-yazi-turu": "Yazı",
      "mk-simge": "Simge",
      "mk-renk-govde": "Stand rengi",
      "mk-renk-yazi": "Yazı rengi",
    },

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Stand ölçüsü", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    // Ölçü çizgileri ve renkli baskı paketi: sahnedeki "model" grubu
    // (yarı saydam kaplar bu grubun dışında; baskıya girmez)
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
