/* Kapı numarası ve isimlik tabelası — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_KT; }

  window.ADJY_ARAC = {
    id: "kapi-tabelasi",
    ad: "Kapı Tabelası",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir tabela seçin", ipucu: "Seçin, sonra adı değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Biçim", baslik: "Tabelanın biçimi", ipucu: "Dikdörtgen, oval, kemer, ev ya da yalnız numara.", yer: "sol", sec: ["#grup-bicim .param-row"], odak: [0.5, 0.97, 0.6] },
      { ad: "Yazı", baslik: "Numara ve isim", ipucu: "Yazın, sonra yerini sürükleyin.", yer: "sol", sec: ["#grup-yazi .param-row"], odak: [[0.5, 0.62, 1], [0.5, 0.3, 1]], yazilar: ["kt-numara", "kt-satir1", "kt-satir2"] },
      { ad: "Simge", baslik: "Bir simge ekleyin", ipucu: "Simge numaranın yanında kabarır.", yer: "sag", sec: ["#grup-simge .param-row"], odak: [0.32, 0.62, 1] },
      { ad: "Ölçü", baslik: "Ölçü ve çerçeve", ipucu: "Büyük numara uzaktan okunur.", yer: "sag", sec: ["#grup-olcu .param-row"], odak: [0.99, 0.5, 0.5] },
      { ad: "Takma", baslik: "Nasıl takılacak?", ipucu: "Vida, bant ya da gizli askı.", yer: "sag", sec: ["#grup-montaj .param-row"], odak: [0.08, 0.5, 1] },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Koyu zeminde açık yazı iyi okunur.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.15, 0.15, 0.8] },
    ],

    // Kendi hazır düğmeleri: küçük resimler bu sırayla eşleşir
    hazirSecici: "[data-hazir]",

    // Mühendislik değerleri sabit; yerleşim alanlarını 2B düzenleyici yazar
    gizle: [".yb-atolye", "#kt-yer-satir", ".param-row:has(#kt-kalin)", ".param-row:has(#kt-kabartma)"],

    // 2B yerleşim: numarayı ve yazıyı tabelanın yüzünde sürükleyerek yerleştirme
    yerlesim2b: {
      adim: "Yazı",
      baslik: "Yerleşim: sürükleyin, köşeden büyütün",
      yuz: function () {
        var y = d() && d().yerlesim && d().yerlesim();
        return y ? { w: y.w, h: y.h, kontur: y.kontur, guvenli: y.guvenli } : null;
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
          { id: "numara", ad: "Numara ve simge", x: "kt-num-x", y: "kt-num-y", s: "kt-num-s", yazi: "kt-numara", kutu: kutu("numara"), metin: function () { return deger("kt-numara") || "Simge"; } },
          { id: "yazi", ad: "Yazı satırları", x: "kt-yazi-x", y: "kt-yazi-y", s: "kt-yazi-s", yazi: "kt-satir1", kutu: kutu("yazi"), metin: function () { return deger("kt-satir1") || deger("kt-satir2"); } },
        ];
      })(),
    },

    kutularHep: true,
    etiketler: {
      "kt-numara": "Kapı numarası",
      "kt-satir1": "Birinci satır",
      "kt-satir2": "İkinci satır",
      "kt-kapi": "Önizleme arka planı",
      "kt-num-x": "Numara yatay konum (mm)",
      "kt-num-y": "Numara dikey konum (mm)",
      "kt-num-s": "Numara boyutu (%)",
      "kt-yazi-x": "Yazı yatay konum (mm)",
      "kt-yazi-y": "Yazı dikey konum (mm)",
      "kt-yazi-s": "Yazı boyutu (%)",
    },

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Tabela ölçüsü", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    // Ölçü çizgileri ve renkli baskı paketi: sahnedeki "model" grubu
    // (kapı önizlemesi bu grubun dışında, basılmaz)
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
