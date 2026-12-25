/* Süslü Kedi — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_SK; }
  var ORTAK = { layer_height: "0.16", wall_loops: "2", sparse_infill_density: "10%", top_shell_layers: "5", bottom_shell_layers: "4" };

  window.ADJY_ARAC = {
    id: "suslu-kedi",
    ad: "Süslü Kedi",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },
    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir kediyle başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Kedi", baslik: "Boyu ve rengi", ipucu: "İpek filamentler oymaları parlatır.", yer: "sag", sec: ["#grup-kedi .param-row"], odak: [0.5, 0.4, 0.7], ag: "^kedi" },
      { ad: "Kaide", baslik: "Kaide ve adı", ipucu: "Yazıyı boş bırakırsanız kaide düz kalır.", yer: "sag", sec: ["#grup-kaide .param-row"], odak: [0.5, 0.05, 0.05], yazilar: ["sk-y1"], ag: "^(kaide|yazi)" },
    ],
    hazirSecici: "[data-hazir]",
    // Atölye paneli (asıl dosya, geçme payı, STL) müşteriye kapalı
    gizle: [".yb-atolye"],
    // Asıl STL yalnız atölyenin bilgisayarında okunur, kayda ve sunucuya girmez
    dosyaHaric: ["sk-asil"],
    devreDisiAtla: true,
    etiketler: { "sk-boy": "Kedi boyu", "sk-kaide": "Kaide", "sk-y1": "Kaide yazısı", "sk-tip": "Yazı tipi", "sk-renk-kedi": "Kedi rengi", "sk-renk-kaide": "Kaide rengi", "sk-renk-yazi": "Yazı rengi" },
    birimler: { "sk-boy": "mm" },
    baski: [
      { ad: "Kedi", ayar: Object.assign({ enable_support: "1", support_type: "tree(auto)", support_threshold_angle: "18", support_on_build_plate_only: "1", brim_type: "outer_only", brim_width: "5" }, ORTAK) },
      { ad: ".", ayar: ORTAK },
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
