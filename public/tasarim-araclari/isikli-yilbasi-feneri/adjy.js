/* Işıklı yılbaşı feneri — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_YF; }

  window.ADJY_ARAC = {
    id: "isikli-yilbasi-feneri",
    renkDar: true,
    // 7 temel rengin yanında bu ürüne özel kalanlar
    renkEk: ["Çam yeşili", "Altın"],
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    // odak: modelin kutusunda [x, y, z] kesirleri; ön yüz y ≈ 0 (kamera −Y'de)
    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir fenerle başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Motif", baslik: "Pencere motifi", ipucu: "Işık motif kesiklerinden süzülür.", yer: "sol", sec: ["#grup-desen .param-row"], odak: [[0.5, 0.04, 0.5], [0.96, 0.5, 0.45]], ag: "^pano-(sag|arka|sol)$" },
      { ad: "Yazı", baslik: "İsim plakası", ipucu: "Yazın, sonra plakada sürükleyin.", yer: "sag", sec: ["#grup-yazi .param-row"], odak: [0.5, 0.04, 0.27], yazilar: ["yf-isim", "yf-alt"], ag: "^pano-on$" },
      { ad: "Ölçü", baslik: "Fenerin ölçüsü", ipucu: "Çay mumu LED her ölçüye sığar.", yer: "sag", sec: ["#grup-olcu .param-row"], odak: [0.95, 0.06, 0.07] },
      { ad: "Renk", baslik: "Rengi seçin", ipucu: "Koyu renkte ışık daha belirgin.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.5, 0.25, 0.8], ag: "^(govde|cati)$" },
    ],
    hazirSecici: "[data-hazir]",

    // Yazının yer/boy alanlarını 2B düzenleyici yazar
    gizle: [".yb-atolye", "#satir-yazi-yer"],
    gelismis: ["#satir-tohum", "#satir-yogun"],
    devreDisiAtla: true,
    kutularHep: true,
    etiketler: {
      "yf-isim": "İsim", "yf-alt": "Alt satır", "yf-govde": "Gövde",
      "yf-isim-x": "İsim yatay konum", "yf-isim-y": "İsim dikey konum", "yf-isim-s": "İsim boyu",
      "yf-alt-x": "Alt satır yatay konum", "yf-alt-y": "Alt satır dikey konum", "yf-alt-s": "Alt satır boyu",
    },
    birimler: {
      "yf-isim-x": "mm", "yf-isim-y": "mm", "yf-isim-s": "%",
      "yf-alt-x": "mm", "yf-alt-y": "mm", "yf-alt-s": "%",
    },

    // 2B yerleşim: isim plakasında yazıyı sürükleme, köşeden büyütme
    yerlesim2b: {
      adim: "Yazı",
      baslik: "Yazıyı plakada sürükleyin",
      yuz: function () {
        var y = d() && d().yerlesim && d().yerlesim();
        return y ? { w: y.w, h: y.h, guvenli: y.guvenli } : null;
      },
      ogeler: (function () {
        function kutu(ad) {
          return function () {
            var y = d() && d().yerlesim && d().yerlesim();
            return y && y.ogeler[ad] ? y.ogeler[ad].kutu : null;
          };
        }
        function deger(id) { var e = document.getElementById(id); return e ? e.value : ""; }
        return [
          { id: "isim", ad: "İsim", x: "yf-isim-x", y: "yf-isim-y", s: "yf-isim-s", yazi: "yf-isim", kutu: kutu("isim"), metin: function () { return deger("yf-isim"); } },
          { id: "alt", ad: "Alt satır", x: "yf-alt-x", y: "yf-alt-y", s: "yf-alt-s", yazi: "yf-alt", kutu: kutu("alt"), metin: function () { return deger("yf-alt"); } },
        ];
      })(),
    },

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
