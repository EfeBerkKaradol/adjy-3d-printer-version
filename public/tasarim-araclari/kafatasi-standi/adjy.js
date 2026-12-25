/* Kuru kafa oyuncu standı — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_KK; }

  window.ADJY_ARAC = {
    id: "kafatasi-standi",
    // 7 temel rengin yanında bu ürüne özel kalanlar
    renkEk: ["Krem", "Altın (ipek)"],
    ad: "Kuru Kafa Oyuncu Standı",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir standla başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Kafa", baslik: "Kafanın biçimi", ipucu: "Yüzey ve çene.", yer: "sag", sec: ["#grup-bicim .param-row"], odak: [0.5, 0.5, 0.7], ag: "^kafa" },
      { ad: "Ölçü", baslik: "Boy ve kol yuvası", ipucu: "Kulaklık tepeye oturur; oyun kolu öndeki yuvaya.", yer: "sag", sec: ["#grup-olcu .param-row", "#grup-kaide .param-row"], odak: [0.5, 0, 0.12], ag: "^(kaide|yuva)" },
      { ad: "İsim", baslik: "İsim plakası", ipucu: "İsim ya da oyuncu adı; boş bırakırsanız plaka olmaz.", yer: "sol", sec: ["#grup-yazi .param-row"], odak: [0.5, 0, 0.08], yazilar: ["kk-yazi"], ag: "^(plaket|harf)" },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Her parça ayrı renkte basılır.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.5, 0.5, 0.4] },
    ],
    hazirSecici: "[data-hazir]",

    // Atölye paneli (ölçüler, STL) müşteriye kapalı
    gizle: [".yb-atolye"],
    devreDisiAtla: true,
    etiketler: {
      "kk-bicim": "Yüzey", "kk-cene": "Çene", "kk-boy": "Stand boyu", "kk-kol": "Oyun kolu yuvası", "kk-kaide": "Kaide biçimi", "kk-yazi": "Plaka yazısı", "kk-tip": "Yazı tipi",
      "kk-renk-kafa": "Kafa rengi", "kk-renk-kaide": "Kaide rengi", "kk-renk-yuva": "Kol yuvası rengi", "kk-renk-yazi": "Yazı rengi",
    },
    birimler: { "kk-boy": "mm" },

    baski: [
      { ad: "plaka|plaket|harf", sinif: "levha" },
      { ad: "yuva", ayar: { wall_loops: "3" } },
      // Kafa ve kaide: 3 çevre, yıldırım dolgu yalnız tavanları taşır
      { ad: "kafa|kaide", ayar: { wall_loops: "3", sparse_infill_pattern: "lightning", sparse_infill_density: "10%" } },
    ],

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Stand ölçüsü", deger: h.olcu }] : [];
    },
    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },
    hazirMi: function () { return !!(d() && d().hazir); },
    olcuCizgisi: { kok: function (sahne) { return sahne.getObjectByName("model") || null; } },
  };
})();
