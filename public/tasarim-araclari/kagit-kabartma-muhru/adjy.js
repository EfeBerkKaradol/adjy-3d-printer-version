/* Kağıt kabartma mührü — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_KM; }
  function deger(id) { var e = document.getElementById(id); return e ? e.value : ""; }
  function kutular() { var h = d(); var y = h && h.yerlesim(); return y ? y.kutular : null; }
  function cemberMi() {
    var c = deger("km-cerceve");
    var k = document.getElementById("km-cember");
    return (c === "daire" || c === "cift-daire") && !!(k && k.checked);
  }

  // Model kutusu (baskı duruşu): alt plaka önde (y ≈ 0–0,45), üst plaka arkada (y ≈ 0,55–1);
  // kalıp alt plakanın üstünde (z ≈ 0,7), menteşe ortada
  window.ADJY_ARAC = {
    id: "kagit-kabartma-muhru",
    ad: "Kağıt Kabartma Mührü",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir mühürle başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Tasarım", baslik: "Yazı ve simge", ipucu: "Yazınızı yazın, simge seçin ya da logonuzu yükleyin.", yer: "sol", sec: ["#grup-tasarim .param-row"], odak: [0.5, 0.24, 0.72], yazilar: ["km-satir1", "km-satir2"], ag: "^alt$" },
      { ad: "Çerçeve", baslik: "Çerçeve", ipucu: "Kutu ya da daire; dairede yazı çevreye dizilebilir.", yer: "sag", sec: ["#grup-cerceve .param-row"], odak: [0.12, 0.24, 0.72] },
      { ad: "Boyut", baslik: "Boyut ve kâğıt", ipucu: "Mührün ölçüsü, kâğıdın kalınlığı ve giriş yönü.", yer: "sag", sec: ["#grup-boyut .param-row"], odak: [0.98, 0.03, 0.4] },
      { ad: "Kapak", baslik: "Kapak yazısı", ipucu: "Kapalıyken üstte görünen yazı.", yer: "sag", sec: ["#grup-kapak .param-row"], odak: [0.5, 0.76, 0.5], yazilar: ["km-kapak-yazi"], ag: "^ust$" },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Alt ve üst plaka ayrı renkte olabilir.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [[0.85, 0.3, 0.5], [0.85, 0.8, 0.5]] },
    ],
    hazirSecici: "[data-hazir]",

    // Atölye paneli (plaka, menteşe, kâğıt payı, STL) ve ince konum kaydırıcıları müşteriye kapalı
    gizle: [".yb-atolye"],
    gelismis: ["#km-yerlesim-ince", "#km-esik-satir", "#km-kapak-ince"],
    ozetHaric: ["km-s1-x", "km-s1-y", "km-s1-boy", "km-s2-x", "km-s2-y", "km-s2-boy", "km-simge-x", "km-simge-y", "km-simge-boy", "km-logo-esik", "km-logo-ters", "km-kapak-boy"],
    kutularHep: true,
    etiketler: {
      "km-satir1": "Birinci satır",
      "km-satir2": "İkinci satır",
      "km-logo-dosya": "Logo dosyası",
      "km-kapak-yazi": "Kapak yazısı",
      "km-en": "Mührün eni",
      "km-boy": "Mührün boyu",
    },
    birimler: { "km-en": "mm", "km-boy": "mm" },

    // Kendi logosu: dosya sürüklenip bırakılabilir; logosuz da üretilir
    dosyaGirisi: "km-logo-dosya",
    dosyaGereksiz: function () { return true; },

    // İnce plaka: üst 4 + alt 3 kat, 3 çevre, %40 dolgu (kalıp basınca esnemesin)
    baski: [{ ad: ".", sinif: "levha", ayar: { wall_loops: "3", sparse_infill_density: "40%" } }],

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Mühür", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    // 2B yerleşim: yazıyı ve simgeyi kâğıtta okunduğu yönde sürükleme
    yerlesim2b: {
      adim: "Tasarım",
      baslik: "Sürükleyin, köşesinden büyütün",
      yuz: function () {
        var y = d() && d().yerlesim();
        return y ? { w: y.w, h: y.h, kontur: y.kontur, guvenli: y.guvenli } : null;
      },
      ogeler: [
        {
          id: "simge", ad: "Simge", x: "km-simge-x", y: "km-simge-y", s: "km-simge-boy",
          kutu: function () { var k = kutular(); return k && k.simge; },
          gorunur: function () { var k = kutular(); return !!(k && k.simge); },
          metin: function () { return deger("km-simge") === "dosya" ? "Logo" : "Simge"; },
        },
        {
          id: "s1", ad: "Birinci satır", x: "km-s1-x", y: "km-s1-y", s: "km-s1-boy", yazi: "km-satir1",
          kutu: function () { var k = kutular(); return k && k.s1; },
          // çember yazısı yayın üstünde sabit durur: sürüklenmez
          gorunur: function () { var k = kutular(); return !!(k && k.s1) && !cemberMi(); },
          metin: function () { return deger("km-satir1") || "Birinci satır"; },
        },
        {
          id: "s2", ad: "İkinci satır", x: "km-s2-x", y: "km-s2-y", s: "km-s2-boy", yazi: "km-satir2",
          kutu: function () { var k = kutular(); return k && k.s2; },
          gorunur: function () { var k = kutular(); return !!(k && k.s2) && !cemberMi(); },
          metin: function () { return deger("km-satir2") || "İkinci satır"; },
        },
      ],
    },

    // Ölçü çizgileri ve renkli baskı paketi: sahnedeki "model" grubu
    // ("kapalı" ve "kâğıtta" önizlemeleri bu grubun dışında, basılmaz)
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
