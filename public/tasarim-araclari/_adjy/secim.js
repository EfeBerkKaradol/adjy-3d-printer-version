/* ==========================================================================
   MODELDE SEÇME VE YAZIYI YERİNDE DÜZENLEME (yalnız müşteri kipi)

   Müşteri ayarı panelde aramak yerine modelin kendisine dokunur:
     - Model üstünde gezinince parçanın hangi adıma ait olduğu yazar.
     - Tıklayınca o adım yanar ve görünüme kayar.
     - Yazı içeren bir parçaya tıklanınca tıklanan yerde küçük bir kutu
       açılır; orada yazılan, panelindeki yazı alanına aynen geçer.
     - Adımların modeldeki yerleri numaralı iğnelerle işaretlenir; iğneye
       basmak da o adımı açar, adım kutusunun üstüne gelmek iğnesini yakar.

   Araç kodu değişmez. kopru.js bu dosyayı kendisi yükler; model ve kamera
   olcu.js'in yakaladığı son çizimden gelir. adjy.js'te her adım için
   isteğe bağlı:
     odak: [fx, fy, fz]  modelin dünya kutusunda kesir (0–1): iğnenin yeri
                         ve "en yakın adım" araması için
     yazilar: ["alanKimligi", ...]  bu adıma tıklanınca yerinde açılacak
                         yazı alanları (verilmezse adımın kendi yazı alanları)
     ag:   "düzenli ifade"  tıklanan ağın adı, userData.rol / parca / tur,
                         malzeme adı ya da üst nesnelerin adı buna uyarsa
                         bu adım seçilir
   Yazı alanı olan adım için ag verilmemişse adı yazıyı andıran ağlar
   (yazi, text, isim, harf…) kendiliğinden o adıma bağlanır.
   ========================================================================== */
(function () {
  "use strict";
  if (window.__adjySecim) return;
  window.__adjySecim = true;

  var A = window.ADJY;
  if (!A || A.uretim || !window.ADJY_OLCU) return;

  var YAZI_AG = /yaz[ıi]|text|isim|name|harf|letter|label|etiket|metin|font|txt|plaka/i;
  var IPUCU_ANAHTAR = "adjy-secim-ipucu";

  var M = null; // son model: { sahne, kamera, tuval, T, aglar }
  var T = null;
  var ray = null;
  var tuval = null;
  var katman = null;
  var etiket = null;
  var balon = null;
  var igneler = [];
  var kutuOnbellek = { zaman: 0, kutu: null };
  var sonImza = "";
  var basma = null;
  var gezinme = 0;
  var tuvalImleci = null;

  function yeni(etiketAd, sinif, metin) {
    var e = document.createElement(etiketAd);
    if (sinif) e.className = sinif;
    if (metin !== undefined && metin !== null) e.textContent = metin;
    return e;
  }

  function adimlar() {
    return (A.adimlar() || []).filter(function (k) {
      return k.gorunur && !k.tanim.hazir;
    });
  }

  function gorunurMu(el) {
    return !!el && !el.disabled && el.offsetParent !== null;
  }

  function yaziAlanlari(k) {
    if (!k) return [];
    // Adım hangi yazıların düzenleneceğini kendisi söyleyebilir (başka adımdaki alanlar dâhil)
    if (Array.isArray(k.tanim.yazilar)) {
      return k.tanim.yazilar
        .map(function (id) { return document.getElementById(id); })
        .filter(function (e) { return e && !e.disabled; });
    }
    return Array.prototype.slice
      .call(k.ic.querySelectorAll('input[type="text"], input:not([type]), textarea'))
      .filter(gorunurMu);
  }

  function alanAdi(el) {
    var l = el.id && document.querySelector('label[for="' + el.id + '"]');
    var ad = (l && l.textContent) || el.getAttribute("aria-label") || el.placeholder || "Yazı";
    return ad.replace(/\s+/g, " ").replace(/\d+\s*\/\s*\d+\s*$/, "").trim();
  }

  // ---------- Model ve kutu ----------
  function modelAl() {
    var m = null;
    try { m = window.ADJY_OLCU.model(); } catch (e) { m = null; }
    if (!m || !m.tuval || !m.kamera || !m.aglar || !m.aglar.length) return null;
    return m;
  }

  function kutu() {
    var simdi = Date.now();
    if (kutuOnbellek.kutu && simdi - kutuOnbellek.zaman < 400) return kutuOnbellek.kutu;
    var b = new T.Box3();
    M.aglar.forEach(function (o) {
      if (o.geometry) {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        var g = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
        b.union(g);
      }
    });
    kutuOnbellek = { zaman: simdi, kutu: b.isEmpty() ? null : b };
    return kutuOnbellek.kutu;
  }

  // odak tek nokta [x, y, z] ya da birden çok nokta [[x, y, z], ...]; iğne ilkinde durur
  function odakListesi(k) {
    var o = k.tanim.odak;
    if (!Array.isArray(o) || !o.length) return [];
    return Array.isArray(o[0]) ? o : [o];
  }
  function noktaya(o, b) {
    return new T.Vector3(
      b.min.x + (b.max.x - b.min.x) * o[0],
      b.min.y + (b.max.y - b.min.y) * o[1],
      b.min.z + (b.max.z - b.min.z) * o[2]
    );
  }
  function odakNoktasi(k, b) {
    var l = odakListesi(k);
    return l.length && b ? noktaya(l[0], b) : null;
  }

  // ---------- Tıklanan parçanın adımı ----------
  function adlar(o) {
    var liste = [];
    var n = o;
    for (var i = 0; n && i < 5; i++, n = n.parent) {
      if (n.name) liste.push(n.name);
      var u = n.userData || {};
      ["rol", "role", "parca", "part", "tur", "ad", "name"].forEach(function (a) {
        if (typeof u[a] === "string") liste.push(u[a]);
      });
    }
    var mat = o.material;
    (Array.isArray(mat) ? mat : [mat]).forEach(function (x) {
      if (x && x.name) liste.push(x.name);
    });
    return liste;
  }

  function adimBul(isabet) {
    var liste = adimlar();
    var isimler = adlar(isabet.object);
    var i;
    for (i = 0; i < liste.length; i++) {
      var ag = liste[i].tanim.ag;
      if (!ag) continue;
      var re;
      try { re = new RegExp(ag, "i"); } catch (e) { continue; }
      if (isimler.some(function (s) { return re.test(s); })) return liste[i];
    }
    if (isimler.some(function (s) { return YAZI_AG.test(s); })) {
      for (i = 0; i < liste.length; i++) {
        if (!liste[i].tanim.ag && yaziAlanlari(liste[i]).length) return liste[i];
      }
    }
    // En yakın odak: kutu içinde kesirli uzaklık
    var b = kutu();
    if (!b) return null;
    var boy = b.getSize(new T.Vector3());
    var enIyi = null;
    var enAz = 0.5;
    liste.forEach(function (k) {
      odakListesi(k).forEach(function (o) {
        var p = noktaya(o, b);
        var d = Math.sqrt(
          Math.pow((isabet.point.x - p.x) / (boy.x || 1), 2) +
            Math.pow((isabet.point.y - p.y) / (boy.y || 1), 2) +
            Math.pow((isabet.point.z - p.z) / (boy.z || 1), 2)
        );
        if (d < enAz) {
          enAz = d;
          enIyi = k;
        }
      });
    });
    return enIyi;
  }

  function isabetAl(x, y) {
    var r = tuval.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    var ndc = new T.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, M.kamera);
    var sonuc = ray.intersectObjects(M.aglar, false);
    for (var i = 0; i < sonuc.length; i++) {
      if (sonuc[i].object.visible) return sonuc[i];
    }
    return null;
  }

  // ---------- Seçim ----------
  function sec(k, x, y) {
    if (!k) return;
    // Yazı kutusu açılacaksa sayfa kaymasın: kutu tıklanan yerde kalmalı
    A.vurgula(k, false, !yaziAlanlari(k).length);
    igneYak(k, true);
    var alanlar = yaziAlanlari(k);
    if (alanlar.length) balonAc(alanlar, x, y);
    ipucuGizle(true);
  }

  // ---------- Yerinde yazı kutusu ----------
  function balonKapat() {
    if (!balon) return;
    balon.alanlar.forEach(function (a) {
      a.el.dispatchEvent(new Event("change", { bubbles: true }));
    });
    balon.kutu.remove();
    balon = null;
  }

  function balonAc(alanlar, x, y) {
    balonKapat();
    var k = yeni("div", "adjy-balon");
    k.setAttribute("role", "dialog");
    k.setAttribute("aria-label", "Yazıyı düzenleyin");
    k.appendChild(yeni("div", "adjy-balon-baslik", "Yazıyı buradan değiştirin"));
    var kayit = { kutu: k, alanlar: [] };
    alanlar.forEach(function (el) {
      var satir = yeni("label", "adjy-balon-satir");
      satir.appendChild(yeni("span", null, alanAdi(el)));
      var g = yeni("input");
      g.type = "text";
      g.value = el.value;
      if (el.maxLength > 0) g.maxLength = el.maxLength;
      g.placeholder = el.placeholder || "";
      g.autocomplete = "off";
      g.spellcheck = false;
      var sayac = null;
      g.addEventListener("input", function () {
        el.value = g.value;
        el.setAttribute("data-adjy-elle", ""); // hazır paket seçilince yazı korunur (kopru.js)
        clearTimeout(sayac);
        sayac = setTimeout(function () {
          el.dispatchEvent(new Event("input", { bubbles: true }));
        }, 140);
      });
      g.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === "Escape") {
          e.preventDefault();
          balonKapat();
        }
      });
      satir.appendChild(g);
      k.appendChild(satir);
      kayit.alanlar.push({ el: el, g: g });
    });
    var tamam = yeni("button", "adjy-balon-tamam", "Tamam");
    tamam.type = "button";
    tamam.addEventListener("click", balonKapat);
    k.appendChild(tamam);
    document.body.appendChild(k);
    var w = k.offsetWidth;
    var h = k.offsetHeight;
    k.style.left = Math.round(Math.max(8, Math.min(x - w / 2, window.innerWidth - w - 8))) + "px";
    k.style.top = Math.round(Math.max(8, Math.min(y + 18, window.innerHeight - h - 8))) + "px";
    balon = kayit;
    var ilk = kayit.alanlar[0].g;
    ilk.focus();
    ilk.select();
  }

  document.addEventListener(
    "pointerdown",
    function (e) {
      if (balon && !balon.kutu.contains(e.target)) balonKapat();
    },
    true
  );

  // ---------- Üzerinde gezinme ----------
  function etiketGoster(k, x, y) {
    if (!etiket) {
      etiket = yeni("div", "adjy-secim-etiket");
      document.body.appendChild(etiket);
    }
    if (!k) {
      etiket.hidden = true;
      return;
    }
    etiket.textContent = k.sira + " · " + (k.tanim.ad || k.tanim.baslik) + (yaziAlanlari(k).length ? " — yazmak için tıklayın" : " — ayarlamak için tıklayın");
    etiket.hidden = false;
    etiket.style.left = Math.round(Math.min(x + 14, window.innerWidth - etiket.offsetWidth - 8)) + "px";
    etiket.style.top = Math.round(y + 16) + "px";
  }

  var imlecEl = null;
  function imlec(var_, hedef) {
    if (var_) {
      hedef = hedef || tuval;
      if (imlecEl && imlecEl !== hedef) imlec(false);
      if (tuvalImleci === null) {
        imlecEl = hedef;
        tuvalImleci = hedef.style.cursor || "";
      }
      hedef.style.cursor = "pointer";
    } else if (tuvalImleci !== null) {
      if (imlecEl) imlecEl.style.cursor = tuvalImleci;
      tuvalImleci = null;
      imlecEl = null;
    }
  }

  function gezin(e) {
    if (e.buttons || e.pointerType === "touch") return;
    var simdi = Date.now();
    if (simdi - gezinme < 70) return;
    gezinme = simdi;
    var h = isabetAl(e.clientX, e.clientY);
    var k = h ? adimBul(h) : null;
    imlec(!!k, e.target);
    etiketGoster(k, e.clientX, e.clientY);
    igneler.forEach(function (g) { [g.el, g.cizgi, g.nokta].forEach(function (x) { if (g.k === k) x.setAttribute("data-yakin", ""); else x.removeAttribute("data-yakin"); }); });
  }

  function birak() {
    imlec(false);
    etiketGoster(null);
  }

  function bas(e) {
    basma = { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId };
  }

  function kaldir(e) {
    if (!basma || basma.id !== e.pointerId) return;
    var b = basma;
    basma = null;
    // Sürükleme (kamera döndürme) seçim sayılmaz
    if (Math.abs(e.clientX - b.x) > 6 || Math.abs(e.clientY - b.y) > 6 || Date.now() - b.t > 450) return;
    var h = isabetAl(e.clientX, e.clientY);
    if (!h) return;
    sec(adimBul(h), e.clientX, e.clientY);
  }

  // Bazı araçlar tuvalin üstüne şeffaf bir katman koyuyor (görünüm bölmeleri);
  // olaylar belgeden dinlenir, tuvalin alanına düşen ve bir denetime
  // değmeyen dokunuşlar sayılır.
  var DENETIM = "button, a, input, select, textarea, label, summary, [role=button], [contenteditable], .adjy-balon, .adjy-igne, .adjy-y2, [data-adjy-bolge]";
  function tuvalUstu(e) {
    if (!tuval || !tuval.isConnected) return false;
    var r = tuval.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return false;
    var hedef = e.target;
    if (hedef === tuval) return true;
    if (!hedef || !hedef.closest || hedef.closest(DENETIM)) return false;
    // Hedef tuvalin yanındaki bir panel değil, onun üstündeki bir katman olmalı
    var hr = hedef.getBoundingClientRect();
    return hr.width * hr.height <= r.width * r.height * 1.6 && hr.left <= r.right && hr.right >= r.left;
  }

  var dinleniyor = false;
  function tuvalaBaglan(t) {
    if (tuval === t) return;
    tuval = t;
    tuvalImleci = null;
    if (dinleniyor) return;
    dinleniyor = true;
    document.addEventListener("pointermove", function (e) {
      if (tuvalUstu(e)) gezin(e);
      else if (tuvalImleci !== null || (etiket && !etiket.hidden)) birak();
    }, true);
    document.addEventListener("pointerdown", function (e) {
      if (tuvalUstu(e)) bas(e);
    }, true);
    document.addEventListener("pointerup", function (e) {
      if (tuvalUstu(e)) kaldir(e);
      else basma = null;
    }, true);
  }

  // ---------- İğneler ----------
  function igneYak(k, kisa) {
    igneler.forEach(function (g) {
      var on = g.k === k;
      [g.el, g.cizgi, g.nokta].forEach(function (x) {
        if (on) x.setAttribute("data-secili", "");
        else x.removeAttribute("data-secili");
      });
      if (on && kisa) {
        setTimeout(function () {
          [g.el, g.cizgi, g.nokta].forEach(function (x) { x.removeAttribute("data-secili"); });
        }, 1600);
      }
    });
  }

  // İğneler modelin dışında durur, ince bir çizgiyle modeldeki noktasına bağlanır:
  // model örtülmez, model döndükçe çizgiler noktayı izler.
  var SVG_NS = "http://www.w3.org/2000/svg";
  var svg = null;

  function igneleriKur() {
    var liste = adimlar().filter(function (k) { return odakListesi(k).length > 0; });
    var anahtar = liste.map(function (k) { return k.sira + ":" + k.tanim.ad; }).join("|");
    if (katman && katman.anahtar === anahtar) return;
    if (!katman) {
      katman = yeni("div", "adjy-igne-katman");
      document.body.appendChild(katman);
    }
    katman.anahtar = anahtar;
    katman.textContent = "";
    svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "adjy-igne-cizgiler");
    katman.appendChild(svg);
    igneler = liste.map(function (k) {
      var b = yeni("button", "adjy-igne");
      b.type = "button";
      b.appendChild(yeni("span", "adjy-igne-no", String(k.sira)));
      b.appendChild(yeni("span", "adjy-igne-ad", k.tanim.ad || ""));
      b.title = k.tanim.baslik || k.tanim.ad || "";
      b.setAttribute("aria-label", (k.tanim.ad || "") + " ayarına git");
      b.addEventListener("click", function () {
        var r = b.getBoundingClientRect();
        sec(k, r.left + r.width / 2, r.bottom);
      });
      katman.appendChild(b);
      var cizgi = document.createElementNS(SVG_NS, "line");
      var nokta = document.createElementNS(SVG_NS, "circle");
      nokta.setAttribute("r", "3.5");
      svg.appendChild(cizgi);
      svg.appendChild(nokta);
      if (!k.kutu.__adjyIgne) {
        k.kutu.__adjyIgne = true;
        k.kutu.addEventListener("mouseenter", function () { igneYak(k); });
        k.kutu.addEventListener("mouseleave", function () { igneYak(null); });
      }
      return { k: k, el: b, cizgi: cizgi, nokta: nokta };
    });
    sonImza = "";
  }

  var v = null;
  function ekrana(p, r) {
    v.copy(p).project(M.kamera);
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height, z: v.z };
  }

  function igneleriYerlestir() {
    if (!katman || !igneler.length) return;
    var r = tuval.getBoundingClientRect();
    var b = kutu();
    var gizli = !r.width || !r.height || !b || document.documentElement.hasAttribute("data-adjy-tur");
    katman.hidden = gizli;
    if (gizli) return;
    M.kamera.updateMatrixWorld();
    var imza = M.kamera.matrixWorld.elements.join(",") + "|" + b.min.toArray() + b.max.toArray() + "|" + r.left + "," + r.top + "," + r.width + "," + r.height;
    if (imza === sonImza) return;
    sonImza = imza;
    v = v || new T.Vector3();

    // Modelin ekrandaki kutusu: 8 köşenin izdüşümü
    var ek = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    [b.min.x, b.max.x].forEach(function (x) {
      [b.min.y, b.max.y].forEach(function (y) {
        [b.min.z, b.max.z].forEach(function (z) {
          var q = ekrana(new T.Vector3(x, y, z), r);
          if (q.z > 1) return;
          ek.x0 = Math.min(ek.x0, q.x); ek.x1 = Math.max(ek.x1, q.x);
          ek.y0 = Math.min(ek.y0, q.y); ek.y1 = Math.max(ek.y1, q.y);
        });
      });
    });
    var PAY = 34;
    var cx = (ek.x0 + ek.x1) / 2;
    var cy = (ek.y0 + ek.y1) / 2;
    var dis = { x0: ek.x0 - PAY, y0: ek.y0 - PAY, x1: ek.x1 + PAY, y1: ek.y1 + PAY };
    var sinir = { x0: r.left + 12, y0: r.top + 12, x1: r.right - 12, y1: r.bottom - 12 };

    var yerler = [];
    igneler.forEach(function (g) {
      var p = odakNoktasi(g.k, b);
      var q = p && g.k.gorunur ? ekrana(p, r) : null;
      var yok = !q || q.z > 1 || q.x < r.left || q.x > r.right || q.y < r.top || q.y > r.bottom;
      g.el.hidden = yok;
      g.cizgi.style.display = yok ? "none" : "";
      g.nokta.style.display = yok ? "none" : "";
      if (yok) return;
      // Etiket noktanın tarafındaki kenara gider: yer varsa modelin hemen
      // dışına, yoksa tuvalin kenarına. Yükseklik noktanınki.
      var w = g.el.offsetWidth || 80;
      var h = g.el.offsetHeight || 24;
      var sola = q.x < cx;
      var lx = sola
        ? Math.max(sinir.x0, dis.x0 - w)
        : Math.min(sinir.x1 - w, dis.x1);
      lx = Math.max(sinir.x0, Math.min(lx, sinir.x1 - w));
      var ly = Math.max(sinir.y0, Math.min(q.y - h / 2, sinir.y1 - h));
      yerler.push({ g: g, q: q, x: lx, y: ly, w: w, h: h, sola: sola });
    });
    // Üst üste binen etiketler dikeyde açılır
    yerler.sort(function (a, c) { return a.y - c.y; });
    for (var i = 1; i < yerler.length; i++) {
      for (var j = 0; j < i; j++) {
        var a = yerler[j];
        var c = yerler[i];
        var yatay = c.x < a.x + a.w + 6 && a.x < c.x + c.w + 6;
        if (yatay && c.y < a.y + a.h + 6) c.y = Math.min(a.y + a.h + 6, sinir.y1 - c.h);
      }
    }
    yerler.forEach(function (o) {
      o.g.el.style.left = Math.round(o.x) + "px";
      o.g.el.style.top = Math.round(o.y) + "px";
      var ux = o.sola ? o.x + o.w : o.x;
      var uy = o.y + o.h / 2;
      o.g.cizgi.setAttribute("x1", ux);
      o.g.cizgi.setAttribute("y1", uy);
      o.g.cizgi.setAttribute("x2", o.q.x);
      o.g.cizgi.setAttribute("y2", o.q.y);
      o.g.nokta.setAttribute("cx", o.q.x);
      o.g.nokta.setAttribute("cy", o.q.y);
    });
  }

  // ---------- İlk ziyaret ipucu ----------
  var ipucuEl = null;
  function ipucuGizle(kalici) {
    if (ipucuEl) {
      ipucuEl.remove();
      ipucuEl = null;
    }
    if (kalici) {
      try { localStorage.setItem(IPUCU_ANAHTAR, "1"); } catch (e) { /* kapalı */ }
    }
  }
  function ipucuGoster() {
    try { if (localStorage.getItem(IPUCU_ANAHTAR) === "1") return; } catch (e) { return; }
    var r = tuval.getBoundingClientRect();
    if (!r.width) return;
    ipucuEl = yeni("div", "adjy-secim-ipucu", "İpucu: modelde bir parçaya tıklayın, ayarı hemen açılır. Yazıya tıklarsanız orada değiştirebilirsiniz.");
    document.body.appendChild(ipucuEl);
    ipucuEl.style.left = Math.round(r.left + r.width / 2 - ipucuEl.offsetWidth / 2) + "px";
    ipucuEl.style.top = Math.round(r.bottom - ipucuEl.offsetHeight - 16) + "px";
    setTimeout(function () { ipucuGizle(false); }, 9000);
  }

  // ---------- Döngü ----------
  var ipucuGosterildi = false;
  var sonYoklama = 0;
  function dongu() {
    // Model ağları sahne gezilerek toplanır: her karede değil, yarım saniyede bir
    var simdi = Date.now();
    var m = M;
    if (simdi - sonYoklama > 500) {
      sonYoklama = simdi;
      m = modelAl() || M;
    }
    if (m) {
      M = m;
      if (!T) {
        T = m.T;
        ray = new T.Raycaster();
      }
      tuvalaBaglan(m.tuval);
      igneleriKur();
      igneleriYerlestir();
      if (!ipucuGosterildi && adimlar().length) {
        ipucuGosterildi = true;
        setTimeout(ipucuGoster, 2500);
      }
    }
    requestAnimationFrame(dongu);
  }

  window.addEventListener("scroll", function () { sonImza = ""; }, true);
  requestAnimationFrame(dongu);

  window.ADJY_SECIM = {
    sec: function (i) {
      var k = adimlar()[i];
      if (k) sec(k, window.innerWidth / 2, window.innerHeight / 2);
    },
    tani: function () {
      return {
        model: !!M,
        ag: M ? M.aglar.length : 0,
        igne: igneler.map(function (g) { return { no: g.k.sira, gizli: g.el.hidden, x: g.el.style.left, y: g.el.style.top }; }),
      };
    },
  };
})();
