/* Işıklı yılbaşı feneri — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_YF; }

  window.ADJY_ARAC = {
    id: "isikli-yilbasi-feneri",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    // odak: modelin kutusunda [x, y, z] kesirleri; ön yüz y ≈ 0 (kamera −Y'de)
    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir fenerle başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Motif", baslik: "Pencere motifi", ipucu: "Işık motif kesiklerinden süzülür.", yer: "sol", sec: ["#grup-desen .param-row"], odak: [[0.5, 0.04, 0.5], [0.96, 0.5, 0.45]], ag: "^pano-(sag|arka|sol)$" },
      { ad: "Yazı", baslik: "İsim plakası", ipucu: "Türkçe harfler olduğu gibi basılır.", yer: "sag", sec: ["#grup-yazi .param-row"], odak: [0.5, 0.04, 0.27], yazilar: ["yf-isim", "yf-alt"], ag: "^pano-on$" },
      { ad: "Ölçü", baslik: "Fenerin ölçüsü", ipucu: "Çay mumu LED her ölçüye sığar.", yer: "sag", sec: ["#grup-olcu .param-row"], odak: [0.95, 0.06, 0.07] },
      { ad: "Renk", baslik: "Rengi seçin", ipucu: "Koyu renkte ışık daha belirgin.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.5, 0.25, 0.8], ag: "^(govde|cati)$" },
    ],
    hazirSecici: "[data-hazir]",

    gizle: [".yb-atolye"],
    gelismis: ["#satir-tohum", "#satir-yogun"],
    devreDisiAtla: true,
    kutularHep: true,
    etiketler: { "yf-isim": "İsim", "yf-alt": "Alt satır" },

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Fener ölçüsü", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    // Ölçü çizgileri ve renkli baskı paketi: sahnedeki "model" grubu
    // (ışık önizleme kutusu bu grubun dışında, basılmaz)
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
