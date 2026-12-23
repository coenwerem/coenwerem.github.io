/* DexReach project page: theme, navigation, clip players, lightbox, and charts. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }

  /* ---------- Theme ---------- */
  var THEME_OVERRIDE_KEY = "theme-override";
  var themeMql = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  function getSystemTheme() {
    return themeMql && themeMql.matches ? "dark-mode" : "light-mode";
  }
  function getStoredThemeOverride() {
    try {
      localStorage.removeItem("theme");
      var v = localStorage.getItem(THEME_OVERRIDE_KEY);
      return v === "dark-mode" || v === "light-mode" ? v : null;
    } catch (e) { return null; }
  }
  function resolveTheme() {
    var sys = getSystemTheme();
    var stored = getStoredThemeOverride();
    if (stored === sys) {
      try { localStorage.removeItem(THEME_OVERRIDE_KEY); } catch (e) {}
      return sys;
    }
    return stored || sys;
  }
  function applyDexTheme(theme) {
    var dark = theme === "dark-mode";
    root.classList.toggle("dark-mode", dark);
    root.classList.toggle("light-mode", !dark);
    if (doc.body) {
      doc.body.classList.toggle("dark-mode", dark);
      doc.body.classList.toggle("light-mode", !dark);
    }
    syncThemeBtn();
  }
  function toggleDexTheme() {
    var next = root.classList.contains("dark-mode") ? "light-mode" : "dark-mode";
    applyDexTheme(next);
    try {
      if (next === getSystemTheme()) localStorage.removeItem(THEME_OVERRIDE_KEY);
      else localStorage.setItem(THEME_OVERRIDE_KEY, next);
    } catch (e) {}
  }
  function syncThemeBtn() {
    var dark = root.classList.contains("dark-mode");
    var label = dark ? "Switch to light mode" : "Switch to dark mode";
    $$("#themeToggle, [data-theme-toggle]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", dark ? "true" : "false");
      btn.setAttribute("aria-label", label);
      btn.title = label;
      var textEl = $(".theme-toggle-label", btn);
      if (textEl) textEl.textContent = dark ? "Light mode" : "Dark mode";
    });
  }
  applyDexTheme(resolveTheme());

  /* ---------- Hydrate or load shared sitewide navbar (../navbar.html) ---------- */
  var navHolder = $("#navbar-placeholder");
  function wireDexNav() {
    $$("#themeToggle, [data-theme-toggle]", navHolder).forEach(function (btn) {
      btn.addEventListener("click", toggleDexTheme);
    });
    syncThemeBtn();
    $$(".navbar-nav .nav-item > a", navHolder).forEach(function (a) {
      if (/research\.html$/.test(a.getAttribute("href") || "")) {
        a.parentElement.classList.add("active");
        a.setAttribute("aria-current", "page");
      }
    });
    var mobileToggle = $("#mobileNavToggle", navHolder);
    var mainNavbar = $("#mainNavbar", navHolder);
    function closeMobile() {
      if (!mobileToggle || !mainNavbar) return;
      mobileToggle.setAttribute("aria-expanded", "false");
      mainNavbar.classList.remove("is-open");
    }
    if (mobileToggle && mainNavbar) {
      mobileToggle.addEventListener("click", function (ev) {
        ev.stopPropagation();
        var open = mobileToggle.getAttribute("aria-expanded") === "true";
        mobileToggle.setAttribute("aria-expanded", String(!open));
        mainNavbar.classList.toggle("is-open", !open);
      });
      mainNavbar.addEventListener("click", function (ev) {
        if (ev.target.closest("a")) closeMobile();
      });
      doc.addEventListener("click", function (ev) {
        if (!navHolder.contains(ev.target)) closeMobile();
      });
      doc.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape") closeMobile();
      });
    }
  }
  if (navHolder) {
    if ($(".navbar", navHolder)) {
      wireDexNav();
    } else {
      fetch("../navbar.html?v=20261223-sticky")
        .then(function (r) { return r.text(); })
        .then(function (html) {
          var tmp = doc.createElement("div");
          tmp.innerHTML = html;
          $$("a", tmp).forEach(function (a) {
            var h = a.getAttribute("href");
            if (h && !/^https?:|^#/.test(h)) a.setAttribute("href", "../" + h);
          });
          $$("img", tmp).forEach(function (img) {
            var s = img.getAttribute("src");
            if (s && !/^https?:|^data:|^\//.test(s)) img.setAttribute("src", "../" + s);
          });
          navHolder.innerHTML = tmp.innerHTML;
          wireDexNav();
        })
        .catch(function () {});
    }
  }
  if (themeMql) {
    var onSystemThemeChange = function (e) {
      try { localStorage.removeItem(THEME_OVERRIDE_KEY); } catch (err) {}
      applyDexTheme(e.matches ? "dark-mode" : "light-mode");
    };
    if (themeMql.addEventListener) themeMql.addEventListener("change", onSystemThemeChange);
    else if (themeMql.addListener) themeMql.addListener(onSystemThemeChange);
  }
  window.addEventListener("pageshow", function () {
    var target = resolveTheme();
    if (!root.classList.contains(target)) applyDexTheme(target);
  });
  window.addEventListener("storage", function (e) {
    if (e.key === THEME_OVERRIDE_KEY || e.key === null) {
      var target = resolveTheme();
      if (!root.classList.contains(target)) applyDexTheme(target);
    }
  });

  /* ---------- Top bar, page navigation, and section tracking ---------- */
  var bar = $(".bar"), hero = $(".hero"), rail = $("#rail"), tocBtn = $("#tocToggle"), tocBackdrop = $("#tocBackdrop");
  var barLinks = $$(".bar-nav a[href^='#']"), railLinks = rail ? $$("a[href^='#']", rail) : [];
  var spyTargets = [];
  railLinks.concat(barLinks).forEach(function (a) {
    var id = a.getAttribute("href").slice(1), el = doc.getElementById(id);
    if (el && spyTargets.indexOf(el) < 0) spyTargets.push(el);
  });
  function setCurrent(id) {
    barLinks.forEach(function (a) { a.classList.toggle("is-current", a.getAttribute("href") === "#" + id); });
    var current = null;
    railLinks.forEach(function (a) {
      var on = a.getAttribute("href") === "#" + id;
      a.classList.toggle("is-current", on);
      if (on) current = a;
    });
    if (!rail) return;
    $$("li", rail).forEach(function (li) { li.classList.remove("is-open"); });
    if (current) {
      var top = current.closest(".rail > ol > li");
      if (top) {
        top.classList.add("is-open");
        // A subsection keeps its parent section marked as well.
        var parent = top.querySelector("a");
        if (parent !== current) { parent.classList.add("is-current"); barLinks.forEach(function (a) { a.classList.toggle("is-current", a.getAttribute("href") === parent.getAttribute("href")); }); }
      }
    }
  }
  var ticking = false, lastId = null;
  function onScroll() {
    ticking = false;
    var y = window.scrollY, past = hero ? y > hero.offsetHeight - 70 : true;
    if (bar) bar.classList.toggle("is-solid", past);
    doc.body.classList.toggle("past-hero", past);
    var max = doc.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.setProperty("--progress", max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
    var line = window.innerHeight * 0.3, id = null;
    spyTargets.forEach(function (el) {
      if (!el.offsetParent && el.tagName !== "SECTION") return;
      if (el.getBoundingClientRect().top <= line) id = el.id;
    });
    if (id !== lastId) { lastId = id; setCurrent(id); }
  }
  function requestSpy() { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }
  window.addEventListener("scroll", requestSpy, { passive: true });
  window.addEventListener("resize", requestSpy);
  window.addEventListener("dx:layout", requestSpy);
  onScroll();

  function setToc(open) {
    doc.body.classList.toggle("toc-open", open);
    if (tocBtn) tocBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }
  if (tocBtn && rail) {
    tocBtn.addEventListener("click", function () { setToc(!doc.body.classList.contains("toc-open")); });
    if (tocBackdrop) tocBackdrop.addEventListener("click", function () { setToc(false); });
    rail.addEventListener("click", function (e) { if (e.target.closest("a")) setToc(false); });
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && doc.body.classList.contains("toc-open")) { setToc(false); tocBtn.focus(); } });
  }

  /* ---------- Video playback and GR00T 2 speed controls ---------- */
  function safePlay(v) {
    if (reduceMotion || v.dataset.userPaused === "1") return;
    v.muted = true;
    if (v.defaultPlaybackRate && v.playbackRate !== v.defaultPlaybackRate) {
      v.playbackRate = v.defaultPlaybackRate;
    }
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  }
  function autoPause(v) { v.dataset.autoPause = "1"; v.pause(); }
  $$("video[data-auto]").forEach(function (v) {
    v.addEventListener("pause", function () {
      if (v.dataset.autoPause === "1") { v.dataset.autoPause = ""; return; }
      if (!v.ended) v.dataset.userPaused = "1";
    });
    v.addEventListener("play", function () { v.dataset.userPaused = ""; });
  });

  var RATES = [0.5, 1, 1.5, 2];
  var VICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg>'
  };
  function vClock(t) {
    var s = Math.max(0, Math.floor(t || 0));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }
  var stageFit = "ResizeObserver" in window ? new ResizeObserver(function (entries) {
    entries.forEach(function (e) {
      var bar = $(".vctl", e.target);
      if (!bar) return;
      var w = e.contentRect.width;
      bar.classList.toggle("narrow", w <= 460);
      bar.classList.toggle("tiny", w <= 300);
    });
  }) : null;

  $$(".stage").forEach(function (stage) {
    var v = $("video", stage);
    if (!v) return;
    v.removeAttribute("controls");
    v.controls = false;
    var bar = doc.createElement("div");
    bar.className = "vctl";
    bar.innerHTML =
      '<button type="button" class="vc-play" aria-label="Play">' + VICON.play + '</button>' +
      '<input class="vc-seek" type="range" min="0" max="1000" step="1" value="0" aria-label="Seek">' +
      '<span class="vc-time">0:00</span>' +
      '<span class="vc-rates" role="group" aria-label="Playback speed">' +
      RATES.map(function (r) {
        var on = r === 1;
        return '<button type="button" class="vc-rate' + (on ? ' on' : '') + '" data-r="' + r + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + r + '\u00d7</button>';
      }).join("") +
      '</span>';
    stage.appendChild(bar);
    if (stageFit) stageFit.observe(stage);
    var playBtn = $(".vc-play", bar), seek = $(".vc-seek", bar), timeEl = $(".vc-time", bar), chips = $$(".vc-rate", bar);
    function togglePlay() {
      if (v.paused) {
        v.dataset.userPaused = "";
        v.muted = true;
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      } else {
        v.dataset.userPaused = "1";
        v.pause();
      }
    }
    v.addEventListener("click", togglePlay);
    playBtn.addEventListener("click", togglePlay);
    function syncState() {
      playBtn.innerHTML = v.paused ? VICON.play : VICON.pause;
      playBtn.setAttribute("aria-label", v.paused ? "Play" : "Pause");
      stage.classList.toggle("is-paused", v.paused && v.dataset.userPaused === "1");
    }
    v.addEventListener("play", syncState);
    v.addEventListener("pause", syncState);
    syncState();
    var dragging = false;
    v.addEventListener("timeupdate", function () {
      if (dragging || !v.duration) return;
      seek.value = Math.round((v.currentTime / v.duration) * 1000);
      timeEl.textContent = vClock(v.currentTime);
    });
    v.addEventListener("loadedmetadata", function () {
      timeEl.textContent = vClock(v.currentTime);
    });
    seek.addEventListener("input", function () {
      dragging = true;
      if (!v.duration) return;
      v.currentTime = (Number(seek.value) / 1000) * v.duration;
      timeEl.textContent = vClock(v.currentTime);
    });
    seek.addEventListener("change", function () { dragging = false; });
    chips.forEach(function (btn, idx) {
      btn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        var folded = chips.every(function (x) { return x === btn || !x.offsetParent; });
        var pick = folded && btn.classList.contains("on") ? chips[(idx + 1) % chips.length] : btn;
        var rate = Number(pick.getAttribute("data-r")) || 1;
        v.defaultPlaybackRate = rate;
        v.playbackRate = rate;
        stage.classList.toggle("has-rate", rate !== 1);
        chips.forEach(function (x) {
          var isOn = x === pick;
          x.classList.toggle("on", isOn);
          x.setAttribute("aria-pressed", isOn ? "true" : "false");
        });
      });
    });
  });
  var visible = new WeakMap();
  if ("IntersectionObserver" in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        visible.set(v, e.isIntersecting);
        var clip = v.closest(".clip");
        var active = !clip || clip.classList.contains("is-active") || !clip.closest("[data-ready]");
        if (e.isIntersecting && active) safePlay(v); else if (!v.paused) autoPause(v);
      });
    }, { threshold: 0.35 });
    $$("video[data-auto]").forEach(function (v) { vio.observe(v); });
  }

  var heroVideo = $(".hero-media video"), heroBtn = $("#heroToggle");
  if (heroVideo && heroBtn) {
    if (reduceMotion) hero.classList.add("is-paused");
    heroBtn.addEventListener("click", function () {
      if (heroVideo.paused) { heroVideo.dataset.userPaused = ""; heroVideo.play(); hero.classList.remove("is-paused"); heroBtn.setAttribute("aria-label", "Pause background video"); }
      else { heroVideo.pause(); hero.classList.add("is-paused"); heroBtn.setAttribute("aria-label", "Play background video"); }
    });
  }

  /* ---------- Clip players ---------- */
  $$("[data-player]").forEach(function (player) {
    var clips = $$(".clip", player), thumbs = $$(".thumb", player);
    if (clips.length < 2 || thumbs.length !== clips.length) return;
    player.setAttribute("data-ready", "");
    function show(i, focus) {
      clips.forEach(function (c, j) {
        c.classList.toggle("is-active", j === i);
        var v = $("video", c);
        if (v && j !== i && !v.paused) autoPause(v);
      });
      thumbs.forEach(function (t, j) {
        t.setAttribute("aria-selected", j === i ? "true" : "false");
        t.tabIndex = j === i ? 0 : -1;
      });
      var v = $("video", clips[i]);
      if (v) { v.dataset.userPaused = ""; if (visible.get(v) !== false) safePlay(v); }
      if (focus) thumbs[i].focus();
    }
    thumbs.forEach(function (t, i) {
      t.addEventListener("click", function () { show(i, false); });
      t.addEventListener("keydown", function (e) {
        var k = e.key, n = thumbs.length;
        if (k === "ArrowRight" || k === "ArrowDown") { e.preventDefault(); show((i + 1) % n, true); }
        else if (k === "ArrowLeft" || k === "ArrowUp") { e.preventDefault(); show((i + n - 1) % n, true); }
        else if (k === "Home") { e.preventDefault(); show(0, true); }
        else if (k === "End") { e.preventDefault(); show(n - 1, true); }
      });
    });
    var start = 0;
    clips.forEach(function (c, i) { if (c.classList.contains("is-active")) start = i; });
    show(start, false);
  });

  /* ---------- Tab sets ---------- */
  $$(".tabset").forEach(function (set) {
    var tabs = $$(".tab", set), panels = $$(".tabpanel", set);
    if (tabs.length !== panels.length) return;
    set.setAttribute("data-ready", "");
    function show(i, focus) {
      tabs.forEach(function (t, j) { t.setAttribute("aria-selected", j === i ? "true" : "false"); t.tabIndex = j === i ? 0 : -1; });
      panels.forEach(function (p, j) {
        p.classList.toggle("is-active", j === i);
        if (j !== i) $$("video", p).forEach(function (v) { if (!v.paused) autoPause(v); });
      });
      if (focus) tabs[i].focus();
      window.dispatchEvent(new Event("dx:layout"));
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { show(i, false); });
      t.addEventListener("keydown", function (e) {
        var n = tabs.length;
        if (e.key === "ArrowRight") { e.preventDefault(); show((i + 1) % n, true); }
        else if (e.key === "ArrowLeft") { e.preventDefault(); show((i + n - 1) % n, true); }
      });
    });
    show(0, false);
    // A link to a heading inside a hidden panel opens the panel first.
    function openForHash() {
      var id = location.hash.slice(1); if (!id) return;
      panels.forEach(function (p, i) {
        if (p.id === id || p.querySelector("[id='" + id.replace(/'/g, "") + "']")) { show(i, false); p.scrollIntoView(); }
      });
    }
    window.addEventListener("hashchange", openForHash);
    openForHash();
  });

  /* ---------- Lightbox ---------- */
  var box = $("#lightbox"), boxImg = box && $("img", box), lastFocus = null;
  function closeBox() {
    if (!box) return;
    box.classList.remove("is-open"); boxImg.removeAttribute("src");
    doc.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }
  if (box) {
    $$("img.zoomable").forEach(function (img) {
      img.tabIndex = 0; img.setAttribute("role", "button");
      function open() {
        lastFocus = img;
        boxImg.src = img.getAttribute("data-full") || img.currentSrc || img.src;
        boxImg.alt = img.alt;
        box.classList.add("is-open"); doc.body.style.overflow = "hidden";
        $(".lightbox-close", box).focus();
      }
      img.addEventListener("click", open);
      img.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    });
    box.addEventListener("click", closeBox);
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape") closeBox(); });
  }
  $$("[data-lightbox]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (!box) return;
      e.preventDefault(); lastFocus = a;
      boxImg.src = a.getAttribute("href"); boxImg.alt = a.getAttribute("data-alt") || "";
      box.classList.add("is-open"); doc.body.style.overflow = "hidden";
    });
  });

  /* ---------- BibTeX ---------- */
  var copyBtn = $("#copyBibtexBtn"), bibCode = $("#dexreachBibtex");
  if (copyBtn && bibCode && navigator.clipboard) {
    copyBtn.addEventListener("click", function () {
      navigator.clipboard.writeText(bibCode.textContent).then(function () {
        copyBtn.textContent = "Copied"; copyBtn.classList.add("is-done");
        setTimeout(function () { copyBtn.textContent = "Copy"; copyBtn.classList.remove("is-done"); }, 1800);
      }).catch(function () {});
    });
  }

  /* ---------- Reveal on scroll ---------- */
  if ("IntersectionObserver" in window && !reduceMotion) {
    var targets = $$(".sec .wrap > *, .player, .fig, .chart, .arch, .steps, .stats, .versus, .plots");
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); rio.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -6% 0px" });
    targets.forEach(function (t) {
      if (t.closest(".plots") && !t.classList.contains("plots")) return;
      if (t.getBoundingClientRect().top < window.innerHeight) return;
      t.classList.add("reveal"); rio.observe(t);
    });
  }

  /* ================= Charts ================= */
  var D = window.DX_DATA;
  if (!D) return;
  var NS = "http://www.w3.org/2000/svg";
  function svgEl(name, attrs, parent, text) {
    var n = doc.createElementNS(NS, name);
    for (var k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function fmt(v, d) { return Number(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function pct(a, b) { return a / b * 100; }
  function lin(d0, d1, r0, r1) { return function (v) { return r0 + (v - d0) / (d1 - d0) * (r1 - r0); }; }
  function logS(d0, d1, r0, r1) { var a = Math.log(d0), b = Math.log(d1); return function (v) { return r0 + (Math.log(v) - a) / (b - a) * (r1 - r0); }; }
  function wrapLabel(label, maxChars) {
    if (label.length <= maxChars) return [label];
    var parts = label.split(/(?<=[–\-])|\s+/), lines = [], cur = "";
    parts.forEach(function (p) {
      var joiner = cur && !/[–\-]$/.test(cur) ? " " : "";
      if ((cur + joiner + p).length > maxChars && cur) { lines.push(cur); cur = p; }
      else cur = cur + joiner + p;
    });
    if (cur) lines.push(cur);
    return lines.slice(0, 3);
  }
  function tipFor(plot) {
    var tip = $(".tip", plot);
    if (!tip) { tip = doc.createElement("div"); tip.className = "tip"; tip.setAttribute("role", "status"); plot.appendChild(tip); }
    return {
      show: function (x, y, value, lines) {
        tip.textContent = "";
        var b = doc.createElement("b"); b.textContent = value; tip.appendChild(b);
        (lines || []).forEach(function (l) { var s = doc.createElement("span"); s.textContent = l; tip.appendChild(s); });
        var w = plot.clientWidth, half = tip.offsetWidth / 2;
        tip.style.left = Math.max(half + 2, Math.min(w - half - 2, x)) + "px";
        tip.style.top = Math.max(tip.offsetHeight + 12, y) + "px";
        tip.classList.add("is-on"); plot.classList.add("has-hover");
      },
      hide: function () { tip.classList.remove("is-on"); plot.classList.remove("has-hover"); }
    };
  }
  function bind(hit, mark, tip, fn) {
    function on() { if (mark) mark.classList.add("is-hover"); var a = fn(); tip.show(a[0], a[1], a[2], a[3]); }
    function off() { if (mark) mark.classList.remove("is-hover"); tip.hide(); }
    hit.addEventListener("pointerenter", on); hit.addEventListener("pointermove", on);
    hit.addEventListener("pointerleave", off); hit.addEventListener("pointercancel", off);
  }
  function barPath(x, y0, y1, w) {
    // Rounded at the data end, square at the baseline.
    var h = Math.abs(y1 - y0), r = Math.min(4, w / 2, h), s = y1 < y0 ? 1 : -1;
    if (h < 0.5) return "";
    return "M" + x + "," + y0 + "V" + (y1 + s * r) + "Q" + x + "," + y1 + " " + (x + r) + "," + y1 +
      "H" + (x + w - r) + "Q" + (x + w) + "," + y1 + " " + (x + w) + "," + (y1 + s * r) + "V" + y0 + "Z";
  }
  function hbarPath(x0, x1, y, h) {
    var w = x1 - x0, r = Math.min(4, h / 2, w);
    if (w < 0.5) return "";
    return "M" + x0 + "," + y + "H" + (x1 - r) + "Q" + x1 + "," + y + " " + x1 + "," + (y + r) +
      "V" + (y + h - r) + "Q" + x1 + "," + (y + h) + " " + (x1 - r) + "," + (y + h) + "H" + x0 + "Z";
  }

  /* Vertical grouped bars. cfg: groups[], subs[], series[{name, cls, values[], detail[]}], y{min,max,ticks,unit,title}, ref{v,label}, label: "ours"|"all" */
  function groupedBars(plot, cfg) {
    var W = plot.clientWidth, narrow = W < 520;
    var n = cfg.series.length, g = cfg.groups.length;
    var mL = 36, mR = cfg.ref ? 56 : 8, mT = cfg.y.title ? 34 : 24;
    var band = (W - mL - mR) / g;
    var chars = Math.max(6, Math.floor(band / 6.6));
    var labelLines = cfg.groups.map(function (l) { return wrapLabel(l, chars); });
    var maxLines = Math.max.apply(null, labelLines.map(function (l) { return l.length; }));
    var mB = 12 + maxLines * 15 + (cfg.subs ? 17 : 0);
    var H = (cfg.height || (narrow ? 250 : 300)) + mB;
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img", "aria-label": cfg.label_ }, null);
    var y = lin(cfg.y.min || 0, cfg.y.max, H - mB, mT), y0 = y(0);
    cfg.y.ticks.forEach(function (t) {
      svgEl("line", { x1: mL, x2: W - mR, y1: y(t), y2: y(t), class: t === 0 ? "c-axis" : "c-grid" }, svg);
      svgEl("text", { x: mL - 7, y: y(t) + 4, "text-anchor": "end", class: "c-tick" }, svg, t + (cfg.y.unit && t === cfg.y.ticks[cfg.y.ticks.length - 1] ? cfg.y.unit : ""));
    });
    var bw = Math.min(24, (band * 0.8 - 2 * (n - 1)) / n);
    var inner = bw * n + 2 * (n - 1);
    var tip = tipFor(plot), marks = svgEl("g", {}, svg), labels = svgEl("g", {}, svg), hits = svgEl("g", {}, svg);
    var d = cfg.y.decimals == null ? 1 : cfg.y.decimals;
    cfg.groups.forEach(function (gl, gi) {
      var gx = mL + band * gi + (band - inner) / 2;
      cfg.series.forEach(function (s, si) {
        var v = s.values[gi]; if (v == null) return;
        var x = gx + si * (bw + 2), yv = y(v);
        var mark = svgEl("path", { d: barPath(x, y0, yv, bw), class: "c-bar " + s.cls }, marks);
        var showLabel = cfg.label === "all" ? bw >= 22 || s.cls === "s-ours" : s.cls === "s-ours";
        if (showLabel) {
          svgEl("text", { x: x + bw / 2, y: v >= 0 ? yv - 6 : yv + 15, "text-anchor": "middle", class: "c-val" + (s.cls === "s-ours" ? "" : " c-val--mute") }, labels,
            fmt(v, v === 0 ? 0 : (cfg.y.labelDecimals == null ? (Math.abs(v) >= 100 || d === 0 ? 0 : d) : cfg.y.labelDecimals)));
        }
        var hit = svgEl("rect", { x: x - 1, y: mT, width: bw + 2, height: H - mB - mT, class: "c-hit" }, hits);
        bind(hit, mark, tip, function () {
          return [x + bw / 2, Math.min(yv, y0) - 2, fmt(v, d) + (cfg.y.unit || ""), [s.name + " · " + gl].concat(s.detail ? [s.detail[gi]] : [])];
        });
      });
      labelLines[gi].forEach(function (line, li) {
        svgEl("text", { x: mL + band * (gi + 0.5), y: H - mB + 20 + li * 15, "text-anchor": "middle", class: "c-cat" }, svg, line);
      });
      if (cfg.subs) svgEl("text", { x: mL + band * (gi + 0.5), y: H - mB + 22 + maxLines * 15, "text-anchor": "middle", class: "c-cat c-cat--sub" }, svg, cfg.subs[gi]);
    });
    if (cfg.ref) {
      svgEl("line", { x1: mL, x2: W - mR, y1: y(cfg.ref.v), y2: y(cfg.ref.v), class: "c-ref" }, svg);
      svgEl("text", { x: W - mR + 6, y: y(cfg.ref.v) + 4, class: "c-ref-label" }, svg, cfg.ref.label);
    }
    if (cfg.y.title) svgEl("text", { x: 0, y: 11, class: "c-axis-title" }, svg, cfg.y.title);
    plot.appendChild(svg);
  }

  /* Horizontal bars. cfg: rows[{label, value, cls, text}], x{max,ticks,title} */
  function hBars(plot, cfg) {
    var W = plot.clientWidth, narrow = W < 520;
    var maxLabel = Math.max.apply(null, cfg.rows.map(function (r) { return r.label.length; }));
    var mL = Math.min(maxLabel * 6.5 + 10, W * (narrow ? 0.5 : 0.44)), mR = cfg.pad || 86, mT = 6, rowH = cfg.rowH || 30, mB = 30;
    var chars = Math.floor((mL - 10) / 6.3);
    var rowsLines = cfg.rows.map(function (r) { return wrapLabel(r.label, chars); });
    var heights = rowsLines.map(function (l) { return Math.max(rowH, l.length * 15 + 12); });
    var H = mT + heights.reduce(function (a, b) { return a + b; }, 0) + mB;
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img", "aria-label": cfg.label_ }, null);
    var x = lin(0, cfg.x.max, mL, W - mR);
    cfg.x.ticks.forEach(function (t) {
      svgEl("line", { x1: x(t), x2: x(t), y1: mT, y2: H - mB, class: t === 0 ? "c-axis" : "c-grid" }, svg);
      svgEl("text", { x: x(t), y: H - mB + 16, "text-anchor": "middle", class: "c-tick" }, svg, String(t));
    });
    if (cfg.x.title) svgEl("text", { x: (mL + W - mR) / 2, y: H - 1, "text-anchor": "middle", class: "c-axis-title" }, svg, cfg.x.title);
    var tip = tipFor(plot), yy = mT, th = 14;
    cfg.rows.forEach(function (r, i) {
      var h = heights[i], cy = yy + h / 2, x1 = x(r.value);
      rowsLines[i].forEach(function (line, li) {
        svgEl("text", { x: mL - 10, y: cy + 4 + (li - (rowsLines[i].length - 1) / 2) * 15, "text-anchor": "end", class: "c-cat" }, svg, line);
      });
      var mark = svgEl("path", { d: hbarPath(x(0), x1, cy - th / 2, th), class: "c-bar " + r.cls }, svg);
      svgEl("text", { x: x1 + 8, y: cy + 4, class: "c-val" + (r.cls === "s-ours" ? "" : " c-val--mute") }, svg, r.text);
      var hit = svgEl("rect", { x: mL, y: yy, width: W - mL, height: h, class: "c-hit" }, svg);
      bind(hit, mark, tip, function () { return [Math.min(x1, W - 60), cy - th / 2 - 2, r.text, [r.label].concat(r.detail ? [r.detail] : [])]; });
      yy += h;
    });
    plot.appendChild(svg);
  }

  /* Dumbbell rows. cfg: rows[{label, sub, a, b, aText, bText}], x{max,ticks,unit}, aName, bName */
  function dumbbell(plot, cfg) {
    var W = plot.clientWidth, narrow = W < 520;
    var mL = narrow ? 128 : 190, mR = 54, mT = 8, rowH = 46, mB = 30;
    var H = mT + cfg.rows.length * rowH + mB;
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img", "aria-label": cfg.label_ }, null);
    var x = lin(0, cfg.x.max, mL, W - mR);
    cfg.x.ticks.forEach(function (t) {
      svgEl("line", { x1: x(t), x2: x(t), y1: mT, y2: H - mB, class: t === 0 ? "c-axis" : "c-grid" }, svg);
      svgEl("text", { x: x(t), y: H - mB + 16, "text-anchor": "middle", class: "c-tick" }, svg, t + (cfg.x.unit || ""));
    });
    var tip = tipFor(plot);
    cfg.rows.forEach(function (r, i) {
      var cy = mT + rowH * (i + 0.5), xa = x(r.a), xb = x(r.b);
      svgEl("text", { x: mL - 12, y: cy - 2, "text-anchor": "end", class: "c-cat" }, svg, r.label);
      svgEl("text", { x: mL - 12, y: cy + 13, "text-anchor": "end", class: "c-cat c-cat--sub" }, svg, r.sub);
      svgEl("line", { x1: xa, x2: xb, y1: cy, y2: cy, class: "c-link" }, svg);
      var da = svgEl("circle", { cx: xa, cy: cy, r: 5.5, class: "c-dot s-a" }, svg);
      var db = svgEl("circle", { cx: xb, cy: cy, r: 6.5, class: "c-dot s-ours" }, svg);
      svgEl("text", { x: xb + 12, y: cy + 4, class: "c-val c-val--lg" }, svg, fmt(r.b, 1) + "%");
      if (xa - x(0) > 34) svgEl("text", { x: xa - 11, y: cy + 4, "text-anchor": "end", class: "c-val c-val--mute" }, svg, fmt(r.a, 1));
      var mid = (xa + xb) / 2;
      var ha = svgEl("rect", { x: mL - 4, y: cy - rowH / 2, width: Math.max(8, mid - mL + 4), height: rowH, class: "c-hit" }, svg);
      var hb = svgEl("rect", { x: mid, y: cy - rowH / 2, width: W - mid, height: rowH, class: "c-hit" }, svg);
      bind(ha, da, tip, function () { return [xa, cy - 8, fmt(r.a, 1) + "%", [r.aName + " · " + r.label, r.aText]]; });
      bind(hb, db, tip, function () { return [xb, cy - 9, fmt(r.b, 1) + "%", ["DexReach · " + r.label, r.bText]]; });
    });
    plot.appendChild(svg);
  }

  /* Lines. cfg: series[{name, cls, dash, pts[[x,y]], markers}], x{domain,ticks,log,title,labels}, y{domain,ticks,log,title}, bands[{from,to,cls,label,labelAt}], ref{v,label} */
  function lineChart(plot, cfg) {
    var W = plot.clientWidth;
    var mL = 44, mR = cfg.ref && cfg.ref.side ? 54 : 18, mT = cfg.y.title ? 30 : 16, mB = 42;
    var H = (cfg.height || 230) + mB;
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img", "aria-label": cfg.label_ }, null);
    var x = (cfg.x.log ? logS : lin)(cfg.x.domain[0], cfg.x.domain[1], mL, W - mR);
    var y = (cfg.y.log ? logS : lin)(cfg.y.domain[0], cfg.y.domain[1], H - mB, mT);
    (cfg.bands || []).forEach(function (b) {
      svgEl("rect", { x: mL, width: W - mR - mL, y: y(b.to), height: y(b.from) - y(b.to), class: b.cls }, svg);
    });
    cfg.y.ticks.forEach(function (t) {
      svgEl("line", { x1: mL, x2: W - mR, y1: y(t), y2: y(t), class: "c-grid" }, svg);
      svgEl("text", { x: mL - 7, y: y(t) + 4, "text-anchor": "end", class: "c-tick" }, svg, String(t));
    });
    cfg.x.ticks.forEach(function (t, i) {
      svgEl("text", { x: x(t), y: H - mB + 17, "text-anchor": "middle", class: "c-tick" }, svg, cfg.x.labels ? cfg.x.labels[i] : String(t));
    });
    svgEl("line", { x1: mL, x2: W - mR, y1: H - mB, y2: H - mB, class: "c-axis" }, svg);
    if (cfg.x.title) svgEl("text", { x: (mL + W - mR) / 2, y: H - 4, "text-anchor": "middle", class: "c-axis-title" }, svg, cfg.x.title);
    if (cfg.y.title) svgEl("text", { x: 0, y: 10, class: "c-axis-title" }, svg, cfg.y.title);
    (cfg.bands || []).forEach(function (b) {
      if (!b.label) return;
      svgEl("text", { x: b.labelX === "right" ? W - mR - 8 : mL + 8, y: y(b.labelAt) + 4, "text-anchor": b.labelX === "right" ? "end" : "start", class: "c-band-label" + (b.cls === "c-band-unsafe" ? " c-band-label--unsafe" : "") }, svg, b.label);
    });
    if (cfg.ref) {
      svgEl("line", { x1: mL, x2: W - mR, y1: y(cfg.ref.v), y2: y(cfg.ref.v), class: "c-ref" }, svg);
      if (cfg.ref.label) svgEl("text", { x: W - mR - 4, y: y(cfg.ref.v) - 6, "text-anchor": "end", class: "c-ref-label" }, svg, cfg.ref.label);
    }
    var lo = cfg.y.domain[0], hi = cfg.y.domain[1];
    cfg.series.forEach(function (s) {
      var dpath = s.pts.map(function (p, i) { return (i ? "L" : "M") + x(p[0]).toFixed(1) + "," + y(Math.max(lo, Math.min(hi, p[1]))).toFixed(1); }).join("");
      svgEl("path", { d: dpath, class: "c-line " + s.cls, "stroke-dasharray": s.dash || null, style: "fill:none" }, svg);
      if (s.markers) s.pts.forEach(function (p) {
        svgEl("circle", { cx: x(p[0]), cy: y(p[1]), r: 4, class: (s.open ? "c-dot--open " : "c-dot ") + s.cls, style: s.open ? "fill:var(--bg)" : null }, svg);
      });
    });
    // Crosshair: snaps to the nearest x and lists every series at that x.
    var xs = [];
    cfg.series.forEach(function (s) { s.pts.forEach(function (p) { if (xs.indexOf(p[0]) < 0) xs.push(p[0]); }); });
    xs.sort(function (a, b) { return a - b; });
    var cross = svgEl("line", { y1: mT, y2: H - mB, class: "c-axis", style: "display:none" }, svg);
    var tip = $(".tip", plot);
    if (!tip) { tip = doc.createElement("div"); tip.className = "tip"; plot.appendChild(tip); }
    var hit = svgEl("rect", { x: mL, y: mT, width: W - mL - mR, height: H - mB - mT, class: "c-hit" }, svg);
    function move(e) {
      var rect = svg.getBoundingClientRect(), px = (e.clientX - rect.left) * (W / rect.width), best = xs[0], bd = Infinity;
      xs.forEach(function (v) { var dd = Math.abs(x(v) - px); if (dd < bd) { bd = dd; best = v; } });
      cross.setAttribute("x1", x(best)); cross.setAttribute("x2", x(best)); cross.style.display = "";
      tip.textContent = "";
      var head = doc.createElement("span"); head.textContent = (cfg.x.tip ? cfg.x.tip(best) : best); tip.appendChild(head);
      var top = H;
      cfg.series.forEach(function (s) {
        var p = null; s.pts.forEach(function (q) { if (q[0] === best) p = q; });
        if (!p) return;
        top = Math.min(top, y(Math.max(lo, Math.min(hi, p[1]))));
        var row = doc.createElement("div"), b = doc.createElement("b");
        b.textContent = (cfg.y.tip ? cfg.y.tip(p[1]) : p[1]) + " ";
        row.appendChild(b); row.appendChild(doc.createTextNode(s.name)); tip.appendChild(row);
      });
      var half = tip.offsetWidth / 2;
      tip.style.left = Math.max(half + 2, Math.min(plot.clientWidth - half - 2, x(best))) + "px";
      tip.style.top = Math.max(tip.offsetHeight + 12, top) + "px";
      tip.classList.add("is-on");
    }
    hit.addEventListener("pointermove", move); hit.addEventListener("pointerenter", move);
    hit.addEventListener("pointerleave", function () { cross.style.display = "none"; tip.classList.remove("is-on"); });
    plot.appendChild(svg);
  }

  /* ---------- Chart definitions ---------- */
  var defs = {};
  var M = D.matched, C = D.cohort;
  function pcts(arr, n) { return arr.map(function (v) { return pct(v, n); }); }
  function counts(arr, n) { return arr.map(function (v) { return fmt(v, 0) + " of " + fmt(n, 0) + " transfers"; }); }
  defs.matched = function (p) {
    groupedBars(p, {
      label_: "Completed transfers on the 177-object benchmark for decoupled selection, static capacity ranking, and DexReach on four assemblies.",
      groups: M.assemblies, label: "all",
      subs: M.vsDecoupled.map(function (v) { return v[0].toFixed(1) + "%"; }),
      y: { max: 62, ticks: [0, 15, 30, 45, 60], unit: "%" },
      series: [
        { name: "Decoupled floating-hand", cls: "s-a", values: pcts(M.decoupled, M.n), detail: counts(M.decoupled, M.n) },
        { name: "Static capacity ranking", cls: "s-b", values: pcts(M.static, M.n), detail: counts(M.static, M.n) },
        { name: "DexReach", cls: "s-ours", values: pcts(M.dexreach, M.n), detail: counts(M.dexreach, M.n) }
      ]
    });
  };
  defs.cohort = function (p) {
    groupedBars(p, {
      label_: "Completed transfers on the 24-object cohort for decoupled selection, trajectory-verified floating-hand selection, and DexReach.",
      groups: C.assemblies, label: "all",
      y: { max: 66, ticks: [0, 20, 40, 60], unit: "%" },
      series: [
        { name: "Decoupled floating-hand", cls: "s-a", values: pcts(C.decoupled, C.n), detail: counts(C.decoupled, C.n) },
        { name: "Trajectory-verified floating-hand", cls: "s-b", values: pcts(C.verified, C.n), detail: counts(C.verified, C.n) },
        { name: "DexReach", cls: "s-ours", values: pcts(C.dexreach, C.n), detail: counts(C.dexreach, C.n) }
      ]
    });
  };
  defs.newton = function (p) {
    var N = D.newton;
    function v(a) { return a.map(function (q) { return pct(q[0], q[1]); }); }
    function t(a) { return a.map(function (q) { return q[0] + " of " + q[1] + " lifts"; }); }
    groupedBars(p, {
      label_: "UR10e lift rates in NVIDIA Newton for GraspGen-X with cuRobo and DexReach on two grippers and two object sets.",
      groups: N.groups, label: "all",
      y: { max: 108, ticks: [0, 25, 50, 75, 100], unit: "%", decimals: 1, labelDecimals: 0 },
      series: [
        { name: "GraspGen-X + cuRobo", cls: "s-a", values: v(N.graspgenx), detail: t(N.graspgenx) },
        { name: "DexReach", cls: "s-ours", values: v(N.dexreach), detail: t(N.dexreach) }
      ]
    });
  };
  defs.generators = function (p) {
    dumbbell(p, {
      label_: "Transfer completion on the 24-object cohort for BODex or FRoGGeR grasps and DexReach grasps on four assemblies.",
      x: { max: 56, ticks: [0, 10, 20, 30, 40, 50], unit: "%" },
      rows: D.generators.map(function (g) {
        return {
          label: g.assembly, sub: "compared with " + g.generator, aName: g.generator,
          a: pct(g.other[0], g.other[1]), b: pct(g.dexreach[0], g.dexreach[1]),
          aText: g.other[0] + " of " + g.other[1] + " transfers", bText: g.dexreach[0] + " of " + g.dexreach[1] + " transfers"
        };
      })
    });
  };
  defs.camp = function (p) {
    var K = D.camp;
    groupedBars(p, {
      label_: "Success on six constrained UR10e-Shadow motion tasks for CAMP and DexReach, 100 trials per task.",
      groups: K.tasks, label: "all",
      y: { max: 108, ticks: [0, 25, 50, 75, 100], unit: "%", decimals: 0 },
      series: [
        { name: "CAMP", cls: "s-a", values: K.camp, detail: K.campTime.map(function (s) { return "mean time " + s.toFixed(2) + " s"; }) },
        { name: "DexReach", cls: "s-ours", values: K.dexreach, detail: K.dexreachTime.map(function (s) { return "mean time " + s.toFixed(2) + " s"; }) }
      ]
    });
  };
  defs.dual = function (p) {
    var U = D.dual;
    hBars(p, {
      label_: "Dual A7-L6 both-object completion out of 27 perturbed rollouts for seven execution variants.",
      x: { max: 27, ticks: [0, 9, 18, 27], title: "Both-object completions of 27" }, pad: 62,
      rows: U.labels.map(function (l, i) { return { label: l, value: U.values[i], cls: i === U.values.length - 1 ? "s-ours" : (i < 3 ? "s-b" : "s-a"), text: U.values[i] + " / " + U.n }; })
    });
  };
  defs.stages = function (p) {
    var S = D.stages, cls = ["s-b", "s-b", "s-a", "s-ours"], dash = [null, "5 4", null, null];
    lineChart(p, {
      label_: "Franka-LEAP soup-can trials completing each stage out of 30 for four execution variants.",
      height: 230,
      x: { domain: [-0.25, 4.25], ticks: [0, 1, 2, 3, 4], labels: S.stages, tip: function (v) { return S.stages[v]; } },
      y: { domain: [0, 31], ticks: [0, 10, 20, 30] },
      series: S.series.map(function (s, i) { return { name: s.label, cls: cls[i], dash: dash[i], markers: true, pts: s.values.map(function (v, j) { return [j, v]; }) }; })
    });
  };
  function shieldSeries(key, d) {
    var names = { unshielded: "Unfiltered", collision_only: "Collision-only", full_task_wrench: "Full DexReach filter" };
    var cls = { unshielded: "s-b", collision_only: "s-a", full_task_wrench: "s-ours" };
    return ["unshielded", "collision_only", "full_task_wrench"].map(function (m) {
      return { name: names[m], cls: cls[m], values: D.shield.map(function (e) { return e.modes[m][key]; }) };
    });
  }
  var shieldGroups = D.shield.map(function (e) { return e.label; });
  defs.tilt = function (p) {
    groupedBars(p, {
      label_: "Peak vessel tilt for unfiltered, collision-only, and full DexReach filtering on four embodiments relative to the 18 degree limit.",
      groups: shieldGroups, label: "ours", height: 220,
      y: { max: 100, ticks: [0, 25, 50, 75, 100], decimals: 2, labelDecimals: 1 },
      ref: { v: 18, label: "18° limit" }, series: shieldSeries("tilt")
    });
  };
  defs.clearance = function (p) {
    groupedBars(p, {
      label_: "Minimum signed vessel clearance in millimeters for three filter modes on four embodiments.",
      groups: shieldGroups, label: "ours", height: 220,
      y: { min: -70, max: 45, ticks: [-60, -30, 0, 30], decimals: 2, labelDecimals: 1, },
      series: shieldSeries("object")
    });
  };
  defs.lambda = function (p) {
    groupedBars(p, {
      label_: "Minimum task-wrench scale for three filter modes on four embodiments relative to the feasibility bound of one.",
      groups: shieldGroups, label: "ours", height: 220,
      y: { max: 2, ticks: [0, 0.5, 1, 1.5, 2], decimals: 3, labelDecimals: 2 },
      ref: { v: 1, label: "λ = 1" }, series: shieldSeries("lambda")
    });
  };
  function walkSeries(key) {
    var Wk = D.walking;
    return [
      { name: "Unfiltered", cls: "s-b", pts: Wk.t.map(function (t, i) { return [t, Wk.unshielded[key][i]]; }) },
      { name: "Collision-only", cls: "s-a", dash: "5 4", pts: Wk.t.map(function (t, i) { return [t, Wk.collision_only[key][i]]; }) },
      { name: "Full DexReach filter", cls: "s-ours", pts: Wk.t.map(function (t, i) { return [t, Wk.full_task_wrench[key][i]]; }) }
    ];
  }
  var walkX = { domain: [0, 3.6], ticks: [0, 1.2, 2.4, 3.6], title: "Time (s)", tip: function (v) { return "t = " + v.toFixed(2) + " s"; } };
  defs.walkTilt = function (p) {
    lineChart(p, {
      label_: "Vessel tilt over time on the walking Unitree G1-Dex3 for three filter modes.", height: 190, x: walkX,
      y: { domain: [0, 64], ticks: [0, 18, 36, 54], tip: function (v) { return v.toFixed(1) + "°"; } },
      bands: [{ from: 0, to: 18, cls: "c-band-safe", label: "within 18° limit", labelAt: 4, labelX: "right" }, { from: 18, to: 64, cls: "c-band-unsafe", label: "spill", labelAt: 58 }],
      series: walkSeries("tilt")
    });
  };
  defs.walkLambda = function (p) {
    lineChart(p, {
      label_: "Task-wrench scale over time on the walking Unitree G1-Dex3 for three filter modes.", height: 190, x: walkX,
      y: { domain: [0.6, 15], ticks: [1, 2, 5, 10], log: true, tip: function (v) { return "λ " + v.toFixed(2); } },
      bands: [{ from: 1, to: 15, cls: "c-band-safe", label: "feasible", labelAt: 11, labelX: "right" }, { from: 0.6, to: 1, cls: "c-band-unsafe", label: "slip", labelAt: 0.77 }],
      series: walkSeries("lambda")
    });
  };
  defs.walkClear = function (p) {
    lineChart(p, {
      label_: "Robot obstacle clearance over time on the walking Unitree G1-Dex3 for three filter modes.", height: 190, x: walkX,
      y: { domain: [-26, 192], ticks: [0, 60, 120, 180], tip: function (v) { return v.toFixed(1) + " mm"; } },
      bands: [{ from: 0, to: 192, cls: "c-band-safe", label: "clear", labelAt: 150, labelX: "right" }, { from: -26, to: 0, cls: "c-band-unsafe", label: "penetration", labelAt: -13 }],
      series: walkSeries("clear")
    });
  };
  defs.rl = function (p) {
    var R = D.rl;
    function v(a) { return a.map(function (q) { return pct(q, R.n); }); }
    function t(a) { return a.map(function (q) { return q + " of " + R.n + " environments"; }); }
    groupedBars(p, {
      label_: "Safe goal delivery for tabula rasa PPO, certified-bank PPO, and certified-bank population-based training with the action shield on three benchmarks.",
      groups: R.benchmarks, label: "all",
      y: { max: 108, ticks: [0, 25, 50, 75, 100], unit: "%", decimals: 1 },
      series: [
        { name: "Tabula rasa PPO", cls: "s-b", values: v(R.tabula), detail: t(R.tabula) },
        { name: "Certified bank + PPO, unshielded", cls: "s-a", values: v(R.bank), detail: t(R.bank) },
        { name: "Certified bank + DexPBT + shield", cls: "s-ours", values: v(R.shield), detail: t(R.shield) }
      ]
    });
  };
  function lpDef(dev) {
    return function (p) {
      var L = D.scaling.lp[dev];
      lineChart(p, {
        label_: "Warm median solve time as a function of the number of task-wrench LPs for the batched GPU solver and single-core HiGHS.", height: 190,
        x: { domain: [11, 4600], ticks: [14, 56, 224, 868, 3584], labels: ["14", "56", "224", "868", "3,584"], log: true, title: "Task-wrench LPs in batch", tip: function (v) { return fmt(v, 0) + " LPs"; } },
        y: { domain: [0.012, 110], ticks: [0.1, 1, 10, 100], log: true, tip: function (v) { return v.toFixed(2) + " s"; } },
        series: [
          { name: "HiGHS, one CPU core", cls: "s-a", dash: "5 4", markers: true, open: true, pts: L.highs },
          { name: "DexReach batched GPU LP", cls: "s-ours", markers: true, pts: L.gpu }
        ]
      });
    };
  }
  function motionDef(dev) {
    return function (p) {
      var Q = D.scaling.motion[dev];
      var series = [{ name: "OMPL CPU workers", cls: "s-a", dash: "5 4", markers: true, open: true, pts: Q.ompl }];
      if (Q.trajopt) series.push({ name: "cuRobo TrajOpt", cls: "s-b", markers: true, pts: Q.trajopt });
      series.push({ name: "cuRobo GPU BiRRT", cls: "s-ours", markers: true, pts: Q.rrt });
      lineChart(p, {
        label_: "Warm median latency per query as a function of simultaneous obstructed arm-motion queries.", height: 190,
        x: { domain: [0.8, 320], ticks: [1, 4, 16, 64, 256], log: true, title: "Simultaneous queries", tip: function (v) { return "batch " + v; } },
        y: { domain: [0.4, 160], ticks: [1, 10, 100], log: true, tip: function (v) { return v.toFixed(2) + " ms"; } },
        series: series
      });
    };
  }
  ["5090", "4070", "orin"].forEach(function (d) { defs["lp" + d] = lpDef(d); defs["motion" + d] = motionDef(d); });
  function latencyRows(list, oursIdx) {
    return list.map(function (r, i) { return { label: r[0], value: r[1], cls: oursIdx.indexOf(i) >= 0 ? "s-ours" : "s-a", text: r[1].toFixed(1) + " ms · " + Math.round(1000 / r[1]) + " Hz" }; });
  }
  defs.latencyOrin = function (p) {
    hBars(p, { label_: "Median safety-filter step time on the 8 GB Jetson Orin NX for three configurations.", pad: 118, x: { max: 320, ticks: [0, 100, 200, 300], title: "Median step time (ms)" }, rows: latencyRows(D.latency.orin, [0, 1]) });
  };
  defs.latencyDesktop = function (p) {
    hBars(p, { label_: "Median full-filter solve time on an RTX 5070 Ti for four embodiments.", pad: 118, x: { max: 45, ticks: [0, 15, 30, 45], title: "Median solve time (ms)" }, rows: latencyRows(D.latency.desktop, [0, 1, 2, 3]) });
  };
  defs.fingers = function (p) {
    var T = D.tapered;
    groupedBars(p, {
      label_: "Mean transit load per digit for the uniform cylinder and the tapered cup.", height: 210,
      groups: T.fingers, label: "all",
      y: { max: 78, ticks: [0, 25, 50, 75], decimals: 2, labelDecimals: 1 },
      series: [
        { name: "Uniform cylinder", cls: "s-a", values: T.cylinder.load },
        { name: "Tapered cup", cls: "s-ours", values: T.tapered.load }
      ]
    });
  };
  defs.cupTilt = function (p) {
    var T = D.tapered;
    function pts(k) { return T[k].t.map(function (t, i) { return [t, T[k].tilt[i]]; }); }
    lineChart(p, {
      label_: "Cup tilt over time under the S3 disturbance for the uniform cylinder and the tapered cup.", height: 210,
      x: { domain: [0, 8.6], ticks: [0, 2, 4, 6, 8], title: "Time (s)", tip: function (v) { return "t = " + v.toFixed(2) + " s"; } },
      y: { domain: [0, 34], ticks: [0, 10, 20, 30], tip: function (v) { return v.toFixed(1) + "°"; } },
      ref: { v: 18, label: "rigid-palm bound 18°" },
      series: [{ name: "Uniform cylinder", cls: "s-a", dash: "5 4", pts: pts("cylinder") }, { name: "Tapered cup", cls: "s-ours", pts: pts("tapered") }]
    });
  };

  /* ---------- Render and keep in step with layout ---------- */
  var plots = $$(".plot[data-chart]");
  function draw(plot) {
    var fn = defs[plot.getAttribute("data-chart")];
    if (!fn || plot.clientWidth < 40) return;
    var svg = $("svg", plot); if (svg) svg.remove();
    plot.dataset.w = plot.clientWidth;
    try { fn(plot); } catch (e) { if (window.console) console.error("chart", plot.getAttribute("data-chart"), e); }
  }
  function redraw(force) {
    plots.forEach(function (p) { if (force || String(p.clientWidth) !== p.dataset.w) draw(p); });
  }
  redraw(true);
  if ("ResizeObserver" in window) {
    var pending = null;
    var ro = new ResizeObserver(function () { if (pending) cancelAnimationFrame(pending); pending = requestAnimationFrame(function () { redraw(false); }); });
    plots.forEach(function (p) { ro.observe(p); });
  } else {
    window.addEventListener("resize", function () { redraw(false); });
  }
  window.addEventListener("dx:layout", function () { redraw(false); });
  $$("details").forEach(function (d) { d.addEventListener("toggle", function () { redraw(false); }); });
})();
