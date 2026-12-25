/* Yılbaşı hediye kutusu — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function hk() { return window.__ADJY_HK; }
  // İğneler modele göre değişir (süs sayısı, kutu ölçüsü): kur() hesaplar
  function odak(ad, yedek) {
    return function () {
      var h = hk();
      return h && h.odak && h.odak[ad] ? h.odak[ad] : yedek;
    };
  }
  function adim(t, odakAdi, yedek) {
    if (odakAdi) Object.defineProperty(t, "odak", { get: odak(odakAdi, yedek), enumerable: true });
    return t;
  }

  window.ADJY_ARAC = {
    id: "yilbasi-hediye-kutusu",
    renkDar: true,
    // 7 temel rengin yanında bu ürüne özel kalanlar
    renkEk: ["Çam yeşili", "Altın"],

    // Geniş ekranda model ortada, ayarlar iki yanda (bkz. kopru.css)
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    // Kutu önü −Y; kapak arkada açık, plaka önde
    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir kutuyla başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      adim({ ad: "Süsler", baslik: "Süsler", ipucu: "Her süsün biçimi ayrı.", yer: "sol", sec: ["#grup-susler .param-row"], ag: "^govde$" }, "susler", [0.3, 0.55, 0.06]),
      adim({ ad: "Yazılar", baslik: "İsimler ve plaka", ipucu: "Her süse ayrı isim.", yer: "sag", sec: ["#grup-yazi .param-row"], yazilar: ["hk-isim", "hk-yil", "hk-plaka-1", "hk-plaka-2"], ag: "^(yazi|plaka|plaka-yazi)$" }, "yazilar", [0.3, 0.5, 0.06]),
      adim({ ad: "Kutu", baslik: "Kutu ve kapak", ipucu: "Menteşeli ya da geçme kapak.", yer: "sag", sec: ["#grup-kutu .param-row"], ag: "^(kutu|kapak)$" }, "kutu", [0.5, 0.3, 0.1]),
      adim({ ad: "Renk", baslik: "Renkleri seçin", ipucu: "Süs, kutu, yastık, plaka.", yer: "alt", sec: ["#grup-renk .param-row"], ag: "^yastik$" }, "renk", [0.95, 0.5, 0.08]),
    ],
    hazirSecici: "[data-hazir]",

    // Atölye paneli ve ince yerleşim kaydırıcıları müşteriye görünmez (2B düzenleyici yazar)
    gizle: [".yb-atolye"],
    gelismis: ["#hk-esik-satir", "#hk-yerlesim-ince"],
    ozetHaric: ["hk-veri", "hk-aktif", "hk-motif-x", "hk-motif-y", "hk-motif-s", "hk-isim-x", "hk-isim-y", "hk-isim-s", "hk-yil-x", "hk-yil-y", "hk-yil-s",
      "hk-sekil", "hk-isim", "hk-yil", "hk-motif", "hk-renk-govde", "hk-renk-yazi"],
    kutularHep: true,
    etiketler: { "hk-adet": "Süs sayısı", "hk-yil": "Alt satır", "hk-isim": "İsim", "hk-kapak": "Kapak", "hk-plaka-1": "Plaka", "hk-plaka-2": "Plaka alt satırı", "hk-boyut": "Süs boyu" },

    // Kurumsal kutu: logo sürüklenip bırakılabilir; logosuz da üretilir (baş harf)
    dosyaGirisi: "hk-logo",
    dosyaGereksiz: function () { return true; },

    ozetEk: function () {
      var h = hk();
      if (!h || !h.olcu) return [];
      return [{ ad: "Kutu", deger: h.olcu }].concat(h.ozet || []);
    },

    olcum: {
      kutleG: { oku: function () { return hk() ? hk().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return hk() ? hk().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(hk() && hk().hazir);
    },

    // 2B yerleşim: seçili süsün yüzünde isim, alt satır ve motif
    yerlesim2b: {
      adim: "Yazılar",
      baslik: "Sürükleyin, köşesinden büyütün",
      yuz: function () {
        var y = hk() && hk().yerlesim && hk().yerlesim();
        return y ? { w: y.w, h: y.h, kontur: y.kontur } : null;
      },
      ogeler: (function () {
        function kutu(ad) {
          return function () {
            var y = hk() && hk().yerlesim && hk().yerlesim();
            return y && y.kutular[ad] ? y.kutular[ad] : null;
          };
        }
        function deger(id) { var e = document.getElementById(id); return e ? e.value : ""; }
        return [
          { id: "isim", ad: "İsim", x: "hk-isim-x", y: "hk-isim-y", s: "hk-isim-s", yazi: "hk-isim", kutu: kutu("isim"), metin: function () { return deger("hk-isim") || "İsim"; } },
          { id: "yil", ad: "Alt satır", x: "hk-yil-x", y: "hk-yil-y", s: "hk-yil-s", yazi: "hk-yil", kutu: kutu("yil"), metin: function () { return deger("hk-yil") || "Alt satır"; } },
          { id: "motif", ad: "Motif", x: "hk-motif-x", y: "hk-motif-y", s: "hk-motif-s", kutu: kutu("motif"), metin: "Motif" },
        ];
      })(),
    },

    // Ölçü çizgileri ve renkli paket: sahnedeki "model" grubu
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
