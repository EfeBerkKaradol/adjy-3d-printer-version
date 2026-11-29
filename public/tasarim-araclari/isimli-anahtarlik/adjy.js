/* İsimli anahtarlık — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_AN; }

  window.ADJY_ARAC = {
    id: "isimli-anahtarlik",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Biçim", baslik: "Biçimi seçin", ipucu: "Hazır bir anahtarlıkla başlayabilir ya da biçimi kendiniz seçebilirsiniz. Yalnız yazı: harflerin kendisi anahtarlık olur.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar", "#grup-bicim .param-row"] },
      { ad: "Yazı", baslik: "İsmi yazın", ipucu: "Türkçe harfler olduğu gibi basılır. Alt satıra telefon, şehir ya da kısa bir söz yazabilirsiniz.", yer: "sol", sec: ["#grup-yazi .param-row"] },
      { ad: "Ölçü", baslik: "Ölçüyü seçin", ipucu: "Yazı anahtarlığın içine kendiliğinden sığar; uzattıkça harfler büyür.", yer: "sag", sec: ["#grup-olcu .param-row"] },
      { ad: "NFC", baslik: "Telefonla okutulsun mu?", ipucu: "Arkaya yapışkanlı NFC etiketi için sığ bir yuva açılır; telefonu yaklaştırınca bağlantınız açılır.", yer: "sag", sec: ["#grup-nfc .param-row"] },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Gövde ve kabarık yazı ayrı renkte basılır.", yer: "alt", sec: ["#grup-renk .param-row"] },
    ],

    gizle: [".yb-atolye"],
    kutularHep: true,
    etiketler: { "an-satir1": "İsim", "an-satir2": "Alt satır" },

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Anahtarlık ölçüsü", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    // Ölçü çizgileri ve renkli baskı paketi: sahnedeki "model" grubu
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
