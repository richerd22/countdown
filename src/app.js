(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var all = function (sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); };
  var norm = function (s) { return (s || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase(); };
  function readJSON(id) { try { return JSON.parse($(id).textContent); } catch (e) { return null; } }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  /* theme: system by default, remembered per viewer */
  var tb = $("theme-btn"), root = document.documentElement;
  function isDark() { var t = root.dataset.theme; return t ? t === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches; }
  function label() { if (tb) tb.textContent = isDark() ? "House lights" : "Lights down"; }
  if (tb) { label(); tb.addEventListener("click", function () { var n = isDark() ? "light" : "dark"; root.dataset.theme = n; store("countdown-theme", n); label(); }); }

  /* reading progress */
  var pr = $("progress");
  if (pr) window.addEventListener("scroll", function () {
    var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    pr.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
  }, { passive: true });

  /* footnotes: hover or focus shows the source title */
  all("sup.fn a").forEach(function (a) {
    var li = $("src-" + a.dataset.n); if (li) a.title = li.textContent.trim();
  });

  /* chip groups + search filter helper */
  function filter(input, chipsSel, items, attrS, attrK) {
    var q = $(input), k = "", chips = all(chipsSel);
    function go() {
      var t = norm(q ? q.value.trim() : ""), n = 0;
      items.forEach(function (el) {
        var m = (!t || norm(el.dataset[attrS] || el.textContent).indexOf(t) > -1) && (!k || el.dataset[attrK] === k);
        el.classList.toggle("hide", !m); if (m) n++;
      });
      return n;
    }
    chips.forEach(function (b) { b.addEventListener("click", function () { k = b.dataset[attrK]; chips.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); after(go()); }); });
    var cnt = null, after = function (n) { if (cnt) cnt.textContent = n + " of " + items.length; };
    if (q) q.addEventListener("input", function () { after(go()); });
    return function (c) { cnt = c; after(go()); };
  }
  [["dr", "#drops"], ["mo", "#moments"], ["ti", "#timers"], ["so", "#songs"]].forEach(function (t) {
    var rows = all("#" + t[0] + "-list tr");
    if (rows.length) filter(t[0] + "-q", t[1] + " .chips button", rows, "s", "k")($(t[0] + "-cnt"));
  });
  var gl = all("#gl-list li");
  if (gl.length) filter("gl-q", "#glossary .chips button", gl, "s", "x")(null);
  var tl = all("#tl-list li");
  if (tl.length) filter(null, "#timeline .chips button", tl, "s", "era")(null);

  /* the countdown machine: ten seconds, five ways. Every picture and sound is drawn and made here. */
  var cd = $("cd");
  if (cd) {
    var cv = $("cd-cv"), g = cv.getContext("2d"), W = 960, H = 600, txt = $("cd-txt"), go = $("cd-go"), holdB = $("cd-hold"), ks = [].slice.call(cd.querySelectorAll(".cd-t"));
    var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches, kind = 0, T = 10, left = T, run = false, held = false, last = 0, raf = 0, after = 0, shown = 11, ac = null, live = [], buf = null, bits = [], said = "";
    var OR = "#ff5a1f", INK = "#0c1013", PA = "#f4f0e4";
    function audio() {
      if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); var d = buf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      if (ac.state !== "running") ac.resume();
    }
    function out(v, a, d) { var t = ac.currentTime + .01, e = ac.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + a); e.gain.exponentialRampToValueAtTime(.0006, t + a + d); e.connect(ac.destination); live.push(e); return {e: e, t: t, end: t + a + d + .05}; }
    function tone(f, v, d, type, a) { var o = out(v, a || .004, d), n = ac.createOscillator(); n.type = type || "sine"; n.frequency.value = f; n.connect(o.e); n.start(o.t); n.stop(o.end); }
    function hiss(f, q, v, a, d, type, to) { var o = out(v, a, d), n = ac.createBufferSource(), b = ac.createBiquadFilter(); n.buffer = buf; n.loop = true; b.type = type || "bandpass"; b.Q.value = q; b.frequency.setValueAtTime(f, o.t); if (to) b.frequency.exponentialRampToValueAtTime(to, o.end); n.connect(b); b.connect(o.e); n.start(o.t); n.stop(o.end); }
    function hush() { if (!ac) return; var t = ac.currentTime; live.forEach(function (e) { e.gain.cancelScheduledValues(t); e.gain.setTargetAtTime(0, t, .015); }); live = []; }
    var KIND = [
      {tick: function (n) { tone(n > 3 ? 620 : 830, .13, .09, "square"); }, zero: function () { hiss(900, .5, .5, .7, 3.6, "lowpass", 160); hiss(130, .8, .6, .5, 3.8, "lowpass"); }, end: "Liftoff.", hold: "Holding at T-minus "},
      {tick: function (n) { if (n === 2) tone(1000, .3, .042, "sine", .001); hiss(3000, .6, .05, .003, .03); }, zero: function () { hiss(2600, .4, .05, .02, 1.6); }, end: "Picture start.", hold: "Stopped in the gate at "},
      {tick: function () { hiss(1100, .7, .16, .05, .34); hiss(620, 1.4, .13, .03, .3); }, zero: function () { hiss(1300, .5, .34, .12, 3.2); [523, 659, 784, 1047].forEach(function (f, i) { tone(f, .07, 2.2 - i * .2, "triangle", .02); }); }, end: "Happy New Year.", hold: "Stuck on the pole at "},
      {tick: function (n) { if (n < 6) tone(1250, .08, .05, "square"); hiss(240, 1.2, .1, .01, .1); }, zero: function () { tone(233, .2, .9, "sawtooth", .004); tone(311, .16, .9, "square", .004); }, end: "Buzzer.", hold: "Timeout with "},
      {tick: function () { tone(880, .1, .045, "square"); }, zero: function () { tone(440, .1, .3, "square"); }, end: "Don't walk.", hold: "Button jammed at "}
    ];
    function n10() { return Math.ceil(left - 1e-6); }
    function big(s, x, y, size, c, f) { g.fillStyle = c; g.font = "400 " + size + "px " + (f || '"Saira Stencil One",Impact,sans-serif'); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, x, y); }
    function rr(x, y, w, h, r, c) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fillStyle = c; g.fill(); }
    /* seven-segment digits, for the clocks */
    function seg(d, x, y, w, h, on, off) {
      var M = {0: 119, 1: 36, 2: 93, 3: 109, 4: 46, 5: 107, 6: 123, 7: 37, 8: 127, 9: 111}[d], t = w * .19, m = h / 2, S = [[0, 0, 1], [0, 0, 0], [w - t, 0, 0], [0, m - t / 2, 1], [0, m, 0], [w - t, m, 0], [0, h - t, 1]];
      S.forEach(function (s, i) { g.fillStyle = M !== undefined && M & (1 << i) ? on : off; var p = 5; if (s[2]) rr(x + s[0] + p + t * .3, y + s[1], w - 2 * p - t * .6, t, t / 2.4, g.fillStyle); else rr(x + s[0], y + s[1] + p + t * .3, t, m - 2 * p - t * .3, t / 2.4, g.fillStyle); });
    }
    function num(v, x, y, w, h, on, off) { v = Math.max(0, v); if (v > 9) { seg(1, x, y, w, h, on, off); seg(0, x + w * 1.24, y, w, h, on, off); } else { seg(null, x, y, w, h, on, off); seg(v, x + w * 1.24, y, w, h, on, off); } }
    var SC = [
      function (t) { /* launch */
        var up = after ? Math.pow(Math.max(0, after - .7), 2) * 46 : 0, s = g.createLinearGradient(0, 0, 0, H), sh = after && !calm && after < 3.4 ? (Math.random() - .5) * 5 : 0;
        s.addColorStop(0, "#10223a"); s.addColorStop(.7, "#d9764a"); s.addColorStop(1, "#ffc37a"); g.fillStyle = s; g.fillRect(0, 0, W, H); g.save(); g.translate(sh, sh * .6);
        g.fillStyle = "#1a2129"; g.fillRect(0, 520, W, 90); g.fillStyle = "#0c1013"; g.fillRect(150, 500, 300, 26);
        g.strokeStyle = "#39424b"; g.lineWidth = 7; g.beginPath(); g.moveTo(388, 500); g.lineTo(388, 96); g.moveTo(438, 500); g.lineTo(438, 96); for (var i = 0; i < 9; i++) { g.moveTo(388, 500 - i * 45); g.lineTo(438, 455 - i * 45); g.moveTo(388, 455 - i * 45); g.lineTo(438, 455 - i * 45); } g.stroke();
        if (after) { for (i = 0; i < 26; i++) { var a = i * 2.4 + Math.floor(t / 90), r = 26 + ((i * 37 + t / 14) % 90) * Math.min(1, after); g.globalAlpha = .5 * Math.max(0, 1 - after / 6); g.fillStyle = i % 3 ? "#fff4e4" : "#ffd2a0"; g.beginPath(); g.arc(265 + Math.cos(a) * r * 3.2, 512 + Math.sin(a) * r * .4, r * .7, 0, 7); g.fill(); } g.globalAlpha = 1; }
        g.save(); g.translate(265, 500 - up);
        if (after) { var fl = 70 + (calm ? 20 : Math.random() * 45) + Math.min(120, up); g.fillStyle = "#ffb33a"; g.beginPath(); g.moveTo(-24, -4); g.lineTo(24, -4); g.lineTo(0, fl); g.fill(); g.fillStyle = "#fff6d6"; g.beginPath(); g.moveTo(-12, -4); g.lineTo(12, -4); g.lineTo(0, fl * .6); g.fill(); }
        g.fillStyle = PA; g.beginPath(); g.moveTo(-30, -6); g.lineTo(-30, -280); g.quadraticCurveTo(-28, -350, 0, -384); g.quadraticCurveTo(28, -350, 30, -280); g.lineTo(30, -6); g.fill(); g.fillStyle = INK; g.fillRect(-30, -250, 30, 62); g.fillRect(0, -188, 30, 62); g.fillStyle = OR; g.fillRect(-30, -290, 60, 14); g.beginPath(); g.moveTo(-30, -70); g.lineTo(-62, -6); g.lineTo(-30, -6); g.moveTo(30, -70); g.lineTo(62, -6); g.lineTo(30, -6); g.fill(); g.restore(); g.restore();
        rr(540, 150, 350, 250, 12, "#0c1013"); num(after ? 0 : n10(), 588, 190, 112, 170, "#ffb23e", "#241b10"); big("T-MINUS", 715, 440, 44, "#0c1013"); },
      function (t) { /* film leader */
        var fr = left - Math.floor(left), dark = after > 0 || (left < 1.999 && run | held && left < 2 - .06); g.fillStyle = "#1a1917"; g.fillRect(0, 0, W, H);
        var jx = calm || !run ? 0 : (Math.random() - .5) * 2.4; g.save(); g.translate(jx, -jx);
        if (dark && !(after > 0)) { g.fillStyle = "#070707"; g.fillRect(70, 0, W - 140, H); }
        else if (after) { g.fillStyle = "#efe7d2"; g.fillRect(70, 0, W - 140, H); big("PICTURE", 480, 246, 118, "#1a1917"); big("START", 480, 366, 118, "#1a1917"); }
        else { g.fillStyle = "#cfc6b0"; g.fillRect(70, 0, W - 140, H); var a = -Math.PI / 2 + (1 - fr) % 1 * Math.PI * 2; g.fillStyle = "#8f8775"; g.beginPath(); g.moveTo(480, 300); g.arc(480, 300, 620, -Math.PI / 2, a); g.fill(); g.save(); g.beginPath(); g.rect(70, 0, W - 140, H); g.clip(); g.strokeStyle = "#1a1917"; g.lineWidth = 5; g.beginPath(); g.moveTo(70, 300); g.lineTo(890, 300); g.moveTo(480, 0); g.lineTo(480, 600); g.moveTo(480, 300); g.lineTo(480 + Math.cos(a) * 620, 300 + Math.sin(a) * 620); g.stroke(); g.restore(); g.strokeStyle = "#1a1917"; g.lineWidth = 9; [262, 226].forEach(function (r) { g.beginPath(); g.arc(480, 300, r, 0, 7); g.stroke(); }); big(String(n10()), 480, 318, 330, "#1a1917"); }
        g.restore(); g.fillStyle = "#1a1917"; g.fillRect(0, 0, 70, H); g.fillRect(890, 0, 70, H); var off = run && !calm ? (t / 5) % 100 : 0; for (var i = -1; i < 7; i++) { rr(20, i * 100 + off + 20, 32, 52, 7, "#efe7d2"); rr(908, i * 100 + off + 20, 32, 52, 7, "#efe7d2"); }
        if (!calm && run) { g.strokeStyle = "rgba(250,246,230,.5)"; g.lineWidth = 1.5; for (i = 0; i < 3; i++) { var x = 90 + Math.random() * 780; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 4, H); g.stroke(); } } },
      function (t) { /* midnight */
        var s = g.createLinearGradient(0, 0, 0, H), i; s.addColorStop(0, "#0a0b24"); s.addColorStop(1, "#3a1b5a"); g.fillStyle = s; g.fillRect(0, 0, W, H);
        [[0, 300, 130], [120, 210, 120], [690, 180, 130], [810, 270, 160]].forEach(function (b, q) { g.fillStyle = "#14122e"; g.fillRect(b[0], b[1], b[2], H); for (var y = b[1] + 20; y < 500; y += 34) for (var x = b[0] + 14; x < b[0] + b[2] - 16; x += 28) { g.fillStyle = (x * 7 + y * 3 + q) % 5 ? "#ffd98a" : "#2a2550"; g.fillRect(x, y, 14, 18); } });
        g.fillStyle = "#c9ced8"; g.fillRect(475, 40, 10, 420); var by = 80 + (after ? 1 : 1 - left / T) * 300, tw = after ? 1 : .55; g.save(); g.translate(480, by); var gl = g.createRadialGradient(0, 0, 20, 0, 0, 150); gl.addColorStop(0, "rgba(255,240,200," + tw + ")"); gl.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = gl; g.fillRect(-150, -150, 300, 300); g.beginPath(); g.arc(0, 0, 62, 0, 7); g.clip(); for (i = -4; i < 5; i++) for (var k = -4; k < 5; k++) { g.fillStyle = ["#ffffff", "#ffd23f", "#ff8bb8", "#9fe8ff"][(i * 3 + k * 5 + 40 + (calm ? 0 : Math.floor(t / 160))) % 4]; g.beginPath(); g.moveTo(i * 17, k * 17 - 10); g.lineTo(i * 17 + 10, k * 17); g.lineTo(i * 17, k * 17 + 10); g.lineTo(i * 17 - 10, k * 17); g.fill(); } g.restore();
        big(after ? "NEW" : String(n10()), after ? 250 : 270, 250, after ? 150 : 250, "#fff"); big(after ? "YEAR" : "", 715, 250, 150, "#fff");
        g.fillStyle = "#07061a"; for (i = 0; i < 34; i++) { var hop = (run || after) && !calm ? Math.abs(Math.sin(t / 230 + i * 1.7)) * 13 : 0, hx = i * 29 + 6, hy = 548 + (i % 3) * 12 - hop; g.beginPath(); g.arc(hx, hy, 17, 0, 7); g.fill(); g.fillRect(hx - 21, hy + 12, 42, 80); if (i % 3 === 0) { g.fillRect(hx + 14, hy - 46, 8, 60); } }
        if (after && !calm) { if (!bits.length) for (i = 0; i < 130; i++) bits.push([Math.random() * W, -Math.random() * 500, 70 + Math.random() * 150, Math.random() * 7, i % 4]); bits.forEach(function (b) { g.save(); g.translate(b[0] + Math.sin(after * 2 + b[3]) * 24, b[1] + b[2] * after); g.rotate(after * 3 + b[3]); g.fillStyle = [OR, "#ffd23f", "#9fe8ff", "#ff8bb8"][b[4]]; g.fillRect(-6, -3, 12, 6); g.restore(); }); } },
      function () { /* shot clock */
        g.fillStyle = "#20140d"; g.fillRect(0, 0, W, H); g.fillStyle = "#c98a4b"; g.fillRect(0, 500, W, 100); g.strokeStyle = "#a86c33"; g.lineWidth = 3; for (var i = 0; i < 9; i++) { g.beginPath(); g.moveTo(i * 120, 500); g.lineTo(i * 120 - 60, 600); g.stroke(); }
        rr(330, 26, 300, 168, 10, "#0a0a0a"); num(after ? 0 : n10(), 384, 46, 86, 128, "#ff3b2f", "#2a0d0b"); g.fillStyle = "#4a4f55"; g.fillRect(468, 194, 24, 30);
        rr(230, 222, 500, 262, 10, after ? "#ff3b2f" : "#2f3439"); rr(244, 236, 472, 234, 5, "#dfe9ee"); g.strokeStyle = OR; g.lineWidth = 8; g.strokeRect(394, 330, 172, 116); g.fillStyle = OR; g.fillRect(396, 462, 168, 12); g.strokeStyle = "#fff"; g.lineWidth = 3; for (i = 0; i < 8; i++) { g.beginPath(); g.moveTo(402 + i * 22, 474); g.lineTo(424 + i * 15, 560); g.moveTo(556 - i * 22, 474); g.lineTo(534 - i * 15, 560); g.stroke(); }
        var p = after ? Math.min(1, after / .55) : 0, q = after > .55 ? Math.min(1, (after - .55) / .5) : 0, x = 130 + (480 - 130) * p, y = after ? 430 - Math.sin(p * Math.PI * .62) * 330 + p * p * 330 * .55 : 430; if (after > .55) { x = 480; y = 452 + q * q * 90; } g.fillStyle = "#e8742a"; g.beginPath(); g.arc(x, y, 38, 0, 7); g.fill(); g.strokeStyle = "#6b2d0c"; g.lineWidth = 3.5; g.beginPath(); g.arc(x, y, 38, 0, 7); g.moveTo(x - 38, y); g.lineTo(x + 38, y); g.moveTo(x, y - 38); g.lineTo(x, y + 38); g.stroke(); },
      function () { /* crosswalk */
        g.fillStyle = "#8fb7c9"; g.fillRect(0, 0, W, 440); g.fillStyle = "#b9b2a4"; g.fillRect(0, 440, W, 30); g.fillStyle = "#3b3e42"; g.fillRect(0, 470, W, 130); g.fillStyle = "#f4f0e4"; for (var i = 0; i < 8; i++) { g.beginPath(); g.moveTo(40 + i * 118, 480); g.lineTo(104 + i * 118, 480); g.lineTo(96 + i * 122, 600); g.lineTo(16 + i * 122, 600); g.fill(); }
        g.fillStyle = "#2b2f33"; g.fillRect(462, 420, 36, 60); rr(176, 40, 608, 390, 22, "#16191c"); rr(200, 64, 268, 342, 10, "#050606"); rr(492, 64, 268, 342, 10, "#050606");
        var hand = after > 0 || !run && !held && left < T || Math.floor(left * 2) % 2 === 0 || held; if (hand) { g.fillStyle = "#ff7a1a"; rr(276, 208, 112, 130, 30, "#ff7a1a"); [[276, 128], [305, 104], [334, 104], [363, 124]].forEach(function (f) { rr(f[0], f[1], 24, 130, 12, "#ff7a1a"); }); g.save(); g.translate(384, 268); g.rotate(.62); rr(-12, -78, 26, 104, 13, "#ff7a1a"); g.restore(); }
        if (!after) num(n10(), 524, 128, 90, 200, "#ff7a1a", "#1c0f06"); }
    ];
    function say(m) { if (m !== said) { said = m; txt.textContent = m; } }
    function status() { var k = KIND[kind]; say(after ? k.end : held ? k.hold + n10() + "." : run ? String(n10()) : ""); go.textContent = run || held ? "Scrub" : "Start"; holdB.disabled = !(run || held); holdB.setAttribute("aria-pressed", held ? "true" : "false"); holdB.textContent = held ? "Resume" : "Hold"; }
    function step(t) {
      raf = 0; var dt = Math.min(.1, (t - last) / 1000 || 0); last = t;
      if (run) { left -= dt; var n = Math.max(0, n10()); if (left <= 0) { left = 0; run = false; after = .001; shown = 0; KIND[kind].zero(); } else if (n !== shown) { shown = n; KIND[kind].tick(n); } status(); }
      else if (after) after += dt;
      SC[kind](t); if (run || after && after < 6) kick();
    }
    function kick() { if (!raf && !document.hidden) raf = requestAnimationFrame(step); }
    function reset() { hush(); run = held = false; after = 0; left = T; shown = 11; bits = []; status(); last = performance.now(); kick(); }
    go.addEventListener("click", function () { if (run || held) return reset(); reset(); try { audio(); } catch (e) {} run = true; last = performance.now(); status(); kick(); });
    holdB.addEventListener("click", function () { if (run) { run = false; held = true; hush(); } else if (held) { held = false; run = true; last = performance.now(); } status(); last = performance.now(); kick(); });
    ks.forEach(function (b, i) { b.addEventListener("click", function () { kind = i; ks.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); reset(); }); });
    document.addEventListener("visibilitychange", function () { if (document.hidden && run) { run = false; held = true; hush(); status(); } last = performance.now(); kick(); });
    status(); kick(); if (document.fonts && document.fonts.load) document.fonts.load('40px "Saira Stencil One"').then(kick, kick);
  }
  /* quiz */
  var qd = readJSON("quiz-data"), qz = $("quiz");
  if (qd && qz) {
    var score = 0, done = 0;
    qd.forEach(function (q, i) {
      var d = document.createElement("div"); d.className = "q";
      d.innerHTML = "<p><b>" + (i + 1) + ".</b> " + q.q.replace(/</g, "&lt;") + "</p>";
      q.options.forEach(function (o, j) {
        var b = document.createElement("button"); b.type = "button"; b.textContent = o;
        b.addEventListener("click", function () {
          if (d.dataset.done) return; d.dataset.done = 1; done++;
          if (j === q.answer) { score++; b.classList.add("right"); } else { b.classList.add("wrong"); d.querySelectorAll("button")[q.answer].classList.add("right"); }
          var w = document.createElement("p"); w.className = "why";
          w.innerHTML = q.why.replace(/</g, "&lt;") + (q.section ? ' <a href="/' + q.section + '/">Read more</a>' : "") + (done === qd.length ? " <b>Score: " + score + " of " + qd.length + ".</b>" : "");
          d.appendChild(w);
        });
        d.appendChild(b);
      });
      qz.appendChild(d);
    });
  }
})();
