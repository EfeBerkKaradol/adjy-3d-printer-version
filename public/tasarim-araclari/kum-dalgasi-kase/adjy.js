/* Kum dalgası kase — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_KD; }

  window.ADJY_ARAC = {
    id: "kum-dalgasi-kase",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Biçim", baslik: "Bir kase seçin", ipucu: "Sonra her şeyi değiştirebilirsiniz.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar","#grup-hazir .param-row"], odak: [0.5, 0.5, 0.1] },
      { ad: "Ölçü", baslik: "Ölçü", ipucu: "Ağız çapı ve yükseklik.", yer: "sag", sec: ["#grup-olcu .param-row"], odak: [0.98, 0.5, 0.98] },
      { ad: "Doku", baslik: "Kum dalgaları", ipucu: "Burgu dalgaları gövde boyunca döndürür.", yer: "sag", sec: ["#grup-dalga .param-row"], odak: [0.45, 0.09, 0.5] },
      { ad: "Renk", baslik: "Renk", ipucu: "Tek parça, bu renkte basılır.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.1, 0.5, 0.6] },
    ],

    // Aracın kendi hazır kaseleri (renk dâhil)
    hazirSecici: "[data-hazir]",
    gizle: [".yb-atolye"],
    // Taban oranı ve dalga eğikliği ince ayar
    gelismis: [".param-row:has(#kd-taban-oran)", ".param-row:has(#kd-kayma)", ".adjy-adim .yb-not:not([id])"],
    devreDisiAtla: true,
    kutularHep: true,

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Kase ölçüsü", deger: h.olcu }] : [];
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
