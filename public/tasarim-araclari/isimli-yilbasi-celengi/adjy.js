/* İsimli yılbaşı çelengi — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_YC; }

  window.ADJY_ARAC = {
    id: "isimli-yilbasi-celengi",
    renkDar: true,
    renkEk: ["Yeşil", "Altın"],
    ad: "İsimli Yılbaşı Çelengi",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Tarz", baslik: "Bir çelenk seçin", ipucu: "Sonra her şeyi değiştirebilirsiniz.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"], odak: [0.88, 0.68, 0.6] },
      { ad: "İsim", baslik: "Şeritteki isim", ipucu: "Aile adı, isim ya da kısa dilek.", yer: "sol", sec: ["#grup-yazi .param-row"], odak: [0.5, 0.54, 1], yazilar: ["yc-isim"] },
      { ad: "Çelenk", baslik: "Çap ve kokina", ipucu: "Kokinalar yaprakların üstünde kabarır.", yer: "sag", sec: ["#grup-celenk .param-row"], odak: [0.07, 0.42, 0.6] },
      { ad: "Fiyonk", baslik: "Fiyonk ve askı", ipucu: "Askı halkasından kurdele geçer.", yer: "sag", sec: ["#grup-sus .param-row"], odak: [[0.5, 0.13, 1], [0.5, 0.97, 0.5]] },
      { ad: "Renk", baslik: "Renkler", ipucu: "Dört renk tek seferde basılır.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.7, 0.86, 0.8] },
    ],

    // Aracın kendi hazır çelenkleri (çap ve renkler dâhil)
    hazirSecici: "[data-hazir]",
    gizle: [".yb-atolye", "#yc-yer-satir"],
    gelismis: [".param-row:has(#yc-yaprak)", ".adjy-adim .yb-not:not([id])"],
    kutularHep: true,
    etiketler: {
      "yc-isim": "İsim",
      "yc-isim-x": "İsim yatay konum (mm)",
      "yc-isim-y": "İsim dikey konum (mm)",
      "yc-isim-s": "İsim boyutu (%)",
    },

    // 2B yerleşim: ismi şeridin üstünde sürükleyerek yerleştirme
    yerlesim2b: {
      adim: "İsim",
      baslik: "İsmi sürükleyin, köşeden büyütün",
      yuz: function () {
        var y = d() && d().yerlesim && d().yerlesim();
        return y ? { w: y.w, h: y.h, kontur: y.kontur, guvenli: y.guvenli } : null;
      },
      ogeler: [
        {
          id: "isim", ad: "İsim", x: "yc-isim-x", y: "yc-isim-y", s: "yc-isim-s", yazi: "yc-isim",
          kutu: function () {
            var y = d() && d().yerlesim && d().yerlesim();
            return y && y.ogeler.isim ? y.ogeler.isim.kutu : null;
          },
          metin: function () { var e = document.getElementById("yc-isim"); return e ? e.value : ""; },
        },
      ],
    },

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Çelenk ölçüsü", deger: h.olcu }] : [];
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
