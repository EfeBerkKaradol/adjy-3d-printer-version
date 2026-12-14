/* Kum tepesi kabartma pano — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_KP; }

  window.ADJY_ARAC = {
    id: "kum-tepesi-pano",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Manzara", baslik: "Bir çöl seçin", ipucu: "Hazır manzara seçin ya da yenisini üretin.", yer: "sol", sec: ["#grup-manzara .yb-hazirlar","#grup-manzara .param-row"], odak: [0.5, 0.55, 0.85] },
      { ad: "Rüzgâr", baslik: "Rüzgâr", ipucu: "Tepeler rüzgârın yönüne yayılır.", yer: "sag", sec: ["#grup-ruzgar .param-row"], odak: [0.28, 0.72, 0.75] },
      { ad: "Ölçü", baslik: "Ölçü", ipucu: "Genişlik, derinlik ve tepe yüksekliği.", yer: "sag", sec: ["#grup-olcu .param-row"], odak: [1, 0.02, 0.4] },
      { ad: "Doku", baslik: "Doku ve çerçeve", ipucu: "Dalgacıklar ışıkta belirginleşir.", yer: "sag", sec: ["#grup-doku .param-row"], odak: [0.01, 0.5, 0.6] },
      { ad: "Renk", baslik: "Renk", ipucu: "Tek parça, bu renkte basılır.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.72, 0.3, 0.7] },
    ],

    // Aracın kendi hazır manzaraları (ölçü ve renk dâhil)
    hazirSecici: "[data-hazir]",
    gizle: [".yb-atolye"],
    // Desen numarası, sırt kıvrımı ve kayma yüzü ince ayar ("Yeni çöl" düğmesi açık kalır)
    gelismis: [
      ".param-row:has(#kp-desen)",
      ".param-row:has(#kp-kivrim)",
      ".param-row:has(#kp-kayma)",
      ".adjy-adim .yb-not:not([id])",
    ],
    devreDisiAtla: true,
    kutularHep: true,

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Pano ölçüsü", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    // Ölçü çizgileri ve renkli baskı paketi: sahnedeki "model" grubu
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
