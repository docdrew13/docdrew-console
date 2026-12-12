/* Console Studio — appearance & text controls for every console page.
   One shared file: each page loads it with <script src="/console-studio.js" defer></script>.
   Settings are saved per page in this browser (localStorage "dds-studio:<page path>").
   Needs only the pages' existing CSS tokens (--void, --panel, --grid-line, --text, --amber ...). */
(function(){
  "use strict";
  if(window.__consoleStudio) return;
  window.__consoleStudio = true;

  var root = document.documentElement;
  var FR = /^fr/i.test(root.lang || "");

  /* ---------------- strings (EN, FR) ---------------- */
  var TX = {
    open:["Appearance & text","Apparence et texte"], close:["Close","Fermer"],
    tThemes:["Themes","Thèmes"], tColors:["Colours","Couleurs"], tText:["Text","Texte"], tLayout:["Layout","Mise en page"], tBackup:["Backup","Sauvegarde"],
    presets:["Ready-made looks","Styles prêts à l'emploi"],
    bg:["Page background","Fond de la page"], bgDef:["Default","Par défaut"], bgFlat:["Flat colour","Couleur unie"], bgGrad:["Gradient","Dégradé"],
    gradA:["Gradient from","Dégradé de"], gradB:["to","à"],
    cBg:["Page background","Fond de la page"], cPanel:["Panel background","Fond des panneaux"], cLine:["Borders","Bordures"], cText:["Text","Texte"], cDim:["Secondary text","Texte secondaire"],
    hdrCols:["Panel header colours","Couleurs des en-têtes de panneaux"],
    amber:["Amber (most panels)","Ambre (la plupart)"], gold:["Gold","Or"], cyan:["Cyan / accent","Cyan / accent"], violet:["Blue","Bleu"], teal:["Teal","Sarcelle"], frost:["Sky","Ciel"], crimson:["Green","Vert"],
    resetCols:["Reset colours","Réinitialiser les couleurs"],
    font:["Font","Police"], size:["Interface size","Taille de l'interface"], caps:["Panel titles","Titres des panneaux"], capsUp:["UPPERCASE","MAJUSCULES"], capsNorm:["Normal case","Casse normale"],
    editOn:["Edit text on screen","Modifier le texte à l'écran"], editOff:["Done editing","Terminer"], editHint:["Click any title on the page, type, press Enter. Double-click the console name at top-left.","Cliquez sur un titre de la page, tapez, puis Entrée. Double-cliquez sur le nom en haut à gauche."],
    names:["Names & titles","Noms et titres"], tabTitle:["Browser tab title","Titre de l'onglet du navigateur"], consoleName:["Console name (top-left)","Nom de la console (en haut à gauche)"],
    corners:["Corners","Coins"], cDef:["Default","Par défaut"], cSq:["Square","Carrés"], cSoft:["Soft","Doux"], cRound:["Round","Arrondis"],
    border:["Border thickness","Épaisseur des bordures"], gap:["Spacing between panels","Espace entre les panneaux"], gDef:["Default","Par défaut"], gTight:["Tight","Serré"], gAiry:["Airy","Aéré"], gWide:["Wide","Large"],
    head:["Header style","Style des en-têtes"], hFill:["Filled","Plein"], hOut:["Outlined","Contour"], hMin:["Minimal","Minimal"],
    show:["Show panels","Panneaux affichés"],
    export:["Download my look","Télécharger mon style"], import:["Load a saved look","Charger un style enregistré"], reset:["Reset everything","Tout réinitialiser"],
    resetAsk:["Reset every appearance and text change on this page?","Réinitialiser toute l'apparence et les textes de cette page ?"],
    saved:["Changes are saved automatically in this browser.","Les changements sont enregistrés automatiquement dans ce navigateur."],
    imported:["Look loaded.","Style chargé."], badFile:["That file isn't a console look.","Ce fichier n'est pas un style de console."],
    sizeNote:["Scales the whole console. Reset to 100% if the globe feels off.","Agrandit toute la console. Revenez à 100 % si le globe réagit mal."],
    def:["Default","Par défaut"]
  };
  function t(k){ var v = TX[k]; return v ? (FR ? v[1] : v[0]) : k; }

  /* ---------------- colour helpers ---------------- */
  function toHex(c){
    c = String(c||"").trim();
    var m = /^#([0-9a-f]{3})$/i.exec(c);
    if(m) return "#" + m[1].split("").map(function(x){ return x+x; }).join("").toLowerCase();
    if(/^#[0-9a-f]{6}$/i.test(c)) return c.toLowerCase();
    m = /^rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/i.exec(c);
    if(m) return "#" + [1,2,3].map(function(i){ return ("0"+Math.min(255,+m[i]).toString(16)).slice(-2); }).join("");
    return null;
  }
  function rgb(h){ h = toHex(h) || "#000000"; return [parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)]; }
  function hex(a){ return "#" + a.map(function(x){ return ("0"+Math.max(0,Math.min(255,Math.round(x))).toString(16)).slice(-2); }).join(""); }
  function mix(a,b,w){ var x=rgb(a), y=rgb(b); return hex([x[0]+(y[0]-x[0])*w, x[1]+(y[1]-x[1])*w, x[2]+(y[2]-x[2])*w]); }
  function lum(h){ var c = rgb(h).map(function(v){ v/=255; return v<=0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055,2.4); }); return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]; }
  function inkFor(h){ return lum(h) > 0.4 ? mix(h,"#000000",0.82) : "#ffffff"; }

  /* ---------------- presets ---------------- */
  function P(mode,bg,panel,line,text,dim,a){ return {mode:mode,bg:bg,panel:panel,line:line,text:text,dim:dim,acc:{amber:a[0],gold:a[1],cyan:a[2],violet:a[3],teal:a[4],frost:a[5],crimson:a[6]}}; }
  var PRESETS = {
    midnight:{n:["Midnight","Minuit"], v:P("dark","#070B1A","#101A33","#25365E","#E4ECFF","#8EA2CF",["#FFB454","#FFD86B","#5CC8FF","#7C8CFF","#4FD6C0","#8EC9FF","#5BD28C"])},
    graphite:{n:["Graphite","Graphite"], v:P("dark","#121212","#1E1E1F","#333335","#EDEDED","#9A9A9F",["#E0A458","#D9C27A","#7FB7BE","#8E9AAF","#7DB8A6","#A0B4C8","#8FB878"])},
    forest:{n:["Forest","Forêt"], v:P("dark","#07120C","#10241A","#24432F","#E3F2E6","#8DB59A",["#E8B64A","#D9D06B","#5FD3A0","#6BA8D6","#3FBF8A","#9AD6C2","#7BCB5A"])},
    ember:{n:["Ember","Braise"], v:P("dark","#130A06","#231510","#4A2B1C","#F7E8DC","#BE9A84",["#FF8A3D","#FFC15E","#FF6B4A","#D9805F","#E3A857","#F2B590","#C8553D"])},
    violet:{n:["Violet night","Nuit violette"], v:P("dark","#0E0719","#1A1030","#36215E","#EDE5FF","#A793D4",["#FFA6C9","#FFD27A","#B58CFF","#7C7CFF","#6FD6D6","#C7B5FF","#F26BB5"])},
    ocean:{n:["Ocean","Océan"], v:P("dark","#04141A","#0B2430","#1B4556","#DFF3F7","#84B4C3",["#FFB86B","#FFE08A","#3CCFE0","#4C9BFF","#2FD0B0","#8AD7F0","#4FD68C"])},
    paper:{n:["Paper","Papier"], v:P("light","#EFE8DA","#FBF7EE","#D9CFB9","#2A2620","#7A705E",["#D9822B","#BF9A2A","#B5532F","#3E6FB5","#8C7A3C","#4C8DB0","#4E8F5A"])},
    daylight:{n:["Daylight","Plein jour"], v:P("light","#E3EAF2","#FFFFFF","#D3DCE8","#1B2430","#5B6B80",["#E58A1F","#D4A017","#1E88C8","#4A66D6","#12A38A","#3E9BD6","#2E9E5B"])},
    contrast:{n:["High contrast","Contraste élevé"], v:P("dark","#000000","#0A0A0A","#FFFFFF","#FFFFFF","#D0D0D0",["#FFD400","#FFE766","#00E5FF","#6EA8FF","#00FFA6","#A5D8FF","#7CFF6B"])},
    mono:{n:["Mono","Monochrome"], v:P("dark","#0B0B0B","#161616","#3A3A3A","#F2F2F2","#A0A0A0",["#E6E6E6","#CFCFCF","#BDBDBD","#A9A9A9","#D9D9D9","#C4C4C4","#B3B3B3"])}
  };
  var ACCS = ["amber","gold","cyan","violet","teal","frost","crimson"];
  var COLS = [["bg","--void","cBg"],["panel","--panel","cPanel"],["line","--grid-line","cLine"],["text","--text","cText"],["dim","--text-dim","cDim"]];
  var FONTS = {
    "":["Default","Par défaut",""],
    serif:["Serif","Serif",'Georgia,"Iowan Old Style","Times New Roman",serif'],
    humanist:["Humanist","Humaniste",'"Seravek","Gill Sans","Trebuchet MS",Verdana,sans-serif'],
    rounded:["Rounded","Arrondie",'ui-rounded,"SF Pro Rounded","Nunito","Varela Round",system-ui,sans-serif'],
    classic:["Classic","Classique",'Palatino,"Palatino Linotype","Book Antiqua",serif'],
    condensed:["Condensed","Condensée",'"Avenir Next Condensed","Arial Narrow","Roboto Condensed",sans-serif'],
    mono:["Monospace","Chasse fixe",'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace']
  };

  /* ---------------- state ---------------- */
  var KEY = "dds-studio:" + (location.pathname.replace(/\/+$/,"") || "/");
  var BLANK = {theme:"",colors:{},font:"",zoom:100,rad:"",bw:"",gap:"",head:"",caps:"",bgmode:"",g1:"#0b1020",g2:"#1b2b4a",titles:{},brand:null,docTitle:null,hidden:{}};
  var S = load();
  function clone(o){ return JSON.parse(JSON.stringify(o)); }
  function load(){
    var s = clone(BLANK);
    try{ var raw = JSON.parse(localStorage.getItem(KEY)||"null"); if(raw && typeof raw==="object") Object.keys(BLANK).forEach(function(k){ if(raw[k]!==undefined) s[k] = raw[k]; }); }catch(e){}
    return s;
  }
  function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }

  /* ---------------- page hooks ---------------- */
  var origTheme = root.getAttribute("data-theme");
  var changedMode = false;
  var setProps = [];
  var styleEl = document.createElement("style");
  styleEl.id = "console-studio-css";
  styleEl.textContent = [
    "html.st-flat body{background:var(--void)!important}",
    "html.st-grad body{background:linear-gradient(160deg,var(--st-g1),var(--st-g2))!important}",
    "html.st-font body,html.st-font .panel-head,html.st-font .brand-name,html.st-font button,html.st-font input,html.st-font select,html.st-font textarea{font-family:var(--st-font)!important}",
    "html.st-font #st-drawer,html.st-font #st-drawer *{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif!important}",
    "html.st-zoom .console{zoom:var(--st-zoom);height:calc(100vh / var(--st-zoom))!important;height:calc(100dvh / var(--st-zoom))!important;width:calc(100vw / var(--st-zoom))!important}",
    "html.st-rad .panel,html.st-rad .topbar,html.st-rad .globe-panel{border-radius:var(--st-rad)!important}",
    "html.st-bw .panel,html.st-bw .topbar,html.st-bw .globe-panel{border-width:var(--st-bw)!important}",
    "html.st-gap .console,html.st-gap .deck,html.st-gap .rail,html.st-gap .globes-stack{gap:var(--st-gap)!important}",
    "html.st-nocaps .panel-head{text-transform:none!important}",
    "html.st-head-out .panel-head{background:transparent!important;color:var(--amber)!important;border-bottom:2px solid currentColor}",
    "html.st-head-min .panel-head{background:transparent!important;color:var(--text-dim)!important;border-bottom:1px solid var(--grid-line)}",
    ACCS.map(function(a){ return 'html.st-head-out .panel[data-accent="'+a+'"] .panel-head{color:var(--'+a+')!important}'; }).join(""),
    ".st-hidden{display:none!important}",
    "html.st-editing [data-st-edit]{outline:1px dashed currentColor;outline-offset:2px;cursor:text;min-width:1ch}",
    ".footer-strip.st-pad{padding-left:34px!important}",
    /* gear + drawer: fixed colours so a bad colour choice can never lock you out */
    "#st-gear{position:fixed;left:8px;bottom:5px;z-index:60;width:24px;height:24px;border-radius:50%;border:1px solid rgba(128,128,128,.45);background:rgba(20,24,32,.72);color:#cfd8e6;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;opacity:.55;transition:opacity .15s}",
    "#st-gear:hover,#st-gear:focus-visible{opacity:1}",
    "#st-gear svg{width:14px;height:14px}",
    "#st-drawer{position:fixed;top:0;right:0;bottom:0;width:min(380px,100vw);z-index:200;background:#0f141d;color:#e6ecf5;border-left:1px solid #2a3547;box-shadow:-8px 0 30px rgba(0,0,0,.45);display:flex;flex-direction:column;transform:translateX(105%);transition:transform .2s ease;font:14px/1.35 -apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif}",
    "#st-drawer.open{transform:none}",
    "#st-drawer *{box-sizing:border-box}",
    "#st-drawer header{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid #2a3547;font-weight:700;font-size:15px}",
    "#st-drawer .st-x{background:none;border:0;color:#9fb0c8;font-size:20px;cursor:pointer;padding:2px 8px}",
    "#st-tabs{display:flex;gap:2px;padding:8px 10px 0;border-bottom:1px solid #2a3547;overflow-x:auto}",
    "#st-tabs button{background:none;border:0;border-bottom:2px solid transparent;color:#8fa1ba;font:inherit;font-weight:600;padding:7px 10px;cursor:pointer;white-space:nowrap}",
    "#st-tabs button.on{color:#fff;border-bottom-color:#5cc8ff}",
    "#st-body{flex:1;overflow-y:auto;padding:12px 14px 18px}",
    "#st-body h4{margin:16px 0 8px;font-size:11.5px;letter-spacing:.07em;text-transform:uppercase;color:#8fa1ba}",
    "#st-body h4:first-child{margin-top:2px}",
    "#st-body label{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:7px 0}",
    "#st-body select,#st-body input[type=text]{background:#182130;color:#e6ecf5;border:1px solid #2f3d54;border-radius:8px;padding:6px 8px;font:inherit;min-width:0}",
    "#st-body input[type=text]{width:100%}",
    "#st-body input[type=color]{width:42px;height:28px;padding:0;border:1px solid #2f3d54;border-radius:6px;background:none;cursor:pointer}",
    "#st-body input[type=range]{flex:1;max-width:190px}",
    "#st-body .st-btn{background:#1d2a40;color:#e6ecf5;border:1px solid #34456a;border-radius:8px;padding:7px 12px;font:inherit;font-weight:600;cursor:pointer;margin:4px 6px 4px 0}",
    "#st-body .st-btn:hover{background:#27385a}",
    "#st-body .st-btn.warn{border-color:#7a3a38;color:#ffb3ad}",
    "#st-body .st-note{color:#8fa1ba;font-size:12.5px;margin:6px 0}",
    "#st-body .st-stack{display:block}",
    "#st-body .st-stack>span{display:block;margin-bottom:4px;color:#b8c5d9;font-size:13px}",
    ".st-presets{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}",
    ".st-card{border:2px solid transparent;border-radius:10px;padding:0;overflow:hidden;cursor:pointer;background:#182130;text-align:left;color:#e6ecf5;font:inherit}",
    ".st-card.on{border-color:#5cc8ff}",
    ".st-card .sw{display:flex;height:34px}",
    ".st-card .sw i{flex:1}",
    ".st-card span{display:block;padding:6px 9px;font-size:13px;font-weight:600}",
    ".st-chk{justify-content:flex-start!important}",
    "@media (max-width:760px){#st-gear{left:auto;right:8px;bottom:8px;width:30px;height:30px}}"
  ].join("\n");
  document.head.appendChild(styleEl);

  function setProp(k,v){ root.style.setProperty(k,v); if(setProps.indexOf(k)<0) setProps.push(k); }
  function cls(c,on){ root.classList.toggle(c,!!on); }

  /* ---------------- apply ---------------- */
  function apply(){
    setProps.forEach(function(k){ root.style.removeProperty(k); });
    setProps = [];

    var v = {}, acc = {};
    var p = PRESETS[S.theme] && PRESETS[S.theme].v;
    if(p){ ["bg","panel","line","text","dim"].forEach(function(k){ v[k]=p[k]; }); ACCS.forEach(function(a){ acc[a]=p.acc[a]; }); }
    Object.keys(S.colors||{}).forEach(function(k){
      if(k.indexOf("a_")===0) acc[k.slice(2)] = S.colors[k]; else v[k] = S.colors[k];
    });
    if(v.bg) setProp("--void",v.bg);
    if(v.panel){
      setProp("--panel",v.panel);
      setProp("--panel-2", mix(v.panel, lum(v.panel)<0.5 ? "#ffffff" : "#000000", 0.06));
      if(v.line) setProp("--grid-soft", mix(v.panel, v.line, 0.5));
    }
    if(v.line) setProp("--grid-line",v.line);
    if(v.text) setProp("--text",v.text);
    if(v.dim) setProp("--text-dim",v.dim);
    var panelBase = v.panel || toHex(getComputedStyle(root).getPropertyValue("--panel")) || "#101010";
    ACCS.forEach(function(a){
      if(!acc[a]) return;
      setProp("--"+a, acc[a]);
      setProp("--"+a+"-ink", inkFor(acc[a]));
      if(a==="amber"||a==="cyan") setProp("--"+a+"-dim", mix(acc[a], panelBase, 0.5));
    });
    if(p){ root.setAttribute("data-theme",p.mode); root.style.colorScheme = p.mode; changedMode = true; }
    else if(changedMode){ if(origTheme===null) root.removeAttribute("data-theme"); else root.setAttribute("data-theme",origTheme); changedMode = false; }

    cls("st-flat", S.bgmode==="flat");
    cls("st-grad", S.bgmode==="grad");
    if(S.bgmode==="grad"){ setProp("--st-g1",S.g1); setProp("--st-g2",S.g2); }

    var f = FONTS[S.font];
    cls("st-font", !!(f && f[2]));
    if(f && f[2]) setProp("--st-font", f[2]);

    var z = +S.zoom || 100;
    cls("st-zoom", z!==100);
    if(z!==100) setProp("--st-zoom", String(z/100));

    var radMap = {square:"0px",soft:"14px",round:"30px"};
    cls("st-rad", !!radMap[S.rad]); if(radMap[S.rad]) setProp("--st-rad",radMap[S.rad]);
    cls("st-bw", S.bw!==""); if(S.bw!=="") setProp("--st-bw",S.bw+"px");
    var gapMap = {tight:"3px",airy:"14px",wide:"22px"};
    cls("st-gap", !!gapMap[S.gap]); if(gapMap[S.gap]) setProp("--st-gap",gapMap[S.gap]);
    cls("st-nocaps", S.caps==="normal");
    cls("st-head-out", S.head==="outline");
    cls("st-head-min", S.head==="minimal");

    applyTexts();
    applyHidden();
  }

  /* ---------------- editable text ---------------- */
  var titleEls = [];
  function collectTitles(){
    titleEls = [];
    var seen = [];
    document.querySelectorAll(".panel-head > span:first-child, .globe-head > span:first-child").forEach(function(el){
      if(el.children.length || seen.indexOf(el)>=0) return;
      seen.push(el);
      if(el.dataset.stOrig === undefined) el.dataset.stOrig = el.textContent.trim();
      if(el.dataset.stOrig) titleEls.push(el);
    });
  }
  function applyTexts(){
    collectTitles();
    titleEls.forEach(function(el){
      var o = el.dataset.stOrig, c = S.titles[o];
      if(document.activeElement === el) return;
      el.textContent = (c !== undefined && c !== "") ? c : o;
    });
    var b = document.getElementById("brand-name");
    if(b && S.brand && document.activeElement !== b) b.textContent = S.brand;
    if(S.docTitle) document.title = S.docTitle;
  }
  function setTitle(orig,val){
    val = (val||"").replace(/\s+/g," ").trim();
    if(!val || val===orig) delete S.titles[orig]; else S.titles[orig] = val;
    save();
  }

  var editing = false;
  function markEditable(on){
    editing = on;
    cls("st-editing", on);
    collectTitles();
    var targets = titleEls.slice();
    var b = document.getElementById("brand-name"); if(b) targets.push(b);
    targets.forEach(function(el){
      if(on){ el.setAttribute("data-st-edit","1"); el.setAttribute("contenteditable","true"); el.spellcheck = false; }
      else { el.removeAttribute("data-st-edit"); el.removeAttribute("contenteditable"); }
    });
    var btn = document.getElementById("st-edit-btn");
    if(btn) btn.textContent = on ? t("editOff") : t("editOn");
  }
  function commitEl(el){
    var val = el.textContent;
    if(el.id==="brand-name"){
      val = val.replace(/\s+/g," ").trim();
      S.brand = val || null; save();
      if(!val) location.reload();
    } else setTitle(el.dataset.stOrig, val);
    applyTexts();
  }
  // keep clicks inside editable titles from collapsing panels / triggering page handlers
  document.addEventListener("click", function(e){
    if(editing && e.target.closest && e.target.closest("[data-st-edit]")) e.stopPropagation();
  }, true);
  document.addEventListener("keydown", function(e){
    var el = e.target;
    if(!(el && el.getAttribute && el.getAttribute("data-st-edit"))) return;
    if(e.key==="Enter"){ e.preventDefault(); el.blur(); }
    else if(e.key==="Escape"){ el.textContent = el.dataset.stOrig || el.textContent; el.blur(); }
    e.stopPropagation();
  }, true);
  document.addEventListener("focusout", function(e){
    var el = e.target;
    if(el && el.getAttribute && el.getAttribute("data-st-edit")) commitEl(el);
  }, true);
  document.addEventListener("paste", function(e){
    var el = e.target;
    if(el && el.getAttribute && el.getAttribute("data-st-edit")){
      e.preventDefault();
      var txt = (e.clipboardData || window.clipboardData).getData("text").replace(/\s+/g," ");
      document.execCommand("insertText", false, txt);
    }
  }, true);
  // the console name: double-click edits it in place (replaces the page's own small editor)
  var brandEl = document.getElementById("brand-name");
  if(brandEl){
    brandEl.addEventListener("dblclick", function(e){
      e.stopImmediatePropagation(); e.preventDefault();
      brandEl.setAttribute("data-st-edit","1"); brandEl.setAttribute("contenteditable","true"); brandEl.spellcheck = false;
      brandEl.focus();
      var r = document.createRange(); r.selectNodeContents(brandEl);
      var s = getSelection(); s.removeAllRanges(); s.addRange(r);
    }, true);
    brandEl.addEventListener("blur", function(){ if(!editing){ brandEl.removeAttribute("contenteditable"); brandEl.removeAttribute("data-st-edit"); } });
  }

  /* ---------------- hide / show panels ---------------- */
  function panelList(){
    var out = [];
    document.querySelectorAll("section.panel, section.globe-panel").forEach(function(el){
      var key = el.getAttribute("data-panel-key") || el.getAttribute("aria-label");
      if(!key) return;
      var h = el.querySelector(".panel-head > span:first-child, .globe-head > span:first-child");
      var name = (h && (h.dataset.stOrig || h.textContent.trim())) || el.getAttribute("aria-label") || key;
      out.push({key:key, el:el, name:name});
    });
    return out;
  }
  function applyHidden(){
    panelList().forEach(function(p){ p.el.classList.toggle("st-hidden", !!S.hidden[p.key]); });
  }

  /* ---------------- drawer UI ---------------- */
  var drawer, tab = "themes";
  function esc(s){ return String(s).replace(/[&<>"]/g,function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }
  function curColor(varName){ return toHex(getComputedStyle(root).getPropertyValue(varName)) || "#000000"; }
  function opts(map,sel){ return Object.keys(map).map(function(k){ return '<option value="'+k+'"'+(k===sel?" selected":"")+'>'+esc(map[k])+'</option>'; }).join(""); }

  function build(){
    drawer = document.createElement("aside");
    drawer.id = "st-drawer";
    drawer.setAttribute("role","dialog");
    drawer.setAttribute("aria-label", t("open"));
    drawer.innerHTML =
      '<header><span>'+esc(t("open"))+'</span><button class="st-x" type="button" aria-label="'+esc(t("close"))+'">✕</button></header>'+
      '<nav id="st-tabs"></nav><div id="st-body"></div>';
    document.body.appendChild(drawer);
    drawer.querySelector(".st-x").addEventListener("click", closeDrawer);
    drawer.querySelector("#st-tabs").addEventListener("click", function(e){
      var b = e.target.closest("button[data-tab]"); if(b){ tab = b.dataset.tab; render(); }
    });
    drawer.addEventListener("keydown", function(e){ if(e.key==="Escape" && !editing) closeDrawer(); });
  }
  function render(){
    var tabs = [["themes","tThemes"],["colors","tColors"],["text","tText"],["layout","tLayout"],["backup","tBackup"]];
    drawer.querySelector("#st-tabs").innerHTML = tabs.map(function(x){ return '<button type="button" data-tab="'+x[0]+'" class="'+(tab===x[0]?"on":"")+'">'+esc(t(x[1]))+'</button>'; }).join("");
    var body = drawer.querySelector("#st-body"), h = "";
    if(tab==="themes"){
      h += '<h4>'+esc(t("presets"))+'</h4><div class="st-presets">';
      h += '<button class="st-card'+(S.theme===""?" on":"")+'" data-preset=""><div class="sw"><i style="background:#05070C"></i><i style="background:#0D1420"></i><i style="background:#FFA94D"></i><i style="background:#52D8DE"></i></div><span>'+esc(t("def"))+'</span></button>';
      Object.keys(PRESETS).forEach(function(k){
        var p = PRESETS[k].v;
        h += '<button class="st-card'+(S.theme===k?" on":"")+'" data-preset="'+k+'"><div class="sw"><i style="background:'+p.bg+'"></i><i style="background:'+p.panel+'"></i><i style="background:'+p.acc.amber+'"></i><i style="background:'+p.acc.cyan+'"></i><i style="background:'+p.acc.violet+'"></i></div><span>'+esc(FR?PRESETS[k].n[1]:PRESETS[k].n[0])+'</span></button>';
      });
      h += '</div><h4>'+esc(t("bg"))+'</h4>';
      h += '<label><span>'+esc(t("bg"))+'</span><select id="st-bgmode">'+opts({"":t("bgDef"),flat:t("bgFlat"),grad:t("bgGrad")},S.bgmode)+'</select></label>';
      if(S.bgmode==="grad") h += '<label><span>'+esc(t("gradA"))+'</span><input type="color" id="st-g1" value="'+S.g1+'"></label><label><span>'+esc(t("gradB"))+'</span><input type="color" id="st-g2" value="'+S.g2+'"></label>';
    }
    else if(tab==="colors"){
      COLS.forEach(function(c){ h += '<label><span>'+esc(t(c[2]))+'</span><input type="color" data-col="'+c[0]+'" value="'+curColor(c[1])+'"></label>'; });
      h += '<h4>'+esc(t("hdrCols"))+'</h4>';
      ACCS.forEach(function(a){ h += '<label><span>'+esc(t(a))+'</span><input type="color" data-col="a_'+a+'" value="'+curColor("--"+a)+'"></label>'; });
      h += '<button class="st-btn warn" id="st-rc" type="button">'+esc(t("resetCols"))+'</button>';
    }
    else if(tab==="text"){
      var fo = {}; Object.keys(FONTS).forEach(function(k){ fo[k] = FR?FONTS[k][1]:FONTS[k][0]; });
      h += '<label><span>'+esc(t("font"))+'</span><select id="st-font">'+opts(fo,S.font)+'</select></label>';
      h += '<label><span>'+esc(t("size"))+' <b id="st-zv">'+S.zoom+'%</b></span><input type="range" id="st-zoom" min="85" max="130" step="5" value="'+S.zoom+'"></label>';
      h += '<div class="st-note">'+esc(t("sizeNote"))+'</div>';
      h += '<label><span>'+esc(t("caps"))+'</span><select id="st-caps">'+opts({"":t("capsUp"),normal:t("capsNorm")},S.caps)+'</select></label>';
      h += '<h4>'+esc(t("names"))+'</h4>';
      h += '<button class="st-btn" id="st-edit-btn" type="button">'+esc(editing?t("editOff"):t("editOn"))+'</button><div class="st-note">'+esc(t("editHint"))+'</div>';
      var bn = document.getElementById("brand-name");
      h += '<div class="st-stack"><span>'+esc(t("consoleName"))+'</span><input type="text" id="st-brand" maxlength="40" value="'+esc(S.brand || (bn?bn.textContent:""))+'"></div>';
      h += '<div class="st-stack" style="margin-top:8px"><span>'+esc(t("tabTitle"))+'</span><input type="text" id="st-doctitle" maxlength="60" value="'+esc(S.docTitle || document.title)+'"></div>';
      collectTitles();
      titleEls.forEach(function(el,i){
        var o = el.dataset.stOrig;
        h += '<div class="st-stack" style="margin-top:8px"><span>'+esc(o)+'</span><input type="text" data-title="'+i+'" maxlength="40" value="'+esc(S.titles[o]!==undefined?S.titles[o]:o)+'"></div>';
      });
    }
    else if(tab==="layout"){
      h += '<label><span>'+esc(t("corners"))+'</span><select id="st-rad">'+opts({"":t("cDef"),square:t("cSq"),soft:t("cSoft"),round:t("cRound")},S.rad)+'</select></label>';
      h += '<label><span>'+esc(t("border"))+'</span><select id="st-bw">'+opts({"":t("cDef"),"0":"0","1":"1 px","2":"2 px","3":"3 px"},S.bw)+'</select></label>';
      h += '<label><span>'+esc(t("gap"))+'</span><select id="st-gap">'+opts({"":t("gDef"),tight:t("gTight"),airy:t("gAiry"),wide:t("gWide")},S.gap)+'</select></label>';
      h += '<label><span>'+esc(t("head"))+'</span><select id="st-head">'+opts({"":t("hFill"),outline:t("hOut"),minimal:t("hMin")},S.head)+'</select></label>';
      h += '<h4>'+esc(t("show"))+'</h4>';
      panelList().forEach(function(p,i){ h += '<label class="st-chk"><input type="checkbox" data-pk="'+i+'"'+(S.hidden[p.key]?"":" checked")+'> <span>'+esc(S.titles[p.name]||p.name)+'</span></label>'; });
    }
    else {
      h += '<div class="st-note">'+esc(t("saved"))+'</div>';
      h += '<button class="st-btn" id="st-exp" type="button">'+esc(t("export"))+'</button>';
      h += '<button class="st-btn" id="st-imp" type="button">'+esc(t("import"))+'</button><input type="file" id="st-file" accept="application/json" hidden>';
      h += '<div id="st-msg" class="st-note"></div>';
      h += '<h4> </h4><button class="st-btn warn" id="st-reset" type="button">'+esc(t("reset"))+'</button>';
    }
    body.innerHTML = h;
    wire(body);
  }

  function change(fn){ fn(); save(); apply(); }
  function wire(body){
    function $(s){ return body.querySelector(s); }
    body.querySelectorAll("[data-preset]").forEach(function(b){
      b.addEventListener("click", function(){ change(function(){ S.theme = b.dataset.preset; S.colors = {}; }); render(); });
    });
    if($("#st-bgmode")) $("#st-bgmode").addEventListener("change", function(e){ change(function(){ S.bgmode = e.target.value; }); render(); });
    if($("#st-g1")) $("#st-g1").addEventListener("input", function(e){ change(function(){ S.g1 = e.target.value; }); });
    if($("#st-g2")) $("#st-g2").addEventListener("input", function(e){ change(function(){ S.g2 = e.target.value; }); });
    body.querySelectorAll("[data-col]").forEach(function(inp){
      inp.addEventListener("input", function(){ change(function(){ S.colors[inp.dataset.col] = inp.value; }); });
    });
    if($("#st-rc")) $("#st-rc").addEventListener("click", function(){ change(function(){ S.colors = {}; S.theme = ""; }); render(); });
    if($("#st-font")) $("#st-font").addEventListener("change", function(e){ change(function(){ S.font = e.target.value; }); });
    if($("#st-zoom")) $("#st-zoom").addEventListener("input", function(e){ $("#st-zv").textContent = e.target.value+"%"; change(function(){ S.zoom = +e.target.value; }); });
    if($("#st-caps")) $("#st-caps").addEventListener("change", function(e){ change(function(){ S.caps = e.target.value; }); });
    if($("#st-edit-btn")) $("#st-edit-btn").addEventListener("click", function(){ markEditable(!editing); });
    if($("#st-brand")) $("#st-brand").addEventListener("input", function(e){ change(function(){ S.brand = e.target.value.trim() || null; }); });
    if($("#st-doctitle")) $("#st-doctitle").addEventListener("input", function(e){ change(function(){ S.docTitle = e.target.value.trim() || null; }); });
    body.querySelectorAll("[data-title]").forEach(function(inp){
      inp.addEventListener("input", function(){ var el = titleEls[+inp.dataset.title]; if(el){ setTitle(el.dataset.stOrig, inp.value); applyTexts(); } });
    });
    ["rad","bw","gap","head"].forEach(function(k){
      var s = $("#st-"+k); if(s) s.addEventListener("change", function(e){ change(function(){ S[k] = e.target.value; }); });
    });
    var pl = panelList();
    body.querySelectorAll("[data-pk]").forEach(function(c){
      c.addEventListener("change", function(){ var p = pl[+c.dataset.pk]; change(function(){ if(c.checked) delete S.hidden[p.key]; else S.hidden[p.key] = 1; }); });
    });
    if($("#st-exp")) $("#st-exp").addEventListener("click", function(){
      var blob = new Blob([JSON.stringify({app:"console-studio",version:1,page:location.pathname,studio:S},null,2)],{type:"application/json"});
      var a = document.createElement("a"); a.href = URL.createObjectURL(blob);
      a.download = "console-look-" + new Date().toISOString().slice(0,10) + ".json";
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function(){ URL.revokeObjectURL(a.href); }, 1000);
    });
    if($("#st-imp")) $("#st-imp").addEventListener("click", function(){ $("#st-file").click(); });
    if($("#st-file")) $("#st-file").addEventListener("change", function(e){
      var f = e.target.files && e.target.files[0]; if(!f) return;
      var r = new FileReader();
      r.onload = function(){
        try{
          var j = JSON.parse(String(r.result));
          if(!j || j.app!=="console-studio" || !j.studio || typeof j.studio!=="object") throw 0;
          var n = clone(BLANK);
          Object.keys(BLANK).forEach(function(k){ if(j.studio[k]!==undefined) n[k] = j.studio[k]; });
          S = n; save(); apply(); render();
          $("#st-msg").textContent = t("imported");
        }catch(err){ $("#st-msg").textContent = t("badFile"); }
      };
      r.readAsText(f);
    });
    if($("#st-reset")) $("#st-reset").addEventListener("click", function(){
      if(!confirm(t("resetAsk"))) return;
      try{ localStorage.removeItem(KEY); }catch(e){}
      location.reload();
    });
  }

  function openDrawer(){ if(!drawer) build(); render(); drawer.classList.add("open"); gear.setAttribute("aria-expanded","true"); }
  function closeDrawer(){ if(editing) markEditable(false); if(drawer) drawer.classList.remove("open"); gear.setAttribute("aria-expanded","false"); gear.focus(); }

  /* ---------------- gear button ---------------- */
  var gear = document.createElement("button");
  gear.id = "st-gear"; gear.type = "button";
  gear.title = t("open"); gear.setAttribute("aria-label", t("open")); gear.setAttribute("aria-expanded","false");
  gear.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
  gear.addEventListener("click", function(){ (drawer && drawer.classList.contains("open")) ? closeDrawer() : openDrawer(); });
  document.body.appendChild(gear);
  var fs = document.querySelector(".footer-strip"); if(fs) fs.classList.add("st-pad");

  apply();
  // a few late passes in case the page fills in titles after load
  setTimeout(applyTexts, 800);
  window.addEventListener("load", function(){ applyTexts(); applyHidden(); });
})();
