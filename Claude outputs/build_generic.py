#!/usr/bin/env python3
"""Generate the generic, blank "Start" console and Groceries app.

  public/for-andrew/index.html  -> public/start/index.html        (English)
  public/for-sylvain/index.html -> public/start/fr/index.html     (French)
  public/groceries/index.html   -> public/start/groceries/index.html (+ manifest, icons)
  public/start/manifest.webmanifest                                (console app icon)

Nothing here touches the eight personal consoles or /groceries/. To pick up an
upgrade made to for-andrew / for-sylvain / groceries, re-run this script and commit.
Each patch asserts it matched exactly once, so a refactor that breaks an anchor fails loudly.
"""
import os, re, json, shutil

ROOT = os.path.expanduser("~/mnt/docdrew-console")
PUB = ROOT + "/public"


def rd(p):
    return open(p, encoding="utf-8").read()


def wr(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, "w", encoding="utf-8").write(s)


def rep(s, old, new, count=1):
    n = s.count(old)
    assert n == count, "expected %d got %d for: %r" % (count, n, old[:90])
    return s.replace(old, new)


def rex(s, pat, new, count=1, flags=re.S):
    n = len(re.findall(pat, s, flags))
    assert n == count, "expected %d got %d for regex: %r" % (count, n, pat[:90])
    return re.sub(pat, lambda m: m.expand(new) if isinstance(new, str) else new(m), s, flags=flags)


# --------------------------------------------------------------------------
# Strings for the setup screen (per language)
# --------------------------------------------------------------------------
T = {
    "en": {
        "title": "Set up your console",
        "sub": "Everything here is optional, and you can change any of it later in Settings.",
        "lang": "Language", "name": "Your name (shown on lists and notes you share)",
        "brand": "Console name", "brandDefault": "MY CONSOLE",
        "place": "Home place", "placeHint": "City or ZIP / postal code", "placeBtn": "Search",
        "placeNone": "No match. Try a city name or ZIP code.", "placeBusy": "Searching…",
        "placeErr": "Search is unavailable right now.", "placeNow": "Home: ",
        "look": "Look", "dark": "Dark", "light": "Light",
        "accent": "Colour", "flavor": "Style", "scifi": "Sci-fi console", "plain": "Plain",
        "tabs": "Tabs to show", "news": "News topics to show",
        "imp": "Already have a settings file?", "impBtn": "Import settings",
        "start": "Start", "save": "Save", "cancel": "Cancel", "globe": "Weather globe",
        "ocean": "Ocean", "sunset": "Sunset", "forest": "Forest", "violet": "Violet", "slate": "Slate",
        "setupBtn": "Run setup again", "gApp": "Open the Groceries app",
        "needOne": "Keep at least one tab selected.",
        "backup": "Your settings, tasks, notes and groceries are saved only in this browser on this device. After you personalize, use Export Settings (in the Settings panel) to keep a backup file; Import restores it on another device or browser.",
    },
    "fr": {
        "title": "Configurez votre console",
        "sub": "Tout est facultatif, et vous pourrez tout modifier plus tard dans les Réglages.",
        "lang": "Langue", "name": "Votre nom (affiché sur les listes et notes partagées)",
        "brand": "Nom de la console", "brandDefault": "MA CONSOLE",
        "place": "Lieu de résidence", "placeHint": "Ville ou code postal", "placeBtn": "Chercher",
        "placeNone": "Aucun résultat. Essayez un nom de ville ou un code postal.", "placeBusy": "Recherche…",
        "placeErr": "La recherche est indisponible pour le moment.", "placeNow": "Lieu : ",
        "look": "Apparence", "dark": "Sombre", "light": "Clair",
        "accent": "Couleur", "flavor": "Style", "scifi": "Console sci-fi", "plain": "Simple",
        "tabs": "Onglets à afficher", "news": "Sujets de nouvelles à afficher",
        "imp": "Vous avez déjà un fichier de réglages?", "impBtn": "Importer les réglages",
        "start": "Commencer", "save": "Enregistrer", "cancel": "Annuler", "globe": "Globe météo",
        "ocean": "Océan", "sunset": "Coucher de soleil", "forest": "Forêt", "violet": "Violet", "slate": "Ardoise",
        "setupBtn": "Refaire la configuration", "gApp": "Ouvrir l’application Épicerie",
        "needOne": "Gardez au moins un onglet sélectionné.",
        "backup": "Vos réglages, tâches, notes et listes d’épicerie sont enregistrés seulement dans ce navigateur, sur cet appareil. Après la personnalisation, utilisez Exporter dans le panneau Réglages pour garder un fichier de sauvegarde; Importer le restaure sur un autre appareil ou navigateur.",
    },
}

CSS = r"""
  /* ============ GENERIC START: accents, flavor, setup screen ============ */
  .g-off{ display:none !important; }
  html[data-flavor="plain"] .stardate, html[data-flavor="plain"] .ship-status-wrap{ display:none !important; }
  html[data-accent="sunset"][data-theme]{ --cyan:#FF8A5C; --cyan-ink:#3A1408; --cyan-dim:#8A4A32; --violet:#FF5D8F; --violet-ink:#3D0A1E; --teal:#FFB347; --teal-ink:#3A2408; --frost:#FFB59A; --frost-ink:#3A1808; --crimson:#E8604C; --crimson-ink:#3D0F08; --amber:#FFC24D; --gold:#FFD98A; }
  html[data-accent="forest"][data-theme]{ --cyan:#6FD08C; --cyan-ink:#06280F; --cyan-dim:#3C7A50; --violet:#3FA672; --violet-ink:#052A18; --teal:#B6D957; --teal-ink:#232F05; --frost:#9AD9B0; --frost-ink:#0B2E1A; --crimson:#4F9F5E; --crimson-ink:#0A2A12; --amber:#D9B84F; --gold:#E6D27A; }
  html[data-accent="violet"][data-theme]{ --cyan:#B58CFF; --cyan-ink:#1E0A3D; --cyan-dim:#6B4C9E; --violet:#8F6BFF; --violet-ink:#150A3D; --teal:#E08CFF; --teal-ink:#32053D; --frost:#C9B3FF; --frost-ink:#1E0A3D; --crimson:#FF7EC8; --crimson-ink:#3D0A28; --amber:#FFB3E0; --gold:#FFD1F0; }
  html[data-accent="slate"][data-theme]{ --cyan:#A9B8C7; --cyan-ink:#101820; --cyan-dim:#66788A; --violet:#7F95AB; --violet-ink:#0E1620; --teal:#9CB0A8; --teal-ink:#10201A; --frost:#C5D0DB; --frost-ink:#101820; --crimson:#8FA39A; --crimson-ink:#10201A; --amber:#C9B99A; --gold:#D9CBA6; }
  .g-appl{ text-decoration:none; margin-left:auto; margin-right:6px; }
  .g-setup{ position:fixed; inset:0; z-index:9999; background:var(--void); overflow:auto; display:flex; justify-content:center; align-items:flex-start; padding:18px 14px 40px; }
  .g-card{ width:100%; max-width:660px; background:var(--panel); border:1px solid var(--grid-line); border-radius:14px; padding:22px 22px 24px; color:var(--text); }
  .g-card h2{ margin:0 0 4px; font-size:24px; }
  .g-card .g-sub{ margin:0 0 14px; color:var(--text-dim); font-size:15px; }
  .g-card h3{ margin:18px 0 8px; font-size:13px; letter-spacing:.06em; text-transform:uppercase; color:var(--text-dim); }
  .g-row{ display:flex; flex-wrap:wrap; gap:8px; }
  .g-card input[type="text"]{ flex:1 1 180px; min-width:0; background:var(--panel-2); border:1px solid var(--grid-line); color:var(--text); border-radius:8px; padding:10px 12px; font-size:16px; width:100%; box-sizing:border-box; }
  .g-btn{ background:var(--panel-2); border:1px solid var(--grid-line); color:var(--text); border-radius:8px; padding:9px 14px; font-size:15px; font-weight:600; cursor:pointer; }
  .g-btn.on{ background:var(--cyan); border-color:var(--cyan); color:var(--cyan-ink); }
  .g-btn.go{ background:var(--cyan); border-color:var(--cyan); color:var(--cyan-ink); padding:12px 26px; font-size:17px; }
  .g-swatch{ display:inline-flex; align-items:center; gap:7px; }
  .g-swatch i{ width:14px; height:14px; border-radius:50%; display:inline-block; }
  .g-results{ display:flex; flex-direction:column; gap:6px; margin-top:8px; width:100%; }
  .g-results button{ text-align:left; background:var(--panel-2); border:1px solid var(--grid-line); color:var(--text); border-radius:8px; padding:9px 12px; font-size:15px; cursor:pointer; }
  .g-msg{ color:var(--text-dim); font-size:14px; margin-top:6px; width:100%; }
  .g-now{ margin-top:8px; font-weight:600; width:100%; }
  .g-checks{ display:grid; grid-template-columns:repeat(auto-fill,minmax(190px,1fr)); gap:6px 14px; }
  .g-checks label{ display:flex; align-items:center; gap:8px; font-size:15px; cursor:pointer; }
  .g-checks input{ accent-color:var(--cyan); width:18px; height:18px; }
  .g-actions{ display:flex; gap:10px; margin-top:22px; align-items:center; flex-wrap:wrap; }
  .g-warn{ color:var(--bad); font-size:14px; }
"""

JS = r"""
  /* ============================================================
     GENERIC START — setup screen, tab visibility, look & feel.
     Generated by "Claude outputs/build_generic.py"; do not hand-edit in place.
  ============================================================ */
  var PAGE_LANG = G_LANG;
  var ST = __ST__;
  var ACCENTS = [["ocean", "#52D8DE"], ["sunset", "#FF8A5C"], ["forest", "#6FD08C"], ["violet", "#B58CFF"], ["slate", "#A9B8C7"]];
  var PANEL_HIDE = readLS(LS.panels, {}); if(!PANEL_HIDE || typeof PANEL_HIDE !== "object") PANEL_HIDE = {};

  function gPanelRegistry(){
    var out = [];
    var news = document.querySelector(".rail-left > .panel");
    if(news){ news.setAttribute("data-panel-key", "news"); out.push({ key: "news", label: news.getAttribute("aria-label") || "News" }); }
    out.push({ key: "globe", label: ST.globe });
    Array.prototype.forEach.call(document.querySelectorAll(".panel[data-panel-key]"), function(p){
      var k = p.getAttribute("data-panel-key");
      if(k === "settings" || k === "news") return;
      out.push({ key: k, label: p.getAttribute("aria-label") || k });
    });
    return out;
  }
  function gApplyDeckCols(){
    var deck = document.querySelector(".deck"); if(!deck) return;
    var w = window.innerWidth;
    if(w <= 980){ deck.style.gridTemplateColumns = ""; return; }
    var big = w > 1300, cols = [], seenFr = false;
    Array.prototype.forEach.call(deck.children, function(c){
      if(c.classList.contains("g-off")) return;
      if(c.classList.contains("rail-left")){ cols.push("minmax(0,1fr)"); seenFr = true; }
      else if(c.classList.contains("globes-stack")) cols.push(big ? "360px" : "300px");
      else cols.push(big ? "240px" : "210px");
    });
    if(!seenFr && cols.length) cols[0] = "minmax(0,1fr)";
    deck.style.gridTemplateColumns = cols.join(" ");
  }
  function gApplyVisibility(){
    gPanelRegistry();
    Array.prototype.forEach.call(document.querySelectorAll(".panel[data-panel-key]"), function(p){
      var k = p.getAttribute("data-panel-key");
      p.classList.toggle("g-off", k !== "settings" && !!PANEL_HIDE[k]);
    });
    var gp = document.querySelector(".globe-panel"), gt = $("globe-toggle");
    if(gp) gp.classList.toggle("g-off", !!PANEL_HIDE.globe);
    if(gt) gt.classList.toggle("g-off", !!PANEL_HIDE.globe);
    var deck = document.querySelector(".deck");
    var stack = $("globes-stack");
    if(stack){
      var anyVis = Array.prototype.some.call(stack.querySelectorAll(".globe-panel, .panel"), function(p){ return !p.classList.contains("g-off"); });
      var mid = stack.querySelector("aside.rail");
      if(mid) mid.classList.toggle("g-off", !!PANEL_HIDE.weather);
      stack.classList.toggle("g-off", !anyVis);
    }
    if(deck){
      Array.prototype.forEach.call(deck.querySelectorAll(":scope > aside.rail-right"), function(a){
        var vis = a.querySelectorAll(".panel:not(.g-off)").length > 0;
        a.classList.toggle("g-off", !vis);
      });
      var left = deck.querySelector(":scope > .rail-left");
      if(left) left.classList.toggle("g-off", !!PANEL_HIDE.news);
    }
    gApplyDeckCols();
  }
  window.addEventListener("resize", debounce(gApplyDeckCols, 120));
  gApplyVisibility();

  // Don't fetch data for tabs that are switched off.
  if(PANEL_HIDE.news) loadAllNews = function(){};
  if(PANEL_HIDE.globe){ loadWeatherGrid = function(){}; loadStations = function(){}; startGlobeImagery = function(){}; }
  if(PANEL_HIDE.markets) loadQuotes = function(){};
  if(PANEL_HIDE.sports) loadSports = function(){};
  if(PANEL_HIDE.podcasts) loadPodcasts = function(){};
  if(PANEL_HIDE.currency) loadFx = function(){};

  // Language switch in the top bar remembers the choice.
  (function(){
    var ls = document.querySelector(".lang-switch");
    if(ls) ls.addEventListener("click", function(){ writeLS(LS.lang, PAGE_LANG === "fr" ? "en" : "fr"); });
  })();

  function gOpenSetup(firstRun){
    var old = document.getElementById("g-setup"); if(old) old.remove();
    var S = {
      lang: readLS(LS.lang, PAGE_LANG),
      name: readLS(LS.userName, ""),
      brand: firstRun ? "" : brandName,
      place: null,
      look: readLS(LS.theme, "dark"),
      accent: readLS(LS.accent, "ocean"),
      flavor: readLS(LS.flavor, "scifi"),
      hide: JSON.parse(JSON.stringify(PANEL_HIDE)),
      news: (readLS(LS.newsTabs, null) || ALL_NEWS_SOURCES.map(function(n){ return n.key; }))
    };
    if(S.lang !== "en" && S.lang !== "fr") S.lang = PAGE_LANG;
    var wrap = el("div", "g-setup"); wrap.id = "g-setup";
    wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-modal", "true");
    var card = el("div", "g-card"); wrap.appendChild(card);

    function btn(label, on, fn, cls){
      var b = el("button", "g-btn" + (cls ? " " + cls : "") + (on ? " on" : "")); b.type = "button"; b.textContent = label;
      b.addEventListener("click", fn); return b;
    }
    function h3(t){ var h = el("h3"); h.textContent = t; return h; }

    function render(){
      card.innerHTML = "";
      var h = el("h2"); h.textContent = ST.title; card.appendChild(h);
      var sub = el("p", "g-sub"); sub.textContent = ST.sub; card.appendChild(sub);

      // language
      card.appendChild(h3(ST.lang));
      var r1 = el("div", "g-row");
      r1.appendChild(btn("English", S.lang === "en", function(){ S.lang = "en"; render(); }));
      r1.appendChild(btn("Français", S.lang === "fr", function(){ S.lang = "fr"; render(); }));
      card.appendChild(r1);
      if(S.lang !== PAGE_LANG){
        var note = el("div", "g-msg"); note.textContent = S.lang === "fr" ? "Le reste de la page passera en français après l’enregistrement." : "The rest of the page switches to English after you save.";
        card.appendChild(note);
      }

      // name + brand
      card.appendChild(h3(ST.name));
      var ni = el("input"); ni.type = "text"; ni.maxLength = 40; ni.value = S.name; ni.addEventListener("input", function(){ S.name = ni.value; });
      card.appendChild(ni);
      card.appendChild(h3(ST.brand));
      var bi = el("input"); bi.type = "text"; bi.maxLength = 30; bi.placeholder = ST.brandDefault; bi.value = S.brand; bi.addEventListener("input", function(){ S.brand = bi.value; });
      card.appendChild(bi);

      // home place
      card.appendChild(h3(ST.place));
      var pr = el("form", "g-row"); pr.setAttribute("autocomplete", "off");
      var pi = el("input"); pi.type = "text"; pi.placeholder = ST.placeHint; pi.setAttribute("aria-label", ST.place);
      var pb = btn(ST.placeBtn, false, function(){}); pb.type = "submit";
      pr.appendChild(pi); pr.appendChild(pb);
      var pres = el("div", "g-results");
      var pnow = el("div", "g-now");
      function showNow(){
        var cur = S.place ? S.place.name : (firstRun ? "" : HOME.name);
        pnow.textContent = cur ? ST.placeNow + cur : "";
      }
      showNow();
      pr.addEventListener("submit", function(e){
        e.preventDefault();
        var q = pi.value.trim(); if(q.length < 2) return;
        pres.innerHTML = '<div class="g-msg">' + escapeHtml(ST.placeBusy) + "</div>";
        var name = q.indexOf(",") > -1 ? q.split(",")[0].trim() : q;
        fetch("https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(name) + "&count=8&language=" + S.lang + "&format=json")
          .then(function(r){ return r.json(); })
          .then(function(d){
            var res = (d && d.results) || [];
            if(!res.length){ pres.innerHTML = '<div class="g-msg">' + escapeHtml(ST.placeNone) + "</div>"; return; }
            pres.innerHTML = "";
            res.forEach(function(r){
              var b = el("button"); b.type = "button"; b.textContent = wxLocLabel(r) + (r.admin2 ? " (" + r.admin2 + ")" : "");
              b.addEventListener("click", function(){
                S.place = { name: wxLocLabel(r), lat: r.latitude, lon: r.longitude, tz: r.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone };
                pres.innerHTML = ""; showNow();
              });
              pres.appendChild(b);
            });
          })
          .catch(function(){ pres.innerHTML = '<div class="g-msg">' + escapeHtml(ST.placeErr) + "</div>"; });
      });
      card.appendChild(pr); card.appendChild(pres); card.appendChild(pnow);

      // look / accent / flavor
      card.appendChild(h3(ST.look));
      var r2 = el("div", "g-row");
      r2.appendChild(btn(ST.dark, S.look === "dark", function(){ S.look = "dark"; previewLook(); render(); }));
      r2.appendChild(btn(ST.light, S.look === "light", function(){ S.look = "light"; previewLook(); render(); }));
      card.appendChild(r2);
      card.appendChild(h3(ST.accent));
      var r3 = el("div", "g-row");
      ACCENTS.forEach(function(a){
        var b = btn("", S.accent === a[0], function(){ S.accent = a[0]; previewLook(); render(); });
        b.innerHTML = '<span class="g-swatch"><i style="background:' + a[1] + '"></i>' + escapeHtml(ST[a[0]]) + "</span>";
        r3.appendChild(b);
      });
      card.appendChild(r3);
      card.appendChild(h3(ST.flavor));
      var r4 = el("div", "g-row");
      r4.appendChild(btn(ST.scifi, S.flavor === "scifi", function(){ S.flavor = "scifi"; previewLook(); render(); }));
      r4.appendChild(btn(ST.plain, S.flavor === "plain", function(){ S.flavor = "plain"; previewLook(); render(); }));
      card.appendChild(r4);

      // tabs
      card.appendChild(h3(ST.tabs));
      var c1 = el("div", "g-checks");
      gPanelRegistry().forEach(function(p){
        var lab = el("label"), cb = el("input"); cb.type = "checkbox"; cb.checked = !S.hide[p.key];
        cb.addEventListener("change", function(){ if(cb.checked) delete S.hide[p.key]; else S.hide[p.key] = true; });
        lab.appendChild(cb); lab.appendChild(document.createTextNode(p.label)); c1.appendChild(lab);
      });
      card.appendChild(c1);
      card.appendChild(h3(ST.news));
      var c2 = el("div", "g-checks");
      ALL_NEWS_SOURCES.forEach(function(n){
        var lab = el("label"), cb = el("input"); cb.type = "checkbox"; cb.checked = S.news.indexOf(n.key) > -1;
        cb.addEventListener("change", function(){
          var i = S.news.indexOf(n.key);
          if(cb.checked && i < 0) S.news.push(n.key);
          if(!cb.checked && i > -1) S.news.splice(i, 1);
        });
        lab.appendChild(cb); lab.appendChild(document.createTextNode(n.label)); c2.appendChild(lab);
      });
      card.appendChild(c2);

      // import
      card.appendChild(h3(ST.imp));
      var r5 = el("div", "g-row");
      var fi = el("input"); fi.type = "file"; fi.accept = "application/json"; fi.hidden = true;
      fi.addEventListener("change", function(e){ var f = e.target.files && e.target.files[0]; if(f) importSettingsFile(f); });
      r5.appendChild(btn(ST.impBtn, false, function(){ fi.click(); })); r5.appendChild(fi);
      card.appendChild(r5);
      var bk = el("div", "g-msg"); bk.textContent = ST.backup; card.appendChild(bk);

      // actions
      var warn = el("div", "g-warn");
      var act = el("div", "g-actions");
      act.appendChild(btn(firstRun ? ST.start : ST.save, false, function(){
        if(S.news.length === 0){ warn.textContent = ST.needOne; return; }
        save();
      }, "go"));
      if(!firstRun) act.appendChild(btn(ST.cancel, false, function(){ restoreLook(); wrap.remove(); }));
      act.appendChild(warn);
      card.appendChild(act);
    }

    var startLook = { theme: document.documentElement.getAttribute("data-theme"), accent: document.documentElement.getAttribute("data-accent"), flavor: document.documentElement.getAttribute("data-flavor") };
    function previewLook(){
      var d = document.documentElement;
      d.setAttribute("data-theme", S.look); d.setAttribute("data-accent", S.accent); d.setAttribute("data-flavor", S.flavor);
    }
    function restoreLook(){
      var d = document.documentElement;
      d.setAttribute("data-theme", startLook.theme); d.setAttribute("data-accent", startLook.accent); d.setAttribute("data-flavor", startLook.flavor);
    }
    function save(){
      writeLS(LS.lang, S.lang);
      writeLS(LS.userName, S.name.trim());
      writeLS(LS.brandName, S.brand.trim() || ST.brandDefault);
      if(S.place){
        writeLS(LS.homeCity, { name: S.place.name, region: "", lat: S.place.lat, lon: S.place.lon, tz: S.place.tz });
        writeLS(LS.wxCity, { name: S.place.name, lat: S.place.lat, lon: S.place.lon });
        writeLS(LS.snowRegion, { name: S.place.name, lat: S.place.lat, lon: S.place.lon });
      }
      writeLS(LS.theme, S.look); writeLS(LS.accent, S.accent); writeLS(LS.flavor, S.flavor);
      writeLS(LS.panels, S.hide);
      writeLS(LS.newsTabs, S.news);
      writeLS(LS.setup, { done: 1, v: 1 });
      if(S.lang !== PAGE_LANG) location.href = S.lang === "fr" ? "/start/fr/" : "/start/";
      else location.reload();
    }
    render();
    document.body.appendChild(wrap);
  }
  var setupBtn = $("settings-setup-btn");
  if(setupBtn) setupBtn.addEventListener("click", function(){ gOpenSetup(false); });
  if(readLS(LS.setup, null) === null) gOpenSetup(true);
"""

HEAD_REDIRECT = ('<script>try{var l=JSON.parse(localStorage.getItem("dds-g-lang"));'
                 'if((l==="en"||l==="fr")&&l!=="__PL__")location.replace(l==="fr"?"/start/fr/":"/start/");}catch(e){}</script>\n')


def build_console(lang):
    src = "for-andrew" if lang == "en" else "for-sylvain"
    dst = PUB + ("/start/index.html" if lang == "en" else "/start/fr/index.html")
    t = T[lang]
    s = rd(PUB + "/" + src + "/index.html")

    # --- head: title, manifest, language redirect, css
    s = rex(s, r"<title>[^<]*</title>", "<title>Console</title>")
    s = rep(s, '<link rel="manifest" href="/site.webmanifest?v=3">', '<link rel="manifest" href="/start/manifest.webmanifest?v=1">')
    s = rep(s, "<title>", HEAD_REDIRECT.replace("__PL__", lang) + "<title>")
    s = rep(s, "</style>", CSS + "</style>")

    # --- storage keys: all generic keys live under dds-g-* and are shared by EN + FR
    m = re.search(r"  var LS = \{.*?\n  \};", s, re.S)
    assert m, "LS block"
    block = m.group(0)
    block = block.replace('"dds-shared-groceries"', '"dds-g-groceries"')
    block = re.sub(r'"dds-(?:sylvain-)?(?!g-)([^"]*)"', r'"dds-g-\1"', block)
    block = rep(block, '    theme: "dds-g-theme"\n  };',
                '    theme: "dds-g-theme",\n    lang: "dds-g-lang",\n    userName: "dds-g-user-name",\n    accent: "dds-g-accent",\n'
                '    flavor: "dds-g-flavor",\n    panels: "dds-g-panels",\n    newsTabs: "dds-g-news-tabs",\n    setup: "dds-g-setup"\n  };')
    s = s.replace(m.group(0), block)
    # French page only: drop the one-time copy from the old personal keys
    if lang == "fr":
        s = rex(s, r"\n  // Sylvain's page keeps its own saved data.*?\n  \}\)\(\);\n", "\n")
    s = rep(s, '"dds-grocery-share-lang"', '"dds-g-grocery-share-lang"')

    # --- early look (before first paint of the app)
    s = rep(s, 'document.documentElement.setAttribute("data-theme", pageTheme);', 'document.documentElement.setAttribute("data-theme", pageTheme);', 2)
    s = s.replace('document.documentElement.setAttribute("data-theme", pageTheme);',
            'document.documentElement.setAttribute("data-theme", pageTheme);\n'
            '  document.documentElement.setAttribute("data-accent", readLS(LS.accent, "ocean"));\n'
            '  document.documentElement.setAttribute("data-flavor", readLS(LS.flavor, "scifi"));', 1)

    # --- news topics: choose which show (full list kept for the setup screen)
    s = rex(s, r"(  var NEWS_SOURCES = \[.*?\n  \];)",
            r"\1\n  var ALL_NEWS_SOURCES = NEWS_SOURCES.slice();\n"
            r"  (function(){ var sel = readLS(LS.newsTabs, null); if(Array.isArray(sel)){ var f = NEWS_SOURCES.filter(function(x){ return sel.indexOf(x.key) > -1; }); if(f.length) NEWS_SOURCES = f; } })();")

    # --- personal defaults out
    s = rex(s, r"    \{ name: \"Granby, QC\"[^\n]*\n", "")
    s = rex(s, r"(var DEFAULT_LINKS = \[).*?(\];)", r"\1\2")
    s = rex(s, r"(var DEFAULT_LOG = \[).*?(\];)", r"\1\2")
    s = rep(s, '["AAPL","MSFT","NVDA","BTC-USD","ETH-USD"]', "[]")
    s = rep(s, 'var DEFAULT_WX_PLACE = { name: "Granby, QC", lat: 45.4009, lon: -72.7284 };',
            "var DEFAULT_WX_PLACE = { name: HOME.name, lat: HOME.lat, lon: HOME.lon };")
    s = rep(s, '"CENTRAL COMMAND"', '"%s"' % t["brandDefault"], 3)
    s = rep(s, '>CENTRAL COMMAND<', '>%s<' % t["brandDefault"], 1)
    s = rep(s, "“Granby”", "“Boston”") if lang == "en" else rep(s, "« Granby »", "« Québec »")
    s = rep(s, "sel.innerHTML = html;",
            "if(!WORLD_CITIES.some(function(c){ return c.name === homeCity.name; })) html = '<option value=\"' + escapeHtml(homeCity.name) + '\">' + escapeHtml(homeCity.name) + '</option>' + html;\n    sel.innerHTML = html;")

    # --- local-only: no cloud sync, no auto-translation of grocery items
    s = rep(s, "  var SYNC_OWNER = ", "  var SYNC_ON = false;   // generic app is local-only; Export/Import moves data between devices\n  var SYNC_OWNER = ")
    s = rep(s, "function syncPull(collection){", "function syncPull(collection){\n    if(!SYNC_ON) return Promise.resolve(null);")
    s = rep(s, "function syncPush(collection, data){", "function syncPush(collection, data){\n    if(!SYNC_ON) return;")
    s = rep(s, "function groceryRefresh(initial){", "function groceryRefresh(initial){\n    if(!SYNC_ON) return;")
    s = rex(s, r"var G_TRANSLATE = true;[^\n]*", "var G_TRANSLATE = false;")
    s = rex(s, r"var G_FROM = \"[^\"]*\";[^\n]*", 'var G_FROM = readLS(LS.userName, "");')

    # --- export / import wording
    s = rep(s, 'app: "docdrew-console"', 'app: "console-start"')
    s = rep(s, '"docdrew-console-settings-"', '"console-settings-"')
    if lang == "en":
        s = rep(s, "not a docdrew console export.", "not a console settings export.")
    else:
        s = rep(s, "ce n'est pas un export de la console docdrew.", "ce n'est pas un export de réglages de la console.")

    # --- language switch target
    if lang == "en":
        s = rep(s, 'href="/for-sylvain/"', 'href="/start/fr/"')
    else:
        s = rep(s, 'href="/for-andrew/"', 'href="/start/"')

    # --- Settings panel: "run setup again"; Groceries panel: link to the standalone app
    s = rep(s, '<input type="file" id="settings-import-file"',
            '<button class="head-btn" id="settings-setup-btn" type="button">%s</button>\n              <input type="file" id="settings-import-file"' % t["setupBtn"])
    s = rex(s, r'(data-panel-key="groceries"[^>]*>\s*<div class="panel-head"><span>[^<]*</span>)(<i class="panel-chevron">)',
            r'\1<a class="head-btn g-appl" href="/start/groceries/" title="%s">↗</a>\2' % t["gApp"])

    # --- the setup / visibility / look code, just before init() runs
    js = JS.replace("__ST__", json.dumps(t, ensure_ascii=False))
    s = rep(s, "\n  init();\n})();", "\n" + js + "\n  init();\n})();")

    wr(dst, s)
    return dst, s


def build_groceries():
    s = rd(PUB + "/groceries/index.html")
    s = rep(s, '"dds-shared-groceries"', '"dds-g-groceries"')
    s = rep(s, '"dds-groceries-ui-lang"', '"dds-g-lang"')
    s = rep(s, '"dds-grocery-share-lang"', '"dds-g-grocery-share-lang"')
    s = rep(s, "function push(){", "function push(){\n    return;")
    s = rep(s, "function refresh(initial){", "function refresh(initial){\n    return;")
    s = rep(s, "function translatePending(){", "function translatePending(){\n    return;")
    s = s.replace("/groceries/", "/start/groceries/")
    s = rep(s, '<h1 id="title">', '<a class="homelink" href="/start/" title="Console" aria-label="Console">⌂</a>\n    <h1 id="title">')
    s = rep(s, "</style>", "  .homelink{ text-decoration:none; font-size:24px; line-height:1; color:var(--dim); padding:4px 8px; border-radius:8px; }\n</style>")
    # the title element is set from JS per language; keep it, nothing else is personal
    wr(PUB + "/start/groceries/index.html", s)
    for f in ("icon-192.png", "icon-512.png", "apple-touch-icon.png", "favicon.ico", "favicon-16.png", "favicon-32.png"):
        shutil.copyfile(PUB + "/groceries/" + f, PUB + "/start/groceries/" + f)
    man = json.loads(rd(PUB + "/groceries/manifest.webmanifest"))
    man["start_url"] = "/start/groceries/"
    man["scope"] = "/start/groceries/"
    man["description"] = "Grocery list that shares its data with your console"
    for ic in man["icons"]:
        ic["src"] = ic["src"].replace("/groceries/", "/start/groceries/")
    wr(PUB + "/start/groceries/manifest.webmanifest", json.dumps(man, indent=2, ensure_ascii=False) + "\n")
    return s


def build_console_manifest():
    base = json.loads(rd(PUB + "/site.webmanifest"))
    base["name"] = "Personal Console"
    base["short_name"] = "Console"
    base["start_url"] = "/start/"
    base["scope"] = "/start/"
    base["id"] = "/start/"
    wr(PUB + "/start/manifest.webmanifest", json.dumps(base, indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    for L in ("en", "fr"):
        p, s = build_console(L)
        left = re.findall(r"Andrew|Sylvain|Granby|Peter|Susie|docdrew|Docdrew|AAPL|Foodie", s)
        print(p, len(s), "personal leftovers:", sorted(set(left)))
    g = build_groceries()
    build_console_manifest()
    print("groceries leftovers:", sorted(set(re.findall(r"Andrew|Sylvain|Granby|docdrew|Docdrew", g))))
