/* Ses dalgası plaketi — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_SD; }

  window.ADJY_ARAC = {
    id: "ses-dalgasi-plaketi",
    renkDar: true,
    ad: "Ses Dalgası Plaketi",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir plaket seçin", ipucu: "Seçin, sonra yazıyı değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Ses", baslik: "Sesinizi kaydedin", ipucu: "Birkaç saniye yeter; ses gönderilmez.", yer: "sol", sec: ["#grup-ses .param-row"], odak: [0.3, 0.74, 0.35] },
      { ad: "Dalga", baslik: "Dalga ve yazı", ipucu: "Yazın, sonra yerini sürükleyin.", yer: "sol", sec: ["#grup-dalga .param-row"], odak: [[0.5, 0.74, 0.35], [0.5, 0.47, 0.35]], yazilar: ["sd-yazi"] },
      { ad: "Ölçü", baslik: "Ölçü ve duruş", ipucu: "Masada ayakla ya da duvarda.", yer: "sag", sec: ["#grup-olcu .param-row"], odak: [0.99, 0.68, 0.2] },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Zemin, dalga ve yazı ayrı renk.", yer: "sag", sec: ["#grup-renk .param-row"], odak: [0.06, 0.93, 0.25] },
    ],

    // Kendi hazır düğmeleri: küçük resimler bu sırayla eşleşir
    hazirSecici: "[data-hazir]",

    // Baskı ayarları atölyede; yerleşim alanlarını 2B düzenleyici yazar
    gizle: [".yb-atolye", "#sd-yer-satir"],

    // 2B yerleşim: dalgayı ve yazıyı plaketin yüzünde sürükleyerek yerleştirme
    yerlesim2b: {
      adim: "Dalga",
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
        return [
          { id: "dalga", ad: "Ses dalgası", x: "sd-dlg-x", y: "sd-dlg-y", s: "sd-dlg-s", kutu: kutu("dalga"), metin: "Dalga" },
          { id: "yazi", ad: "Yazı", x: "sd-yz-x", y: "sd-yz-y", s: "sd-yz-s", yazi: "sd-yazi", kutu: kutu("yazi"), metin: function () { var e = document.getElementById("sd-yazi"); return e ? e.value : ""; } },
        ];
      })(),
    },

    kutularHep: true,
    etiketler: {
      "sd-yazi": "Yazı",
      "sd-dlg-x": "Dalga yatay konum (mm)",
      "sd-dlg-y": "Dalga dikey konum (mm)",
      "sd-dlg-s": "Dalga boyutu (%)",
      "sd-yz-x": "Yazı yatay konum (mm)",
      "sd-yz-y": "Yazı dikey konum (mm)",
      "sd-yz-s": "Yazı boyutu (%)",
    },

    // Ses dosyası depoya gönderilmez: sipariş yalnız dalganın 240 örneğini taşır
    dosyaHaric: ["sd-ses"],
    ozetHaric: ["sd-dalga"],

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Plaket ölçüsü", deger: h.olcu }, { ad: "Dalga kaynağı", deger: "Kayıtlı dalga biçimi (240 örnek)" }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
