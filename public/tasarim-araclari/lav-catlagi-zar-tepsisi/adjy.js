/* Lav çatlağı zar tepsisi — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_LT; }

  window.ADJY_ARAC = {
    id: "lav-catlagi-zar-tepsisi",
    renkDar: true,
    ad: "Lav Çatlağı Zar Tepsisi",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Tarz", baslik: "Bir tepsi seçin", ipucu: "Sonra her şeyi değiştirebilirsiniz.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"], odak: [0.22, 0.25, 0.12] },
      { ad: "Biçim", baslik: "Biçim ve ölçü", ipucu: "Çap ve duvar yüksekliği.", yer: "sol", sec: ["#grup-bicim .param-row"], odak: [0.02, 0.5, 0.75] },
      { ad: "Çatlak", baslik: "Çatlaklar", ipucu: "Taş arttıkça çatlaklar sıklaşır.", yer: "sag", sec: ["#grup-catlak .param-row"], odak: [0.78, 0.72, 0.12] },
      { ad: "Rün", baslik: "Rün ve mühür", ipucu: "İşaretlerin altından lav görünür.", yer: "sag", sec: ["#grup-run .param-row"], odak: [0.5, 0.5, 0.12] },
      { ad: "Renk", baslik: "Taş ve lav", ipucu: "Çatlaklardan lav rengi görünür.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.3, 0.75, 0.12] },
    ],

    // Aracın kendi hazır tepsileri
    hazirSecici: "[data-hazir]",
    gizle: [".yb-atolye"],
    // Çatlak genişliği ve desen numarası ince ayar
    gelismis: [".param-row:has(#lt-genis)", ".param-row:has(#lt-tohum)", ".adjy-adim .yb-not:not([id])"],
    kutularHep: true,

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Tepsi ölçüsü", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
