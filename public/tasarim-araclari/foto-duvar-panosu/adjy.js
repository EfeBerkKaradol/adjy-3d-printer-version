/* Fotoğraf duvar panosu — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_FP; }
  function kutu(ad) {
    return function () {
      var y = d() && d().yerlesim && d().yerlesim();
      return y && y.ogeler[ad] ? y.ogeler[ad].kutu : null;
    };
  }
  // Fotoğraf kutusu büyüdükçe yüz (tuval ölçeği) de büyür: sürüklerken sabit
  // kalsın, yoksa ölçek fareyle birlikte kayar.
  function donukYuz(hesap) {
    var basili = false, donuk = null;
    document.addEventListener("pointerdown", function (e) {
      if (e.target && e.target.closest && e.target.closest(".adjy-y2-tuval")) basili = true;
    }, true);
    ["pointerup", "pointercancel"].forEach(function (t) {
      document.addEventListener(t, function () { basili = false; donuk = null; }, true);
    });
    return function () {
      if (basili && donuk) return donuk;
      var y = hesap();
      if (basili) donuk = y;
      return y;
    };
  }

  window.ADJY_ARAC = {
    id: "foto-duvar-panosu",
    // 7 temel rengin yanında bu ürüne özel kalanlar
    renkEk: ["Ten", "Kahverengi", "Yeşil"],
    // Dilimleme sınıfları (bkz. ../_adjy/renkli.js): fotoğraf yüzü tablada basılır
    baski: [{ ad: "^Panel", sinif: "arkaLevha" }],
    ad: "Fotoğraf Duvar Panosu",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir panoyla başlayın", ipucu: "Biçimi seçin, fotoğrafı sonra yükleyin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Fotoğraf", baslik: "Fotoğrafınız", ipucu: "Yükleyin, yakınlaştırıp kaydırın.", yer: "sol", sec: ["#grup-foto .param-row"], odak: [0.5, 0.5, 1] },
      { ad: "Ölçü", baslik: "Ölçü ve duruş", ipucu: "Geniş pano 2–3 panele bölünür.", yer: "sag", sec: ["#grup-olcu .param-row"], odak: [0.99, 0.5, 0.5] },
      { ad: "Renk", baslik: "Renkler", ipucu: "Fotoğraf seçtiğiniz renklere ayrılır.", yer: "sag", sec: ["#grup-renk .param-row"], odak: [0.25, 0.3, 1] },
    ],

    hazirSecici: ".yb-hazirlar [data-hazir]",

    // Pano kalınlığı, renk katı ve kontur hassasiyeti atölyede (.yb-atolye) sabit
    gizle: [".yb-atolye"],
    gelismis: [
      ".param-row:has(#fp-kose)",
      ".param-row:has(#fp-renk-kenarlik)",
      ".param-row:has(#fp-parlak)",
      ".param-row:has(#fp-kontrast)",
      ".param-row:has(#fp-govde)",
      // Kaydırma düzenleyicide sürüklenerek yapılır; kaydırıcılar yedek
      "#fp-kx-satir",
      "#fp-ky-satir",
    ],
    // 2B yerleşim: fotoğrafı sürükleyip kaydırma, köşeden yakınlaştırma
    yerlesim2b: {
      adim: "Fotoğraf",
      baslik: "Fotoğrafı sürükleyin, köşeden büyütün",
      yuz: donukYuz(function () {
        var y = d() && d().yerlesim && d().yerlesim();
        return y ? { w: y.w, h: y.h, kontur: y.kontur, guvenli: y.guvenli } : null;
      }),
      ogeler: [
        { id: "foto", ad: "Fotoğraf", x: "fp-foto-x", y: "fp-foto-y", s: "fp-zoom", kutu: kutu("foto"), metin: "Fotoğraf" },
      ],
    },
    kutularHep: true,
    etiketler: { "fp-foto": "Fotoğraf" },

    // Müşterinin fotoğrafı: sipariş kaydına girer, atölyede geri yüklenir
    dosyaGirisi: "fp-foto",
    dosyaVarkenAtla: ["fp-ornek"],
    // Örnek seçimi bir sipariş bilgisi değil: müşteri kendi fotoğrafını yükler
    ozetHaric: ["fp-ornek"],

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Pano", deger: h.olcu }, { ad: "Filamentler", deger: h.renkler }] : [];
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
