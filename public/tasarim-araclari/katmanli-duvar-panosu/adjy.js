/* Katmanlı yuvarlak duvar panosu — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_KD; }
  var etiketler = { "kd-bicim": "Desen", "kd-doku": "Yüzey", "kd-desen": "Desen numarası", "kd-cap": "Çap", "kd-kat": "Kat sayısı", "kd-don": "Döndürme" };
  for (var i = 1; i <= 6; i++) etiketler["kd-renk-" + i] = i + ". kat rengi";

  window.ADJY_ARAC = {
    id: "katmanli-duvar-panosu",
    renkEk: ["Ceviz", "Altın"],
    // 7 temel rengin yanında bu ürüne özel kalanlar
    ad: "Katmanlı Yuvarlak Duvar Panosu",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir panoyla başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Desen", baslik: "Desen ve yüzey", ipucu: "Numarayı değiştirin, aynı desenin yenisi gelsin.", yer: "sol", sec: ["#grup-bicim .param-row"], odak: [0.36, 0, 0.64], ag: "^kat" },
      { ad: "Ölçü", baslik: "Çap, kat ve dönüş", ipucu: "Büyük panolar bölünüp basılır, birleşmiş gönderilir.", yer: "sag", sec: ["#grup-olcu .param-row"], odak: [0.94, 0, 0.5] },
      { ad: "Renk", baslik: "Her kata bir renk", ipucu: "1. kat en arkada.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.6, 0, 0.12], ag: "^kat" },
    ],
    hazirSecici: "[data-hazir]",

    // Atölye paneli (kat kalınlığı, pim payı, STL, şablon) müşteriye kapalı
    gizle: [".yb-atolye"],
    devreDisiAtla: true,
    etiketler: etiketler,
    birimler: { "kd-cap": "mm", "kd-don": "°" },

    // Sırtı tablada ince levhalar; çember yalnız taşıyıcı
    baski: [{ ad: "cember", sinif: "takoz" }, { ad: "kat", sinif: "levha", ayar: { sparse_infill_density: "10%" } }],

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

    // Duvar ve konsol "model" grubunun dışında: ölçülmez, basılmaz
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
