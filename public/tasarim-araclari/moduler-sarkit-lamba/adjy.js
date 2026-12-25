/* Modüler sarkıt lamba — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_MS; }

  var etiketler = { "ms-kat": "Abajur sayısı", "ms-kablo": "Kablo rengi" };
  var birimler = {};
  [1, 2, 3].forEach(function (n) {
    var on = n + ". abajur ";
    etiketler["ms-k" + n + "-bicim"] = on + "biçimi";
    etiketler["ms-k" + n + "-yon"] = on + "yönü";
    etiketler["ms-k" + n + "-cap"] = on + "çapı";
    etiketler["ms-k" + n + "-boy"] = on + "yüksekliği";
    etiketler["ms-k" + n + "-desen"] = on + "deseni";
    etiketler["ms-k" + n + "-delik"] = on + "delik boyu";
    etiketler["ms-k" + n + "-renk"] = on + "rengi";
    birimler["ms-k" + n + "-cap"] = "mm";
    birimler["ms-k" + n + "-boy"] = "mm";
  });

  window.ADJY_ARAC = {
    id: "moduler-sarkit-lamba",
    renkDar: true,
    ad: "Modüler Sarkıt Lamba",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir lambayla başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Abajurlar", baslik: "Kaç abajur?", ipucu: "Aynı duya bir, iki ya da üç abajur takılır. Değiştirmek istediğiniz abajura modelde dokunun.", yer: "sol", sec: ["#grup-kat .param-row"], odak: [0.5, 0.5, 0.96] },
      { ad: "Biçim", baslik: "Biçim ve boyut", ipucu: "Seçili abajurun biçimi, yönü ve ölçüsü.", yer: "sag", sec: ["#grup-bicim .param-row"], odak: [0.66, 0.5, 0.3], ag: "^kat" },
      { ad: "Desen", baslik: "Delik deseni ve renk", ipucu: "Işık deliklerden süzülür.", yer: "sag", sec: ["#grup-desen .param-row"], odak: [0.34, 0.5, 0.5] },
      { ad: "Kablo", baslik: "Kablo rengi", ipucu: "Duy ve ampul kutudan çıkar.", yer: "alt", sec: ["#grup-kablo .param-row"] },
    ],
    hazirSecici: "[data-hazir]",

    // Atölye paneli (et kalınlığı, duy payı, köprü, ampul boşluğu, STL) müşteriye kapalı
    gizle: [".yb-atolye"],
    // Kurulu olmayan katın alanları devre dışı: özete girmez
    devreDisiAtla: true,
    etiketler: etiketler,
    birimler: birimler,

    // İnce duvar: 3 çevre, dolgusuz
    baski: [{ ad: "abajur", sinif: "kap", ayar: { wall_loops: "3" } }],

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Lamba ölçüsü", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    // Ölçü çizgileri ve renkli baskı paketi: sahnedeki "model" grubu
    // (duy, ampul, kablo ve gece odası bu grubun dışında, basılmaz)
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
