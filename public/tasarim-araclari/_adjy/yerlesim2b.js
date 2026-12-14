/* ==========================================================================
   2B YERLEŞİM DÜZENLEYİCİSİ

   Logo, yazı, QR gibi öğeleri ürünün yüzünde sürükleyerek yerleştirme.
   Ürünün yüzü üstten bakılmış gibi çizilir; öğeler kutu olarak durur:
     - sürükle: taşı (merkeze 1,5 mm yaklaşınca yapışır, kılavuz yanar)
     - sağ alt köşeden sürükle ya da tekerlek: büyüt / küçült
     - ok tuşları: 0,5 mm (Shift ile 2 mm); + / − ölçek
     - çift tık: öğeyi ortala; Ctrl+Z ya da "Geri al": son değişiklik
     - yazı öğesi seçiliyken alttaki kutuda yazı yerinde değiştirilir

   Düzenleyici aracın kendi form alanlarına yazar (kaydırma ve ölçek
   alanları): sipariş kaydı, hazır paketler ve atölye aynen çalışır.
   Araç adjy.js'te bildirir:

     yerlesim2b: {
       adim: "Yazı",                    // hangi adımın içine (adım adı)
       yuz: () => ({ w, h, kontur?: [[x, y], ...], guvenli?: { w, h } }),  // mm, merkez 0, y yukarı
       ogeler: [{
         id, ad,
         x: "alanX", y: "alanY",         // kaydırma alanları (mm); yTers: alan aşağıyı artı sayıyorsa
         s: "alanOlcek",                 // isteğe bağlı ölçek alanı (oran ya da %)
         kutu: () => ({ cx, cy, w, h }), // öğenin şu anki yeri (mm, yüz koordinatı)
         metin: () => "…",              // kutuda yazan
         yazi: "yaziAlani",              // isteğe bağlı: yerinde düzenlenecek yazı alanı
       }],
       canli: false,                     // true: sürüklerken de model güncellenir
     }
   ========================================================================== */
(function () {
  "use strict";
  if (window.__adjyYerlesim2b) return;
  window.__adjyYerlesim2b = true;

  var A = window.ADJY;
  var Y = A && A.ayarlar && A.ayarlar.yerlesim2b;
  if (!Y || typeof Y.yuz !== "function" || !Array.isArray(Y.ogeler)) return;

  var YAPIS = 1.5; // mm
  var tuval, ctx, kap, cubuk, yaziKutu, geriDugme;
  var secili = null;
  var gecmis = [];
  var surukle = null;
  var olcek = 1; // px / mm
  var orta = { x: 0, y: 0 };
  var yapisti = { x: false, y: false };
  var sonImza = "";
  var canliSayac = 0;

  function el(id) {
    return id ? document.getElementById(id) : null;
  }
  function sayi(id) {
    var e = el(id);
    return e ? parseFloat(e.value) || 0 : 0;
  }
  function sinirla(id, v) {
    var e = el(id);
    if (!e) return v;
    var mn = parseFloat(e.min);
    var mx = parseFloat(e.max);
    if (!isNaN(mn)) v = Math.max(mn, v);
    if (!isNaN(mx)) v = Math.min(mx, v);
    var adim = parseFloat(e.step);
    if (!isNaN(adim) && adim > 0) v = Math.round(v / adim) * adim;
    return Math.round(v * 1000) / 1000;
  }
  function yaz(id, v, son) {
    var e = el(id);
    if (!e) return;
    v = sinirla(id, v);
    if (String(e.value) !== String(v)) e.value = v;
    // Aynı değeri taşıyan eş alan (kaydırıcı + sayı) aracın kendi olayıyla eşitlenir
    e.dispatchEvent(new Event("input", { bubbles: true }));
    if (son) e.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function ogeKutusu(o) {
    try { return o.kutu(); } catch (e) { return null; }
  }
  function gorunur(o) {
    if (typeof o.gorunur === "function") {
      try { return !!o.gorunur(); } catch (e) { return false; }
    }
    var b = ogeKutusu(o);
    return !!b && b.w > 0 && b.h > 0;
  }
  function anlik() {
    var s = {};
    Y.ogeler.forEach(function (o) {
      [o.x, o.y, o.s].forEach(function (id) {
        if (id && el(id)) s[id] = el(id).value;
      });
    });
    return s;
  }
  function kaydet() {
    gecmis.push(anlik());
    if (gecmis.length > 40) gecmis.shift();
    geriDugme.disabled = false;
  }
  function geriAl() {
    var s = gecmis.pop();
    if (!s) return;
    Object.keys(s).forEach(function (id) { yaz(id, parseFloat(s[id]), true); });
    geriDugme.disabled = !gecmis.length;
    setTimeout(ciz, 60);
  }

  // ---------- Çizim ----------
  function renkler() {
    var cs = getComputedStyle(document.documentElement);
    function v(ad, yedek) { return (cs.getPropertyValue(ad) || "").trim() || yedek; }
    return {
      zemin: v("--a-yuzey", "#fff"),
      yazi: v("--a-yazi", "#111"),
      soluk: v("--a-soluk", "#888"),
      cizgi: v("--a-cizgi", "#ddd"),
      vurgu: v("--a-vurgu", "#e8643a"),
    };
  }

  function ekran(x, y) {
    return [orta.x + x * olcek, orta.y - y * olcek];
  }

  function ciz() {
    if (!tuval || !kap.isConnected) return;
    var yuz;
    try { yuz = Y.yuz(); } catch (e) { yuz = null; }
    if (!yuz || !yuz.w || !yuz.h) return;
    var dpr = window.devicePixelRatio || 1;
    var W = Math.max(200, kap.clientWidth || 260);
    var H = Math.round(Math.min(260, Math.max(150, (W * yuz.h) / yuz.w)));
    if (tuval.width !== Math.round(W * dpr) || tuval.height !== Math.round(H * dpr)) {
      tuval.width = Math.round(W * dpr);
      tuval.height = Math.round(H * dpr);
      tuval.style.height = H + "px";
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var R = renkler();
    olcek = Math.min((W - 24) / yuz.w, (H - 24) / yuz.h);
    orta = { x: W / 2, y: H / 2 };

    // Yüz
    ctx.beginPath();
    if (Array.isArray(yuz.kontur) && yuz.kontur.length > 2) {
      yuz.kontur.forEach(function (p, i) {
        var q = ekran(p[0], p[1]);
        if (i) ctx.lineTo(q[0], q[1]);
        else ctx.moveTo(q[0], q[1]);
      });
      ctx.closePath();
    } else {
      var a = ekran(-yuz.w / 2, yuz.h / 2);
      var r = Math.min(8, (Math.min(yuz.w, yuz.h) * olcek) / 8);
      if (ctx.roundRect) ctx.roundRect(a[0], a[1], yuz.w * olcek, yuz.h * olcek, r);
      else ctx.rect(a[0], a[1], yuz.w * olcek, yuz.h * olcek);
    }
    ctx.fillStyle = R.zemin;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = R.soluk;
    ctx.stroke();

    // Güvenli alan
    if (yuz.guvenli) {
      var g = ekran(-yuz.guvenli.w / 2, yuz.guvenli.h / 2);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = R.cizgi;
      ctx.lineWidth = 1;
      ctx.strokeRect(g[0], g[1], yuz.guvenli.w * olcek, yuz.guvenli.h * olcek);
      ctx.setLineDash([]);
    }

    // Merkez kılavuzları
    ctx.lineWidth = 1;
    ctx.strokeStyle = yapisti.x ? R.vurgu : R.cizgi;
    ctx.beginPath();
    ctx.moveTo(orta.x, orta.y - (yuz.h / 2) * olcek);
    ctx.lineTo(orta.x, orta.y + (yuz.h / 2) * olcek);
    ctx.stroke();
    ctx.strokeStyle = yapisti.y ? R.vurgu : R.cizgi;
    ctx.beginPath();
    ctx.moveTo(orta.x - (yuz.w / 2) * olcek, orta.y);
    ctx.lineTo(orta.x + (yuz.w / 2) * olcek, orta.y);
    ctx.stroke();

    // Öğeler
    Y.ogeler.forEach(function (o) {
      if (!gorunur(o)) return;
      var b = ogeKutusu(o);
      var p = ekran(b.cx - b.w / 2, b.cy + b.h / 2);
      var w = b.w * olcek;
      var h = b.h * olcek;
      var sec = secili === o;
      ctx.globalAlpha = sec ? 0.16 : 0.1;
      ctx.fillStyle = sec ? R.vurgu : R.soluk;
      ctx.fillRect(p[0], p[1], w, h);
      ctx.globalAlpha = 1;
      ctx.lineWidth = sec ? 2 : 1;
      ctx.strokeStyle = sec ? R.vurgu : R.soluk;
      if (!sec) ctx.setLineDash([3, 3]);
      ctx.strokeRect(p[0], p[1], w, h);
      ctx.setLineDash([]);
      var m = typeof o.metin === "function" ? o.metin() : o.metin || o.ad;
      if (m) {
        ctx.fillStyle = R.yazi;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        var fs = Math.max(8, Math.min(h * 0.62, 22));
        ctx.font = "600 " + fs + "px system-ui, sans-serif";
        while (fs > 8 && ctx.measureText(m).width > w * 0.92) {
          fs -= 1;
          ctx.font = "600 " + fs + "px system-ui, sans-serif";
        }
        ctx.fillText(m, p[0] + w / 2, p[1] + h / 2, w * 0.96);
      }
      if (sec && o.s) {
        ctx.fillStyle = R.vurgu;
        ctx.fillRect(p[0] + w - 5, p[1] + h - 5, 10, 10);
      }
    });
    araclariYaz();
  }

  // ---------- Çubuk: seçili öğe, geri al, yerinde yazı ----------
  function araclariYaz() {
    var ad = secili ? secili.ad : "Bir öğeye dokunun";
    cubuk.querySelector(".adjy-y2-ad").textContent = ad;
    var yazi = secili && secili.yazi && el(secili.yazi);
    yaziKutu.hidden = !yazi;
    if (yazi && document.activeElement !== yaziKutu) {
      yaziKutu.value = yazi.value;
      if (yazi.maxLength > 0) yaziKutu.maxLength = yazi.maxLength;
    }
  }

  // ---------- Etkileşim ----------
  function noktadanMm(e) {
    var r = tuval.getBoundingClientRect();
    // Panel CSS transform ile küçültülmüş olabilir: ekran pikseli -> çizim pikseli
    var kx = r.width ? tuval.clientWidth / r.width : 1;
    var ky = r.height ? tuval.clientHeight / r.height : 1;
    return { x: ((e.clientX - r.left) * kx - orta.x) / olcek, y: -((e.clientY - r.top) * ky - orta.y) / olcek };
  }

  function bul(p) {
    var liste = Y.ogeler.filter(gorunur);
    // Önce seçili öğenin büyütme köşesi
    if (secili && secili.s && liste.indexOf(secili) !== -1) {
      var b = ogeKutusu(secili);
      var kx = b.cx + b.w / 2;
      var ky = b.cy - b.h / 2;
      if (Math.abs(p.x - kx) * olcek < 11 && Math.abs(p.y - ky) * olcek < 11) return { o: secili, kose: true };
    }
    for (var i = liste.length - 1; i >= 0; i--) {
      var k = ogeKutusu(liste[i]);
      if (Math.abs(p.x - k.cx) <= k.w / 2 && Math.abs(p.y - k.cy) <= k.h / 2) return { o: liste[i], kose: false };
    }
    return null;
  }

  function yonX(o) { return 1; }
  function yonY(o) { return o.yTers ? -1 : 1; }

  function tasi(o, dx, dy, son) {
    if (o.x) yaz(o.x, sayi(o.x) + dx * yonX(o), son);
    if (o.y) yaz(o.y, sayi(o.y) + dy * yonY(o), son);
  }

  function olcekle(o, oran, son) {
    if (!o.s) return;
    yaz(o.s, sayi(o.s) * oran, son);
  }

  function basildi(e) {
    tuval.focus();
    var p = noktadanMm(e);
    var h = bul(p);
    secili = h ? h.o : null;
    if (!h) {
      ciz();
      return;
    }
    kaydet();
    var b = ogeKutusu(h.o);
    surukle = {
      o: h.o,
      kose: h.kose,
      bas: p,
      kutu: b,
      x0: sayi(h.o.x),
      y0: sayi(h.o.y),
      s0: sayi(h.o.s),
    };
    tuval.setPointerCapture(e.pointerId);
    ciz();
    e.preventDefault();
  }

  function oynadi(e) {
    if (!surukle) {
      var h = bul(noktadanMm(e));
      tuval.style.cursor = h ? (h.kose ? "nwse-resize" : "grab") : "default";
      return;
    }
    var p = noktadanMm(e);
    var d = surukle;
    if (d.kose) {
      var ilk = Math.max(d.kutu.w, 1);
      var yeniW = Math.max(2, (p.x - d.kutu.cx) * 2);
      var oran = yeniW / ilk;
      yaz(d.o.s, d.s0 * oran, false);
    } else {
      var hedefX = d.kutu.cx + (p.x - d.bas.x);
      var hedefY = d.kutu.cy + (p.y - d.bas.y);
      yapisti.x = Math.abs(hedefX) < YAPIS;
      yapisti.y = Math.abs(hedefY) < YAPIS;
      if (yapisti.x) hedefX = 0;
      if (yapisti.y) hedefY = 0;
      var dx = hedefX - d.kutu.cx;
      var dy = hedefY - d.kutu.cy;
      var ex = el(d.o.x);
      var ey = el(d.o.y);
      if (ex) ex.value = sinirla(d.o.x, d.x0 + dx * yonX(d.o));
      if (ey) ey.value = sinirla(d.o.y, d.y0 + dy * yonY(d.o));
      d.goster = { cx: d.kutu.cx + dx, cy: d.kutu.cy + dy };
    }
    tuval.style.cursor = d.kose ? "nwse-resize" : "grabbing";
    var simdi = Date.now();
    if (Y.canli && simdi - canliSayac > 90) {
      canliSayac = simdi;
      [d.o.x, d.o.y].forEach(function (id) {
        if (el(id)) el(id).dispatchEvent(new Event("input", { bubbles: true }));
      });
    }
    // Model kurulmadan da kutu yeni yerinde görünsün
    if (d.goster) {
      var asil = d.o.kutu;
      var g = d.goster;
      d.o.kutu = function () { return { cx: g.cx, cy: g.cy, w: d.kutu.w, h: d.kutu.h }; };
      ciz();
      d.o.kutu = asil;
    } else {
      ciz();
    }
  }

  function birakti(e) {
    if (!surukle) return;
    var d = surukle;
    surukle = null;
    yapisti = { x: false, y: false };
    try { tuval.releasePointerCapture(e.pointerId); } catch (x) { /* yok */ }
    [d.o.x, d.o.y, d.o.s].forEach(function (id) {
      if (el(id)) yaz(id, sayi(id), true);
    });
    // Hiç oynamadıysa geçmişe boş kayıt girmesin
    var son = gecmis[gecmis.length - 1];
    if (son && JSON.stringify(son) === JSON.stringify(anlik())) {
      gecmis.pop();
      geriDugme.disabled = !gecmis.length;
    }
    setTimeout(ciz, 120);
  }

  function tus(e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === "z" || e.key === "Z")) {
      e.preventDefault();
      geriAl();
      return;
    }
    var liste = Y.ogeler.filter(gorunur);
    if (e.key === "Tab" && liste.length) {
      var i = liste.indexOf(secili);
      var j = e.shiftKey ? i - 1 : i + 1;
      if (j >= 0 && j < liste.length) {
        e.preventDefault();
        secili = liste[j];
        ciz();
      }
      return;
    }
    if (!secili) return;
    var adim = e.shiftKey ? 2 : 0.5;
    var hareket = { ArrowLeft: [-adim, 0], ArrowRight: [adim, 0], ArrowUp: [0, adim], ArrowDown: [0, -adim] }[e.key];
    if (hareket) {
      e.preventDefault();
      kaydet();
      tasi(secili, hareket[0], hareket[1], true);
      setTimeout(ciz, 80);
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      kaydet();
      olcekle(secili, 1.05, true);
      setTimeout(ciz, 80);
    } else if (e.key === "-" || e.key === "_") {
      e.preventDefault();
      kaydet();
      olcekle(secili, 1 / 1.05, true);
      setTimeout(ciz, 80);
    } else if (e.key === "Escape") {
      secili = null;
      ciz();
    }
  }

  var tekerSayac = null;
  function teker(e) {
    var h = bul(noktadanMm(e));
    var o = (h && h.o) || secili;
    if (!o || !o.s) return;
    e.preventDefault();
    secili = o;
    if (!tekerSayac) kaydet();
    var e2 = el(o.s);
    if (e2) e2.value = sinirla(o.s, sayi(o.s) * (e.deltaY < 0 ? 1.05 : 1 / 1.05));
    clearTimeout(tekerSayac);
    tekerSayac = setTimeout(function () {
      tekerSayac = null;
      yaz(o.s, sayi(o.s), true);
      setTimeout(ciz, 100);
    }, 160);
    ciz();
  }

  function ciftTik(e) {
    var h = bul(noktadanMm(e));
    if (!h) return;
    kaydet();
    var b = ogeKutusu(h.o);
    tasi(h.o, -b.cx, -b.cy, true);
    setTimeout(ciz, 120);
  }

  // ---------- Kurulum ----------
  function hedefAdim() {
    var liste = A.adimlar() || [];
    var k = null;
    liste.forEach(function (x) {
      if (!k && Y.adim && x.tanim.ad === Y.adim) k = x;
    });
    return k;
  }

  function kur() {
    var adim = hedefAdim();
    var hedef = adim ? adim.ic : Y.kap ? document.querySelector(Y.kap) : null;
    if (!hedef) return false;
    if (kap && kap.isConnected) return true;
    kap = document.createElement("div");
    kap.className = "adjy-y2";
    var bas = document.createElement("div");
    bas.className = "adjy-y2-bas";
    bas.textContent = Y.baslik || "Yerleşim: sürükleyin, köşeden büyütün";
    kap.appendChild(bas);
    tuval = document.createElement("canvas");
    tuval.className = "adjy-y2-tuval";
    tuval.tabIndex = 0;
    tuval.setAttribute("role", "application");
    tuval.setAttribute("aria-label", "Yerleşim düzenleyicisi. Ok tuşlarıyla taşıyın, artı ve eksiyle büyütün, Tab ile öğe değiştirin.");
    ctx = tuval.getContext("2d");
    kap.appendChild(tuval);
    cubuk = document.createElement("div");
    cubuk.className = "adjy-y2-cubuk";
    var ad = document.createElement("span");
    ad.className = "adjy-y2-ad";
    cubuk.appendChild(ad);
    var ortala = document.createElement("button");
    ortala.type = "button";
    ortala.textContent = "Ortala";
    ortala.addEventListener("click", function () {
      if (!secili) return;
      kaydet();
      var b = ogeKutusu(secili);
      tasi(secili, -b.cx, -b.cy, true);
      setTimeout(ciz, 120);
    });
    cubuk.appendChild(ortala);
    geriDugme = document.createElement("button");
    geriDugme.type = "button";
    geriDugme.textContent = "Geri al";
    geriDugme.disabled = true;
    geriDugme.addEventListener("click", geriAl);
    cubuk.appendChild(geriDugme);
    kap.appendChild(cubuk);
    yaziKutu = document.createElement("input");
    yaziKutu.type = "text";
    yaziKutu.className = "adjy-y2-yazi";
    yaziKutu.hidden = true;
    yaziKutu.placeholder = "Yazıyı buraya yazın";
    var yaziSayac = null;
    yaziKutu.addEventListener("input", function () {
      var hedefAlan = secili && el(secili.yazi);
      if (!hedefAlan) return;
      hedefAlan.value = yaziKutu.value;
      hedefAlan.setAttribute("data-adjy-elle", ""); // hazır paket seçilince yazı korunur (kopru.js)
      clearTimeout(yaziSayac);
      yaziSayac = setTimeout(function () {
        hedefAlan.dispatchEvent(new Event("input", { bubbles: true }));
        hedefAlan.dispatchEvent(new Event("change", { bubbles: true }));
        setTimeout(ciz, 150);
      }, 160);
    });
    kap.appendChild(yaziKutu);
    var not = document.createElement("p");
    not.className = "adjy-y2-not";
    not.textContent = "Sürükleyin · köşeden büyütün · çift tık ortalar · oklar ince ayar";
    kap.appendChild(not);
    hedef.appendChild(kap);

    tuval.addEventListener("pointerdown", basildi);
    tuval.addEventListener("pointermove", oynadi);
    tuval.addEventListener("pointerup", birakti);
    tuval.addEventListener("pointercancel", birakti);
    tuval.addEventListener("keydown", tus);
    tuval.addEventListener("wheel", teker, { passive: false });
    tuval.addEventListener("dblclick", ciftTik);
    if (window.ResizeObserver) new ResizeObserver(function () { ciz(); }).observe(kap);
    ciz();
    return true;
  }

  // Model başka bir ayarla değişince (yazı uzadı, boyut değişti) kutular da değişir
  function izle() {
    if (!kur()) return;
    if (surukle) return;
    var imza = "";
    try {
      imza = JSON.stringify(Y.yuz()) + JSON.stringify(Y.ogeler.map(function (o) { return gorunur(o) ? ogeKutusu(o) : 0; }));
    } catch (e) { imza = String(Math.random()); }
    if (imza !== sonImza) {
      sonImza = imza;
      ciz();
    }
  }
  setInterval(izle, 300);
  izle();

  window.ADJY_YERLESIM = { ciz: ciz, geriAl: geriAl, sec: function (id) { secili = Y.ogeler.filter(function (o) { return o.id === id; })[0] || null; ciz(); } };
})();
