/* Süslü Hayvan — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_SH; }
  var ORTAK = { layer_height: "0.16", wall_loops: "2", sparse_infill_density: "10%", top_shell_layers: "5", bottom_shell_layers: "4" };

  window.ADJY_ARAC = {
    id: "suslu-hayvan",
    ad: "Süslü Hayvan",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },
    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir heykelle başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Hayvan", baslik: "Hayvan, boy ve renk", ipucu: "İpek filamentler oymaları parlatır.", yer: "sag", sec: ["#grup-heykel .param-row"], odak: [0.5, 0.4, 0.7], ag: "^heykel" },
      { ad: "Kaide", baslik: "Kaide ve adı", ipucu: "Yazıyı boş bırakırsanız kaide düz kalır.", yer: "sag", sec: ["#grup-kaide .param-row"], odak: [0.5, 0.05, 0.05], yazilar: ["sh-y1"], ag: "^(kaide|yazi)" },
    ],
    hazirSecici: "[data-hazir]",
    // Atölye paneli (geçme payı, STL) müşteriye kapalı
    gizle: [".yb-atolye"],
    devreDisiAtla: true,
    etiketler: { "sh-hayvan": "Hayvan", "sh-boy": "Heykel boyu", "sh-kaide": "Kaide", "sh-y1": "Kaide yazısı", "sh-tip": "Yazı tipi", "sh-renk-heykel": "Heykel rengi", "sh-renk-kaide": "Kaide rengi", "sh-renk-yazi": "Yazı rengi" },
    birimler: { "sh-boy": "mm" },
    baski: [
      { ad: "Heykel", ayar: Object.assign({ enable_support: "1", support_type: "tree(auto)", support_threshold_angle: "18", support_on_build_plate_only: "1", brim_type: "outer_only", brim_width: "5" }, ORTAK) },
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
    // Seçilen hayvanın ağı inmeden "hazır" deme
    hazirMi: function () { return !!(d() && d().hazir && window.__ADJY_SH_CIZILEN === document.getElementById("sh-hayvan").value); },
    olcuCizgisi: { kok: function (sahne) { return sahne.getObjectByName("model") || null; } },
  };
})();
