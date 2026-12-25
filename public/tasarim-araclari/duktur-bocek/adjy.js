/* Duktur Böcek — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_DB; }
  var DESTEK = { enable_support: "1", support_type: "tree(auto)", support_threshold_angle: "28", support_on_build_plate_only: "0", layer_height: "0.16", wall_loops: "2", sparse_infill_density: "10%", top_shell_layers: "5", bottom_shell_layers: "4", brim_type: "outer_only", brim_width: "5" };

  window.ADJY_ARAC = {
    id: "duktur-bocek",
    ad: "Duktur Böcek",
    // 7 temel rengin yanında bu ürüne özel kalanlar
    renkEk: ["Ceviz", "Bordo", "Lacivert"],
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir böcekle başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Karakter", baslik: "Kim olsun?", ipucu: "Duktur, Diva ya da ikisi yan yana.", yer: "sag", sec: ["#grup-karakter .param-row", "#db-boy-not"], odak: [0.5, 0.4, 0.75] },
      { ad: "Kıyafet", baslik: "Önlük mü, forma mı?", ipucu: "Formanın renklerini, deseni, sırt ismini ve numarayı siz seçin.", yer: "sag", sec: ["#grup-kiyafet .param-row"], odak: [0.5, 0.4, 0.55], yazilar: ["db-isim", "db-no", "db-gogus"], ag: "^(duktur-(forma|onluk)|isim)" },
      { ad: "Balon", baslik: "Ne desin?", ipucu: "Boş bırakırsanız balon olmaz.", yer: "sol", sec: ["#grup-balon .param-row"], odak: [0.6, 0.4, 0.8], yazilar: ["db-b1", "db-b2", "db-b3"], ag: "^balon" },
      { ad: "Kaide", baslik: "Neyin üstünde dursun?", ipucu: "Terlik kaide böceğin en büyük korkusu.", yer: "sol", sec: ["#grup-kaide .param-row"], odak: [0.5, 0.1, 0.05], yazilar: ["db-y1"], ag: "^(kaide|kayis)" },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Her renk ayrı basılır, elde birleştirilir.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.5, 0.3, 0.6], ag: "govde" },
    ],
    hazirSecici: "[data-hazir]",

    // Atölye paneli (geçme payı, STL) müşteriye kapalı
    gizle: [".yb-atolye"],
    devreDisiAtla: true,
    etiketler: { "db-kisi": "Karakter", "db-anten": "Anten", "db-tac": "Diva'nın tacı", "db-boy": "Büyüklük", "db-kiyafet": "Duktur'un kıyafeti", "db-desen": "Forma deseni", "db-renk-forma1": "Forma 1. renk", "db-renk-forma2": "Forma 2. renk", "db-isim": "Sırt ismi", "db-no": "Sırt numarası", "db-gogus": "Göğüs yazısı", "db-b1": "Balon", "db-b2": "Balon, ikinci satır", "db-b3": "Duktur'un balonu", "db-kaide": "Kaide", "db-y1": "Kaide yazısı", "db-tip": "Yazı tipi", "db-renk-govde": "Gövde rengi", "db-renk-kabuk": "Kanat ve anten rengi", "db-renk-boa": "Atkı rengi", "db-renk-kaide": "Kaide rengi", "db-renk-kayis": "Terlik bandı rengi", "db-renk-yazi": "Kaide yazısı rengi" },
    birimler: { "db-boy": "%" },

    // Figür parçaları ağaç destekle, düz parçalar desteksiz; ölçüm bu ayarlarla yapıldı
    baski: [
      { ad: "Govde|Kanat|Goz|Diva|Dudak|Atki|Tac|Onluk|Stetoskop|Alin|Forma", ayar: DESTEK },
      { ad: ".", ayar: { layer_height: "0.16", wall_loops: "2", sparse_infill_density: "10%", top_shell_layers: "5", bottom_shell_layers: "4" } },
    ],

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Ölçü", deger: h.olcu }] : [];
    },
    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },
    hazirMi: function () { return !!(d() && d().hazir); },
    olcuCizgisi: { kok: function (sahne) { return sahne.getObjectByName("model") || null; } },
  };
})();
