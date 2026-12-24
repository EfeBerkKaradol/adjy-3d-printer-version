/* Modüler masa istasyonu — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_MI; }

  window.ADJY_ARAC = {
    id: "masa-istasyonu",
    ad: "Modüler Masa İstasyonu",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    // Model kutusu: x sağa, y arkaya, z yukarı; isimlik tabanın ön yüzünde
    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir istasyonla başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Modüller", baslik: "Modülleri dizin", ipucu: "Modelde bir modüle dokunun, yerine başkasını seçin.", yer: "sag", sec: ["#grup-modul .param-row", "#mi-not"], odak: [0.5, 0.5, 0.45], ag: "^(modul|vurgu)" },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Taban, modüller ve vurgu parçaları.", yer: "alt", sec: ["#grup-renk .param-row", "#mi-vurgu-not"], odak: [0.95, 0.1, 0.06], ag: "^taban" },
      { ad: "İsim", baslik: "Ön yüze isim", ipucu: "Kabartma harfler, vurgu renginde.", yer: "sol", sec: ["#grup-isim .param-row"], odak: [0.5, 0, 0.03], yazilar: ["mi-yazi"], ag: "^(isimlik|harf)" },
    ],
    hazirSecici: "[data-hazir]",

    // Atölye paneli (kızak payı, ölçüler, STL) müşteriye kapalı
    gizle: [".yb-atolye"],
    // Kurulu olmayan yuvalar devre dışı: özete girmez
    devreDisiAtla: true,
    etiketler: {
      "mi-adet": "Yuva sayısı",
      "mi-y1": "1. yuva", "mi-y2": "2. yuva", "mi-y3": "3. yuva", "mi-y4": "4. yuva",
      "mi-renk-taban": "Taban rengi",
      "mi-renk-modul": "Modül rengi",
      "mi-renk-vurgu": "Vurgu rengi",
      "mi-yazi": "Ön yüzdeki isim",
      "mi-tip": "Yazı tipi",
    },

    // 2 çevre yeter: direk yan yatık basılır, yük katman boyunca taşınır
    baski: [
      { ad: "isimlik|harf", sinif: "levha" },
      { ad: ".", sinif: "saglam", ayar: { wall_loops: "2", sparse_infill_density: "10%", top_shell_layers: "4", bottom_shell_layers: "3" } },
    ],

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Ölçü", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    // Ölçü çizgileri ve renkli baskı paketi: yalnız "model" grubu
    // (kulaklık, telefon, kalem gibi eşyalar bu grubun dışında: basılmaz)
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
