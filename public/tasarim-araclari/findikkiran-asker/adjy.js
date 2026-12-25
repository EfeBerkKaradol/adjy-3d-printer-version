/* Fındıkkıran asker — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_FA; }
  function deger(id) { var e = document.getElementById(id); return e ? e.value : ""; }
  function kutular() { var y = d() && d().yerlesim(); return y ? y.kutular : null; }
  var RENK_ALANI = ["ceket", "yelek", "pantolon", "cizme", "sus", "sapka", "sac", "kaide", "yazi"].map(function (b) { return "fa-renk-" + b; });

  // Model kutusu: ön yüz y ≈ 0, kaide altta, şapka üstte; nesne sağda (x ≈ 0,9)
  window.ADJY_ARAC = {
    id: "findikkiran-asker",
    renkEk: ["Altın (ipek)"],
    ad: "Fındıkkıran Asker",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir askerle başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Boy", baslik: "Masaya mı, kapının yanına mı?", ipucu: "“Boylar” düğmesi üç boyu yan yana gösterir.", yer: "sol", sec: ["#grup-boy .param-row"], odak: [0.12, 0.3, 0.05] },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Bir takım seçin; isterseniz tek tek değiştirin.", yer: "sol", sec: ["#grup-renk .param-row"], odak: [0.36, 0.3, 0.5], ag: "^(govde|bacak|kol)$" },
      { ad: "Şapka", baslik: "Şapka", ipucu: "Kalpak, taç ya da tüylü miğfer.", yer: "sag", sec: ["#grup-sapka .param-row"], odak: [0.42, 0.3, 0.92], ag: "^(sapka|sapka-armasi.*)$" },
      { ad: "Yüz", baslik: "Sakal ve yanaklar", ipucu: "", yer: "sag", sec: ["#grup-yuz .param-row"], odak: [0.42, 0.28, 0.7], ag: "^(bas|goz.*|kas.*|biyik.*|sakal.*|disler.*|yanak.*)$" },
      { ad: "Elindeki", baslik: "Elinde ne tutsun?", ipucu: "", yer: "sag", sec: ["#grup-nesne .param-row"], odak: [0.88, 0.2, 0.5], ag: "^nesne$" },
      { ad: "Kaide", baslik: "Kaide ve isim", ipucu: "Yazın, sonra plakada sürükleyin.", yer: "sag", sec: ["#grup-kaide .param-row"], odak: [0.5, 0.1, 0.07], yazilar: ["fa-yazi1", "fa-yazi2"], ag: "^(kaide|plaka)$" },
    ],
    hazirSecici: "[data-hazir]",

    // Atölye paneli (pim payı, duvar, STL) ve yazının yer/boy alanları müşteriye kapalı
    gizle: [".yb-atolye"],
    gelismis: ["#fa-ince"],
    ozetHaric: ["fa-bolge", "fa-y1-x", "fa-y1-y", "fa-y1-boy", "fa-y2-x", "fa-y2-y", "fa-y2-boy"].concat(RENK_ALANI),
    kutularHep: true,
    etiketler: { "fa-yazi1": "İsim", "fa-yazi2": "Alt satır", "fa-nesne": "Elindeki" },

    // Yassı yüz parçaları kabuk kuralıyla; gövdeler hafif dolgulu; pimler sağlam
    baski: [
      { ad: "pim", sinif: "saglam", ayar: { sparse_infill_density: "40%" } },
      { ad: "plaka|yuz", sinif: "levha" },
      { ad: ".", ayar: { sparse_infill_density: "10%" } },
    ],

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Yükseklik", deger: h.olcu }, { ad: "Renkler", deger: h.renkOzeti() }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    // 2B yerleşim: ismi ve yılı kaide plakasında sürükleme (ölçüler Masa boyunun mm'si)
    yerlesim2b: {
      adim: "Kaide",
      baslik: "Yazıyı plakada sürükleyin",
      yuz: function () {
        var y = d() && d().yerlesim();
        return y ? { w: y.w, h: y.h, kontur: y.kontur, guvenli: y.guvenli } : null;
      },
      ogeler: [
        {
          id: "y1", ad: "İsim", x: "fa-y1-x", y: "fa-y1-y", s: "fa-y1-boy", yazi: "fa-yazi1",
          kutu: function () { var k = kutular(); return k && k.y1; },
          gorunur: function () { var k = kutular(); return !!(k && k.y1); },
          metin: function () { return deger("fa-yazi1") || "İsim"; },
        },
        {
          id: "y2", ad: "Alt satır", x: "fa-y2-x", y: "fa-y2-y", s: "fa-y2-boy", yazi: "fa-yazi2",
          kutu: function () { var k = kutular(); return k && k.y2; },
          gorunur: function () { var k = kutular(); return !!(k && k.y2); },
          metin: function () { return deger("fa-yazi2") || "Alt satır"; },
        },
      ],
    },

    // Ölçü çizgileri ve renkli baskı paketi: sahnedeki "model" grubu
    // ("Parçalar" ve "Boylar" önizlemeleri bu grubun dışında, basılmaz)
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
