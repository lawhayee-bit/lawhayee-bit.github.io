(function () {
  /* =========================================================================
     0. APPLE LIQUID GLASS 顶部集中可调参数表 (上海街景版 + 霁雪水墨版共用)
        与 styles.css / ink.css :root 中的 --lg-* CSS 变量自动双向同步
     ========================================================================= */
  const LIQUID_GLASS_CONFIG = {
    ior: 1.45,              // 斯涅尔定律折射率 (~1.33 水珠 - 1.52 光学琉璃)
    refractStrength: 22.0,  // 边缘弧面透镜折射偏移强度 (px)
    bevelWidth: 24.0,       // 边缘超椭圆倒角宽度 (px)
    sminK: 16.0,            // 相邻悬浮胶囊流体平滑并集融合半径 (px)
    fresnelAlpha: 0.38,     // 边缘菲涅尔掠射亮边强度 (0 ~ 1)
    pointerGlow: 0.28,      // 鼠标跟随流转水光强度 (0 ~ 1)
    innerShadow: 0.16,      // 内阴影玻璃厚度感 (0 ~ 1)
    dispersion: 0.0012,     // 微色散系数 (设为 0 即纯零色散水滴)
    interiorBlur: 2.2,      // 内部平坦区柔雾采样半径 (px)
    tintAlpha: 0.64,        // 自适应底色浓度 (0 ~ 1)
    pillRadius: 999.0,      // 悬浮胶囊圆角 (px)
    cardRadius: 16.0        // 核心琉璃镇纸卡片圆角 (px)
  };
  window.LIQUID_GLASS_CONFIG = LIQUID_GLASS_CONFIG;

  let lgSyncConfig = null;
  let lgRefreshTargets = null;
  let lgRenderFrame = null;
  let lgSyncNavIndicator = null;

  const DATA = window.PORTFOLIO_DATA;
  // Reserve the exact paper, chart and certificate bounds before lazy loading.
  // Camera positions and deep links depend on stable chapter heights.
  function sizeOf(url) {
    const size=DATA.imageSizes[url];
    return size?'width="'+size[0]+'" height="'+size[1]+'"':"";
  }
  // Browsers in private mode may reject storage access, including on file URLs.
  function storage(type) {
    const fallback = new Map();
    return {
      getItem(key){try{return window[type].getItem(key);}catch{return fallback.get(key);}},
      setItem(key,value){try{window[type].setItem(key,value);}catch{fallback.set(key,value);}},
      removeItem(key){try{window[type].removeItem(key);}catch{fallback.delete(key);}}
    };
  }
  const local=storage("localStorage"), session=storage("sessionStorage");
  const requestedLang=new URLSearchParams(location.search).get("lang");
  let currentLang=(requestedLang || local.getItem("hl_lang"))==="en" ? "en" : "zh";
  const fx=window.PortfolioMotion;
  let cover, inkDirector;
  const labValues=[];
  const inkEdition = document.documentElement.dataset.edition === "ink";
  // Direct scene links follow a visitor within the gallery. A normal visit
  // keeps its clean URL, and neither path adds one history entry per swipe.
  const sceneParam=new URLSearchParams(location.search).get("scene");
  const linkedScene=!location.hash && (inkEdition?/^[1-7]$/.test(sceneParam):
    ["river","street","desk"].includes(sceneParam));
  function reflectScene(value) {
    if(!linkedScene || location.protocol==="file:") return;
    const url=new URL(location.href);
    if(value) url.searchParams.set("scene",value);
    else url.searchParams.delete("scene");
    if(url.href!==location.href) try {history.replaceState(history.state,"",url.href);} catch {}
  }
  const themeKey = inkEdition ? "hl_ink_theme" : "hl_theme";
  const storedTheme=local.getItem(themeKey);
  let currentTheme = ["dark","light"].includes(storedTheme) ? storedTheme : (inkEdition ? "dark" : "light");
  document.documentElement.dataset.theme=currentTheme;
  let currentFilter = "all";
  let weatherMode = "snow_sakura"; // "snow_sakura" | "gale" | "sakura"
  let activeShotIdx = 0;
  let activeLabIdx = 0;
  let labSliderValue = 78;
  const solid = matchMedia("(prefers-reduced-transparency: reduce)");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);
  const byId = id => document.getElementById(id);
  let cinema = false, hotspot = "", wakeWorld = () => {}, wakeLab = () => {};
  let paintTheme = () => {};
  const roman = ["I", "II", "III", "IV", "V", "VI", "VII"];
  const tips = {
    pine: ["拂过松枝，看松鼠跃起", "Brush the pine to wake the squirrel"],
    cherry: ["轻触樱枝，花落如雪", "Touch the branch to scatter petals"],
    snow: ["划雪成痕，点灯唤熊", "Sweep snow or tap to light a lantern"],
    lake: ["点击水面，唤舟入画", "Tap the lake to call the skiff"],
    pavilion: ["轻点雪亭，举杯相邀", "Tap the pavilion for a toast"]
  };
  function updateHint() {
    const shot = DATA[currentLang].cameraShots[activeShotIdx];
    byId("scene-hint").textContent = byId("snow-hint-text").textContent = tips[hotspot]?.[currentLang === "zh" ? 0 : 1] || shot.hint;
  }
  function updateCinemaUI() {
    const zh = currentLang === "zh";
    const shot = DATA[currentLang].cameraShots[activeShotIdx];
    byId("scene-no").textContent = "SCENE " + roman[activeShotIdx];
    byId("scene-name").textContent = shot.label.split(" · ")[1];
    document.querySelectorAll("[data-cinema]").forEach(btn => {
      btn.textContent = cinema ? (zh ? "返回阅读" : "Read") : (zh ? "只看风景" : "Scenery");
      btn.setAttribute("aria-pressed", String(cinema));
    });
    updateHint();
  }
  let cinemaSource;
  function toggleCinema(event) {
    if (byId("plate-view").open || byId("modal-backdrop").classList.contains("open")) return;
    if(!cinema)cinemaSource=event?.currentTarget || document.activeElement;
    const key=document.querySelector(cinema?".snow-whisper [data-cinema]":".masthead [data-cinema]");
    const origin=motion.matches?null:key.getBoundingClientRect();
    cinema = !cinema;
    document.body.classList.toggle("cinema", cinema);
    inkDirector?.toggle();
    byId("nav-index").classList.remove("open");
    byId("mobile-toggle").setAttribute("aria-expanded","false");
    document.querySelectorAll("main,.colophon,.masthead,.skip").forEach(el => el.inert = cinema);
    const caption=document.querySelector(".scene-caption");
    caption.setAttribute("aria-hidden",String(!cinema));
    if(cinema) caption.setAttribute("role","main");
    else caption.removeAttribute("role");
    hotspot = "";
    updateCinemaUI();
    const home=document.querySelector(".masthead [data-cinema]");
    const back=cinemaSource?.isConnected&&cinemaSource!==document.body?cinemaSource:home;
    const destination=cinema?document.querySelector(".snow-whisper [data-cinema]"):back;
    destination.focus({preventScroll:true});
    // The scenic toggle hands its position to the return button. Do not
    // animate the underlying article or move the active keyboard target.
    if (origin && destination.hasAttribute("data-cinema")) {
      const next=destination.getBoundingClientRect();
      const dx=clamp(origin.left-next.left+(origin.width-next.width)*.5,-180,180);
      const dy=clamp(origin.top-next.top+(origin.height-next.height)*.5,-28,28);
      destination.animate([
        {opacity:.16,translate:dx+"px "+dy+"px",scale:".84 .9"},
        {opacity:1,translate:"0 0",scale:"1"}
      ],{duration:465,easing:"cubic-bezier(.17,.84,.21,1.04)"});
    }
    if (!cinema && document.activeElement!==destination) requestAnimationFrame(()=>{
      if(!cinema && document.activeElement===document.body)
        (destination.getClientRects().length?destination:home).focus({preventScroll:true});
    });
    document.body.classList.remove("menu-open");
    wakeWorld();
    wakeLab();
  }
  function setAtmosphere() {
    if (!inkEdition) {
      const toggle=byId("theme-switch");
      toggle.querySelector("use").setAttribute("href",currentTheme==="dark"?"#sun":"#moon");
      toggle.title=currentTheme==="dark"?tr("切换到暮色与浅色阅读","Dusk and light mode"):tr("切换到夜景与深色阅读","Night and dark mode");
      toggle.setAttribute("aria-label",toggle.title);
      document.querySelector('meta[name="theme-color"]').content=currentTheme==="dark"?"#061734":"#164272";
      cover?.update();
      return;
    }
    const zh = currentLang === "zh";
    document.querySelector('meta[name="theme-color"]').content=currentTheme==="dark"?"#122033":"#e6dfd1";
    byId("theme-switch").textContent = DATA[currentLang].nav[currentTheme === "dark" ? "themeDay" : "themeNight"];
    const weather = {snow_sakura:["雪樱","Snow","雪樱同舞","Snow & petals"],gale:["风雪","Gale","朔风骤雪","Snowstorm"],sakura:["落樱","Sakura","满庭落樱","Falling blossoms"]}[weatherMode];
    const btn = byId("snow-switch");
    btn.dataset.weather=weatherMode;
    byId("theme-switch").setAttribute("aria-label",currentTheme==="dark"?tr("切换到宣纸日景","Switch to daylight on paper"):tr("切换到玄墨夜景","Switch to ink at night"));
    btn.textContent = weather[zh ? 0 : 1];
    btn.title = weather[zh ? 2 : 3] + (zh ? " · 点击切换天象" : " · Switch weather");
    btn.setAttribute("aria-label", btn.title);
    wakeWorld();
  }

  document.documentElement.setAttribute("data-theme", currentTheme);

  function showToast(msg) {
    const el = document.getElementById("toast-notice");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(window.__hlToast);
    window.__hlToast = setTimeout(() => el.classList.remove("show"), 2600);
  }

  async function copyText(text,msg){
    try{
      await navigator.clipboard.writeText(text);
      showToast(msg);
    }catch{
      const focus=document.activeElement;
      const ta=document.createElement("textarea");
      ta.value=text;ta.readOnly=true;
      ta.style.cssText="position:fixed;left:0;top:0;opacity:0;font-size:16px";
      document.body.append(ta);ta.select();
      let copied=false;
      try{copied=document.execCommand("copy");}catch{}
      ta.remove();
      focus?.focus({preventScroll:true});
      if(copied)showToast(msg);
      else window.prompt(tr("请手动复制","Copy this text"),text);
    }
  }

  /* =========================================================================
     1. UNIFIED FULL-VIEWPORT 3D CHINESE SUMI-INK & SAKURA WORLD ENGINE
        (Museum Plates · Ink Mountains · Waterfall 瀑布 · Mirror Lake 湖 ·
         Flocking Cranes 飞鸟 · Wood-Pines 木松 · Sakura 樱花 · Squirrels 松鼠 ·
         Polar Bears 北极熊 · Real Physical Accumulating Snowbank 真实积雪)
     ========================================================================= */

  const SNOW_COLS = 200;
  const snowBank = new Float32Array(SNOW_COLS);
  const snowSpray = [];
  const snowLanterns = [];
  const inkBlooms = [];
  const lakeRipples = [];
  const cardSnowLevels = new Map();

  function resetSnowBank() {
    for (let i = 0; i < SNOW_COLS; i++) {
      const u = i / (SNOW_COLS - 1);
      snowBank[i] =
        24 +
        Math.sin(u * Math.PI * 3.2 + 0.4) * 7 +
        Math.cos(u * Math.PI * 7.5) * 3.5;
    }
    snowLanterns.length = 0;
  }
  resetSnowBank();

  function initSumiInkWorld() {
    const canvas = document.getElementById("world-canvas");
    const fgCanvas = document.getElementById("fg-snow-canvas");
    const hitZone = document.getElementById("snow-hit-zone");
    if (!canvas) return;
    const bgCtx = canvas.getContext("2d", {alpha:false});
    const fgCtx = fgCanvas ? fgCanvas.getContext("2d") : bgCtx;
    let ctx = bgCtx;
    let prefersReduced = motion.matches;
    let lastFrame = 0, frame = 0, lastLedge = 0, cameraDirty = true, storm = 0, blossom = 0;
    const cursor = byId("ink-cursor");
    const bounds = {lake: 0, pine: 0, cherry: 0, left: 0, right: 0};
    const near = {nx: 0, ny: 0};
    const backgrounds = new Map();
    const landscape = document.createElement("canvas");
    const landscapeCtx = landscape.getContext("2d", {alpha:false});
    let landscapeKey = "", nextFrame = 0, resizePending = false;
    const sections = [...document.querySelectorAll("[data-cam-idx]")];
    const hud = byId("camera-hud");
    wakeWorld = () => {
      if (!frame && !document.hidden) frame = requestAnimationFrame(renderWorld);
    };

    let W = window.innerWidth;
    let H = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let time = 0;
    let snowRise = 0, railClearance = 0;

    function resize(initial=false) {
      resizePending = false;
      railClearance = 0;
      const width = Math.max(1,innerWidth), height = Math.max(1,innerHeight);
      const scale = Math.min(window.devicePixelRatio || 1, 1.65, Math.sqrt(2600000 / (width * height)));
      if (!initial && width===W && height===H && scale===dpr) return;
      // The toolbar only changes the height. Reuse the painted mountain
      // sheets and scale the lake reflection by the same amount.
      const ratio = width / W;
      if (ratio!==1 || Math.abs(H-height)>H*.33) backgrounds.clear();
      W=width; H=height; dpr=scale;
      landscapeKey = "";
      landscape.width = Math.ceil(W*dpr);
      landscape.height = Math.ceil(H*dpr);
      landscapeCtx.setTransform(dpr,0,0,dpr,0,0);
      cameraDirty = true;
      if (ratio !== 1) {
        [fgBear,fgCub,fgSquirrel,lakeBoat,...snowLanterns,...birds,...flakes,...sakuraPetals].forEach(obj => {
          obj.x *= ratio;
          if (obj.targetX != null) obj.targetX *= ratio;
        });
      }
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (fgCanvas && fgCtx !== bgCtx) {
        fgCanvas.width = W * dpr;
        fgCanvas.height = H * dpr;
        fgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
    // A change to canvas dimensions clears its pixels. Commit it in the
    // same frame as the redraw, even during a burst of Safari resize events.
    window.addEventListener("resize",()=>{
      resizePending=true;
      nextFrame=0;
      wakeWorld();
    },{passive:true});
    resize(true);

    const museumImgs={}, requested=new Set();
    async function loadPainting(key){
      if(requested.has(key))return;
      requested.add(key);
      const url="assets/views/"+key+".webp";
      function receive(art) {
        museumImgs[key]=art;
        if (plates[key]<.003) return; // A prefetched wash is still offscreen.
        landscapeKey="";
        wakeWorld();
      }
      const bitmap=await fx.decode(url);
      if (bitmap) return receive(bitmap);
      const img=new Image();
      img.decoding="async";
      img.onload=()=>receive(img);
      img.onerror=()=>requested.delete(key);
      img.src=url;
    }
    loadPainting("fankuan");

    /* --- 7 Cinematic Camera Keyframes (视角机位转换 — Sea of Memory style) --- */
    // x/y/z are world units. Composition anchors are fractions of the viewport.
    const CAMERA_SHOTS = [
      { x:110, y:-88, z:0, yaw:.12, pitch:-.045, zoom:.93, leftPine:0, rightSakura:.54, focus:.76, lake:.72, moon:1, cranes:1, falls:0, house:.56, boat:.85, grove:.13, wildlife:0, mist:.8, museum:"fankuan" },
      { x:-320, y:-64, z:465, yaw:-.24, pitch:.13, zoom:1.43, leftPine:1.85, rightSakura:0, focus:.22, lake:.79, moon:.16, cranes:.14, falls:0, house:0, boat:.2, grove:.67, wildlife:0, mist:.45, museum:"sakura" },
      { x:260, y:20, z:800, yaw:.19, pitch:-.11, zoom:1.23, leftPine:0, rightSakura:.36, focus:.8, lake:.69, moon:.34, cranes:.22, falls:1, house:0, boat:.8, grove:.18, wildlife:0, mist:.74, museum:"fankuan" },
      { x:-105, y:100, z:1200, yaw:-.16, pitch:.045, zoom:1.54, leftPine:.34, rightSakura:0, focus:.205, lake:.61, moon:.72, cranes:.32, falls:0, house:1, boat:1, grove:.08, wildlife:0, mist:.62, museum:"mayuan" },
      { x:-370, y:-45, z:1660, yaw:.28, pitch:.08, zoom:1.22, leftPine:.52, rightSakura:1.07, focus:.75, lake:.81, moon:.18, cranes:1, falls:0, house:0, boat:.14, grove:1, wildlife:0, mist:.3, museum:"cranes" },
      { x:220, y:-160, z:1320, yaw:-.13, pitch:-.04, zoom:.83, leftPine:0, rightSakura:0, focus:.21, lake:.76, moon:1, cranes:.45, falls:0, house:.27, boat:.43, grove:.12, wildlife:0, mist:.85, museum:"sakura" },
      { x:35, y:150, z:2100, yaw:.015, pitch:-.19, zoom:1.36, leftPine:0, rightSakura:.68, focus:.78, lake:.57, moon:.38, cranes:.15, falls:0, house:.38, boat:.35, grove:.55, wildlife:1, mist:.56, museum:"mayuan" }
    ];
    CAMERA_SHOTS.forEach((shot, i) => { shot.leftSakura = i===5 ? 1.4 : 0; shot.passage = i===4 ? 1 : 0; });
    const fields = Object.keys(CAMERA_SHOTS[0]).filter(k => k !== "museum");
    const cam = { ...CAMERA_SHOTS[0] }, follow = {...cam}, target = {...cam};
    const plates = { fankuan: 1, mayuan: 0, sakura: 0, cranes: 0 };
    let firstPlate = "fankuan", secondPlate = "fankuan", blend = 0;
    const flame = (seed = 0) => .89 + .12 * Math.sin(time * 4 + seed)
      + (.04 + storm * .22) * Math.sin(time * 17 + 2 * Math.sin(time * 4.9 + seed));
    function aura(x, y, r, rgb, alpha, aspect = 1) {
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(1,aspect);
      const light = ctx.createRadialGradient(0,0,0,0,0,r);
      light.addColorStop(0, 'rgba(' + rgb + ',' + alpha + ')');
      light.addColorStop(.42, 'rgba(' + rgb + ',' + alpha * .42 + ')');
      light.addColorStop(1, 'rgba(' + rgb + ',0)');
      ctx.fillStyle = light;
      ctx.fillRect(-r,-r,2*r,2*r);
      ctx.restore();
    }
    function fire(x,y,strength) {
      aura(x,y,55,"255,102,20",.35*strength);
      aura(x,y,14,"255,179,53",.76*strength);
      aura(x,y,4,"255,248,186",strength);
    }
    function reflection(x,y,power) {
      aura(x,y+24,24,"255,138,39",.29*power,2.5);
      for (let i=0;i<21;i++) {
        const dx = Math.sin(i*7.2+time*3)*(.8+i*.24)*power;
        const w = (6+Math.sin(i*12.1+time*2)*4)*(1+i*.035)*power;
        ctx.fillStyle = 'rgba(255,177,72,' + (1-i/21)*power*.55 + ')';
        ctx.fillRect(x+dx-w,y+i*3.4,w*2,1.2);
      }
    }
    const pointer = { x: W * 0.5, y: H * 0.5, nx: 0, ny: 0, vx: 0, vy: 0, lastX: W * 0.5, lastY: H * 0.5 };

    /* --- 3D Valley Pine Grove --- */
    const worldPines = [];
    for (let i = 0; i < 26; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const worldX = side * (300 + (i * 97) % 660) + Math.sin(i * 2.3) * 110;
      const worldZ = 220 + i * 108;
      const treeH = 90 + (i * 37) % 110;
      worldPines.push({ worldX, worldZ, treeH, kind:i%3, seed: i * 1.7 });
    }

    /* --- Flocking Sumi-Ink Cranes (水墨飞鹤 / 归林飞鸟) --- */
    const birds = [];
    for (let i = 0; i < 8; i++) {
      birds.push({
        x: W * (0.58 + i * 0.048) + (Math.random() - 0.5) * 30,
        y: H * (0.16 + Math.abs(i - 3.5) * 0.024) + (Math.random() - 0.5) * 18,
        vx: -0.62 - Math.random() * 0.25,
        vy: (Math.random() - 0.5) * 0.14,
        wingPhase: i * 0.85,
        wingSpeed: 0.095 + Math.random() * 0.02,
        scale: 0.65 + (i % 3) * 0.18,
        excited: 0
      });
    }

    /* --- Cascading Waterfall Filaments & Plunge Mist (悬崖飞瀑) --- */
    const waterfallDrops = [];
    for (let i = 0; i < 42; i++) {
      waterfallDrops.push({
        u: Math.random(), // 0..1 down the cliff
        xOff: (Math.random() - 0.5) * 26,
        speed: 0.008 + Math.random() * 0.011,
        len: 14 + Math.random() * 24,
        alpha: 0.18 + Math.random() * 0.34
      });
    }
    let waterfallSurge = 0;

    /* --- Floating Tumbling Sakura Petals (飘落樱瓣) --- */
    const sakuraPetals = [];
    for (let i = 0; i < 84; i++) {
      sakuraPetals.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: -0.35 - Math.random() * 0.55,
        vy: 0.45 + Math.random() * 0.65,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.035,
        flip: Math.random() * Math.PI * 2,
        vFlip: 0.03 + Math.random() * 0.04,
        size: 3.6 + Math.random() * 3.4,
        alpha: 0.48 + Math.random() * 0.42
      });
    }

    /* --- Lakeside Pavilion & Wine Drinkers (湖心雪亭 · 温酒对酌) + Ink Skiff (一叶扁舟) --- */
    const pavilion = {
      screenX: W * 0.695,
      screenY: H * 0.71,
      toastTimer: 0, // starts with a gentle toast!
      steams: []
    };
    const lakeBoat = {
      x: W * 0.86,
      dir: -1,
      targetX: null,
      oarPhase: 0,
      bobPhase: 0
    };

    /* --- Foreground Snowbank Wildlife --- */
    let summon = 0, boatVisit = 0, lampPower = 0;
    const fgBear = { x: W * 0.72, dir: -1, phase: 0, targetX: null, pauseTimer: 0, digTimer: 0, headLift: 0, breaths: [] };
    const fgCub = { x: W * 0.8, dir: -1, phase: 1.9, headLift: 0 };
    const fgSquirrel = { x: W * 0.16, dir: 1, targetX: null, hopPhase: 0, nibbleTimer: 80, tailExcited: 0 };

    /* --- Margin Overhanging Pine (Left) & Blossoming Sakura-Pine (Right) --- */
    const canopyState = {
      leftBounce: 0, leftVel: 0, rightBounce: 0, rightVel: 0,
      squirrelPerch: 0, leapT: 1, fromX: 102, fromY: 182, toX: 102, toY: 182, facing: 1
    };

    function shakeMarginBranch(isLeft) {
      if (isLeft) {
        canopyState.leftVel = 4.5;
        if (canopyState.leapT >= 1) {
          canopyState.fromX = canopyState.squirrelPerch === 0 ? 102 : 186;
          canopyState.fromY = canopyState.squirrelPerch === 0 ? 182 : 166;
          canopyState.squirrelPerch = canopyState.squirrelPerch === 0 ? 1 : 0;
          canopyState.toX = canopyState.squirrelPerch === 0 ? 102 : 186;
          canopyState.toY = canopyState.squirrelPerch === 0 ? 182 : 166;
          canopyState.facing = canopyState.toX >= canopyState.fromX ? 1 : -1;
          canopyState.leapT = 0;
        }
        for (let i = 0; i < 24; i++) {
          snowSpray.push({
            x: (30 + Math.random() * 190) * bounds.left, y: bounds.pine + Math.random() * 22,
            vx: (Math.random() - 0.5) * 1.4, vy: 0.5 + Math.random() * 1.4,
            r: 1.2 + Math.random() * 2.0, alpha: 0.88, deposits: true
          });
        }
      } else {
        canopyState.rightVel = 4.6;
        // Shake loose a shower of sakura petals + snow!
        for (let i = 0; i < 18; i++) {
          snowSpray.push({
            x: bounds.edge + bounds.sign*(20 + Math.random()*220)*bounds.right, y: bounds.cherry + Math.random()*22,
            vx: -0.6 - Math.random() * 1.4, vy: 0.4 + Math.random() * 1.1,
            r: 3.5 + Math.random() * 2.6, alpha: 0.9, isPetal: true, rot: Math.random() * Math.PI, deposits: false
          });
        }
      }
    }

    function getSnowHeightAtX(px) {
      const clamped = Math.max(0, Math.min(W - 1, px));
      const fIdx = (clamped / Math.max(1, W - 1)) * (SNOW_COLS - 1);
      const i0 = Math.floor(fIdx);
      const i1 = Math.min(SNOW_COLS - 1, i0 + 1);
      const frac = fIdx - i0;
      return snowRise + snowBank[i0] * (1 - frac) + snowBank[i1] * frac;
    }

    function addSnowAtX(px, delta, radiusCols) {
      const center = Math.round((Math.max(0, Math.min(W, px)) / Math.max(1, W)) * (SNOW_COLS - 1));
      const rad = radiusCols || 3;
      for (let d = -rad; d <= rad; d++) {
        const idx = center + d;
        if (idx >= 0 && idx < SNOW_COLS) {
          const wgt = Math.cos((d / (rad + 1)) * (Math.PI * 0.5));
          snowBank[idx] = Math.min(102, Math.max(8, snowBank[idx] + delta * wgt));
        }
      }
    }

    /* --- Snowbank Mouse Plowing & Click Lanterns --- */
    function pourSnow(x, y, vx) {
      if (Math.abs(vx) < 1) return;
      addSnowAtX(x, -3.4, 3);
      addSnowAtX(x + Math.sign(vx) * 26, 1.7, 4);
      for (let i=0; i<Math.min(12, Math.abs(vx)*.7); i++) {
        const depth = Math.random();
        snowSpray.push({x, y, vx:clamp(vx,-35,35)*(.08+depth*.18), vy:-2-depth*4,
          r: .6+depth*3.3, alpha:1-depth*.44, deposits:true, depth});
      }
      wakeWorld();
    }
    function plantLamp(x) {
      addSnowAtX(x, 10, 5);
      snowLanterns.push({x, born:time, hasCone:true});
      if (snowLanterns.length > 7) snowLanterns.shift();
      fgBear.targetX = clamp(x + (fgBear.x >= x ? 44 : -44), 48, W-48);
      fgSquirrel.targetX = clamp(x - (fgBear.x >= x ? 35 : -35), 30, W-30);
      fgSquirrel.tailExcited = 1;
      summon = 1;
      if (prefersReduced) {
        fgBear.x = fgBear.targetX; fgCub.x = clamp(x+85,30,W-35);
        fgSquirrel.x = fgSquirrel.targetX;
      }
      pourSnow(x,H-getSnowHeightAtX(x),12);
      pourSnow(x,H-getSnowHeightAtX(x),-12);
    }
    // Pointer capture unifies mouse, touchstart / touchmove and pen, only on the snow strip.
    let drag = null;
    hitZone.addEventListener("pointerdown", e => {
      if (!e.isPrimary || e.button !== 0) return;
      hitZone.setPointerCapture(e.pointerId);
      drag = {id:e.pointerId, start:e.clientX, x:e.clientX, moved:false};
    });
    hitZone.addEventListener("pointermove", e => {
      if (drag?.id !== e.pointerId) return;
      const x = e.clientX;
      if (Math.abs(x-drag.start)>5) drag.moved = true;
      if (drag.moved) pourSnow(x,H-getSnowHeightAtX(x),x-drag.x);
      drag.x = x;
    });
    hitZone.addEventListener("pointerup", e => {
      if (drag?.id === e.pointerId && !drag.moved) plantLamp(e.clientX);
      drag = null;
    });
    hitZone.addEventListener("lostpointercapture", () => drag = null);

    function pick(e) {
      if (e.target === hitZone) return "snow";
      if (e.target.closest("button,a,.snow-ledge,.masthead,.snow-whisper,.modal-backdrop,dialog,.camera-hud,.colophon")) return "ui";
      const {clientX:x,clientY:y} = e;
      if (bounds.left && x < 255*bounds.left && Math.abs(y-bounds.pine)<48*bounds.left) return "pine";
      if (bounds.right && Math.abs(bounds.edge-x) < 275*bounds.right && Math.abs(y-bounds.cherry)<58*bounds.right) return "cherry";
      if (pavilion.visible && Math.abs(x-pavilion.screenX)<52*pavilion.scale &&
          Math.abs(y-pavilion.screenY+35*pavilion.scale)<45*pavilion.scale) return "pavilion";
      return y >= bounds.lake ? "lake" : "";
    }
    function setHot(key) {
      if (key === hotspot) return;
      hotspot = key;
      cursor.classList.toggle("hot",!!tips[key]);
      updateHint();
    }
    let lastShake = 0;
    window.addEventListener("pointermove", e => {
      if (e.pointerType === "touch" || prefersReduced) return;
      const key = pick(e);
      setHot(key);
      cursor.classList.toggle("show",key !== "ui");
      pointer.vx = clamp(e.clientX-pointer.x,-22,22);
      pointer.vy = clamp(e.clientY-pointer.y,-22,22);
      pointer.x = e.clientX; pointer.y = e.clientY;
      pointer.nx = (pointer.x/W-.5)*2;
      pointer.ny = (pointer.y/H-.5)*2;
      if (key === "ui") return;
      if ((key === "pine" || key === "cherry") && time-lastShake > .85 && Math.abs(pointer.vx)+Math.abs(pointer.vy)>5) {
        shakeMarginBranch(key==="pine"); lastShake=time;
      }
      for (const b of birds) {
        if (Math.hypot((cam.passage>.5?b.px:b.x)-pointer.x,(cam.passage>.5?b.py:b.y)-pointer.y) < 95) {
          b.excited = 1;
          b.vy = clamp(b.vy+(b.y<pointer.y?-.12:.12),-2,2);
        }
      }
      if (key === "lake" && Math.random()<.1) lakeRipples.push({x:pointer.x,y:pointer.y,r:4,alpha:.3});
    }, {passive:true});
    document.addEventListener("pointerleave", () => {
      cursor.classList.remove("show"); setHot(""); pointer.nx = pointer.ny = 0;
    });
    window.addEventListener("click", e => {
      const key = pick(e);
      if (key === "ui" || key === "snow") return;
      const x=e.clientX, y=e.clientY;
      inkBlooms.push({x,y,r:8,alpha:.45});
      if (key === "pine" || key === "cherry") {
        shakeMarginBranch(key === "pine");
        if (prefersReduced) canopyState.leapT=1;
      } else if (key === "lake" || key === "pavilion") {
        const toast = key === "pavilion";
        if (toast) pavilion.toastTimer = prefersReduced ? 75 : 150;
        else {
          waterfallSurge = 1; boatVisit=1;
          lakeBoat.targetX = clamp(x, W*.08, W*.92);
          if (prefersReduced) lakeBoat.x = lakeBoat.targetX;
        }
        for (let i=0;i<4;i++) lakeRipples.push({x:toast?pavilion.screenX:x,y:toast?pavilion.screenY+8:y,r:4+i*13,alpha:.8-i*.12});
      } else {
        birds.forEach(b => { b.excited=1; b.vy=-.5-Math.random()*.6; });
      }
      wakeWorld();
    });
    /* --- Card Ledge Snow Brush-Off --- */
    function setupCardSnowLedges() {
      document.querySelectorAll("[data-snow-card]").forEach((card) => {
        if (!cardSnowLevels.has(card)) cardSnowLevels.set(card, 3.2);
        card.addEventListener("mouseenter", () => {
          const lvl = cardSnowLevels.get(card) || 3;
          if (lvl <= 2.2) return;
          cardSnowLevels.set(card, 1.4);
          card.style.setProperty("--ledge-snow", "1.4px");
          const rect = card.getBoundingClientRect();
          if (rect.top > -40 && rect.top < H - 40) {
            for (let i = 0; i < 20; i++) {
              snowSpray.push({
                x: rect.left + 16 + Math.random() * Math.max(40, rect.width - 32),
                y: Math.max(10, rect.top),
                vx: (Math.random() - 0.5) * 1.3, vy: 0.4 + Math.random() * 1.4,
                r: 1.2 + Math.random() * 2.0, alpha: 0.85, deposits: true
              });
            }
          }
        });
      });
    }
    setupCardSnowLedges();

    /* --- Falling Snowflakes Pool --- */
    const flakes = [];
    const counts = W < 760 ? [64, 32, 6] : [118, 60, 12];
    function createFlake(layer, randomY) {
      const isFar = layer === 0, isMid = layer === 1;
      return {
        layer,
        x: Math.random() * W,
        y: randomY ? Math.random() * H : -18 - Math.random() * 45,
        r: isFar ? 0.8 + Math.random() * 1.2 : isMid ? 2.1 + Math.random() * 2.5 : 5.2 + Math.random() * 4.4,
        vy: isFar ? 0.34 + Math.random() * 0.42 : isMid ? 0.7 + Math.random() * 0.72 : 1.1 + Math.random() * 0.82,
        vx: (Math.random() - 0.5) * 0.45,
        swayAmp: isFar ? 0.3 : isMid ? 0.75 : 1.05,
        swayFreq: 0.7 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
        alpha: isFar ? 0.2 + Math.random() * 0.24 : isMid ? 0.4 + Math.random() * 0.42 : 0.08 + Math.random() * 0.11,
        dendritic: isMid && Math.random() < 0.48,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.018,
        pushX: 0, pushY: 0
      };
    }
    counts.forEach((cnt, l) => {
      for (let i = 0; i < cnt; i++) flakes.push(createFlake(l, true));
    });

    /* --- Artistic Primitives --- */

    function drawSakuraPetal(x, y, size, rot, flip, alpha, isLight) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(1, Math.max(0.28, Math.abs(Math.cos(flip))));
      ctx.beginPath();
      // Classic notched cherry blossom petal silhouette
      ctx.moveTo(0, -size);
      ctx.bezierCurveTo(size * 0.9, -size * 0.8, size * 0.85, size * 0.45, 0, size);
      ctx.bezierCurveTo(-size * 0.85, size * 0.45, -size * 0.9, -size * 0.8, 0, -size);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, -size, 0, size);
      if (isLight) {
        grad.addColorStop(0, `rgba(218, 128, 146, ${alpha})`);
        grad.addColorStop(1, `rgba(246, 206, 214, ${alpha * 0.92})`);
      } else {
        grad.addColorStop(0, `rgba(244, 198, 208, ${alpha})`);
        grad.addColorStop(1, `rgba(222, 146, 164, ${alpha * 0.82})`);
      }
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();
    }

    function drawSakuraFlowerCluster(cx, cy, scale, isLight) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      const offsets = [
        { dx: 0, dy: 0, s: 1.0 },
        { dx: -11, dy: -6, s: 0.78 },
        { dx: 10, dy: -5, s: 0.84 },
        { dx: -5, dy: 8, s: 0.7 }
      ];
      offsets.forEach((o) => {
        ctx.save();
        ctx.translate(o.dx, o.dy);
        for (let p = 0; p < 5; p++) {
          ctx.save();
          ctx.rotate((Math.PI * 2 * p) / 5 + o.dx * 0.1);
          ctx.beginPath();
          ctx.ellipse(0, -5.2 * o.s, 2.8 * o.s, 4.6 * o.s, 0, 0, Math.PI * 2);
          ctx.fillStyle = isLight ? "rgba(232, 162, 178, 0.88)" : "rgba(246, 214, 222, 0.84)";
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = isLight ? "#b83b2d" : "#d96c62";
        ctx.beginPath();
        ctx.arc(0, 0, 1.8 * o.s, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      ctx.restore();
    }

    function drawInkCrane(b, isLight) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.scale(b.scale * (b.vx < 0 ? 1 : -1), b.scale);

      const flap = Math.sin(b.wingPhase);
      const inkBody = isLight ? "#283336" : "#091a25";
      const wingTip = isLight ? "rgba(20, 20, 20, 0.9)" : "#16252c";

      ctx.strokeStyle = inkBody;
      ctx.lineWidth = 1.6;
      ctx.lineCap = "round";

      // Slender extended crane neck & trailing legs
      ctx.beginPath();
      ctx.moveTo(-14, 1);
      ctx.quadraticCurveTo(-4, -1, 13, 2);
      ctx.stroke();

      // Tiny red crown dot (丹顶鹤)
      ctx.fillStyle = "rgba(184, 59, 45, 0.85)";
      ctx.beginPath();
      ctx.arc(-12.5, 0.2, 1.3, 0, Math.PI * 2);
      ctx.fill();

      // Near & far articulated ink wings
      const wy = -13 * flap;
      ctx.beginPath();
      ctx.moveTo(-2, 0);
      ctx.quadraticCurveTo(2, wy - 4, 10, wy);
      ctx.lineTo(6,wy+3);
      ctx.quadraticCurveTo(2,wy*.65, -2,2);
      ctx.fillStyle = inkBody;
      ctx.fill();
      ctx.strokeStyle = inkBody;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-1, 0);
      ctx.quadraticCurveTo(-5, wy * 0.85 - 5, -11, wy * 0.75);
      ctx.strokeStyle = wingTip;
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.restore();
    }

    // In the fifth view the birds pass beneath the branches, close enough
    // to see the black flight feathers unfold behind each white wing.
    let crossing = 0;
    function drawPassage(dt,isLight) {
      const span=W+144;
      const motion=cam.passage;
      const speed=birds.reduce((s,b)=>s+b.excited,0)/birds.length;
      if(!prefersReduced) crossing=(crossing+dt*(W*.037+24)*(1+speed*1.35)/span)%1;
      ctx.save();
      for(let i=0;i<birds.length;i++) {
        const b=birds[i], rank=i%4;
        const u=(1.25+i/8-crossing)%1;
        const z=[1.12,.93,.76,.61,.71,.93,1.26,.81][i];
        const size=clamp(Math.min(span/512,H/490),.65,1.72)*z*(.6+.4*motion);
        const beat=Math.sin(b.wingPhase), sweep=Math.cos(b.wingPhase);
        const excitement=prefersReduced?0:b.excited;
        b.rise=mix(b.rise||0,excitement,1-Math.exp(-dt*7));
        b.px=span*u-72+(1-motion)*Math.min(W*.3,180);
        b.py=H*(.42+.046*(i<4?rank:3-rank)+.026*Math.sin(time*.73+i*1.2)-.105*b.rise)+size*2.4*beat;
        if (b.px < -75 || b.px>W+75) continue;
        ctx.save();
        ctx.translate(b.px,b.py);ctx.scale(size,size);ctx.rotate(.09+.19*b.rise-.042*sweep);
        ctx.globalAlpha=motion*clamp(.5+z*.45);
        ctx.lineCap="round";ctx.lineJoin="round";
        const coal=isLight?"#16232a":"#0a1722";
        function wing(back) {
          const span=beat*(back?18:29);
          const lift=span+8+sweep*3;
          const end=(back?-8:9)+sweep*4;
          const bend=back?-4:3, flex=clamp(beat*1.5,-1,1);
          const tip=-span-2;
          ctx.beginPath();
          ctx.moveTo(-6,0);
          ctx.quadraticCurveTo(-4+bend,-lift*.62-3,end-4,tip);
          ctx.quadraticCurveTo(end+4,tip+flex,end+8,tip+flex*7);
          ctx.quadraticCurveTo(end+6,tip*.64+1,7,2);
          ctx.quadraticCurveTo(0,5,-6,0);
          ctx.fillStyle=back?"#adbec6":"#f4f2e9"; ctx.fill();
          ctx.strokeStyle="#19293777";ctx.lineWidth=.55;ctx.stroke();
          ctx.fillStyle=coal;
          ctx.beginPath();ctx.moveTo(end-4,tip);
          for(let j=0;j<4;j++){
            const x=end-3+2.7*j,y=tip+flex*j*1.52;
            ctx.lineTo(x+5,y-(4-j*.65)*flex);
            ctx.quadraticCurveTo(x+4,y,x+2,y+flex*1.88);
          }
          ctx.lineTo(end+7,tip+flex*9);
          ctx.quadraticCurveTo(end+3,tip+flex*3,end-4,tip);
          ctx.fill();
        }
        wing(true);
        ctx.beginPath();ctx.moveTo(5,.4);ctx.lineTo(31,1);ctx.moveTo(7,1);ctx.lineTo(29,3.7);
        ctx.moveTo(-32,.55);ctx.lineTo(-22,.95);
        ctx.strokeStyle=coal;ctx.lineWidth=1.13;ctx.stroke();
        ctx.beginPath();ctx.moveTo(-24,1);ctx.bezierCurveTo(-18,-1,-14,2,-3,.4);
        ctx.lineWidth=3;ctx.stroke();
        ctx.beginPath();ctx.moveTo(-14,1.45);ctx.bezierCurveTo(-5,-3,4,-3,15,.4);
        ctx.bezierCurveTo(5,3.8,-3,5.4,-14,1.45);ctx.fillStyle="#f4f1e5";ctx.fill();
        ctx.beginPath();ctx.arc(-22.4,-.23,1.63,Math.PI,Math.PI*2);ctx.fillStyle="#ba3021";ctx.fill();
        ctx.beginPath();ctx.moveTo(-22.5,1.8);ctx.quadraticCurveTo(-18,.3,-14,1.4);
        ctx.strokeStyle="#eeeadd";ctx.lineWidth=.9;ctx.stroke();
        wing(false);
        ctx.restore();
      }
      ctx.restore();
    }


    function drawDendriticCrystal(x, y, r, rot, strokeStr) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.strokeStyle = strokeStr;
      ctx.lineWidth = Math.max(0.65, r * 0.17);
      ctx.lineCap = "round";
      ctx.beginPath();
      const L = r * 1.62;
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI / 3) * k;
        const ca = Math.cos(a), sa = Math.sin(a);
        ctx.moveTo(0, 0);
        ctx.lineTo(ca * L, sa * L);
        if (r >= 2.2) {
          for (let b = 0; b < 2; b++) {
            const dist = L * (b === 0 ? 0.5 : 0.78);
            const sub = L * (b === 0 ? 0.35 : 0.22);
            const bx = ca * dist, by = sa * dist;
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + Math.cos(a + Math.PI / 3) * sub, by + Math.sin(a + Math.PI / 3) * sub);
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + Math.cos(a - Math.PI / 3) * sub, by + Math.sin(a - Math.PI / 3) * sub);
          }
        }
      }
      ctx.stroke();
      ctx.restore();
    }

    function project3D(pine, effCam) {
      const relZ = pine.worldZ - effCam.z;
      const wrappedZ = ((relZ % 2900) + 2900) % 2900 + 110;
      const fov = 720 * effCam.zoom;
      const scale = fov / wrappedZ;
      const relX = pine.worldX - effCam.x - wrappedZ * Math.tan(effCam.yaw) * 0.55;
      const relY = 175 - effCam.y + wrappedZ * Math.tan(effCam.pitch) * 0.45;
      pine.sx = W*.5 + relX*scale;
      pine.sy = H*.54 + relY*scale;
      pine.scale = scale;
      pine.depth = wrappedZ;
    }

    // Rebuild the four dry-brush ridgelines only on layout or palette changes.
    function ridge(layer,isLight) {
      if (backgrounds.has(layer)) return backgrounds.get(layer);
      const sheet = document.createElement("canvas");
      const width = Math.ceil(W*1.6), height = Math.ceil(H*.63);
      sheet.width = width; sheet.height = height;
      const brush = sheet.getContext("2d");
      let seed = 3012 + layer*461;
      const random = () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296);
      const line = new Float32Array(width+1);
      function fold(a,b,amplitude) {
        const mid = (a+b)>>1;
        if (a===mid) return;
        line[mid]=(line[a]+line[b])*.5+(random()-.5)*amplitude;
        fold(a,mid,amplitude*.63); fold(mid,b,amplitude*.63);
      }
      fold(0,width,height*.42);
      for(let i=0;i<=width;i++) {
        const t=i/width;
        const peak = Math.abs(Math.sin(12*t+layer*2.46))**.63;
        line[i]=clamp(height*(.25+.25*peak+.08*Math.sin(23*t+layer)) + line[i],height*.035,height*.69);
      }
      const wash=brush.createLinearGradient(0,height*.15,0,height);
      const dark=["#49647a","#29485a","#102d40","#071622"][layer];
      const light=["#788b8e","#5e7478","#344951","#182f35"][layer];
      wash.addColorStop(0,isLight?light:dark);
      wash.addColorStop(.48,isLight?light:dark);
      wash.addColorStop(1,isLight?"#eeeada00":"#85aabc00");
      brush.fillStyle=wash;
      brush.beginPath(); brush.moveTo(0,height);
      for(let x=0;x<=width;x++) brush.lineTo(x,line[x]);
      brush.lineTo(width,height); brush.closePath(); brush.fill();
      brush.globalCompositeOperation="source-atop";
      for(let i=0;i<width*3;i++){
        const x=Math.floor(random()*width), y=line[x]+random()**2*height*.38;
        const len=(.01+random()**3*.29)*height;
        brush.strokeStyle=random()<.46?"#e6f6ff":"#010c17";
        brush.globalAlpha=random()*(.04+.11*(y-line[x]<9));
        brush.lineWidth=random()**3*9+.3;
        brush.beginPath(); brush.moveTo(x,y);
        brush.quadraticCurveTo(x-len*.26,y+len*.28,x-len*.35,y+len);
        brush.stroke();
      }
      brush.globalCompositeOperation="source-over";
      for(let x=1;x<width;x+=2) {
        brush.fillStyle=isLight?light:dark;
        const h=(.16+random()**3)*(2+layer*4);
        brush.globalAlpha=.35+random()*.6;
        brush.beginPath(); brush.moveTo(x-2,line[x]+2); brush.lineTo(x,line[x]-h); brush.lineTo(x+2,line[x]+2); brush.fill();
      }
      backgrounds.set(layer,sheet);
      return sheet;
    }
    function drawMuseumWashBackdrop(c,isLight) {
      ctx.save();
      ctx.globalCompositeOperation = isLight ? "multiply" : "soft-light";
      for(const [key,weight] of Object.entries(plates)) {
        const img=museumImgs[key];
        if (!img || weight < .003) continue;
        const scale=Math.max(W/img.width,H/img.height)*(1.06+c.zoom*.08);
        const w=img.width*scale, h=img.height*scale;
        ctx.globalAlpha=weight*(isLight?.21:.48);
        ctx.drawImage(img,(W-w)*(.5+c.yaw*.6),(H-h)*(.42+c.pitch*.6),w,h);
      }
      ctx.restore();
    }
    function drawSumiMountainLayer(layer,depth,c,isLight) {
      const sheet=ridge(layer,isLight);
      const zoom=1+(c.zoom-1)*.36;
      const x=(W-sheet.width*zoom)*.5-clamp((c.x*380/depth+c.yaw*W*.23),-W*.2,W*.2);
      const y=H*(c.lake-.63+layer*.085+c.pitch*.29)-c.y*210/depth;
      ctx.save();
      ctx.globalAlpha=(.66+.09*layer)*(1-c.mist*.22)*(isLight?.77:1);
      ctx.drawImage(sheet,x,y,sheet.width*zoom,Math.ceil(H*.63)*zoom);
      ctx.restore();
      const fogY=y+H*.37;
      aura(W*(.5+.18*Math.sin(time*.1+layer)),fogY,W*.84,isLight?"245,241,229":"157,199,219",c.mist*.26,H*.1/W);
    }
    function sky(c,isLight,x,y) {
      const grad=ctx.createLinearGradient(0,0,0,H);
      const colors=isLight?["#c9ccc1","#ede6d6","#f7f0df","#c5cdca"]:["#030d1b","#193449","#7597a8","#0b1b28"];
      [0,.25,.53,.94].forEach((v,i)=>grad.addColorStop(v,colors[i]));
      ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
      aura(x,y,H*.5,isLight?"255,243,208":"154,206,238",.5*c.moon);
      drawMuseumWashBackdrop(c,isLight);
      const r=clamp(Math.min(W,H)*.062,22,80)*(.7+.3*c.zoom);
      ctx.save();ctx.globalAlpha=c.moon;
      aura(x,y,r*3.7,isLight?"218,119,86":"182,218,244",.47);
      aura(x,y,r*1.52,isLight?"255,202,144":"231,244,255",.62);
      const disc=ctx.createLinearGradient(x-r,y-r,x+r,y+r);
      disc.addColorStop(0,isLight?"#a33220":"#fffef0");
      disc.addColorStop(1,isLight?"#e68c60":"#accbda");
      ctx.fillStyle=disc;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
      ctx.clip();
      for(let i=0;i<52;i++) {
        ctx.fillStyle=i%3?"#6679850c":"#ffecc924";
        ctx.beginPath();ctx.arc(x+r*Math.sin(i*8),y+r*Math.cos(i*24),r*(.04+.16*Math.abs(Math.sin(i))),0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
      for(let i=0;i<5;i++) aura(x+r*2*Math.sin(time*.14+i*2),y+r*(.57+i*.23),r*4.5,isLight?"248,236,214":"132,176,201",.21,.044);
    }

    /* --- Fan Kuan-Inspired Cascading Silk Waterfall (悬崖飞瀑) --- */
    // A pair of brushed rock faces forms a notch around the stream.
    // Bake the ink, tree line and snow together, then move it with the camera.
    function gorge(isLight) {
      if (backgrounds.has("gorge")) return backgrounds.get("gorge");
      const sheet = document.createElement("canvas");
      sheet.width=720; sheet.height=760;
      const pen=sheet.getContext("2d");
      let seed=1049;
      const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
      pen.translate(360,160);
      for (const side of [-1,1]) {
        pen.save(); pen.scale(side,1);
        const ledges = side<0 ?
          [[0,14],[15,-8],[23,-44],[61,-79],[84,-63],[91,-29],[111,-19],[135,67],[151,88],[176,55],[185,74],[202,181],[225,220],[252,363],[290,452],[355,590]] :
          [[0,11],[18,-17],[31,-51],[46,-96],[82,-122],[96,-113],[124,-38],[147,-10],[160,64],[181,98],[193,78],[211,118],[232,226],[245,254],[272,248],[306,444],[356,588]];
        const rim=[];
        for(let i=1;i<ledges.length;i++) {
          const [x0,y0]=ledges[i-1], [x1,y1]=ledges[i];
          for(let x=x0;x<x1;x++)
            rim.push(mix(y0,y1,(x-x0)/(x1-x0))+Math.sin(x*.27)*4+Math.sin(x*.53)*2+(rand()-.5)*7);
        }
        const ink=pen.createLinearGradient(0,-120,0,605);
        ink.addColorStop(0,isLight?"#486065bd":"#0e2239bb");
        ink.addColorStop(.45,isLight?"#294149e0":"#0b1b2cef");
        ink.addColorStop(.88,isLight?"#233e4699":"#0b1d2c9a");
        ink.addColorStop(1,isLight?"#77888530":"#324c6200");
        pen.fillStyle=ink;
        pen.beginPath();pen.moveTo(0,600);
        rim.forEach((y,x)=>pen.lineTo(x,y));
        pen.lineTo(rim.length,600);pen.closePath();pen.fill();
        pen.save();pen.clip();
        for(let i=0;i<1100;i++){
          const x=rand()*(rim.length-1)|0, y=rim[x]+rand()**1.8*550;
          const h=rand()**2*182+4, angle=(x<80?.12:.22)*h;
          const frost=rand()<(side<0?.43:.6);
          pen.globalAlpha=rand()*(y-rim[x]<26?.29:.1);
          pen.strokeStyle=frost?"#e1f1f3":"#030913";
          pen.lineWidth=.6+rand()**3*8;
          pen.beginPath();pen.moveTo(x,y);
          pen.quadraticCurveTo(x+angle*.7,y+h*.33,x+angle,y+h);pen.stroke();
        }
        pen.restore();
        for(let x=21;x<rim.length-32;x+=2) {
          const y=rim[x]+2, h=(.2+rand()**2)*(x<120?16:29);
          pen.fillStyle=isLight?"#2f474e":"#0b1828";
          pen.globalAlpha=.28+rand()*.63;
          pen.beginPath();pen.moveTo(x-h*.17,y+5);
          pen.lineTo(x+1,y-h);pen.lineTo(x+h*.16,y+5);pen.fill();
        }
        pen.restore();
      }
      backgrounds.set("gorge",sheet);
      return sheet;
    }


    function drawInkWaterfall(effCam, lakeY, isLight) {
      const wfX = W * effCam.focus - near.nx*14;
      const wfTopY = H * (effCam.lake-.31+effCam.pitch*.38);
      const wfBottomY = Math.max(wfTopY + 90, lakeY + 4);
      const wfH = wfBottomY - wfTopY;
      if (wfX < -80 || wfX > W + 80) return;

      ctx.save();
      aura(wfX,wfTopY+wfH*.48, wfH*.57, "13,29,36", .5, 1.2);
      const half = clamp(wfH*.61,96,248);
      ctx.drawImage(gorge(isLight),wfX-half,wfTopY-wfH*4/15,half*2,wfH*19/15);
      const spread=clamp(wfH/310,.55,1.4);
      const cloud=isLight?"249,247,240":"181,204,219";
      aura(wfX,wfTopY+wfH*.08,half*.7,cloud,.28,.18);
      aura(wfX+half*.27,wfTopY+wfH*.59,half,cloud,.14,.11);
      // Main luminous silver-silk cascade veil
      const silkGrad = ctx.createLinearGradient(wfX, wfTopY, wfX, wfBottomY);
      if (isLight) {
        silkGrad.addColorStop(0, "rgba(255, 255, 255, 0.72)");
        silkGrad.addColorStop(0.75, "rgba(246, 244, 238, 0.52)");
        silkGrad.addColorStop(1, "rgba(255, 255, 255, 0.12)");
      } else {
        silkGrad.addColorStop(0, "rgba(220, 230, 240, 0.24)");
        silkGrad.addColorStop(0.7, "rgba(195, 212, 226, 0.18)");
        silkGrad.addColorStop(1, "rgba(230, 240, 248, 0.04)");
      }
      ctx.fillStyle = silkGrad;
      ctx.beginPath();
      for (const side of [-1,1]) {
        for (let i=0;i<=32;i++) {
          const u=side<0?i/32:1-i/32;
          const width=spread*(5+u*10+Math.sin(u*25+side)*1.5+Math.sin(i*7)*1.2);
          ctx.lineTo(wfX+side*width+Math.sin(u*9)*1.6*spread,wfTopY+u*wfH);
        }
      }
      ctx.closePath();
      ctx.fill();

      // Animated falling water filaments
      const speedMul = 1 + waterfallSurge * 1.4;
      waterfallDrops.forEach((d) => {
        d.u = (d.u + d.speed * speedMul) % 1;
        const dy = wfTopY + d.u * wfH;
        const dx = wfX + (d.xOff * (.42 + d.u * .76)+Math.sin(d.u*9)*1.6)*spread;
        ctx.strokeStyle = isLight
          ? `rgba(255, 255, 255, ${d.alpha * 1.3})`
          : `rgba(232, 240, 248, ${d.alpha})`;
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(dx, dy);
        ctx.lineTo(dx+(d.xOff*.084+Math.sin(d.u*10))*spread,Math.min(wfBottomY,dy+d.len*spread));
        ctx.stroke();
      });

      // Rising misty plunge-pool spray where waterfall meets the mirror lake
      for (let m = 0; m < 4; m++) {
        const mx = wfX + Math.sin(time * 1.3 + m * 1.8) * 18;
        const my = wfBottomY - 6 + Math.cos(time + m) * 5;
        const mr = (22 + m * 8) * (1 + waterfallSurge * 0.4);
        const mg = ctx.createRadialGradient(mx, my, 2, mx, my, mr);
        const mRgb = isLight ? "255, 254, 250" : "220, 232, 242";
        mg.addColorStop(0, `rgba(${mRgb}, ${isLight ? 0.42 : 0.16})`);
        mg.addColorStop(1, `rgba(${mRgb}, 0)`);
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    /* --- Reflective Mirror Lake (寒江镜湖) with Moon/Waterfall Shimmer & Interactive Ripples --- */
    function drawMirrorLake(lakeY, moonX, effCam, isLight) {
      ctx.save();
      const lakeH = Math.max(60, H - lakeY);
      const waterGrad = ctx.createLinearGradient(0, lakeY, 0, H);
      if (isLight) {
        waterGrad.addColorStop(0, "rgba(182, 196, 204, 0.28)");
        waterGrad.addColorStop(0.55, "rgba(155, 174, 184, 0.36)");
        waterGrad.addColorStop(1, "rgba(220, 224, 224, 0.18)");
      } else {
        waterGrad.addColorStop(0, "rgba(22, 30, 38, 0.46)");
        waterGrad.addColorStop(0.5, "rgba(16, 24, 33, 0.62)");
        waterGrad.addColorStop(1, "rgba(12, 14, 18, 0.3)");
      }
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, lakeY, W, lakeH);

      ctx.save();
      ctx.translate(0,2*lakeY);
      ctx.scale(1,-1);
      ctx.globalAlpha=.26;
      const mirror = ridge(3,isLight);
      const mag = 1+(effCam.zoom-1)*.36;
      ctx.drawImage(mirror,(W-mirror.width*mag)*.5-clamp(effCam.x*380/980+effCam.yaw*W*.23,-W*.2,W*.2),
        H*(effCam.lake-.375+effCam.pitch*.29)-effCam.y*210/980,mirror.width*mag,Math.ceil(H*.63)*mag);
      ctx.restore();
      for(let i=0;i<95;i++) {
        const u = i/95;
        ctx.fillStyle = i%3 ? "rgba(190,220,235,.11)" : "rgba(8,25,38,.18)";
        ctx.fillRect((Math.sin(i*123)+1)*.5*W+12*Math.sin(time*.6+i),lakeY+u*u*lakeH,14+u*45,1.1);
      }
      // Fine horizon shoreline shimmer
      ctx.strokeStyle = isLight ? "rgba(90, 112, 124, 0.3)" : "rgba(195, 212, 226, 0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, lakeY);
      ctx.lineTo(W, lakeY);
      ctx.stroke();

      // Horizontal undulating moonlight & waterfall reflections across the lake
      for (let r = 0; r < 11; r++) {
        const ry = lakeY + 8 + r * 9.5;
        if (ry > H - 20) break;
        const rw = (36 - r * 2.2) + Math.sin(time * 2.2 + r * 1.3) * 8;
        const rx = moonX + Math.sin(time * 1.4 + r * 0.9) * 6;
        ctx.strokeStyle = isLight
          ? `rgba(184, 59, 45, ${0.18 - r * 0.013})`
          : `rgba(236, 226, 206, ${0.24 - r * 0.018})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(rx - rw, ry);
        ctx.lineTo(rx + rw, ry);
        ctx.stroke();
      }

      // Interactive expanding concentric water ripples (湖面水纹)
      for (let k = lakeRipples.length - 1; k >= 0; k--) {
        const rp = lakeRipples[k];
        rp.r += 0.95;
        rp.alpha *= 0.972;
        if (rp.alpha < 0.015) {
          lakeRipples.splice(k, 1);
          continue;
        }
        ctx.strokeStyle = isLight
          ? `rgba(73, 96, 110, ${rp.alpha})`
          : `rgba(210, 224, 236, ${rp.alpha})`;
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.r * 1.8, rp.r * 0.36, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }


    /* --- Lakeside Snow Pavilion with Two Scholars Drinking Warm Wine (张岱《湖心亭看雪》意象) --- */
    function drawLakePavilion(effCam, lakeY, isLight) {
      const px = W * effCam.focus - near.nx*18;
      pavilion.scale = Math.min(W/225, (.7+effCam.house*.94)*effCam.zoom);
      const py = lakeY + 12;
      pavilion.screenX = px;
      pavilion.screenY = py;
      if (px < -120 || px > W + 120) return;

      if (pavilion.toastTimer > 0) pavilion.toastTimer--;
      // Periodic natural sipping/toasting cycle + immediate toast on click
      const toastWave =
        pavilion.toastTimer > 0
          ? Math.min(1, Math.sin((pavilion.toastTimer / 150) * Math.PI) * 1.4)
          : Math.max(0, Math.sin(time * 0.85) - 0.35) / 0.65;

      const flicker = flame() + (pavilion.toastTimer > 0 ? .85*toastWave : 0);

      ctx.save();
      ctx.translate(px, py);
      ctx.scale(pavilion.scale,pavilion.scale);
      reflection(0,6,flicker);
      fire(0,-18,flicker);

      // 1. Soft Inverted Water Reflection of Pavilion & Warm Wine Hearth below
      ctx.save();
      const reflGlow = ctx.createRadialGradient(0, 22, 2, 0, 24, 42);
      reflGlow.addColorStop(0, `rgba(246, 178, 86, ${(isLight ? 0.22 : 0.32) * flicker})`);
      reflGlow.addColorStop(1, "rgba(246, 178, 86, 0)");
      ctx.fillStyle = reflGlow;
      ctx.beginPath();
      ctx.ellipse(0, 22, 42, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      for (let r = 0; r < 5; r++) {
        const ry = 10 + r * 6.5;
        const rw = 26 - r * 3.5 + Math.sin(time * 2.5 + r) * 3;
        ctx.strokeStyle = isLight
          ? `rgba(169, 50, 38, ${0.18 - r * 0.03})`
          : `rgba(245, 190, 108, ${0.26 - r * 0.04})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-rw, ry);
        ctx.lineTo(rw, ry);
        ctx.stroke();
      }
      ctx.restore();

      // 2. Misty Snow-Dusted Rocky Islet & Wooden Stilts
      ctx.beginPath();
      ctx.moveTo(-46, 6);
      ctx.quadraticCurveTo(-30, -4, 0, -3);
      ctx.quadraticCurveTo(32, -4, 48, 6);
      ctx.quadraticCurveTo(0, 10, -46, 6);
      ctx.closePath();
      ctx.fillStyle = isLight ? "rgba(48, 46, 43, 0.78)" : "rgba(26, 30, 36, 0.92)";
      ctx.fill();

      // Thin snow ridge on the islet bank
      ctx.beginPath();
      ctx.moveTo(-42, 4);
      ctx.quadraticCurveTo(0, -4, 44, 4);
      ctx.strokeStyle = isLight ? "rgba(255,255,255,0.9)" : "rgba(232,238,244,0.68)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Wooden deck platform
      ctx.fillStyle = isLight ? "#3a2d22" : "#241d17";
      ctx.fillRect(-35, -7, 70, 5);
      ctx.strokeStyle = isLight ? "rgba(125,98,55,0.6)" : "rgba(200,176,138,0.45)";
      ctx.lineWidth = 0.8;
      ctx.strokeRect(-35, -7, 70, 5);

      // 3. Warm Amber Charcoal Wine Brazier Glow Illuminating Pavilion Interior
      const hearthGlow = ctx.createRadialGradient(0, -18, 2, 0, -20, 48);
      hearthGlow.addColorStop(0, `rgba(252, 188, 92, ${(isLight ? 0.35 : 0.46) * flicker})`);
      hearthGlow.addColorStop(0.55, `rgba(218, 118, 56, ${(isLight ? 0.14 : 0.18) * flicker})`);
      hearthGlow.addColorStop(1, "rgba(218, 118, 56, 0)");
      ctx.fillStyle = hearthGlow;
      ctx.beginPath();
      ctx.arc(0, -20, 48, 0, Math.PI * 2);
      ctx.fill();

      // 4. Pavilion Lacquered Cinnabar Columns & Wooden Balustrades (美人靠栏杆)
      const colColor = isLight ? "#8d2f24" : "#9c392d";
      [-28, -14, 14, 28].forEach((cx) => {
        ctx.fillStyle = colColor;
        ctx.fillRect(cx - 1.4, -40, 2.8, 33);
      });
      // Low lakeside railing
      ctx.strokeStyle = isLight ? "rgba(130, 52, 38, 0.72)" : "rgba(184, 78, 62, 0.7)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-32, -14);
      ctx.lineTo(-15, -14);
      ctx.moveTo(15, -14);
      ctx.lineTo(32, -14);
      ctx.stroke();

      // 5. Low Wine Table (案几), Boiling Wine Pot (温酒炉) & Two Seated Drinking Scholars (亭中对酌)
      const scholarInk = isLight ? "#1b1917" : "#151210";
      const robeRim = isLight ? "rgba(120, 88, 52, 0.65)" : "rgba(240, 208, 152, 0.68)";

      // Low table & glowing charcoal brazier
      ctx.fillStyle = "#2d2118";
      ctx.fillRect(-9, -14, 18, 2.5);
      ctx.fillRect(-7, -11.5, 1.5, 4.5);
      ctx.fillRect(5.5, -11.5, 1.5, 4.5);

      // Little bronze wine pot (执壶) on the table
      ctx.fillStyle = "#c8a060";
      ctx.beginPath();
      ctx.arc(0, -16.5, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 198, 92, ${0.9 * flicker})`;
      ctx.beginPath();
      ctx.arc(0, -11.5, 2.0, 0, Math.PI * 2); // glowing brazier ember under table
      ctx.fill();

      // Left Seated Scholar (raises wine cup toward moon/snow!)
      ctx.save();
      ctx.translate(-16, -7);
      // Flowing wide-sleeved robe
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.quadraticCurveTo(-5, -12, -1, -15);
      ctx.quadraticCurveTo(4, -12, 5, 0);
      ctx.closePath();
      ctx.fillStyle = scholarInk;
      ctx.fill();
      ctx.strokeStyle = robeRim;
      ctx.lineWidth = 0.7;
      ctx.stroke();
      // Scholar head & topknot (发髻)
      ctx.beginPath();
      ctx.arc(-0.5, -18.5, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-1.6, -21.8, 1.4, 0, Math.PI * 2);
      ctx.fill();
      // Articulated Drinking Arm holding tiny jade/amber wine cup (举杯饮酒!)
      const cupLift = toastWave * 6.5;
      const cupX = 5.5 - toastWave * 1.4;
      const cupY = -11 - cupLift;
      ctx.strokeStyle = robeRim;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(1, -12);
      ctx.quadraticCurveTo(4.5, -9 - cupLift * 0.4, cupX, cupY);
      ctx.stroke();
      // Tiny glowing wine cup
      ctx.fillStyle = "#f4d28c";
      ctx.beginPath();
      ctx.arc(cupX + 0.8, cupY - 0.8, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Right Seated Companion Scholar (pouring / returning toast)
      ctx.save();
      ctx.translate(16, -7);
      ctx.scale(-1, 1);
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.quadraticCurveTo(-5, -11.5, -1, -14.5);
      ctx.quadraticCurveTo(4, -11.5, 5, 0);
      ctx.closePath();
      ctx.fillStyle = scholarInk;
      ctx.fill();
      ctx.strokeStyle = robeRim;
      ctx.lineWidth = 0.7;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-0.5, -18.0, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-1.4, -21.2, 1.3, 0, Math.PI * 2);
      ctx.fill();
      const cupLift2 = toastWave * 5.2;
      ctx.strokeStyle = robeRim;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(1, -11.5);
      ctx.quadraticCurveTo(4.5, -9 - cupLift2 * 0.4, 5.2 - toastWave * 1.0, -11 - cupLift2);
      ctx.stroke();
      ctx.fillStyle = "#f4d28c";
      ctx.beginPath();
      ctx.arc(6.0 - toastWave * 1.0, -11.8 - cupLift2, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Rising warm wine steam wisps (温酒寒烟)
      if (Math.random() < (pavilion.toastTimer > 0 ? 0.25 : 0.08)) {
        pavilion.steams.push({ x: (Math.random() - 0.5) * 6, y: -19, vy: -0.25 - Math.random() * 0.2, r: 1.5, alpha: 0.42 });
      }
      for (let s = pavilion.steams.length - 1; s >= 0; s--) {
        const st = pavilion.steams[s];
        st.y += st.vy;
        st.x += Math.sin(time * 2 + s) * 0.14;
        st.r += 0.04;
        st.alpha -= 0.0055;
        if (st.alpha <= 0) {
          pavilion.steams.splice(s, 1);
          continue;
        }
        ctx.fillStyle = isLight ? `rgba(160, 145, 125, ${st.alpha})` : `rgba(246, 232, 206, ${st.alpha})`;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. Double-Tiered Song-Style Sweeping Upturned Roofs with Thick Snow (飞檐雪顶)
      const roofFill = isLight ? "#242220" : "#181a1e";
      const roofStroke = isLight ? "rgba(70,60,48,0.8)" : "rgba(200,176,138,0.52)";
      const snowRoof = isLight ? "rgba(255,255,255,0.96)" : "rgba(238,242,248,0.88)";

      // Lower sweeping eaves
      ctx.beginPath();
      ctx.moveTo(-45, -39);
      ctx.quadraticCurveTo(-22, -41, 0, -54);
      ctx.quadraticCurveTo(22, -41, 45, -39);
      ctx.quadraticCurveTo(22, -36, 0, -37);
      ctx.quadraticCurveTo(-22, -36, -45, -39);
      ctx.closePath();
      ctx.fillStyle = roofFill;
      ctx.fill();
      ctx.strokeStyle = roofStroke;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Snow draped atop lower eaves
      ctx.beginPath();
      ctx.moveTo(-43, -40);
      ctx.quadraticCurveTo(-21, -43, 0, -55);
      ctx.quadraticCurveTo(21, -43, 43, -40);
      ctx.strokeStyle = snowRoof;
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";
      ctx.stroke();

      // Upper peaked pavilion roof & finial spire (攒尖顶宝珠)
      ctx.beginPath();
      ctx.moveTo(-29, -52);
      ctx.quadraticCurveTo(-12, -56, 0, -72);
      ctx.quadraticCurveTo(12, -56, 29, -52);
      ctx.closePath();
      ctx.fillStyle = roofFill;
      ctx.fill();
      ctx.strokeStyle = roofStroke;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-27, -53);
      ctx.quadraticCurveTo(-11, -58, 0, -73);
      ctx.quadraticCurveTo(11, -58, 27, -53);
      ctx.strokeStyle = snowRoof;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Finial bead atop roof peak
      ctx.fillStyle = "#c8b08a";
      ctx.beginPath();
      ctx.arc(0, -75, 2.0, 0, Math.PI * 2);
      ctx.fill();

      fire(34,-33,flicker*.7);
      // Tiny hanging red lantern under right eave
      ctx.fillStyle = `rgba(218, 72, 54, ${0.9 * flicker})`;
      ctx.beginPath();
      ctx.ellipse(34, -33, 2.4, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    /* --- Solitary Ink Skiff with Bamboo Canopy, Bow Lantern & Oarsman (寒江一叶扁舟) --- */
    function drawLakeBoat(lakeY, isLight) {
      lakeBoat.bobPhase += 0.032;
      lakeBoat.oarPhase += 0.042;

      if (lakeBoat.targetX !== null) {
        const diff = lakeBoat.targetX - lakeBoat.x;
        if (Math.abs(diff) > 8) {
          lakeBoat.dir = diff > 0 ? 1 : -1;
          lakeBoat.x += lakeBoat.dir * clamp(Math.abs(diff)*.026,.85,5);
          lakeBoat.oarPhase += 0.035;
        } else {
          lakeBoat.targetX = null;
        }
      } else {
        const anchorage = W * (cam.focus + (cam.focus>.5 ? -.113 : .113));
        if (boatVisit < .15) {
          lakeBoat.x += (anchorage-lakeBoat.x)*.036 + Math.cos(time*.42)*.27;
          lakeBoat.dir = anchorage > W*.5 ? 1 : -1;
        }
      }
      lakeBoat.heading = mix(lakeBoat.heading ?? lakeBoat.dir,lakeBoat.dir,prefersReduced?1:.085);
      const bx = lakeBoat.x;
      const by = lakeY + Math.min(H*.15, 95) + Math.sin(lakeBoat.bobPhase) * 2.2;
      const tilt = Math.cos(lakeBoat.bobPhase) * 0.035;

      // Spawn subtle real lake ripple each time the oar dips into the water!
      if (Math.abs(Math.sin(lakeBoat.oarPhase) - 0.95) < 0.025 && Math.random() < 0.35) {
        lakeRipples.push({ x: bx - lakeBoat.dir * 16, y: by + 5, r: 4, alpha: 0.42 });
      }

      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(tilt);
      const size = Math.min(W/290,1.28+boatVisit*.48);
      ctx.scale(size*lakeBoat.heading,size);
      reflection(25,5,flame(2)*.75);
      fire(25,-11.5,flame(2)*.86);

      // Soft boat & bow-lantern water reflection
      const lGlow = ctx.createRadialGradient(26, 6, 1, 26, 8, 22);
      lGlow.addColorStop(0, "rgba(250, 192, 96, 0.36)");
      lGlow.addColorStop(1, "rgba(250, 192, 96, 0)");
      ctx.fillStyle = lGlow;
      ctx.beginPath();
      ctx.ellipse(26, 8, 22, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Slender curved wooden skiff hull (扁舟船身)
      ctx.beginPath();
      ctx.moveTo(-30, -5);
      ctx.quadraticCurveTo(-18, 6, 0, 6);
      ctx.quadraticCurveTo(20, 6, 33, -7);
      ctx.quadraticCurveTo(18, 0, 0, 0);
      ctx.quadraticCurveTo(-16, 0, -30, -5);
      ctx.closePath();
      ctx.fillStyle = isLight ? "#221e1a" : "#1b1917";
      ctx.fill();
      ctx.strokeStyle = isLight ? "rgba(70,58,44,0.75)" : "rgba(200,176,138,0.52)";
      ctx.lineWidth = 0.95;
      ctx.stroke();

      // Woven bamboo awning / Wupeng canopy (乌篷) dusted with winter snow
      ctx.beginPath();
      ctx.moveTo(-10, -1);
      ctx.quadraticCurveTo(2, -16, 15, -1);
      ctx.closePath();
      ctx.fillStyle = isLight ? "#362f28" : "#262320";
      ctx.fill();
      ctx.strokeStyle = isLight ? "rgba(255,255,255,0.9)" : "rgba(235,240,246,0.78)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-8, -3);
      ctx.quadraticCurveTo(2, -16, 13, -3);
      ctx.stroke();

      // Solitary Boatman in Conical Bamboo Hat & Straw Cape (蓑笠舟客) at stern
      ctx.fillStyle = isLight ? "#1b1917" : "#ece7dc";
      ctx.beginPath();
      ctx.moveTo(-21, -2);
      ctx.quadraticCurveTo(-18, -13, -14, -2);
      ctx.closePath();
      ctx.fill();
      // Conical bamboo hat (斗笠) with snow rim
      ctx.beginPath();
      ctx.moveTo(-24, -12.5);
      ctx.lineTo(-17.5, -17.5);
      ctx.lineTo(-11, -12.5);
      ctx.closePath();
      ctx.fillStyle = isLight ? "#3a3127" : "#c8b08a";
      ctx.fill();
      ctx.strokeStyle = "rgba(244,247,250,0.85)";
      ctx.lineWidth = 1.0;
      ctx.stroke();

      // Articulated Rowing Oar dipping gently into lake
      const oarSwing = Math.sin(lakeBoat.oarPhase) * 6.5;
      ctx.strokeStyle = isLight ? "rgba(55,44,32,0.85)" : "rgba(200,176,138,0.78)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(-16, -8);
      ctx.lineTo(-18 + oarSwing, 9);
      ctx.stroke();

      // Tiny Warm Glowing Bow Lantern hanging on prow stick (船头暖灯)
      ctx.strokeStyle = "rgba(200,176,138,0.65)";
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(27, -4);
      ctx.lineTo(29, -14);
      ctx.lineTo(25, -14);
      ctx.stroke();
      ctx.fillStyle = "rgba(255, 200, 96, 0.95)";
      ctx.beginPath();
      ctx.arc(25, -11.5, 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // Cache the fine needles and broken lines of snow. Only the projected
    // position and the lean of the trunk change from frame to frame.
    function winterPine(kind,isLight) {
      const key="fir"+kind;
      if (backgrounds.has(key)) return backgrounds.get(key);
      const tree=document.createElement("canvas");
      tree.width=300; tree.height=512;
      const pen=tree.getContext("2d");
      let seed=5732+73*kind;
      const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
      const bark=isLight?"#243732":"#071623";
      const snow=isLight?"#fffdf4":"#b4d1de";
      function brush(x,y,cx,cy,tx,ty,paint,w,opacity) {
        pen.globalAlpha=opacity; pen.lineWidth=w; pen.strokeStyle=paint;
        pen.beginPath();pen.moveTo(x,y);pen.quadraticCurveTo(cx,cy,tx,ty);pen.stroke();
      }
      const centre=u=>150+Math.sin(u*7.2+kind)*7*u;
      pen.lineCap="round";
      for(let j=0;j<3;j++){
        const u=1-j*.3;
        brush(150,512,144+j*5,510-245*u,centre(u),509-496*u,bark,2.5+j*3,.87);
      }
      for(let i=0;i<31;i++){
        const u=.12+.86*i/30, y=509-u*496, x=centre(u);
        const side=i%2?1:-1;
        const length=(.53+.47*rand())*(15+(1-u)*136);
        const slope=length*(.66-rand()*.44);
        const end=x+length*side;
        brush(x,y,x+side*length*.34,y+slope*.87,end,y+slope*.67,bark,length/23+1,.9);
        for(let j=0;j<10;j++) {
          const v=j/10, tx=x+side*length*v,ty=y+slope*(1.74*v-1.07*v*v);
          const reach=(1-v*.35)*(9+rand()*21)*Math.min(1,length/56+.3);
          const dx=side*reach*(.26+rand()*.53),dy=reach*(rand()-.68);
          const dark=rand()<.58?bark:(isLight?"#51635a":"#153143");
          brush(tx,ty,tx+dx*.4,ty+dy*.4,tx+dx,ty+dy,dark,reach*.32,.86);
          for(let k=0;k<5;k++){
            const tip=tx+side*reach*(.35+rand()*.75);
            const rise=reach*(rand()-.43)+dy*.78;
            brush(tx,ty,tip-side*9,ty-2,tip,ty+rise,dark,rand()*3+.85,.72);
          }
          if (rand()<.84)
            brush(tx,ty-3,tx+dx*.66,ty-4+dy*.3,tx+dx,ty+dy-5,snow,1+rand()*4,.3+rand()*.5);
        }
      }
      backgrounds.set(key,tree);
      return tree;
    }
    function drawSumiPine(item,lakeY,sway,alpha,isLight) {
      const h=Math.min(H*.88,item.treeH*item.scale*1.32), w=h*300/512;
      const x=item.sx,y=Math.max(lakeY+8,item.sy);
      if (h<8 || y-h>H || x< -w || x>W+w || alpha<.012) return;
      ctx.save();
      ctx.globalAlpha=clamp(alpha);
      ctx.transform(1,0,-sway*.13,1,x,y);
      ctx.drawImage(winterPine(item.kind,isLight),-w*.5,-h,w,h);
      ctx.restore();
    }


    function drawInkNeedleFan(cx, cy, rad, isLight) {
      const stroke = isLight ? "rgba(28, 38, 34, 0.78)" : "rgba(186, 202, 210, 0.48)";
      ctx.save();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.0;
      for (let side = -1; side <= 1; side += 2) {
        const ox = cx + side * rad * 0.3, oy = cy + 3;
        ctx.beginPath();
        for (let k = 0; k < 9; k++) {
          const a = -Math.PI * 0.92 + (Math.PI * 0.84 * k) / 8;
          ctx.moveTo(ox, oy);
          ctx.lineTo(ox + Math.cos(a) * rad, oy + Math.sin(a) * rad);
        }
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(cx, cy - rad * 0.42, rad * 0.82, rad * 0.24, 0, Math.PI, 0);
      ctx.fillStyle = isLight ? "rgba(255,255,255,0.95)" : "rgba(238,242,247,0.86)";
      ctx.fill();
      ctx.restore();
    }

    function drawPineCone(cx, cy, scale, isLight) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.fillStyle = isLight ? "#75572e" : "#be9f6c";
      ctx.strokeStyle = isLight ? "rgba(32,24,14,0.7)" : "rgba(25,20,14,0.8)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(0, 5, 4.2, 6.2, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    function drawPolarBear(x, y, scale, dir, walkPhase, headLift, isDigging, isLight) {
      if (x < -120 || x > W + 120) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(dir * scale, scale);
      const bodyFill = isLight ? "#fdfbf6" : "#ece8de";
      const farLegFill = isLight ? "#d6cfc1" : "#a9a397";
      const stroke = isLight ? "rgba(38, 35, 30, 0.68)" : "rgba(200, 176, 138, 0.64)";
      const noseCol = "#181715";

      function leg(hx, hy, pOff, isFront, fill) {
        const s = Math.sin(walkPhase + pOff);
        const lift = Math.max(0, -Math.cos(walkPhase + pOff)) * 3.5;
        const digKick = isDigging && isFront ? Math.sin(time * 18 + pOff) * 3.8 : 0;
        const fx = hx + s * 5.0 + digKick;
        const fy = -lift - (isDigging && isFront ? Math.abs(digKick) * 0.5 : 0);
        const kx = hx + s * 2.1, ky = (hy + fy) * 0.52;
        ctx.beginPath();
        ctx.moveTo(hx - 3.5, hy);
        ctx.quadraticCurveTo(kx - 3.1, ky, fx - 2.9, fy);
        ctx.lineTo(fx + 3.7, fy);
        ctx.quadraticCurveTo(fx + 3.4, fy - 2.3, kx + 2.9, ky);
        ctx.quadraticCurveTo(hx + 3.6, hy + 2, hx + 3.3, hy);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 0.85;
        ctx.stroke();
      }

      leg(-13, -11, Math.PI, false, farLegFill);
      leg(11, -11, Math.PI * 1.5, true, farLegFill);

      const bob = Math.sin(walkPhase * 2) * 0.6;
      ctx.save();
      ctx.translate(0, bob);

      const hAng = isDigging ? 0.36 : -headLift * 0.34;
      const ch = Math.cos(hAng), sh = Math.sin(hAng);
      const rPt = (px, py) => [16.5 + (px - 16.5) * ch - (py + 21.5) * sh, -21.5 + (px - 16.5) * sh + (py + 21.5) * ch];
      const [earX, earY] = rPt(21.5, -28.2);
      const [browX, browY] = rPt(26.5, -27.2);
      const [snoutX, snoutY] = rPt(32.5, -24.0);
      const [jawX, jawY] = rPt(30.2, -20.2);
      const [throatX, throatY] = rPt(21.0, -17.0);
      const [eyeX, eyeY] = rPt(26.2, -25.0);

      ctx.beginPath();
      ctx.moveTo(-21, -15);
      ctx.quadraticCurveTo(-24, -18, -21.5, -22);
      ctx.bezierCurveTo(-15, -28.5, -3, -27.5, 5, -28.8);
      ctx.quadraticCurveTo(11, -29.8, 16.5, -26.5);
      ctx.quadraticCurveTo(19, -28, earX, earY);
      ctx.quadraticCurveTo(browX, browY, snoutX, snoutY);
      ctx.quadraticCurveTo(snoutX + 0.4, jawY, jawX, jawY);
      ctx.quadraticCurveTo(25, throatY, throatX, throatY);
      ctx.quadraticCurveTo(15, -11.5, 8, -11.2);
      ctx.quadraticCurveTo(-3, -10.5, -13, -11.8);
      ctx.quadraticCurveTo(-19, -12.5, -21, -15);
      ctx.closePath();
      ctx.fillStyle = bodyFill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.0;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(earX - 0.6, earY + 0.4, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-21.8, -19.2, 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = noseCol;
      ctx.beginPath();
      ctx.arc(eyeX, eyeY, 0.95, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(snoutX - 0.4, snoutY + 0.5, 1.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      leg(-13, -11, 0, false, bodyFill);
      leg(11, -11, Math.PI * 0.5, true, bodyFill);
      ctx.restore();
    }

    function drawSquirrel(sx, sy, scale, facing, isLeaping, tailWave, isLight) {
      if (sx < -80 || sx > W + 80) return;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(facing * scale, scale);
      const fur = isLight ? "#7a5833" : "#d4bb91";
      const chest = isLight ? "#e5dccb" : "#f2ede2";
      const stroke = isLight ? "rgba(34, 25, 15, 0.76)" : "rgba(255, 248, 236, 0.56)";

      const tw = Math.sin(tailWave) * 3.6;
      ctx.beginPath();
      ctx.moveTo(-6, -2);
      ctx.bezierCurveTo(-22, -4 + tw, -26, -24 + tw, -11, -30 + tw * 0.7);
      ctx.bezierCurveTo(-3, -33 + tw * 0.5, 1, -25, -4, -18);
      ctx.bezierCurveTo(-9, -12, -8, -5, -4, -2);
      ctx.closePath();
      ctx.fillStyle = fur;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.save();
      if (isLeaping) ctx.rotate(-0.22);
      ctx.beginPath();
      ctx.ellipse(-1, -7.5, 8.0, 6.0, isLeaping ? -0.15 : 0.35, 0, Math.PI * 2);
      ctx.fillStyle = fur;
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(3.5, -6.5, 3.1, 4.3, 0.2, -0.7, 0.9);
      ctx.fillStyle = chest;
      ctx.fill();

      const nib = isLeaping ? 0 : Math.sin(time * 15) * 0.45;
      ctx.beginPath();
      ctx.ellipse(7.2, -13.2 + nib * 0.4, 4.7, 3.9, -0.12, 0, Math.PI * 2);
      ctx.fillStyle = fur;
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(4.2, -16.2);
      ctx.lineTo(3.4, -21.6);
      ctx.lineTo(6.4, -16.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#141311";
      ctx.beginPath();
      ctx.arc(8.5, -13.8 + nib * 0.4, 1.1, 0, Math.PI * 2);
      ctx.fill();

      if (!isLeaping) {
        ctx.fillStyle = isLight ? "#694c24" : "#c6a168";
        ctx.beginPath();
        ctx.ellipse(10.8, -9.8 + nib, 2.1, 2.6, 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.restore();
    }

    function drawViewportMarginFlora(effCam, isLight) {
      canopyState.leftVel = (canopyState.leftVel - 0.14 * canopyState.leftBounce) * 0.88;
      canopyState.leftBounce += canopyState.leftVel;
      canopyState.rightVel = (canopyState.rightVel - 0.14 * canopyState.rightBounce) * 0.88;
      canopyState.rightBounce += canopyState.rightVel;

      const barkFill = isLight ? "#2a241d" : "#1a1917";
      const barkEdge = isLight ? "rgba(85, 65, 38, 0.72)" : "rgba(200, 176, 138, 0.48)";

      // Left Margin Ancient Ink Pine + Leaping Canopy Squirrel
      const lScale = Math.min(W/(cinema||W<=980?400:680),effCam.leftPine);
      bounds.left = lScale>.2?lScale:0;
      if (lScale > 0.2) {
        ctx.save();
        const lY = bounds.pine = H*(.22+.115*lScale) - near.ny*18;
        const sway = canopyState.leftBounce + Math.sin(time * 1.05) * 1.8 + storm*(Math.sin(time*4)*7+Math.sin(time*7)*3);
        ctx.translate(0, lY);
        ctx.scale(lScale, lScale);

        ctx.beginPath();
        ctx.moveTo(-8, -14);
        ctx.bezierCurveTo(68, -18 + sway * 0.4, 148, 12 + sway * 0.8, 232, -4 + sway * 1.2);
        ctx.lineTo(232, 2 + sway * 1.2);
        ctx.bezierCurveTo(148, 20 + sway * 0.8, 68, -7 + sway * 0.4, -8, 4);
        ctx.closePath();
        ctx.fillStyle = barkFill;
        ctx.fill();
        ctx.strokeStyle = barkEdge;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.bezierCurveTo(68, -21 + sway * 0.4, 148, 8 + sway * 0.8, 226, -6 + sway * 1.2);
        ctx.bezierCurveTo(148, 13 + sway * 0.8, 68, -14 + sway * 0.4, 0, -9);
        ctx.closePath();
        ctx.fillStyle = isLight ? "rgba(255,255,255,0.95)" : "rgba(238,242,247,0.86)";
        ctx.fill();

        drawInkNeedleFan(58, -12 + sway * 0.35, 22, isLight);
        drawInkNeedleFan(142, 10 + sway * 0.78, 24, isLight);
        drawInkNeedleFan(224, -4 + sway * 1.18, 25, isLight);
        drawPineCone(74, -5 + sway * 0.4, 0.95, isLight);

        let sx, sy, leaping = false;
        if (canopyState.leapT < 1) {
          leaping = true;
          canopyState.leapT = Math.min(1, canopyState.leapT + 0.034);
          const u = canopyState.leapT;
          const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          sx = canopyState.fromX + (canopyState.toX - canopyState.fromX) * ease;
          sy = (canopyState.fromY - 175) + (canopyState.toY - canopyState.fromY) * ease - Math.sin(u * Math.PI) * 26 + sway * 0.8;
        } else {
          sx = canopyState.squirrelPerch === 0 ? 102 : 186;
          sy = (canopyState.squirrelPerch === 0 ? 2 : -3) + sway * 0.85;
        }
        drawSquirrel(sx, sy, 0.92, canopyState.facing, leaping, time * 3.1, isLight);
        ctx.restore();
      }

      // Right Margin Overhanging Blossoming Sakura-Ink Branch (水墨樱枝)
      const mirror = effCam.leftSakura > effCam.rightSakura;
      const rScale = Math.min(W/(cinema||W<=980?490:730), Math.max(effCam.rightSakura,effCam.leftSakura));
      bounds.edge = mirror ? 0 : W;
      bounds.sign = mirror ? 1 : -1;
      bounds.right = rScale>.2?rScale:0;
      if (rScale > 0.2) {
        ctx.save();
        const rY = bounds.cherry = H*(mirror?.39:.15+.07*rScale) - near.ny*14;
        const rSway = canopyState.rightBounce + Math.cos(time * 0.95) * 1.8 + storm*(Math.cos(time*4)*8+Math.sin(time*6)*4);
        ctx.translate(bounds.edge, rY);
        ctx.scale(bounds.sign*rScale, rScale);

        ctx.beginPath();
        ctx.moveTo(-8, -10);
        ctx.bezierCurveTo(75, -16 + rSway * 0.4, 165, 16 + rSway * 0.8, 258, -4 + rSway * 1.2);
        ctx.lineTo(258, 1 + rSway * 1.2);
        ctx.bezierCurveTo(165, 22 + rSway * 0.8, 75, -6 + rSway * 0.4, -8, 4);
        ctx.closePath();
        ctx.fillStyle = barkFill;
        ctx.fill();
        ctx.strokeStyle = barkEdge;
        ctx.lineWidth = 1;
        ctx.stroke();

        // Taper the secondary twigs to carry the blossom sprays.
        for(const [x,dir,len] of [[44,1,62],[106,-1,56],[160,1,42],[208,-1,35]]) {
          const y = 6 + rSway*x/220;
          ctx.strokeStyle=barkFill;ctx.lineWidth=2;
          ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+13,y+dir*len*.53,x+len,y+dir*len*.66);ctx.stroke();
          ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+len*.45,y+dir*len*.49);
          ctx.lineTo(x+len*.6,y+dir*len*.85);ctx.stroke();
          drawSakuraFlowerCluster(x+len,y+dir*len*.66,.74,isLight);
          drawSakuraFlowerCluster(x+len*.6,y+dir*len*.85,.48,isLight);
        }
        drawSakuraFlowerCluster(62, -12 + rSway * 0.35, 1.05, isLight);
        drawSakuraFlowerCluster(134, 6 + rSway * 0.72, 1.15, isLight);
        drawSakuraFlowerCluster(198, 11 + rSway * 0.95, 1.0, isLight);
        drawSakuraFlowerCluster(248, -4 + rSway * 1.18, 1.12, isLight);
        ctx.restore();
      }
    }

    // Scenery has its own camera. The underlying article never scrolls through
    // intermediate chapters. Interruptions start at the actual visible pose.
    let flight=null, grip=null, position=0;
    const pose=()=>({camera:{...cam},weights:{...plates},position});
    function aim(idx) {
      loadPainting(CAMERA_SHOTS[idx].museum);
      if (activeShotIdx===idx) return;
      const sign=Math.sign(idx-activeShotIdx);
      // A visit to the snow belongs to the shot in which it was requested.
      summon=0;
      fgBear.targetX=null;
      fgBear.pauseTimer=fgBear.digTimer=0;
      activeShotIdx=idx;
      if (!prefersReduced) {
        for (const el of [byId("scene-name"),byId("scene-hint")]) {
          el.getAnimations().forEach(a=>a.cancel());
          el.animate([{opacity:.14,translate:sign*13+"px 0"},{opacity:1,translate:"0 0"}],
            {duration:420,easing:"cubic-bezier(.18,.76,.22,1)"});
        }
      }
      setHot("");
      updateCameraHudActive(idx);
    }
    function compose(origin, destination, t) {
      const shot=CAMERA_SHOTS[destination];
      for (const key of fields)
        cam[key]=follow[key]=mix(origin.camera[key],shot[key],t);
      for (const key in plates)
        plates[key]=mix(origin.weights[key],Number(shot.museum===key),t);
      position=mix(origin.position,destination,t);
      hud.style.setProperty("--progress",position/6);
      hud.style.setProperty("--place",position);
      const swell=Math.min(1,Math.abs(destination-origin.position))*Math.sin(t*Math.PI);
      hud.style.setProperty("--swell",swell.toFixed(3));
    }
    function direct(idx, duration=725, velocity=flight?.velocity||0) {
      idx=clamp(idx,0,6);
      grip=null;
      const from=pose();
      aim(idx);
      // Continue from the camera's visible velocity when a finger lifts.
      // A bounded slope keeps every plate weight inside the interval.
      const delta=idx-from.position;
      const slope=Math.abs(delta)<.004 ? 0 : clamp(velocity*duration/delta,0,3.85);
      flight={from,idx,start:performance.now(),duration,slope,velocity};
      if (cinema) reflectScene(idx+1);
      if (prefersReduced || duration===0) { compose(from,idx,1); flight=null; }
      wakeWorld();
      fx.refresh();
    }
    function advance(now) {
      if (grip) {
        compose(grip.from,grip.idx,grip.t);
        // At the ends of the scroll the landscape yields a few pixels.
        cam.yaw+=grip.edge;
      } else if (flight) {
        const {from,idx,start,duration,slope}=flight;
        const t=prefersReduced?1:clamp((now-start)/duration);
        const k=4-slope;
        const u=1-(1-t)**4*(1+k*t);
        flight.velocity=(idx-from.position)*(1-t)**3*(slope+5*k*t)/duration;
        compose(from,idx,u);
        if (t===1) {
          flight=null;
          // Decode just the next ink wash once the current camera has
          // settled. Never compete with a live drag or a metered connection.
          const next=CAMERA_SHOTS[idx+1]?.museum;
          const network=navigator.connection;
          if (next && !prefersReduced && !network?.saveData && !/2g/.test(network?.effectiveType))
            loadPainting(next);
        }
      }
    }
    function scrub(amount) {
      if (!grip || !cinema || prefersReduced) return;
      grip.idx=clamp(activeShotIdx+Math.sign(amount),0,6);
      grip.t=Math.abs(amount);
      grip.edge=grip.idx===activeShotIdx?Math.sign(amount)*Math.log1p(grip.t*3)*.028:0;
      loadPainting(CAMERA_SHOTS[grip.idx].museum);
      wakeWorld();
    }
    const releases=[byId("ink-stage"),hud].map(zone=>fx.swipe(zone,{
      accept:()=>cinema,vertical:zone!==hud,
      span:axis=>zone===hud?190:Math.min(axis==="x"?W*.82:H*.68,540),
      start(){
        flight=null;
        grip={from:pose(),idx:activeShotIdx,t:0,edge:0};
        hud.classList.add("scrubbing");
      },
      move:scrub,
      end(step,cancelled,release){
        hud.classList.remove("scrubbing");
        if (!cinema) return;
        const p=grip?.t||0;
        const ms=step?Math.max(175,485-208*p-62*Math.abs(release.speed)):170+165*p;
        direct(activeShotIdx+step,ms,release.speed/release.span);
      }
    }));
    let wheelTime=-Infinity,wheelSum=0,lockTime=-Infinity;
    window.addEventListener("wheel",e=>{
      if (!cinema || e.ctrlKey || e.metaKey) return;
      const d=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode?32:1);
      if (e.timeStamp-wheelTime>145) wheelSum=0;
      wheelTime=e.timeStamp;
      wheelSum+=d;
      if (Math.abs(wheelSum)>=42 && wheelTime-lockTime>520){
        direct(activeShotIdx+Math.sign(wheelSum));
        wheelSum=0;
        lockTime=wheelTime;
      }
    },{passive:true});
    inkDirector={
      select:direct,
      toggle(){
        railClearance = 0;
        stopJourney();
        if (cinema) {
          position=activeShotIdx;
          direct(activeShotIdx,540);
        } else {
          reflectScene(null);
          releases.forEach(cancel=>cancel());
          grip=flight=null;
          cameraDirty=true;
        }
        fx.refresh();
        wakeWorld();
      }
    };

    function computeTargetCamera() {
      cameraDirty = false;
      const total = document.documentElement.scrollHeight-H;
      const lastTop = sections.at(-1).offsetTop;
      const endShift = Math.max(0,lastTop-H*.09-total);
      const mid = scrollY+H*.46+endShift*smooth(clamp(1-(total-scrollY)/H));
      let i = 0;
      while(i < sections.length-1 && mid > sections[i+1].offsetTop + H*.36) i++;
      const j = Math.min(i+1,sections.length-1);
      blend = i===j ? 0 : smooth(clamp(.5 + (mid-sections[j].offsetTop)/(H*.72)));
      const idx = blend>=.5 ? j : i;
      if (activeShotIdx !== idx) {
        activeShotIdx = idx;
        updateCameraHudActive(idx);
        setHot("");
      }
      hud.style.setProperty("--progress", (i+blend)/6);
      const from = CAMERA_SHOTS[i], to = CAMERA_SHOTS[j];
      firstPlate=from.museum; secondPlate=to.museum;
      loadPainting(firstPlate);
      if(blend>0 || scrollY>35)loadPainting(secondPlate);
      for (const key of fields) target[key]=mix(from[key],to[key],blend);
      const reading = clamp((mid-sections[i].offsetTop)/sections[i].offsetHeight);
      if (!prefersReduced) target.zoom += Math.sin(Math.PI*reading)*.065*(1-blend);
      byId("reading-line").style.transform = "scaleX("+clamp(scrollY/Math.max(total,1))+")";
      const backTop = byId("back-top-droplet");
      if (backTop){
        backTop.classList.toggle("visible", scrollY>220);
        backTop.inert=scrollY<=220;
      }
      if (lgSyncNavIndicator) lgSyncNavIndicator();
    }
    function markDirty() { cameraDirty=true; wakeWorld(); }
    // When the visual viewport changes without a page resize, retarget the camera.
    window.visualViewport?.addEventListener("resize",markDirty,{passive:true});
    window.addEventListener("scroll",markDirty,{passive:true});
    const layout = new ResizeObserver(markDirty);
    sections.forEach(section=>layout.observe(section));
    document.addEventListener("visibilitychange",wakeWorld);
    motion.addEventListener("change",e=>{
      prefersReduced=e.matches; cursor.classList.remove("show"); markDirty();
    });
    let globalWind = .2, lastTheme=currentTheme, cursorX=W*.5, cursorY=H*.5;
    // Paint the new palette under the old frame before starting the fade.
    paintTheme = () => {
      cancelAnimationFrame(frame);
      nextFrame = 0;
      renderWorld(performance.now());
    };
    function renderWorld(now, poster=false) {
      frame=0;
      if ((!poster && document.hidden) || activeReader) return;
      if (resizePending) resize();
      const dt=clamp((now-lastFrame)/1000,.001,.05);
      if (!prefersReduced && now < nextFrame - 1) { wakeWorld(); return; }
      nextFrame = (now - nextFrame > 20 ? now : nextFrame) + 1000/60;
      lastFrame=now;
      if (lastTheme!==currentTheme) { backgrounds.clear(); lastTheme=currentTheme; }
      if (cinema) advance(now);
      else if (cameraDirty) computeTargetCamera();
      const ease = prefersReduced?1:1-Math.exp(-dt*10);
      const drift = prefersReduced?1:1-Math.exp(-dt*4);
      if (!cinema) {
        for(const key of fields) {
          follow[key]=mix(follow[key],target[key],ease);
          cam[key]=mix(cam[key],follow[key],ease);
        }
        for(const key in plates) {
          const goal=(firstPlate===key?1-blend:0)+(secondPlate===key?blend:0);
          plates[key]=mix(plates[key],goal,drift);
        }
      }
      // Keep the foreground, drifting snow and its touch target in one space.
      // Read the safe-area-adjusted rail once per viewport or cinema entry.
      if (cinema && !railClearance)
        railClearance = hud.offsetHeight + (parseFloat(getComputedStyle(hud).bottom) || 0);
      const lift = cinema ? railClearance * Math.max(cam.wildlife, summon) : 0;
      const rise = prefersReduced || Math.abs(lift-snowRise)<.2 ? lift : mix(snowRise,lift,1-Math.exp(-dt*15));
      if (Math.round(rise)!==Math.round(snowRise))
        hitZone.style.height = (60 + Math.round(rise))+"px";
      snowRise = rise;
      storm=mix(storm,Number(weatherMode==="gale"),drift);
      blossom=mix(blossom,Number(weatherMode==="sakura"),drift);
      near.nx=mix(near.nx,prefersReduced?0:pointer.nx,ease);
      near.ny=mix(near.ny,prefersReduced?0:pointer.ny,ease);
      if (!prefersReduced && finePointer.matches && (Math.abs(cursorX-pointer.x)+Math.abs(cursorY-pointer.y)>.3)) {
        cursorX=mix(cursorX,pointer.x,ease*1.8);
        cursorY=mix(cursorY,pointer.y,ease*1.8);
        cursor.style.transform="translate3d("+cursorX+"px,"+cursorY+"px,0)";
      }
      const effCam={...cam,x:cam.x+near.nx*54,y:cam.y+near.ny*32,
        yaw:cam.yaw+near.nx*.052,pitch:cam.pitch-near.ny*.043};
      ctx=bgCtx;
      fgCtx.clearRect(0,0,W,H);
      if (!prefersReduced) time+=dt;
      const isLight = currentTheme==="light";
      const moonX=W*(W<=980 && !cinema ? .55 : cam.focus) - near.nx*9;
      const moonY=H*(.245+effCam.pitch*.32);
      // Once the camera settles, reuse the full landscape. Water and mist stay live.
      const key = [currentTheme, cinema, effCam.x.toFixed(1), effCam.y.toFixed(1),
        effCam.zoom.toFixed(4), effCam.pitch.toFixed(4), effCam.yaw.toFixed(4),
        cam.focus.toFixed(4), ...Object.values(plates).map(v=>v.toFixed(3))].join("|");
      if (key !== landscapeKey) {
        ctx = landscapeCtx;
        sky(effCam,isLight,moonX,moonY);
        [2600,1950,1420,980].forEach((depth,i)=>drawSumiMountainLayer(i,depth,effCam,isLight));
        landscapeKey=key;
        ctx=bgCtx;
      }
      ctx.drawImage(landscape,0,0,W,H);
      aura(W*(.5+.19*Math.sin(time*.17)),H*(cam.lake-.055),W*.58,
        isLight?"239,239,221":"170,212,232",cam.mist*.16,H*.085/W);
      ctx.save();
      ctx.globalAlpha=cam.cranes*(1-cam.passage);

      // 3. Flocking Sumi-Ink Cranes (水墨飞鹤)
      birds.forEach((b) => {
        if (prefersReduced) { drawInkCrane(b,isLight); return; }
        b.excited *= 0.96;
        b.wingPhase += b.wingSpeed * (1 + b.excited * 1.4);
        b.x += b.vx * (1 + b.excited * 0.9);
        b.y += b.vy + Math.sin(time * 1.3 + b.wingPhase * 0.2) * 0.16;
        b.vy *= 0.985;
        if (b.x < -60) {
          b.x = W + 50;
          b.y = H * (0.14 + Math.random() * 0.22);
        }
        if (b.y < 60) b.vy += 0.05;
        if (b.y > H * 0.45) b.vy -= 0.05;
        drawInkCrane(b, isLight);
      });

      ctx.restore();
      if(cam.passage>.001) drawPassage(dt,isLight);
      const lakeY = bounds.lake = H * effCam.lake - near.ny*14;
      ctx.save();
      ctx.globalAlpha = cam.falls;
      waterfallSurge *= 0.96;
      if (ctx.globalAlpha>.01) drawInkWaterfall(effCam,lakeY,isLight);
      ctx.restore();
      drawMirrorLake(lakeY,moonX,effCam,isLight);
      ctx.save();
      pavilion.visible = cam.house>.16;
      ctx.globalAlpha = cam.house;
      if (cam.house>.01) drawLakePavilion(effCam,lakeY,isLight);
      ctx.globalAlpha = Math.max(cam.boat,boatVisit);
      drawLakeBoat(lakeY,isLight);
      if (lakeBoat.targetX===null) boatVisit=Math.max(0,boatVisit-dt*.18);
      ctx.restore();

      // Near pines occupy the banks, leaving a clear view of the pavilion.
      const windSway = Math.sin(time*.85)*(.1+storm*.18)+.04+storm*.22;
      for (const pine of worldPines) project3D(pine, effCam);
      worldPines
        .sort((a, b) => b.depth - a.depth)
        .forEach((item) => {
          if (item.depth < 140 || item.depth > 2850) return;
          const fogAlpha = Math.min(0.86, Math.max(0.12, 1 - item.depth / 2850));
          if (Math.abs(item.sx-pavilion.screenX)<pavilion.scale*78 && cam.house>.45) return;
          drawSumiPine(item,lakeY,windSway + Math.sin(time + item.seed) * 0.04, fogAlpha*cam.grove, isLight);
        });

      // 6. Margin Overhanging Ancient Pine (Left) & Blossoming Sakura Branch (Right)
      drawViewportMarginFlora(effCam, isLight);

      // 7. Wet Sumi-Ink Click Blooms
      for (let b = inkBlooms.length - 1; b >= 0; b--) {
        const bl = inkBlooms[b];
        bl.r += 1.35;
        bl.alpha *= 0.965;
        if (bl.alpha < 0.01) {
          inkBlooms.splice(b, 1);
          continue;
        }
        ctx.strokeStyle = isLight ? `rgba(35,33,30,${bl.alpha})` : `rgba(200,176,138,${bl.alpha})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(bl.x, bl.y, bl.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 8. Snowflakes & Tumbling Sakura Petals
      const galeMul = 1 + storm*1.48;
      const targetWind = (.17 + storm*(2.28+Math.sin(time*2.5)*.63)) + Math.sin(time * 0.3) * 0.25 + pointer.vx * 0.025;
      globalWind += (targetWind - globalWind) * 0.03;
      pointer.vx *= 0.92;
      pointer.vy *= 0.92;

      const snowRgb = isLight ? "105, 118, 132" : "240, 244, 249";
      const snowAlphaScale = (.72 + .25*storm)*(1-blossom*.97);
      const petalLevel = 19+blossom*65-storm*18;
      const activePetalCount = Math.ceil(petalLevel);
      if (!prefersReduced && !cinema && now-lastLedge>850 && blossom<.9) {
        lastLedge=now;
        cardSnowLevels.forEach((val,card)=>{
          const next=Math.min(6,val+.14+storm*.37);
          if (next===val) return;
          cardSnowLevels.set(card,next);
          if (Math.round(val*4)!==Math.round(next*4)) card.style.setProperty("--ledge-snow",next.toFixed(2)+"px");
        });
      }
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (!prefersReduced) {
          const dx = f.x - pointer.x, dy = f.y - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 16900 && d2 > 1) {
            const d = Math.sqrt(d2), force = (1 - d / 130) * 0.58;
            f.pushX += (dx / d) * force + pointer.vx * 0.03;
            f.pushY += (dy / d) * force * 0.55;
          }
          f.pushX *= 0.94;
          f.pushY *= 0.94;
          const sway = Math.sin(time * f.swayFreq + f.phase) * f.swayAmp;
          f.x += (f.vx + sway * 0.45 + globalWind * (0.42 + f.layer * 0.35)) * galeMul + f.pushX;
          f.y += f.vy * galeMul + f.pushY;
          f.rot += f.vRot * galeMul;
          if (f.x > W + 20) f.x = -18;
          if (f.x < -20) f.x = W + 18;
          if (f.y >= H - getSnowHeightAtX(f.x)) {
            if (weatherMode !== "sakura") addSnowAtX(f.x, f.layer === 1 ? 0.2 : 0.1, 3);
            f.y = -14 - Math.random() * 24;
            f.x = Math.random() * W;
          }
        }
        const a = f.alpha * snowAlphaScale;
        if (storm>.03) {
          ctx.beginPath(); ctx.moveTo(f.x,f.y);
          ctx.lineTo(f.x-globalWind*(2+f.layer*2)*storm,f.y-f.vy*5*storm);
          ctx.lineWidth=f.r*.65;ctx.strokeStyle='rgba('+snowRgb+','+a*.55*storm+')';ctx.stroke();
        }
        if (f.dendritic) drawDendriticCrystal(f.x, f.y, f.r, f.rot, `rgba(${snowRgb}, ${a})`);
        else {
          ctx.fillStyle = `rgba(${snowRgb}, ${a})`;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Render tumbling Sakura Petals
      for (let i = 0; i < activePetalCount; i++) {
        const p = sakuraPetals[i];
        if (!prefersReduced) {
          const dx = p.x - pointer.x, dy = p.y - pointer.y;
          if (dx * dx + dy * dy < 14400) {
            p.x += (dx / Math.max(10, Math.hypot(dx, dy))) * 1.4;
          }
          p.x += p.vx + Math.sin(time * 1.2 + i) * 0.4 + globalWind * 0.45;
          p.y += p.vy;
          p.rot += p.vRot;
          p.flip += p.vFlip;
          if (p.y > H + 12 || p.x < -20) {
            p.y = -14 - Math.random() * 40;
            p.x = W * 0.25 + Math.random() * W * 0.85;
          }
        }
        drawSakuraPetal(p.x, p.y, p.size, p.rot, p.flip, p.alpha*clamp(petalLevel-i), isLight);
      }

      // 9. True Foreground Canvas (#fg-snow-canvas): Physical Snowbank, Lanterns, Polar Bears, Squirrel & Spray!
      ctx = fgCtx;
      for (let i = 1; i < SNOW_COLS - 1; i++) {
        snowBank[i] += ((snowBank[i - 1] + snowBank[i + 1]) * 0.5 - snowBank[i]) * 0.045;
      }

      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let i = 0; i < SNOW_COLS; i++) {
        ctx.lineTo((i / (SNOW_COLS - 1)) * W, H - snowRise - snowBank[i] * 1.14 - Math.sin(i * 0.15) * 3);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fillStyle = isLight ? "rgba(216, 210, 198, 0.7)" : "rgba(28, 33, 40, 0.72)";
      ctx.fill();

      // Keep the family beside the lit ridge in the closing shot.
      if (fgBear.targetX===null && fgBear.pauseTimer===0 && !prefersReduced) summon=Math.max(0,summon-dt*.3);
      const presence=Math.max(cam.wildlife,summon);
      const denX = Math.min(W*.72, W-118);
      if(cam.wildlife>.02 && !summon) {
        fgBear.x=mix(fgBear.x,denX,drift);
        fgBear.dir=-1;
        if (prefersReduced) fgCub.x=fgBear.x+76;
      }
      // Update Foreground Polar Bear & Cub
      if (fgBear.targetX !== null) {
        const diff = fgBear.targetX - fgBear.x;
        if (Math.abs(diff) > 6) {
          fgBear.dir = diff > 0 ? 1 : -1;
          fgBear.x += fgBear.dir * clamp(Math.abs(diff)*.034,1.8,6.8);
          fgBear.phase += 0.11;
          fgBear.headLift += (0.2 - fgBear.headLift) * 0.1;
        } else {
          fgBear.targetX = null;
          fgBear.digTimer = 75;
          fgBear.pauseTimer = 140;
        }
      } else if (fgBear.pauseTimer > 0) {
        fgBear.pauseTimer--;
        if (fgBear.digTimer > 0) {
          fgBear.digTimer--;
          if (fgBear.digTimer % 7 === 0) {
            const snoutX = fgBear.x + fgBear.dir * 26;
            addSnowAtX(snoutX, -0.5, 2);
            snowSpray.push({
              x: snoutX, y: H - getSnowHeightAtX(snoutX),
              vx: -fgBear.dir * (0.8 + Math.random() * 1.4), vy: -1.5 - Math.random() * 1.8,
              r: 1.4, alpha: 0.88, deposits: true
            });
          }
        } else {
          fgBear.headLift += (0.95 - fgBear.headLift) * 0.07;
          if (fgBear.pauseTimer % 42 === 30) {
            fgBear.breaths.push({ x: fgBear.x + fgBear.dir * 28, y: H - getSnowHeightAtX(fgBear.x) - 24, vx: fgBear.dir * 0.35, vy: -0.4, r: 1.8, alpha: 0.58 });
          }
        }
      } else {
        fgBear.headLift += (0 - fgBear.headLift) * 0.08;
        fgBear.x += fgBear.dir * 0.38;
        fgBear.phase += 0.052;
        if (fgBear.x < 110) fgBear.dir = 1;
        if (fgBear.x > W - 110) fgBear.dir = -1;
        if (Math.floor(fgBear.phase * 10) % 31 === 0) addSnowAtX(fgBear.x, -0.25, 1);
      }

      const desiredCubX = clamp(fgBear.x - fgBear.dir * 76, 36, W - 36);
      fgCub.x = clamp(mix(fgCub.x, desiredCubX, .04), 36, W - 36);
      fgCub.dir = fgBear.dir;
      if (Math.abs(desiredCubX - fgCub.x) > 4) fgCub.phase += 0.075;

      ctx.save();
      ctx.globalAlpha=presence;
      drawPolarBear(fgCub.x, H - getSnowHeightAtX(fgCub.x) + 4, .58+cam.wildlife*.46, fgCub.dir, fgCub.phase, fgBear.headLift * 0.7, false, isLight);
      drawPolarBear(fgBear.x, H - getSnowHeightAtX(fgBear.x) + 5, .94+cam.wildlife*.72, fgBear.dir, fgBear.phase, fgBear.headLift, fgBear.digTimer > 0, isLight);

      for (let b = fgBear.breaths.length - 1; b >= 0; b--) {
        const br = fgBear.breaths[b];
        br.x += br.vx + globalWind * 0.4;
        br.y += br.vy;
        br.r += 0.07;
        br.alpha -= 0.01;
        if (br.alpha <= 0) { fgBear.breaths.splice(b, 1); continue; }
        ctx.fillStyle = isLight ? `rgba(125,98,55,${br.alpha * 0.55})` : `rgba(242,246,250,${br.alpha})`;
        ctx.beginPath();
        ctx.arc(br.x, br.y, br.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Foreground Squirrel
      fgSquirrel.tailExcited *= 0.95;
      let sqHopLift = 0, sqLeaping = false;
      if (fgSquirrel.targetX !== null) {
        const dSq = fgSquirrel.targetX - fgSquirrel.x;
        if (Math.abs(dSq) > 5) {
          sqLeaping = true;
          fgSquirrel.dir = dSq > 0 ? 1 : -1;
          fgSquirrel.x += fgSquirrel.dir * clamp(Math.abs(dSq)*.04,2.1,8);
          fgSquirrel.hopPhase += 0.22;
          sqHopLift = Math.abs(Math.sin(fgSquirrel.hopPhase)) * 12;
        } else {
          fgSquirrel.targetX = null;
          fgSquirrel.nibbleTimer = 140;
        }
      } else if (fgSquirrel.nibbleTimer > 0) fgSquirrel.nibbleTimer--;
      else fgSquirrel.targetX = Math.max(55, Math.min(W * 0.48, fgSquirrel.x + (Math.random() - 0.48) * 140));

      drawSquirrel(fgSquirrel.x, H - getSnowHeightAtX(fgSquirrel.x) - sqHopLift + 3, 0.78, fgSquirrel.dir, sqLeaping, time * (3 + fgSquirrel.tailExcited * 8), isLight);

      ctx.restore();
      lampPower = clamp((cam.wildlife-.52)*2.1);
      const lamps = lampPower>0 ? [...snowLanterns,{x:denX-63,born:0,hasCone:true,ambient:true}] : snowLanterns;
      lamps.forEach((lt) => {
        ctx.save();
        if (lt.ambient) ctx.globalAlpha=lampPower;
        const ly = H - getSnowHeightAtX(lt.x) + 2;
        const fl = flame(lt.born);
        fire(lt.x,ly-9,fl);
        const glow = ctx.createRadialGradient(lt.x, ly - 7, 1, lt.x, ly - 7, 26);
        glow.addColorStop(0, `rgba(245, 188, 96, ${0.46 * fl})`);
        glow.addColorStop(1, "rgba(245, 188, 96, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(lt.x, ly - 7, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(lt.x, ly - 4, 8.5, Math.PI, 0);
        ctx.closePath();
        ctx.fillStyle = isLight ? "#ffffff" : "rgba(242,245,250,0.92)";
        ctx.fill();
        ctx.fillStyle = `rgba(252,196,92,${0.92 * fl})`;
        ctx.beginPath();
        ctx.arc(lt.x, ly - 5.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
        if (lt.hasCone) drawPineCone(lt.x + 13, ly - 7, 0.72, isLight);
        ctx.restore();
      });

      // Foreground Snowbank Surface
      const bankGrad = ctx.createLinearGradient(0, H - snowRise - 95, 0, H);
      if (isLight) {
        bankGrad.addColorStop(0, "rgba(255, 255, 253, 0.96)");
        bankGrad.addColorStop(1, "rgba(232, 227, 216, 0.98)");
      } else {
        bankGrad.addColorStop(0, "rgba(232, 237, 244, 0.88)");
        bankGrad.addColorStop(0.35, "rgba(184, 195, 208, 0.85)");
        bankGrad.addColorStop(1, "rgba(22, 27, 34, 0.96)");
      }
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let i = 0; i < SNOW_COLS; i++) ctx.lineTo((i / (SNOW_COLS - 1)) * W, H - snowRise - snowBank[i]);
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fillStyle = bankGrad;
      ctx.fill();

      ctx.beginPath();
      for (let i = 0; i < SNOW_COLS; i++) {
        const sx = (i / (SNOW_COLS - 1)) * W, sy = H - snowRise - snowBank[i];
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.strokeStyle = isLight ? "rgba(125,98,55,0.35)" : "rgba(255,255,255,0.75)";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      for(const lt of lamps) {
        const strength=flame(lt.born)*(lt.ambient?lampPower:1);
        aura(lt.x,H-getSnowHeightAtX(lt.x),58,"255,149,47",.78*strength,.31);
        aura(lt.x,H-getSnowHeightAtX(lt.x)-4,10,"255,227,142",strength);
      }
      if (snowSpray.length>245) snowSpray.splice(0,snowSpray.length-245);
      // Spray Particles (Snow + Shaken Sakura Petals)
      for (let s = snowSpray.length - 1; s >= 0; s--) {
        const sp = snowSpray[s];
        sp.x += sp.vx + globalWind * 0.25;
        sp.y += sp.vy;
        sp.vy += sp.isPetal ? 0.025 : 0.085;
        sp.vx *= 0.985;
        sp.alpha -= 0.011;
        if (sp.deposits && sp.vy > 0 && sp.y >= H - getSnowHeightAtX(sp.x)) {
          addSnowAtX(sp.x, 0.18, 2);
          snowSpray.splice(s, 1);
          continue;
        }
        if (sp.alpha <= 0 || sp.y > H + 10) {
          snowSpray.splice(s, 1);
          continue;
        }
        if (sp.depth>.78) aura(sp.x,sp.y,sp.r*2.1,"218,233,245",sp.alpha*.6);
        if (sp.isPetal) drawSakuraPetal(sp.x, sp.y, sp.r, (sp.rot || 0) + time * 2, time * 3, sp.alpha, isLight);
        else if (sp.dendritic) drawDendriticCrystal(sp.x, sp.y, sp.r, sp.rot || 0, `rgba(${snowRgb}, ${sp.alpha})`);
        else {
          ctx.fillStyle = isLight ? `rgba(110,122,136,${sp.alpha})` : `rgba(248,250,253,${sp.alpha})`;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (lgRenderFrame && !cinema) lgRenderFrame(canvas, isLight);
      if (prefersReduced) fx.refresh();
      else if (cinema || !document.documentElement.classList.contains("lg-webgl-active")) fx.frame(now,cinema && Boolean(grip||flight));

      if (!prefersReduced) wakeWorld();
    }
    // A background tab can be snapshotted before the browser allows animation frames.
    if (document.hidden) renderWorld(performance.now(), true);
    else wakeWorld();
  }

  /* =========================================================================
     2. INTERACTIVE MAJOR VISUALIZATION LABORATORY (#major-lab-canvas)
        4 Live Interactive Simulations Matching Hengyan's Core Disciplines
     ========================================================================= */
  function initMajorLab() {
    const canvas = document.getElementById("major-lab-canvas");
    const slider = document.getElementById("lab-slider");
    if (!canvas || !slider) return;
    const ctx = canvas.getContext("2d");
    let lt=0, width=300, inView=false, raf=0, last=0, value=labSliderValue, velocity=0, previous=-1;
    let probe=null;
    const metricPill=byId("lab-metric-pill");
    function metric(text) {
      const result=(currentLang==="zh"?"模拟演示 · ":"Simulation · ")+text;
      if(metricPill.textContent!==result) metricPill.textContent=result;
    }
    wakeLab=()=>{
      if (inView && !cinema && !document.hidden && !raf) raf=requestAnimationFrame(drawLabFrame);
    };
    new IntersectionObserver(([entry])=>{
      inView=entry.isIntersecting;
      if(!inView) { cancelAnimationFrame(raf); raf=0; }
      wakeLab();
    }).observe(canvas);
    new ResizeObserver(([entry])=>{
      width=Math.max(1,entry.contentRect.width);
      const ratio=Math.min(devicePixelRatio,2);
      canvas.width=Math.round(width*ratio);canvas.height=230*ratio;
      ctx.setTransform(ratio,0,0,ratio,0,0);
      wakeLab();
    }).observe(canvas);
    document.addEventListener("visibilitychange",wakeLab);
    motion.addEventListener("change",wakeLab);
    const sample=e=>{probe={x:e.offsetX,y:e.offsetY*230/canvas.clientHeight};wakeLab();};
    canvas.addEventListener("pointermove",sample,{passive:true});
    canvas.addEventListener("pointerdown",sample);
    canvas.addEventListener("pointerleave",()=>{probe=null;wakeLab();});
    function drawLabFrame(now) {
      raf=0;
      if (!inView || cinema || document.hidden || activeReader) return;
      const dt=clamp((now-last)/1000,0,.04);
      last=now;
      if (motion.matches || previous!==activeLabIdx) {
        value=labSliderValue;velocity=0;previous=activeLabIdx;
      } else {
        // Exact critically damped step, independent of input event frequency.
        const delta=value-labSliderValue, k=velocity+delta*19, decay=Math.exp(-19*dt);
        velocity=(velocity-k*19*dt)*decay;
        value=labSliderValue+(delta+k*dt)*decay;
        if(Math.abs(value-labSliderValue)<.01) {value=labSliderValue;velocity=0;}
      }
      const w=width,h=230;
      if (!motion.matches) lt+=dt*1.8;
      const ink="#f1eadd", muted="#a2babf",bronze="#fac381",red="#ff8361",frost="#89dce9";
      const v=value;
      ctx.fillStyle="#071721"; ctx.fillRect(0,0,w,h);
      ctx.textAlign="left";ctx.font="10px monospace";
      ctx.lineWidth=.5;ctx.strokeStyle="#91c8d633";ctx.beginPath();
      for(let x=10;x<w;x+=20) {
        ctx.moveTo(x,0);ctx.lineTo(x,h);
        ctx.fillStyle="#c2d8d988";ctx.fillRect(x,0,1,x%100===10?6:3);
      }
      for(let y=10;y<h;y+=20){ctx.moveTo(0,y);ctx.lineTo(w,y);}
      ctx.stroke();
      ctx.fillStyle=frost;ctx.fillText("0"+(activeLabIdx+1)+" / 04",10,15);
      ctx.save();
      ctx.shadowBlur=4;ctx.shadowColor="#69dbf54d";
      let reading;
      function mark(x,y,label) { reading={x,y,label}; }
      if (activeLabIdx === 0) {
        // LAB 1: Generative RecSys OneRec Session Attention & Recall@20 Lift
        const align = v / 100;
        const weights=[(1-align)*.42,(1-align)*.58,align];
        const seqNodes = ["Item t-3", "Item t-2", "Item t-1", "Session", "OneRec"];
        const startX = 30, gap = (w - 60) / (seqNodes.length - 1);
        const midY = 74;

        // Draw curved attention arcs from history -> OneRec token
        for (let i = 0; i < 3; i++) {
          const x0 = startX + i * gap;
          const x1 = startX + 4 * gap;
          const attn = weights[i];
          ctx.beginPath();
          ctx.moveTo(x0, midY - 12);
          ctx.quadraticCurveTo((x0 + x1) * 0.5, 16 - i * 4, x1, midY - 12);
          ctx.strokeStyle = i === 2 ? red : bronze;
          ctx.globalAlpha = 0.25 + attn * 0.7;
          ctx.lineWidth = 1 + attn * 2.8;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        seqNodes.forEach((lbl, i) => {
          const x = startX + i * gap;
          ctx.beginPath();
          ctx.arc(x, midY, i === 4 ? 13 : 9, 0, Math.PI * 2);
          ctx.fillStyle = i === 4 ? red : i === 3 ? bronze : "transparent";
          ctx.fill();
          ctx.strokeStyle = i >= 3 ? ink : bronze;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = muted;
          ctx.font = "10px monospace";
          ctx.textAlign = "center";
          ctx.fillText(w<310?["t−3","t−2","t−1","S","R"][i]:lbl, x, midY + 26);
        });

        const bar=w-44;
        let offset=22;
        ctx.textAlign="left";
        weights.forEach((v,i)=>{
          ctx.fillStyle=[frost,bronze,red][i];
          ctx.fillRect(offset,152,bar*v,18);
          ctx.fillText("t−"+(3-i)+"  "+(100*v).toFixed(0)+"%",22+i*bar/3,200);
          if(probe&&probe.x>=offset&&probe.x<=offset+bar*v)mark(offset+bar*v/2,150,seqNodes[i]+" "+(v*100).toFixed(1)+"%");
          offset+=bar*v;
        });
        metric(tr("最近一次点击的权重 ","Last item weight ")+Math.round(align*100)+"%");
      } else if (activeLabIdx === 1) {
        // LAB 2: Causal Symlet-4 Wavelet Decomposition (D1, D2, D3) & Tail Warning
        const stress = v / 100;
        const bands = [
          { name: "D1 High-Freq", y: 52, freq: 0.14, amp: 14 * (0.4 + stress * 0.7), col: frost },
          { name: "D2 Mid Spillover", y: 116, freq: 0.055, amp: 18 * (0.3 + stress * 0.9), col: bronze },
          { name: "D3 Tail Risk", y: 180, freq: 0.022, amp: 20 * stress, col: red }
        ];
        // Draw strict causal boundary vertical line (zero look-ahead)
        const cutX = w * 0.78;
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = red;
        ctx.beginPath();
        ctx.moveTo(cutX, 16);
        ctx.lineTo(cutX, h - 16);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = red;
        ctx.font = "10px monospace";
        ctx.fillText("t (Causal Lock)", cutX - 88, 22);

        bands.forEach((b, idx) => {
          ctx.fillStyle = muted;
          ctx.fillText(b.name, 14, b.y - 16);
          ctx.beginPath();
          for (let x = 14; x <= cutX; x += 3) {
            const shockEnv = Math.exp(-Math.pow((x - cutX * 0.76) / 68, 2)) * stress;
            const y = b.y + Math.sin(x * b.freq + lt * (1.2 - idx * 0.3)) * b.amp * (0.45 + shockEnv * 1.15);
            if (x === 14) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          if(probe && clamp(Math.round((probe.y-52)/64),0,2)===idx) {
            const px=clamp(probe.x,14,cutX);
            const dy=Math.sin(px*b.freq+lt*(1.2-idx*.3))*b.amp*(.45+Math.exp(-(((px-cutX*.76)/68)**2))*stress*1.15);
            mark(px,b.y+dy,"D"+(idx+1)+"  "+(dy/20).toFixed(3)+" a.u.");
          }
          ctx.strokeStyle = b.col;
          ctx.lineWidth = idx === 2 ? 1.8 : 1.25;
          ctx.stroke();
        });

        metric(tr("模拟冲击强度 ","Synthetic shock ")+Math.round(stress*100)+"%");
      } else if (activeLabIdx === 2) {
        const alpha=clamp(v/100);
        const count=Math.round(alpha*100);
        const start=18, gap=(w-36)/20;
        for(let i=0;i<100;i++){
          const x=start+i%20*gap,y=44+Math.floor(i/20)*25;
          ctx.fillStyle=i<count?frost:bronze;
          ctx.fillRect(x,y,gap*.75,17);
          if(probe&&Math.abs(probe.x-x)<gap/2&&Math.abs(probe.y-y)<12)mark(x,y,(i<count?"Elevator":"Rocket")+" · 1 Mt");
        }
        ctx.fillStyle=frost;ctx.fillText("Elevator  "+count+" Mt",20,196);
        ctx.fillStyle=bronze;ctx.fillText("Rocket  "+(100-count)+" Mt",w*.55,196);
        metric(tr("每格一百万吨 · 电梯 ","1 Mt per square · elevator ")+count+"% / "+tr("火箭 ","rocket ")+(100-count)+"%");
      } else {
        // LAB 4: MATLAB Butterworth Bilinear IIR Low-Pass Filter & Voice Spectrum
        const fp = Math.round(v); // 600..3200 Hz
        const padL = 42, padB = 28, padT = 22, padR = 20;
        const pw = w - padL - padR, ph = h - padT - padB;

        ctx.strokeStyle = muted;
        ctx.beginPath();
        ctx.moveTo(padL, padT);
        ctx.lineTo(padL, h - padB);
        ctx.lineTo(w - padR, h - padB);
        ctx.stroke();

        // Draw simulated original vs. filtered voice FFT spectrum bars
        if (probe) {
          const u=clamp((probe.x-padL)/pw);
          const gain=1/Math.sqrt(1+(4000*u/fp)**10);
          mark(padL+u*pw,h-padB-gain*ph*.92,Math.round(u*4000)+" Hz · "+(20*Math.log10(gain)).toFixed(1)+" dB");
        }
        const numBins = 44;
        for (let i = 0; i < numBins; i++) {
          const freq = (i / numBins) * 4000;
          const rawMag = Math.exp(-Math.pow((freq - 420) / 600, 2)) * 0.72 + Math.exp(-Math.pow((freq - 1750) / 520, 2)) * 0.45 + 0.08 * Math.abs(Math.sin(i * 1.9 + lt));
          const butterH = 1 / Math.sqrt(1 + Math.pow(freq / Math.max(200, fp), 10));
          const bx = padL + (i / numBins) * pw;
          const bw = pw / numBins - 2;

          ctx.fillStyle = "rgba(147,179,196,0.22)";
          ctx.fillRect(bx, h - padB - rawMag * ph, bw, rawMag * ph);

          ctx.fillStyle = bronze;
          ctx.fillRect(bx, h - padB - rawMag * butterH * ph, bw, rawMag * butterH * ph);
        }

        // Overlay Butterworth |H(e^jω)| magnitude curve
        ctx.beginPath();
        for (let k = 0; k <= 80; k++) {
          const freq = (k / 80) * 4000;
          const mag = 1 / Math.sqrt(1 + Math.pow(freq / Math.max(200, fp), 10));
          const px = padL + (k / 80) * pw;
          const py = h - padB - mag * ph * 0.92;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = red;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = muted;
        ctx.font = "10px monospace";
        ctx.fillText("0 Hz", padL, h - 8);
        ctx.fillText(`Fp=${fp}Hz`, padL + (fp / 4000) * pw - 20, padT + 10);
        ctx.fillText("4000 Hz (Nyquist)", w - 118, h - 8);

        metric(`Fp = ${fp} Hz · fs = 8,000 Hz`);
      }

      ctx.restore();
      if (reading) {
        const {x,y,label}=reading;
        ctx.strokeStyle="#b5f5ffb0";ctx.lineWidth=.8;ctx.setLineDash([3,4]);
        ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();
        ctx.setLineDash([]);ctx.fillStyle="#fff5db";ctx.beginPath();ctx.arc(x,y,3,0,7);ctx.fill();
        const size=ctx.measureText(label).width+16;
        const tx=clamp(x-size/2,2,w-size-2),ty=y<40?y+12:y-31;
        ctx.fillStyle="#d6eeea";ctx.fillRect(tx,ty,size,20);
        ctx.fillStyle="#091b23";ctx.fillText(label,tx+8,ty+14);
      }
      if (!motion.matches && (activeLabIdx===1 || activeLabIdx===3 || value!==labSliderValue)) wakeLab();
    }
    slider.addEventListener("input", () => {
      labSliderValue=Number(slider.value);
      labValues[activeLabIdx]=labSliderValue;
      byId("lab-slider-val").textContent=labSliderValue+DATA[currentLang].about.labs[activeLabIdx].unit;
      slider.setAttribute("aria-valuetext",byId("lab-slider-val").textContent);
      wakeLab();
    });
    wakeLab();
  }

  function renderMajorLabUI(d) {
    const labs = d.about.labs;
    if (!labs) return;
    document.getElementById("lab-heading").textContent = d.about.labHeading;
    const tabsEl = document.getElementById("lab-tabs");
    tabsEl.innerHTML = labs
      .map((l, idx) => `<button class="lab-tab-btn ${idx === activeLabIdx ? "active" : ""}" aria-pressed="${idx===activeLabIdx}" data-lab-idx="${idx}">${l.tab}</button>`)
      .join("");

    tabsEl.querySelectorAll(".lab-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => selectMajorLab(Number(btn.getAttribute("data-lab-idx"))));
    });

    const spec = labs[activeLabIdx];
    document.getElementById("lab-title").textContent = spec.title;
    byId("lab-caption").textContent = (inkEdition && spec.inkCaption) || spec.caption;
    document.getElementById("lab-slider-name").textContent = spec.sliderLabel;
    const slider = document.getElementById("lab-slider");
    slider.min = spec.min;
    slider.max = spec.max;
    slider.value = labValues[activeLabIdx] ?? spec.val;
    labSliderValue=Number(slider.value);
    slider.setAttribute("aria-valuetext", labSliderValue+spec.unit);
    if(!inkEdition){
      byId("lab-number").textContent="0"+(activeLabIdx+1)+" / 04";
      byId("reset-lab").textContent=tr("复位","Reset");
      byId("lab-source").textContent=tr(["推荐系统实习 ↓","论文方法 ↗","月球运输项目 ↗","语音处理项目 ↗"],
        ["Recommendation internship ↓","Research methods ↗","Lunar logistics ↗","Voice processing ↗"])[activeLabIdx];
    }
    tuneControls();
    document.getElementById("lab-slider-val").textContent = `${labSliderValue}${spec.unit}`;

    wakeLab();
    document.querySelectorAll(".coord-row").forEach((row, idx) => {
      row.classList.toggle("active", idx === activeLabIdx);
      row.setAttribute("aria-pressed",String(idx === activeLabIdx));
    });
  }

  function selectMajorLab(idx) {
    const restore=byId("lab-tabs").contains(document.activeElement);
    if (idx!==3 && playing) {playing.stop();playing=null;soundFilter=null;}
    activeLabIdx = idx;
    renderMajorLabUI(DATA[currentLang]);
    if(restore) byId("lab-tabs").children[idx].focus({preventScroll:true});
  }

  /* =========================================================
     3. CAMERA HUD, REAL FIGURE LIGHTBOX & EDITORIAL RENDERING
     ========================================================= */
  function updateCameraHudActive(idx) {
    document.querySelectorAll(".cam-node").forEach((btn, i) => {
      btn.classList.toggle("active", i === idx);
      if (i===idx) btn.setAttribute("aria-current","step");
      else btn.removeAttribute("aria-current");
    });
    document.querySelectorAll(".nav-index a").forEach((a,i)=>{
      a.classList.toggle("active",i+1===idx);
      if(i+1===idx)a.setAttribute("aria-current","location");
      else a.removeAttribute("aria-current");
    });
    if (lgSyncNavIndicator) lgSyncNavIndicator();
    updateCinemaUI();
  }

  let journey = 0;
  function stopJourney() { cancelAnimationFrame(journey); journey=0; }

  function travel(el) {
    stopJourney();
    const from=scrollY, start=performance.now();
    const end=()=>clamp(el.offsetTop-66,0,document.documentElement.scrollHeight-innerHeight);
    const duration=clamp(700+Math.abs(end()-from)*.085,760,1750);
    function glide(now) {
      const u=motion.matches?1:clamp((now-start)/duration);
      scrollTo({top:mix(from,end(),u*u*u*(10+u*(-15+6*u))),behavior:"instant"});
      journey=u<1?requestAnimationFrame(glide):0;
    }
    journey=requestAnimationFrame(glide);
  }

  function renderCameraHud(d) {
    const hud = document.getElementById("camera-hud");
    if (!hud || !d.cameraShots) return;
    const bevel=hud.querySelector(".facet");
    hud.innerHTML = d.cameraShots
      .map(
        (s, i) => `
      <button class="cam-node ${i === activeShotIdx ? "active" : ""}" data-target="${s.target}" aria-label="${s.label}">
        <span class="cam-node-label">${s.label}</span>
        <span class="cam-node-dot"></span><span class="camera-numeral" aria-hidden="true">${roman[i]}</span>
      </button>
    `
      )
      .join("");

    if (bevel) hud.append(bevel);
    hud.querySelectorAll(".cam-node").forEach((btn,i) => {
      btn.addEventListener("click", () => {
        const el = document.querySelector(btn.getAttribute("data-target"));
        if (cinema) inkDirector.select(i);
        else if (el) travel(el);
      });
    });

    updateCameraHudActive(activeShotIdx);
    document.querySelectorAll("[data-shot-tag]").forEach((el) => {
      const idx = Number(el.getAttribute("data-shot-tag"));
      if (d.cameraShots[idx]) el.textContent = d.cameraShots[idx].tag;
    });
  }

  // One history entry for the reader, including when following “next project”.
  let returnFocus, readerOrigin, lastControl, turnFilm, activeReader="", background=[];
  // WebKit does not focus every button on pointer activation.
  document.addEventListener("click",event=>{
    if(activeReader)return;
    const button=event.target.closest("button,[role=button]");
    if(!button)return;
    lastControl=button;
    setTimeout(()=>{if(lastControl===button)lastControl=null;},0);
  },true);
  const parentSection=key=>key==="paper"?"publications":"projects";
  function markReader(key) {
    if(location.hash!=="#"+key){
      const state={portfolioReader:true,canReturn:!activeReader || !!history.state?.canReturn};
      try{history[activeReader?"replaceState":"pushState"](state,"","#"+key);}catch{}
    }
    activeReader=key;
  }
  function syncReader(){
    const key=location.hash.slice(1);
    if(activeReader===key)return;
    const item=DATA[currentLang].projects.items.find(w=>"project-"+w.id===key);
    if(!item && key!=="paper") {
      if(activeReader)hideReader();
      return;
    }
    if(!activeReader && !history.state?.canReturn){
      const section=byId(parentSection(key));
      if(section)section.scrollIntoView({behavior:"instant",block:"start"});
      if(item&&!inkEdition)showReel(DATA[currentLang].projects.items.indexOf(item));
    }
    if(item)openWorkModal(item.id);
    else openPaperModal();
  }
  function openModal(kickerText, bodyHtml, key) {
    const backdrop=byId("modal-backdrop"), body=byId("modal-body"), film=key!=="paper";
    if(!backdrop||!body)return;
    if (!activeReader) {
      if(!history.state?.portfolioReader||!readerOrigin){
        returnFocus=lastControl || document.activeElement;
        readerOrigin={y:scrollY,url:location.href};
      }
      background=[...document.querySelectorAll("main,.masthead,.colophon,.camera-hud,.snow-whisper,#snow-hit-zone,.skip,#street-top-droplet")].filter(el=>!el.inert);
      background.forEach(el=>el.inert=true);
    }
    if(playing){playing.stop();playing=null;soundFilter=null;}
    markReader(key);
    byId("modal-kicker").textContent=kickerText;
    backdrop.classList.toggle("film-open",film);
    turnFilm=null;
    body.innerHTML=bodyHtml;
    backdrop.inert=false;
    backdrop.classList.add("open");
    document.body.style.overflow="hidden";
    document.querySelector(".modal-sheet").scrollTo({top:0,behavior:"instant"});
    byId("modal-close-btn").focus({preventScroll:true});
    const heading=body.querySelector("h2");
    heading.id="reader-title";
    backdrop.setAttribute("aria-labelledby","reader-title");
    body.querySelectorAll(".modal-figure-card,.paper-facsimile").forEach(keyboardCard);
    const paper=body.querySelector(".paper-facsimile");
    if (paper) paper.onclick=()=>openImageLightbox(paper.src,paper.alt);
    byId("reader-share").onclick=()=>{
      const url=new URL(location.protocol==="file:"?"https://lawhayee-bit.github.io/"+(inkEdition?"ink.html":""):location.href);
      url.search="";
      url.searchParams.set("lang",currentLang);
      url.hash=key;
      copyText(url.href,tr("已复制本页链接","Link copied"));
    };
  }
  function hideReader() {
    const backdrop=byId("modal-backdrop");
    if(!activeReader)return;
    const section=parentSection(activeReader);
    fx.closeFilm();
    activeReader="";
    wakeWorld();wakeLab();
    if(byId("plate-view").open)byId("plate-view").close();
    backdrop.inert=true;
    backdrop.classList.remove("open");
    backdrop.setAttribute("aria-labelledby","modal-kicker");
    turnFilm=null;
    background.forEach(el=>el.inert=false);
    background=[];
    if (playing){playing.stop();playing=null;soundFilter=null;}
    setTimeout(()=>{if(!activeReader)byId("modal-body").replaceChildren();},340);
    document.body.style.overflow="";
    // A fragment navigation may run its own scroll/focus steps after popstate.
    const origin=readerOrigin;
    const trigger=returnFocus;
    const reposition=origin&&origin.url===location.href;
    const root=document.documentElement;
    if(reposition)root.classList.add("resuming");
    const restore=()=>{
      if(activeReader||origin!==readerOrigin)return;
      if(reposition&&location.href===origin.url)scrollTo({top:origin.y,behavior:"instant"});
      if(trigger&&trigger.isConnected&&trigger!==document.body){
        trigger.focus({preventScroll:true});
      }else{
        const target=byId(section);
        if(target){target.tabIndex=-1;target.focus({preventScroll:true});}
      }
    };
    restore();
    requestAnimationFrame(()=>{
      restore();
      root.classList.remove("resuming");
    });
  }
  function closeModal() {
    if(!activeReader)return;
    if(history.state?.portfolioReader && history.state.canReturn){
      history.back();
      return;
    }
    const section=parentSection(activeReader);
    try{history.replaceState(null,"","#"+section);}catch{}
    hideReader();
    byId(section)?.scrollIntoView({block:"start",behavior:"instant"});
  }
  function openImageLightbox(src, title) {
    const dialog=byId("plate-view"), zoom=byId("plate-zoom");
    byId("plate-title").textContent=title;
    const img=zoom.querySelector("img");
    img.src=src; img.alt=title;
    zoom.setAttribute("aria-pressed","false");
    zoom.setAttribute("aria-label",currentLang==="zh"?"切换原件缩放":"Toggle zoom");
    dialog.showModal();
    document.body.style.overflow="hidden";
    zoom.parentElement.scrollTo(0,0);
    if (!motion.matches) dialog.animate([{opacity:0,transform:"scale(.89)"},{opacity:1,transform:"scale(1)"}],{duration:390,easing:"cubic-bezier(.2,.8,.2,1)"});
  }
  function keyboardCard(el) {
    el.tabIndex=0;el.setAttribute("role","button");
    el.onkeydown=e=>{if(e.key==="Enter" || e.key===" ") { e.preventDefault(); el.click(); }};
  }
  function initPlate(){
    const dialog=byId("plate-view"), zoom=byId("plate-zoom");
    let closing=false;
    async function dismiss(){
      if (closing) return;
      closing=true;
      if(!motion.matches) await dialog.animate([{opacity:1},{opacity:0,transform:"scale(.93)"}],{duration:210,easing:"ease-in"}).finished;
      dialog.close();closing=false;
      if(!byId("modal-backdrop").classList.contains("open")) document.body.style.overflow="";
    }
    byId("plate-close").onclick=dismiss;
    dialog.oncancel=e=>{e.preventDefault(); dismiss();};
    dialog.onclick=e=>{if(e.target===dialog) dismiss();};
    zoom.onclick=e=>{
      const rect=zoom.getBoundingClientRect(),view=zoom.parentElement;
      const u=e.detail?(e.clientX-rect.left)/rect.width:.5;
      const v=e.detail?(e.clientY-rect.top)/rect.height:.5;
      zoom.setAttribute("aria-pressed", String(zoom.getAttribute("aria-pressed")!=="true"));
      view.scrollTo(zoom.offsetWidth*u-view.clientWidth*.5,zoom.offsetHeight*v-view.clientHeight*.5);
      if(!motion.matches) zoom.animate([{opacity:.55},{opacity:1}],{duration:250});
    };
  }

  // The image and its controls share the same two-to-one coordinate system.
  function filmMarkup(id) {
    const film=DATA.films[id], lang=currentLang==="zh"?0:1;
    const actions={
      chia:tr(["和人分着吃","带回家吃","趁热吃"],["Share it","Take it home","Eat it hot"]),
      sync:tr(["留左稿","两份都留","留右稿"],["Keep left","Keep both","Keep right"]),
      canteen:tr(["查看餐盘","模拟扫描"],["See tray","Simulate scan"])
    };
    const tool=actions[id] ? actions[id].map((label,i)=>`<button data-act="${i}" aria-pressed="false">${label}</button>`).join("") :
      (id==="voice" ? `<button id="film-sound">▷ ${tr("试听合成音","Play tone")}</button>` : `<label for="film-range">${tr("电梯份额","Lift share")}</label>`)+
      `<input type="range" id="film-range" aria-label="${id==="voice"?tr("截止频率","Cutoff"):tr("电梯份额","Lift share")}" ${id==="voice"?'min="600" max="3200" step="50" value="1200"':'min="0" max="100" value="92"'}>`;
    return `<section class="feature" data-film="${id}">
      <div class="film-pan" id="film-pan"><div class="still" id="still">
        <img src="assets/views/${id}.webp" width="1774" height="887" alt="${film.title[lang]}" draggable="false">
        <div class="film-air" aria-hidden="true"></div><i class="cue-light" aria-hidden="true"></i>
        ${film.points.map(([x,y],i)=>`<button class="film-point" data-point="${i}" style="left:${x}%;top:${y}%" aria-label="${film.points[i][2+lang]}" aria-pressed="false"><span>${film.points[i][2+lang]}</span></button>`).join("")}
      </div></div>
      <div class="film-title"><small>0${Object.keys(DATA.films).indexOf(id)+1}　/　05　·　${film.sub[lang]}</small><h2>${film.title[lang]}</h2></div>
      <div class="film-caption">
        <p id="subtitle" aria-live="polite">${film.opening[lang]}</p>
        <div class="film-jumps">${film.points.map((p,i)=>`<button data-jump="${i}" aria-pressed="false">${p[lang+2]}</button>`).join("")}</div>
      </div>
    </section>
    <div class="film-desk">
      <div class="prism" id="film-tools">${tool}</div>
      <div class="result" id="film-result" role="status"></div>
        <div class="film-turns" id="film-turns" role="group" aria-label="${tr("项目导航","Browse projects")}">
          <button data-sibling="-1" aria-label="${tr("上一件作品","Previous project")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button>
          <button id="to-notes">${tr("翻阅项目档案","Read project notes")} ↓</button>
          <button data-sibling="1" aria-label="${tr("下一件作品","Next project")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>
        </div>
    </div>`;
  }

  function wireFilm(id){
    const pan=byId("film-pan"), stage=byId("still"), text=byId("subtitle"), tool=byId("film-tools");
    const film=DATA.films[id], out=byId("film-result"), points=stage.querySelectorAll(".film-point");
    const center=(x,animate)=>pan.scrollTo({left:x*stage.offsetWidth/100-pan.clientWidth/2,behavior:animate&&!motion.matches?"smooth":"instant"});
    center(50,false);
    let currentPoint=-1;
    function cue(i){
      currentPoint=i;
      const point=film.points[i];
      text.textContent=tr(point[4],point[5]);
      center(point[0],true);
      stage.style.setProperty("--x",point[0]+"%");
      stage.style.setProperty("--y",point[1]+"%");
      stage.classList.add("lit");
      points.forEach((el,j)=>el.setAttribute("aria-pressed",String(i===j)));
      document.querySelectorAll(".film-jumps button").forEach((el,j)=>el.setAttribute("aria-pressed",String(i===j)));
      if(!motion.matches) text.animate([{opacity:.12,translate:"0 8px"},{opacity:1,translate:"0 0"}],{duration:430});
    }
    points.forEach((el,i)=>el.onclick=()=>cue(i));
    turnFilm=direction=>cue(currentPoint<0?(direction<0?2:0):(currentPoint+direction+3)%3);
    document.querySelectorAll(".film-jumps button").forEach((el,i)=>el.onclick=()=>cue(i));
    byId("to-notes").onclick=()=>{
      byId("film-notes").scrollIntoView({block:"start",behavior:motion.matches?"instant":"smooth"});
      byId("film-notes").focus({preventScroll:true});
    };
    const responses={
      chia:tr(["你选了分享。假如只问口味，这个一起吃的人就从问卷里消失了。","带回家，路程也成了口感的一部分。","趁热吃。原来等待多久，也会改变一份回答。"],["A question about flavour alone would miss the other person.","On the way home, distance becomes part of the taste.","Time spent waiting changes the answer."]),
      sync:tr(["左稿　「他回来了。」","保留两份　「他回来了。」　「他回来了？」","右稿　「他回来了？」"],["Left · He came back.","Both · He came back. / He came back?","Right · He came back?"]),
      canteen:tr(["试试扫描，看看系统需要记录什么。","示意识别　米饭、蔬菜。画面只取餐盘区域。"],["Try a scan to see what the system needs.","Illustration · Rice and vegetables. Only the tray is in frame."])
    };
    const prompts={
      chia:tr("如果现在轮到你填这张问卷呢？","Your turn to answer the survey."),
      sync:tr("两份稿子都改过。你怎样处理这次冲突？","Both copies changed. Which would you keep?"),
      canteen:responses.canteen[0]
    };
    if(responses[id]){
      out.textContent=prompts[id];
      const choices=tool.querySelectorAll("button");
      choices.forEach((b,i)=>b.onclick=()=>{
        choices.forEach(el=>el.setAttribute("aria-pressed",String(el===b)));
        cue(id==="canteen"?1:i);
        stage.classList.toggle("scan",id==="canteen"&&i===1);
        out.textContent=responses[id][i];
      });
    } else {
      const range=byId("film-range");
      function adjust(){
        const n=Number(range.value);
        if(id==="mcm"){
          out.textContent=tr(`电梯 ${n}%　火箭 ${100-n}%　·　报告方案为 92% 与 8%`,`Lift ${n}% · Rocket ${100-n}% · Study split 92 / 8`);
          stage.style.setProperty("--share",n/100);
        } else {
          out.textContent=tr("低通截止频率　","Low-pass cutoff　")+n+" Hz";
          if(soundFilter) soundFilter.frequency.setTargetAtTime(n,audioClock.currentTime,.018);
        }
      }
      range.oninput=adjust;
      adjust();
      if(id==="voice") byId("film-sound").onclick=()=>{
        cue(2);
        playTone(Number(range.value));
      };
    }
    tool.onpointermove=e=>{
      if(motion.matches)return;
      const r=tool.getBoundingClientRect();
      tool.style.setProperty("--angle-glass",(e.clientX-r.left)/r.width*290+"deg");
    };
  }

  function adjacentFilm(step) {
    if(!activeReader.startsWith("project-"))return;
    const items=DATA[currentLang].projects.items;
    const i=items.findIndex(item=>"project-"+item.id===activeReader);
    openWorkModal(items[(i+step+items.length)%items.length].id,step);
  }

  function openWorkModal(id, direction=0) {
    const d = DATA[currentLang];
    const item = d.projects.items.find((x) => x.id === id);
    if (!item) return;

    const galleryHtml =
      item.gallery && item.gallery.length
        ? `
      <div class="modal-subhead">${currentLang==="zh"?"项目图表 · 点击放大":"Figures · Click to enlarge"}</div>
      <div class="modal-figures-grid">
        ${item.gallery
          .map(
            (g) => `
          <div class="modal-figure-card" data-zoom-src="${g.img}" data-zoom-title="${g.cap}">
            <img src="${g.img}" ${sizeOf(g.img)} alt="" loading="lazy" />
            <div class="plate-micro-caption">${g.cap}</div>
          </div>
        `
          )
          .join("")}
      </div>
    `
        : "";

    const html = `
      <div style="font-family:var(--font-mono);font-size:0.74rem;color:var(--ink-muted);margin-bottom:8px;">${item.date}</div>
      <h2 class="manuscript-title" style="margin-bottom:8px;">${item.title}</h2>
      <p style="font-family:var(--font-display);font-style:italic;color:var(--accent-bronze);margin-bottom:18px;">${item.role}</p>
      <p class="manuscript-narrative" style="margin-bottom:10px;">${item.essay}</p>

      ${item.plateCaption ? '<p class="plate-micro-caption">'+item.plateCaption+'</p>' : ''}
      ${galleryHtml}

      <h3 class="modal-subhead">${item.archTitle}</h3>
      <div class="modal-stages">
        ${item.stages
          .map(
            (s) => `
          <div class="modal-stage">
            <div class="modal-stage-num">${s.num}</div>
            <div class="modal-stage-title">${s.title}</div>
            <div class="modal-stage-desc">${s.desc}</div>
          </div>
        `
          )
          .join("")}
      </div>

      <h3 class="modal-subhead">${item.specTitle}</h3>
      <dl class="specs">
        ${item.spec.map(([key,value])=>`<div><dt>${key}</dt><dd>${value}</dd></div>`).join("")}
      </dl>
    `;
    const next=d.projects.items[(d.projects.items.indexOf(item)+1)%d.projects.items.length];
    const controls=`<div class="reader-end"><button id="read-again">${tr("回到场景 ↑","Back to scene ↑")}</button>
        <button id="read-next">${tr("下一件作品","Next project")} · ${tr(...DATA.films[next.id].title)} →</button></div>`;
    openModal(item.index, filmMarkup(id)+'<article id="film-notes" tabindex="-1">'+html+controls+'</article>',"project-"+id);
    byId("read-next").onclick=()=>adjacentFilm(1);
    document.querySelectorAll("[data-sibling]").forEach(b=>{
      const step=Number(b.dataset.sibling);
      const items=d.projects.items;
      const target=items[(items.indexOf(item)+step+items.length)%items.length];
      b.title=b.getAttribute("aria-label")+" · "+tr(...DATA.films[target.id].title);
      b.setAttribute("aria-label",b.title);
      b.onclick=()=>adjacentFilm(step);
    });
    byId("read-again").onclick=()=>{
      document.querySelector(".modal-sheet").scrollTo({top:0,behavior:motion.matches?"instant":"smooth"});
      byId("modal-close-btn").focus({preventScroll:true});
    };
    wireFilm(id);
    fx.openFilm(lastControl || document.activeElement,direction);

    document.querySelectorAll(".modal-figure-card").forEach((c) => {
      c.addEventListener("click", () => {
        openImageLightbox(c.getAttribute("data-zoom-src"), c.getAttribute("data-zoom-title"));
      });
    });
  }

  function openPaperModal() {
    const d = DATA[currentLang];
    const p = d.publications.paper;
    const html = `
      <h2 class="manuscript-title">${p.title}</h2>
      <p class="manuscript-sub">${p.sub}</p>
      <p class="manuscript-authors">${p.authorsHtml}</p>
      <div class="reader-links"><a href="https://doi.org/10.3390/risks14060129" target="_blank" rel="noopener noreferrer">${tr("期刊原文","Publisher page")} ↗</a><button id="reader-bib">${p.btnBib}</button></div>
      <p class="manuscript-narrative">${p.narrative}</p>
      <div class="modal-subhead">${p.modalSubhead}</div>
      <div class="modal-stages">
        ${p.modalStages
          .map(
            (s) => `
          <div class="modal-stage">
            <div class="modal-stage-num">${s.num}</div>
            <div class="modal-stage-title">${s.title}</div>
            <div class="modal-stage-desc">${s.desc}</div>
          </div>
        `
          )
          .join("")}
      </div>
      <div class="modal-subhead">${tr("引用格式 · BibTeX","BibTeX citation")}</div>
      <pre class="archival-pre">${DATA.bibtex}</pre>
      <div class="modal-subhead">${tr("论文首页","First page")} · Risks 2026, 14(6), 129</div>
      <img src="assets/paper-risks.jpg" ${sizeOf("assets/paper-risks.jpg")} alt="Risks 2026 Published First Page" class="paper-facsimile" loading="lazy" />
    `;
    openModal(p.modalKicker, html,"paper");
    byId("reader-bib").onclick=()=>copyText(DATA.bibtex,d.contact.bibCopiedToast);
  }

  // Coordinates are relative to the image, including when the street can be panned.
  const story = () => DATA[currentLang].story;
  // The first deliberate choice, never a hover, changes the following paragraph.
  let firstChoice=-1;
  function recallStreet(){
    const c=story();
    const para=byId("about-essay").querySelector("p");
    const last=document.querySelector('[data-copy="letter"]');
    if(firstChoice<0) {
      para.textContent=DATA[currentLang].about.paragraphs[0];
      last.textContent=c.letter;
      return;
    }
    const person=c.people[firstChoice][4];
    para.textContent=firstChoice===3 ?
      tr("你一下就找到了我。我本来很想把这件事归功于你的好眼力。可是，为什么九个人里，偏偏只有我的书包是亮黄色的？","You picked me. I wanted to credit your sharp eye. Then I remembered that of the nine people on the street, only one had a bright yellow backpack.") :
      tr(`你最先点了「${person}」。倘若这是一部电影，我很愿意跟着这个人再走一段。可你看，镜头还是回到了我身上。拍这部电影的人，恰好也是那个背黄书包的人。`,`Your first choice was “${person}”. I would have liked to follow that story a little further. Yet here we are, back at the yellow backpack. Its owner also happens to be directing this film.`);
    last.textContent=tr(`还记得开场前，你选了「${person}」吗？灯亮了。倘若把摄影机交到你手上，下一场戏会在哪里发生？`,`Remember your first choice, “${person}”? The lights are up. If I handed you the camera now, where would the next scene begin?`);
  }
  let solved = false, currentPerson = -1, pinned = false;
  function writeOpening() {
    const c = story(), answer=solved;
    byId("opening").innerHTML = answer ? c.answer : c.question;
    byId("clue").textContent = answer ? c.read : (finePointer.matches ? c.clue : c.touch);
    byId("stage").classList.toggle("answer", answer);
    if (!motion.matches) byId("opening").animate(
      [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }],
      { duration: 480, easing: "ease-out" });
  }
  function clearPerson() {
    currentPerson = -1;
    pinned = false;
    byId("speech").hidden = true;
    document.querySelectorAll(".actor.selected").forEach(b=>b.classList.remove("selected"));
  }
  function positionSpeech() {
    if (currentPerson < 0) return;
    const el = byId("person-"+currentPerson), bubble = byId("speech");
    const box = el.getBoundingClientRect(), stage = byId("stage").getBoundingClientRect();
    const mid = box.left + box.width/2;
    bubble.hidden = mid<0 || mid>innerWidth;
    if (bubble.hidden) return;
    const x = clamp(mid-bubble.offsetWidth/2,12,innerWidth-bubble.offsetWidth-12);
    bubble.style.left = x+"px";
    bubble.style.top = box.top-stage.top-14+"px";
    bubble.style.setProperty("--tip",clamp(mid-x,20,bubble.offsetWidth-20)+"px");
  }
  function showPerson(i, lock=false) {
    clearPerson();
    currentPerson=i;
    pinned=lock;
    const row=story().people[i];
    byId("person-"+i).classList.add("selected");
    byId("speech").innerHTML='<b>'+ (i===3 ? story().name : row[4]) +'</b>'+row[5];
    positionSpeech();
  }
  function centerStreet(smoothly) {
    const scroller=byId("street-scroll");
    scroller.scrollTo({left:byId("panorama").offsetWidth*.4635-scroller.clientWidth/2,
      behavior:smoothly&&!motion.matches?"smooth":"instant"});
  }
  function stageGlow(x){
    const glow=byId("spotlight");
    glow.style.setProperty("--focus",x+"px");
    glow.animate([{opacity:0},{opacity:1,offset:.24},{opacity:0}],{duration:1350,easing:"ease-out"});
  }
  function renderStory() {
    const c=story(), zh=currentLang==="zh";
    document.title=tr("刘恒言 · Hengyan Liu — 研究与作品","Hengyan Liu · 刘恒言 — Research & Projects");
    document.querySelectorAll("[data-copy]").forEach(el=>el.textContent=c[el.dataset.copy]);
    document.querySelector(".down").setAttribute("aria-label",tr("向下阅读","Scroll to read"));
    for (const id of ["mobile-toggle","nav-index"]) byId(id).setAttribute("aria-label",zh?"目录":"Menu");
    clearPerson();
    byId("stage").classList.remove("hinting");
    byId("opening").setAttribute("aria-live","polite");
    byId("cast").innerHTML=c.people.map(([x,y,w,h,label],i)=>
      `<button class="actor" id="person-${i}" aria-label="${label}"
        style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"></button>`).join("");
    document.querySelectorAll(".actor").forEach((b,i)=>{
      b.addEventListener("pointerenter",e=>{ if (e.pointerType==="mouse" && !cinema) showPerson(i); });
      b.addEventListener("pointerleave",()=>{ if (!pinned && i===currentPerson) clearPerson(); });
      b.addEventListener("focus",()=>{if (b.matches(":focus-visible")) showPerson(i);});
      b.addEventListener("blur",()=>{if (i===currentPerson) clearPerson();});
      b.onclick=()=>{
        if(firstChoice<0) { firstChoice=i; recallStreet(); }
        showPerson(i,true);
        if (i===3) { solved=true; byId("stage").classList.remove("hinting"); writeOpening(); }
        if(!motion.matches){
          const x=b.getBoundingClientRect().left+b.offsetWidth/2;
          stageGlow(x);
        }
      };
    });
    byId("objects").innerHTML=c.objects.map(([x,y,id,label])=>
      `<button class="object" style="left:${x}%;top:${y}%" data-item="${id}" aria-label="${label}"><span>${label}</span></button>`).join("");
    document.querySelectorAll(".object").forEach(b=>b.onclick=()=>{
      const id=b.dataset.item;
      if(id==="cat") {
        showToast(c.cat);
        if(!motion.matches)byId("purr").animate([{opacity:0},{opacity:1,offset:.3},{opacity:0,transform:"translate(14px,-48px)"}],{duration:1600});
        return;
      }
      if(id==="voice"||id==="canteen") {openWorkModal(id);return;}
      if(id==="courses") { byId("resume").open=true;byId(id).open=true; }
      byId(id).scrollIntoView({block:"start"});
    });
    byId("day-range").setAttribute("aria-label",c.future);
    writeOpening();
    drawDays();
  }

  // A trading day is one square. No invented prices or interpolated forecasts.
  function drawDays() {
    const el=byId("days"), day=Number(byId("day-range").value);
    const cols=el.clientWidth<520?65:115, history=1260, total=2513+history;
    const size=10;
    el.width=cols*size;
    el.height=Math.ceil(total/cols)*size;
    const ctx=el.getContext("2d");
    byId("day-no").textContent=day.toLocaleString("en-US");
    const dark=currentTheme==="dark";
    for(let i=0;i<total;i++) {
      const today=i===day-1+history;
      ctx.fillStyle=today?(dark?"#fff":"#0f1727"):i<day-1?(dark?"#625a64":"#ccc1b7"):
        i<day-1+history?(dark?"#ff9964":"#cc502b"):(dark?"#374455":"#d6dadd");
      ctx.fillRect((i%cols)*size,Math.floor(i/cols)*size,today?10:7,today?10:7);
    }
  }

  // Super-elliptic 3D bevel normal + Snell's Law optical displacement map for Shanghai Street capsules
  function buildCapsuleDisplacementURL(w, h, bevelPx, ior) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    const pixels = ctx.createImageData(w, h);
    const r = h / 2;
    const bev = Math.max(4, Math.min(bevelPx, r));
    const eta = 1 / Math.max(1.02, ior);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const cx = clamp(x, r, w - r);
        const dx = x - cx;
        const dy = y - r;
        const dist = Math.hypot(dx, dy);
        const edgeDepth = Math.max(0, r - dist);
        const t = clamp(1 - edgeDepth / bev, 0, 1);
        let offX = 0;
        let offY = 0;
        if (t > 0.001 && dist > 0.001) {
          const nx2 = dx / dist;
          const ny2 = dy / dist;
          const sinT = Math.pow(t, 1.45) * 0.84;
          const cosT = Math.sqrt(Math.max(0.04, 1 - sinT * sinT));
          const k = Math.max(0, 1 - eta * eta * (1 - cosT * cosT));
          const refractMag = (eta * cosT - Math.sqrt(k)) * sinT;
          const amp = clamp(-refractMag * 255, -124, 124);
          offX = nx2 * amp;
          offY = ny2 * amp;
        }
        const idx = 4 * (y * w + x);
        pixels.data[idx] = clamp(Math.round(128 - offX), 1, 254);
        pixels.data[idx + 1] = clamp(Math.round(128 - offY), 1, 254);
        pixels.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(pixels, 0, 0);
    return canvas.toDataURL();
  }

  let glassStamp="";
  function mapGlass() {
    const dock = byId("dock");
    if (!dock) return;
    if (lgSyncConfig) lgSyncConfig();
    const w = dock.offsetWidth, h = dock.offsetHeight;
    if (solid.matches ||
        !window.CSS?.supports("backdrop-filter", "url(#lens)") ||
        !window.SVGFEDisplacementMapElement) return;
    const strip=byId("reels");
    const stamp=[w,h,strip?.offsetWidth,strip?.offsetHeight,LIQUID_GLASS_CONFIG.ior,
      LIQUID_GLASS_CONFIG.refractStrength,LIQUID_GLASS_CONFIG.dispersion,LIQUID_GLASS_CONFIG.bevelWidth].join("/");
    if (stamp===glassStamp) return;
    glassStamp=stamp;
    const scale = LIQUID_GLASS_CONFIG.refractStrength;
    const disp = clamp(LIQUID_GLASS_CONFIG.dispersion, 0, 0.25);
    const dr = byId("lens-disp-r"), dg = byId("lens-disp-g"), db = byId("lens-disp-b");
    if (dr && dg && db) {
      dr.setAttribute("scale", (scale * (1 + disp)).toFixed(2));
      dg.setAttribute("scale", scale.toFixed(2));
      db.setAttribute("scale", (scale * (1 - disp)).toFixed(2));
    }
    if(w&&h)byId("lens-map").setAttribute(
      "href",
      buildCapsuleDisplacementURL(w, h, LIQUID_GLASS_CONFIG.bevelWidth, LIQUID_GLASS_CONFIG.ior)
    );
    dock.classList.add("refracting");

    const stripMap = byId("lens-strip-map"), stripDisp = byId("lens-strip-disp");
    const sampleStrip = strip;
    if (stripMap && stripDisp && sampleStrip && sampleStrip.offsetWidth > 20 && sampleStrip.offsetHeight > 16) {
      stripDisp.setAttribute("scale", (scale * 0.82).toFixed(2));
      stripMap.setAttribute(
        "href",
        buildCapsuleDisplacementURL(
          Math.min(sampleStrip.offsetWidth, 520),
          sampleStrip.offsetHeight,
          Math.min(LIQUID_GLASS_CONFIG.bevelWidth, 16),
          LIQUID_GLASS_CONFIG.ior
        )
      );
      sampleStrip.classList.add("refracting-strip");
    }
  }
  function initStory() {
    const stage=byId("stage"), scroller=byId("street-scroll"), dock=byId("dock");
    const topDroplet=byId("street-top-droplet");
    const menu=byId("nav-index"), tabs=[...document.querySelectorAll("#tabs a")];
    const track=byId("selector");
    let tick=0, tabIndex=-1, stretchTimer=0;
    if (topDroplet) {
      topDroplet.addEventListener("click", () => {
        scrollTo({ top: 0, behavior: motion.matches ? "instant" : "smooth" });
      });
    }
    const sections=tabs.map(link=>byId(link.hash.slice(1)));
    const masthead=document.querySelector(".masthead");
    function selectTab(index) {
      const tab=tabs[index];
      if (!tab) return;
      const changed = tabIndex !== -1 && tabIndex !== index && !motion.matches;
      tabs.forEach((t,i)=>i===index?t.setAttribute("aria-current","location"):t.removeAttribute("aria-current"));
      track.style.width=tab.offsetWidth+"px";
      track.style.setProperty("--sel-x", tab.offsetLeft+"px");
      track.style.transform="translateX("+tab.offsetLeft+"px)";
      if (changed) {
        track.classList.add("stretching");
        clearTimeout(stretchTimer);
        stretchTimer = setTimeout(() => track.classList.remove("stretching"), 190);
      }
      tabIndex=index;
    }
    function scrollStory() {
      tick=0;
      if (cinema) return;
      if (topDroplet) {
        topDroplet.classList.toggle("visible", scrollY > 360);
        topDroplet.inert=scrollY<=360;
      }
      masthead.classList.toggle("compact", scrollY>Math.min(180,innerHeight*.19));
      let current=0;
      sections.forEach((el,i)=>{if(el.getBoundingClientRect().top<innerHeight*.38)current=i;});
      if(scrollY+innerHeight>=document.documentElement.scrollHeight-8)current=sections.length-1;
      if(current!==tabIndex)selectTab(current);
      if(scrollY<innerHeight)positionSpeech();
    }
    const schedule=()=>{ if(!tick) tick=requestAnimationFrame(scrollStory); };
    window.addEventListener("scroll",schedule,{passive:true});
    scroller.addEventListener("scroll",positionSpeech,{passive:true});
    byId("clue").onclick=()=>{
      if(solved) {byId("about").scrollIntoView();return;}
      if(stage.classList.contains("hinting")){byId("person-3").click();return;}
      centerStreet(true);
      stage.classList.add("hinting");
      byId("clue").textContent=story().hint;
      if(!motion.matches)stageGlow(byId("person-3").getBoundingClientRect().left);
    };
    document.addEventListener("pointerdown",e=>{
      if(!e.target.closest(".masthead")) {
        menu.classList.remove("open");
        menu.inert=true;
        document.body.classList.remove("menu-open");
        byId("mobile-toggle").setAttribute("aria-expanded","false");
      }
      if(!e.target.closest(".actor")) clearPerson();
    },{passive:true});
    document.addEventListener("keydown",e=>{if(e.key==="Escape") clearPerson();});
    solid.addEventListener("change",mapGlass);
    const navigation=new ResizeObserver(()=>{mapGlass();selectTab(Math.max(tabIndex,0));schedule();});
    navigation.observe(byId("reels"));
    navigation.observe(dock);
    navigation.observe(byId("scene-frames"));
    tabs.forEach(tab=>navigation.observe(tab));
    navigation.observe(document.querySelector("main"));
    new ResizeObserver(schedule).observe(scroller);
    new ResizeObserver(drawDays).observe(byId("days").parentElement);
    byId("day-range").addEventListener("input",drawDays);
    motion.addEventListener("change",schedule);
    centerStreet(false);
    scrollStory();
  }

  const tr=(zh,en)=>currentLang==="zh"?zh:en;
  const lines={
    skip:["跳到正文","Skip to content"],
    city:["上海","Shanghai"],
    aboutShort:["关于","About"],
    ink:["水墨版","Ink edition"],
    inkFull:["霁雪 · 水墨漫游","Winter in Ink"],
    research:["论文与专利","Research & patent"],
    explore:["浏览作品","View projects"],
    quickStudy:["论文与专利","Research"],
    deskIntro:["上海 · 夜读","Shanghai · After hours"],
    atDesk:["窗前的书桌","By the window"],
    readOn:["向下阅读","Scroll to read"],
    streetLink:["去电影院门口找我","Find me outside the cinema"],
    paperSynopsis:["用过去五年的数据，能提前几天察觉市场异动？我在三个美国股指上逐日回测，比较同一段行情里两种预警方法的表现。","How much warning can five years of data give us? I tested two ways to flag high volatility, moving one day at a time across three US stock indices."],
    paperRead:["读研究方法 ↗","Explore the study ↗"],
    selected:["精选作品","Selected work"],
    projectTitle:["五个现场","Five scenes"],
    toIndex:["项目索引","Project index"],
    awardLink:["查看荣誉 ↓","Awards ↓"],
    rolling:["向前挪一天，哪些数据还能用？","Move the forecast forward one day"],
    paperNotes:["论文原件与专利申请","Paper and patent application"],
    allFilms:["五件作品 · 图表与方法","Five projects · figures and methods"],
    stops:["沿途几站","Along the way"],
    ride:["一份履历有一种奇特的剪辑术。它让上一站和下一站紧挨着，略去了候车的时间，也略去了那些我们几乎就要登上的、开往别处的车。","A CV makes a curious cut. One station follows the next, with no time spent waiting, no trace of the trains we almost took elsewhere."],
    fullCV:["教育与实习经历","Education and work history"],
    proof:["证书的背面","On the reverse"],
    offscreen:["纸上写的是一个名次。我记得的却是另外一些数目。上海的十六个区，七百九十五份问卷，还有我们把一亿吨物资送往月球的那三百次模拟。","The certificate gives a rank. I remember other numbers. Sixteen districts of Shanghai. Seven hundred and ninety-five questionnaires. Three hundred simulated journeys to the Moon."],
    compose:["给我写封信 ↗","Write a letter ↗"],
    letterTitle:["寄往上海","To Shanghai"],
    prompt:["散场后，你想谈点什么？","What stayed with you after the credits?"],
    privacy:["草稿只留在当前页面。打开邮件应用后，由你决定是否发送。","The draft stays on this page. You decide whether to send it in your email app."],
    openMail:["打开邮件应用 ↗","Open email app ↗"]
  };
  // Published values from Table 7, Risks 14(6), 129. Paired threshold / logistic PR-AUC.
  const markets=["S&P 500","Nasdaq-100","DJIA"], horizons=[1,5,10];
  const scores=[
    [[.4895,.5275],[.5041,.5048],[.4474,.5530]],
    [[.4652,.5496],[.5141,.5960],[.4496,.4852]],
    [[.4733,.4900],[.4882,.5782],[.4712,.4672]]
  ];
  const brierScores=[
    [[.0948,.1327],[.0985,.1271],[.1041,.1143]],
    [[.1072,.1418],[.1090,.1258],[.1148,.1399]],
    [[.0954,.1402],[.0972,.1069],[.0998,.1112]]
  ];
  let market=0, period=2, brier=false, reel=0, stop=0, pin=0;
  function pulse(el, x=0) {
    if(!motion.matches) el.animate([{opacity:.25,transform:'translate('+x+'px,8px)'},{opacity:1,transform:'none'}],
      {duration:440,easing:'cubic-bezier(.22,.74,.18,1)'});
  }
  function buttons(id,labels,choose) {
    const holder=byId(id);
    holder.innerHTML=labels.map((s,i)=>`<button type="button" data-n="${i}">${s}</button>`).join("");
    holder.querySelectorAll("button").forEach((b,i)=>b.onclick=()=>choose(i));
  }
  function active(id,index) {
    byId(id).querySelectorAll("button").forEach((b,i)=>b.setAttribute("aria-pressed",String(i===index)));
  }
  function chart() {
    active("markets",market);active("horizons",period);
    const [a,b]=(brier?brierScores:scores)[market][period], diff=b-a;
    const measure=brier?"Brier":"PR-AUC", scale=brier ? .16 : .65;
    const preferred=brier?diff<0:diff>0;
    byId("metric-choice").textContent=tr("切换到","Show ")+(brier?" PR-AUC":" Brier")+" ⇄";
    byId("readout").innerHTML=`<small>${measure} · h=${horizons[period]}</small><strong>${b.toFixed(4)}</strong>
      <i style="--n:${a/scale}"></i><i style="--n:${b/scale}"></i>
      <span>${diff>0?"+":""}${diff.toFixed(4)}</span>`;
    const note=!preferred ? tr("这一次，简单的阈值规则反而更好。","Here the simple threshold wins.") :
      tr("这组数据中，逻辑回归的表现更好。","Logistic regression scores higher in this comparison.");
    const day=horizons[period]+tr(" 日",horizons[period]===1?" day":" days");
    const bars=tr(["阈值规则","逻辑回归"],["Threshold","Logistic"]);
    byId("finding").innerHTML=`<small>Risks · 2026 &nbsp; / &nbsp; ${tr("表 7　风险预警","Table 7 · Early warning")}</small>
      <div class="metric-header"><span>${markets[market]} · ${day}</span><b>${measure} ${brier?"↓":"↑"}</b></div>
      ${[a,b].map((v,i)=>`<div class="metric-row ${i?"logistic":""}"><span>${bars[i]}</span><i aria-hidden="true" style="--n:${v/scale*100}%"></i><b>${v.toFixed(4)}</b></div>`).join("")}
      <strong>${note}</strong><p class="reason">${brier?tr("Brier 分数衡量预测概率与实际结果的误差，越低越好。","Brier measures squared probability error. Lower is better."):tr("PR-AUC 衡量模型识别高波动事件的能力，越高越好。","PR-AUC measures how well a model ranks high-volatility events. Higher is better.")}</p>`;
    pulse(byId("finding"));
  }
  let reelCursor;
  function loadStill(direction=1){
    const panel=byId("film-pictures");
    const id=DATA[currentLang].projects.items[reel].id;
    let image=panel.querySelector('[data-still="'+id+'"]');
    if(!image) {
      image=new Image();
      image.alt="";
      image.dataset.still=id;
      image.src="assets/views/"+id+".webp";
      panel.append(image);
    }
    function reveal(){
      if(DATA[currentLang].projects.items[reel].id!==id)return;
      fx.revealStill(panel,image,direction);
    }
    if(image.complete)reveal();
    else image.onload=reveal;
  }
  function showReel(n){
    const items=DATA[currentLang].projects.items, el=byId("screen");
    const old=reel;
    reel=(n+items.length)%items.length;
    const item=items[reel],film=DATA.films[item.id];
    active("reels",reel);
    reelCursor?.(reel);
    if(el.closest(".auditorium").classList.contains("ready"))loadStill(Math.sign(n-old));
    el.innerHTML=`<small>0${reel+1}　/　05　 ·　${tr(...film.sub)}</small>
      <strong>${tr(...film.title)}</strong><span>${item.title}</span>
      <u>${tr("进入作品","Open project")} <svg class="ico" aria-hidden="true"><use href="#arrow-up-right"/></svg></u>`;
    el.onclick=()=>openWorkModal(item.id);
    if(old!==reel && !motion.matches)pulse(el,n<old?-22:22);
  }
  function arrive(n) {
    const e=DATA[currentLang].experience;
    stop=(n+3)%3;
    byId("doorways").parentElement.style.setProperty("--stop",[20,52,84.4][stop]+"%");
    active("route",stop);active("doorways",stop);
    const item=[e.edu[0],...e.work][stop];
    const dest=tr(["上海大学","Dalian Logic","上研智联"],["Shanghai University","Dalian Logic","Shangyan Zhilian"]);
    const copy=tr([
      "上海大学中欧工程技术学院信息工程专业。推免综合排名 4 / 149，已获中山大学推免录取。",
      "把浏览记录按时间展开，预测下一次点击。用 PyTorch 实现 OneRec，离线 Recall@20 提升 12%。",
      "手机说车门已锁，车端收到指令了吗？在上研智联，我参与智能体开发与车控软件测试，对照两端日志排查状态不同步的问题。"
    ],[
      "Information Engineering, Sino-European School of Technology. Ranked 4/149 in the graduate recommendation assessment. Admitted to Sun Yat-sen University by recommendation.",
      "Next-item prediction with OneRec in PyTorch. Offline Recall@20 improved by 12%.",
      "Did the car receive the command? I worked on AI agents and compared app and vehicle logs to trace connectivity and state mismatches."
    ]);
    byId("ticket").innerHTML=`<small>${item.time}</small><strong>${dest[stop]}</strong><p>${copy[stop]}</p>`;
    pulse(byId("ticket"),20);
    const train=document.querySelector(".passing");
    if(!motion.matches) train.animate([{transform:"translateX(-100%)"},{transform:"translateX(100%)"}],{duration:900,easing:"ease-out"});
  }
  function exhibit(n){
    const certs=DATA[currentLang].honors.certificates;
    pin=(n+certs.length)%certs.length;
    const board=byId("board");
    board.querySelectorAll("button").forEach((b,i)=>{
      const side=(i-pin+certs.length)%certs.length;
      b.dataset.side=String(side);
      b.setAttribute("aria-label",(side?tr("选中","Select"):tr("放大","Enlarge"))+" · "+certs[i].title);
      b.onclick=()=>side?exhibit(i):openImageLightbox(certs[i].img,certs[i].title);
    });
    byId("print-caption").textContent=certs[pin].title;
  }
  function renderSets(){
    document.querySelectorAll("[data-line]").forEach(el=>el.textContent=tr(...lines[el.dataset.line]));
    const names=tr(["切换台灯","切换实验","拖动调节，轻点微调","下一个指数","切换预测期限","展开论文","上一部","下一部","上一张","下一张","切换灯光","打开信纸","关闭"],
      ["Desk lamp","Next experiment","Drag to adjust, tap to step","Next index","Next horizon","Read paper","Previous film","Next film","Previous print","Next print","Toggle light","Write a letter","Close"]);
    ["lamp","cycle-lab","tune","readout","radio","newspaper","rewind","advance","earlier","later","study-lamp","postbox","close-letter"].forEach((id,i)=>{
      byId(id).setAttribute("aria-label",names[i]);byId(id).title=names[i];
    });
    buttons("markets",markets,i=>{market=i;chart();});
    buttons("horizons",horizons.map(h=>h+tr(" 日","d")),i=>{period=i;chart();});
    const items=DATA[currentLang].projects.items;
    buttons("reels",items.map(w=>`<img src="assets/views/small-${w.id}.webp" alt="" loading="lazy" width="76" height="48">`),showReel);
    reelCursor?.disconnect();
    reelCursor=fx.cursor(byId("reels"),[...byId("reels").children],reel);
    [...byId("reels").children].forEach((el,i)=>{
      el.dataset.label="0"+(i+1);
      el.title=tr(...DATA.films[items[i].id].title);
      el.setAttribute("aria-label",el.dataset.label+" · "+el.title);
    });
    buttons("route",tr(["上大","Dalian Logic","上研智联"],["SHU","Dalian Logic","Shangyan"]),arrive);
    buttons("doorways",["01","02","03"],arrive);
    [...byId("doorways").children].forEach((node,i)=>node.setAttribute("aria-label",byId("route").children[i].textContent));
    byId("board").innerHTML=DATA[currentLang].honors.certificates.map(c=>
      `<button><img src="${c.img}" ${sizeOf(c.img)} alt="" loading="lazy"></button>`).join("");
    chart();showReel(reel);arrive(stop);exhibit(pin);
    tuneControls();
  }
  function tuneControls(){
    const s=byId("lab-slider"), x=(Number(s.value)-Number(s.min))/(s.max-s.min);
    if (inkEdition) {
      byId("listen").hidden=activeLabIdx!==3;
      byId("listen").textContent=tr("▶ 试听合成音","▶ Play tone");
      if(soundFilter && activeLabIdx===3) soundFilter.frequency.setTargetAtTime(Number(s.value),audioClock.currentTime,.015);
      return;
    }
    byId("tune").style.setProperty("--angle",(x*270-135)+"deg");
    byId("cycle-lab").style.setProperty("--angle",(activeLabIdx*75-112)+"deg");
    byId("listen").textContent=activeLabIdx===3?tr("▶ 试听合成音","▶ Play tone"):tr("切换实验 →","Next experiment →");
    if(soundFilter && activeLabIdx===3) soundFilter.frequency.setTargetAtTime(Number(s.value),audioClock.currentTime,.015);
  }
  let audioClock,soundFilter,playing;
  async function sound(){
    if(activeLabIdx!==3) return selectMajorLab(activeLabIdx+1);
    return playTone(Number(byId("lab-slider").value));
  }
  async function playTone(cutoff){
    try {
      audioClock ||= new (window.AudioContext||window.webkitAudioContext)();
      await audioClock.resume();
      if(playing) {playing.stop(); playing=null;}
      const osc=audioClock.createOscillator(), gain=audioClock.createGain(), now=audioClock.currentTime;
      soundFilter=audioClock.createBiquadFilter();
      osc.type="sawtooth";osc.frequency.value=196;
      soundFilter.type="lowpass";soundFilter.frequency.value=cutoff;
      gain.gain.setValueAtTime(.001,now);gain.gain.exponentialRampToValueAtTime(.075,now+.08);
      gain.gain.setTargetAtTime(.001,now+2.35,.12);
      osc.connect(soundFilter).connect(gain).connect(audioClock.destination);
      playing=osc;
      osc.onended=()=>{if(playing===osc){playing=null;soundFilter=null;}osc.disconnect();gain.disconnect();};
      osc.start();osc.stop(now+3);
    }catch{showToast(tr("浏览器未能播放声音","Audio unavailable"));}
  }
  function initSets(){
    const click=(id,f)=>byId(id).onclick=f;
    click("print-early",()=>window.print());
    click("paper-direct",openPaperModal);
    click("reset-lab",()=>{slider.value=DATA[currentLang].about.labs[activeLabIdx].val;slider.dispatchEvent(new Event("input"));});
    click("lab-source",()=>{
      if(!activeLabIdx){
        arrive(1);byId("resume").open=true;byId("work-chronicle").scrollIntoView({block:"center"});
      }else if(activeLabIdx===1)openPaperModal();
      else openWorkModal(activeLabIdx===2?"mcm":"voice");
    });
    for(const [id,scene] of [["lamp","window"],["study-lamp","board"]])click(id,()=>{
      byId(id).setAttribute("aria-pressed",String(byId(scene).classList.toggle("dim")));
      if(id==="lamp")fx.refresh();
    });
    click("listen",sound);click("cycle-lab",()=>selectMajorLab((activeLabIdx+1)%4));
    const dial=byId("tune"), slider=byId("lab-slider");
    let drag=null, moved=false;
    function setDial(x) {
      slider.value=Math.round(slider.min*1+clamp(x)*(slider.max-slider.min));
      slider.dispatchEvent(new Event("input"));
    }
    dial.onpointerdown=e=>{
      moved=false;dial.setPointerCapture(e.pointerId);
      drag={x:e.clientX,y:e.clientY,value:(slider.value-slider.min)/(slider.max-slider.min)};
    };
    dial.onpointermove=e=>{
      if (!drag) return;
      const delta=e.clientX-drag.x+drag.y-e.clientY;
      if(Math.abs(delta)>2)moved=true;
      if(moved)setDial(drag.value+delta/165);
    };
    dial.onlostpointercapture=()=>{drag=null;};
    dial.onclick=e=>{
      if(moved && e.detail)return;
      const v=(slider.value-slider.min)/(slider.max-slider.min);
      setDial(v>=.99?0:v+.1);
    };
    slider.addEventListener("input",tuneControls);
    click("metric-choice",()=>{brier=!brier;chart();});
    click("radio",()=>{market=(market+1)%3;chart();});
    click("readout",()=>{period=(period+1)%3;chart();});
    click("newspaper",openPaperModal);
    click("rewind",()=>showReel(reel-1));click("advance",()=>showReel(reel+1));
    click("earlier",()=>exhibit(pin-1));click("later",()=>exhibit(pin+1));
    function swipe(el,step) {
      let start=null,swiped=false;
      el.addEventListener("pointerdown",e=>{start=e.clientX;swiped=false;});
      el.addEventListener("pointercancel",()=>start=null);
      el.addEventListener("pointerup",e=>{
        if(start!=null&&Math.abs(e.clientX-start)>36){swiped=true;step(e.clientX<start?1:-1);}
        start=null;
      });
      el.addEventListener("click",e=>{if(swiped && e.detail){e.stopPropagation();e.preventDefault();swiped=false;}},true);
      el.addEventListener("keydown",e=>{
        if(["ArrowLeft","ArrowRight"].includes(e.key)){e.preventDefault();step(e.key==="ArrowLeft"?-1:1);}
      });
    }
    swipe(document.querySelector(".auditorium"),dir=>showReel(reel+dir));
    swipe(document.querySelector(".platform"),dir=>arrive(stop+dir));
    swipe(document.querySelector(".exhibit"),dir=>exhibit(pin+dir));
    const postcard=byId("postcard"), draft=byId("letter-text"), handover=byId("handover");
    const compose=()=>{
      postcard.showModal();draft.focus({preventScroll:true});
      handover.href="mailto:hengyan@shu.edu.cn?body="+encodeURIComponent(draft.value);
    };
    click("postbox",compose);click("compose",compose);
    draft.oninput=()=>handover.href="mailto:hengyan@shu.edu.cn?body="+encodeURIComponent(draft.value);
    handover.onclick=()=>{
      postcard.close();
      if(!motion.matches)byId("letter").animate([{opacity:1,transform:"translate(-26vw,-20vh) rotate(-12deg)"},{opacity:1,transform:"translate(-8vw,-26vh) rotate(14deg)",offset:.55},{opacity:0,transform:"scale(.2)"}],{duration:930,easing:"ease-in-out"});
    };
  }
  function initAtmosphere(){
    const canvas=byId("leaves"), stage=byId("stage"), ctx=canvas.getContext("2d");
    let w=0,h=0,last=0,raf=0,visible=false;
    const air=[], gust={x:0,y:0,speed:0};
    function seed(){
      return {x:Math.random()*w,y:Math.random()*h,d:.35+Math.random()*.9,a:Math.random()*7};
    }
    function fit(){
      w=stage.clientWidth;h=stage.clientHeight;
      const ratio=Math.min(devicePixelRatio,1.5);
      canvas.width=w*ratio;canvas.height=h*ratio;
      ctx.setTransform(ratio,0,0,ratio,0,0);
      air.length=0;
      for(let i=0;i<Math.min(46,w/26);i++) air.push(seed());
      wake();
    }
    function wake(){
      if(!raf&&visible&&stage.classList.contains("is-active")&&!document.hidden&&!cinema&&!motion.matches)raf=requestAnimationFrame(paint);
    }
    function paint(now){
      raf=0;
      if(!visible||document.hidden||cinema||motion.matches||activeReader)return;
      const dt=clamp((now-last)*.001,0,.05);last=now;
      ctx.clearRect(0,0,w,h);
      gust.speed*=Math.exp(-3*dt);
      for(const p of air){
        const dist=Math.max(1,Math.hypot(gust.x-p.x,gust.y-p.y));
        p.a+=dt*(1.8+p.d);
        p.x+=dt*p.d*(44+26*Math.sin(p.a)+gust.speed*clamp(1-dist/215));
        p.y+=dt*p.d*(33+16*Math.cos(p.a)-Math.abs(gust.speed)*clamp(1-dist/185)*.35);
        if(p.y>h+10||p.x>w+12||p.x< -18){p.x=-10;p.y=h*(.24+.59*Math.random());}
        ctx.save();ctx.translate(Math.round(p.x),Math.round(p.y));ctx.rotate(Math.round(p.a*4)/4);
        ctx.globalAlpha=.87*clamp((p.y/h-.26)*6);
        const size=2.5*p.d;
        ctx.fillStyle=p.d>1?"#9b612c":"#a39241";
        ctx.fillRect(-size*1.4,-size/2,size*3,size);
        ctx.fillStyle="#ffda70";ctx.fillRect(-size*.7,-size,size*1.6,size);
        ctx.restore();
      }
      wake();
    }
    stage.addEventListener("pointermove",e=>{
      gust.speed=clamp((e.clientX-gust.x)*32,-650,650);
      gust.x=e.clientX;gust.y=e.clientY;
    },{passive:true});
    new ResizeObserver(fit).observe(stage);
    const leavesVisibility=new MutationObserver(wake);
    leavesVisibility.observe(stage,{attributes:true,attributeFilter:["class"]});
    leavesVisibility.observe(stage.closest("main"),{attributes:true,attributeFilter:["inert"]});
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake();}).observe(stage);
    document.addEventListener("visibilitychange",wake);
    motion.addEventListener("change",()=>{ctx.clearRect(0,0,w,h);wake();});

    const loadSets=new IntersectionObserver(entries=>{
      for(const entry of entries) if(entry.isIntersecting){
        loadSets.unobserve(entry.target);
        entry.target.classList.add("ready");
        if(entry.target.classList.contains("auditorium")) loadStill();
      }
    },{rootMargin:"260px 0px"});
    document.querySelectorAll(".set,.auditorium").forEach(el=>loadSets.observe(el));
    if(!motion.matches) {
      const shots=new IntersectionObserver(entries=>{
        for(const {target,isIntersecting} of entries)if(isIntersecting) {
          shots.unobserve(target);
          if(!motion.matches) target.animate([
            {clipPath:"inset(10% 4% round 24px)",opacity:.58},
            {clipPath:"inset(0 0 round 0)",opacity:1}
          ],{duration:880,easing:"cubic-bezier(.15,.72,.22,1)"});
        }
      },{threshold:.14});
      document.querySelectorAll(".set").forEach(s=>shots.observe(s));
    }
    const observer=new IntersectionObserver(entries=>{
      for(const en of entries)en.target.classList.toggle("in-shot",en.isIntersecting);
    });
    document.querySelectorAll(".set,#window").forEach(el=>observer.observe(el));
    document.querySelectorAll(".set,#window").forEach(el=>{
      let queued=0,x=0,y=0;
      el.addEventListener("pointermove",e=>{
        if(!finePointer.matches||motion.matches)return;
        x=e.clientX;y=e.clientY;
        if(!queued)queued=requestAnimationFrame(()=>{
          queued=0;
          const r=el.getBoundingClientRect();
          const lx=(x-r.left).toFixed(1)+"px", ly=(y-r.top).toFixed(1)+"px";
          el.style.setProperty("--shine",lx);el.style.setProperty("--shine-y",ly);
          el.style.setProperty("--mouse-x",lx);el.style.setProperty("--mouse-y",ly);
          el.style.setProperty("--light",100*(x-r.left)/r.width+"%");
        });
      },{passive:true});
    });
    const tabs=byId("tabs"), glass=byId("selector"), links=[...tabs.querySelectorAll("a")];
    let dragStart=null, dragged=false,chosen=0;
    tabs.addEventListener("pointerdown",e=>{
      if(e.button!==0)return;
      dragStart=e.clientX;dragged=false;
    });
    tabs.addEventListener("pointermove",e=>{
      if(dragStart==null||Math.abs(e.clientX-dragStart)<5&&!dragged)return;
      if(!dragged)tabs.setPointerCapture(e.pointerId);
      dragged=true;
      const x=e.clientX-tabs.getBoundingClientRect().left;
      chosen=links.reduce((best,a,i)=>Math.abs(x-a.offsetLeft-a.offsetWidth/2)<Math.abs(x-links[best].offsetLeft-links[best].offsetWidth/2)?i:best,0);
      glass.style.transform="translateX("+clamp(x-glass.offsetWidth/2,0,tabs.clientWidth-glass.offsetWidth)+"px) scale(1.18,1.08)";
      tabs.classList.add("sliding");
    });
    function release(e){
      dragStart=null;tabs.classList.remove("sliding");
      if(dragged){
        const next=e.type==="pointercancel"?tabs.querySelector("[aria-current]"):links[chosen];
        glass.style.transform="translateX("+next.offsetLeft+"px)";
        if(e.type!=="pointercancel")next.click();
      }
    }
    tabs.addEventListener("pointerleave",()=>{if(!dragged)dragStart=null;});
    tabs.addEventListener("pointerup",release);tabs.addEventListener("pointercancel",release);
    tabs.addEventListener("click",e=>{if(dragged&&e.detail){e.preventDefault();dragged=false;}},true);
    tabs.addEventListener("dragstart",e=>e.preventDefault());
  }

  function renderInkWorks(d) {
    const filterEl = document.getElementById("archive-filters");
    const galleryEl = document.getElementById("works-gallery");
    if (!filterEl || !galleryEl) return;

    filterEl.innerHTML = d.projects.filters
      .map((f) => `<button class="archive-tab ${currentFilter === f.id ? "active" : ""}" aria-pressed="${currentFilter===f.id}" data-filter="${f.id}">${f.label}</button>`)
      .join("");

    filterEl.querySelectorAll(".archive-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentFilter = btn.getAttribute("data-filter");
        renderInkWorks(DATA[currentLang]);
        filterEl.querySelector(".active").focus({preventScroll:true});
      });
    });

    const visible = d.projects.items.filter((it) => currentFilter === "all" || it.category === currentFilter);

    galleryEl.innerHTML = visible
      .map((wItem) => {
        const isWide = wItem.wide && currentFilter === "all";
        const visualBlock = wItem.plateImg
          ? `<div class="work-real-plate">
               <img src="${wItem.plateImg}" ${sizeOf(wItem.plateImg)} alt="" loading="lazy" />
               <div class="plate-micro-caption">${wItem.plateCaption || ""}</div>
             </div>`
          : `<div class="work-diagram">${DATA.projectVisuals[wItem.visual] || ""}</div>`;

        if (isWide) {
          return `
            <div class="work-folio folio-wide lg-surface lg-card" data-lg="card" data-work-id="${wItem.id}" tabindex="0" role="button">
              <div>
                <div class="work-index-row"><span>${wItem.index}</span><span>${wItem.date}</span></div>
                <h3 class="work-title">${wItem.title}</h3>
                <p class="work-essay">${wItem.essay}</p>
                <div class="work-colophon">
                  <span>${wItem.colophon}</span>
                  <span class="work-read-more">${d.projects.readMore}</span>
                </div>
              </div>
              ${visualBlock}
            </div>
          `;
        }
        return `
          <div class="work-folio lg-surface lg-card" data-lg="card" data-work-id="${wItem.id}" tabindex="0" role="button">
            <div>
              <div class="work-index-row"><span>${wItem.index}</span><span>${wItem.date}</span></div>
              ${visualBlock}
              <h3 class="work-title">${wItem.title}</h3>
              <p class="work-essay">${wItem.essay}</p>
            </div>
            <div class="work-colophon">
              <span>${wItem.colophon}</span>
              <span class="work-read-more">${d.projects.readMore}</span>
            </div>
          </div>
        `;
      })
      .join("");

    galleryEl.querySelectorAll(".work-folio").forEach((card) => {
      const handler = () => openWorkModal(card.getAttribute("data-work-id"));
      card.addEventListener("click", handler);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handler();
        }
      });
    });

    if (lgRefreshTargets) lgRefreshTargets();
    wakeWorld();
  }

  function renderWorks(d) {
    const filters=byId("archive-filters"), list=byId("works-gallery"), items=d.projects.items;
    const count=f=>items.filter(w=>f==="all"||w.category===f).length;
    filters.innerHTML=d.projects.filters.map(f=>
      `<button class="archive-tab" aria-pressed="${currentFilter===f.id}" data-filter="${f.id}">${f.label} <sup>${count(f.id)}</sup></button>`).join("");
    filters.querySelectorAll("button").forEach(b=>b.onclick=()=>{
      if(currentFilter===b.dataset.filter)return;
      currentFilter=b.dataset.filter;
      renderWorks(d);
      filters.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
      pulse(list);
    });
    list.innerHTML=items.map((w,i)=>{
      if(currentFilter!=="all" && w.category!==currentFilter) return "";
      return `<button class="work-folio" data-work-id="${w.id}">
        <span class="index-number">0${i+1}</span>
        <span class="work-plate"><img src="assets/views/small-${w.id}.webp" alt="" loading="lazy" width="200" height="100"></span>
        <span><strong>${w.title}</strong><small>${w.impact}</small></span>
        <small class="index-date">${w.date}</small><svg class="ico" aria-hidden="true"><use href="#arrow-up-right"/></svg>
      </button>`;
    }).join("");
    list.querySelectorAll(".work-folio").forEach(b=>b.onclick=()=>openWorkModal(b.dataset.workId));
  }
  function renderInkPage(d) {
    byId("snow-hit-zone").title=tips.snow[currentLang==="zh"?0:1];
    document.querySelectorAll(".chapter-numeral").forEach((el,i)=>{
      if(i===0)return;
      el.dataset.seal=["听松","著述","档案","行迹","回响","通信"][i];
    });
    if (d.snowHud) {
      document.getElementById("snow-hint-text").textContent = d.snowHud.hint;
      document.getElementById("snow-sweep-btn").textContent = d.snowHud.sweep;
    }

    renderCameraHud(d);

    document.querySelectorAll("[data-nav]").forEach((a) => {
      const k = a.getAttribute("data-nav");
      if (d.nav[k]) a.textContent = d.nav[k];
    });

    // Hero
    document.getElementById("hero-folio").textContent = d.hero.folio;
    document.getElementById("hero-name-cn").textContent = d.hero.nameCn;
    document.getElementById("hero-name-en").textContent = d.hero.nameEn;
    document.getElementById("hero-epigraph").textContent = d.hero.epigraph;
    document.getElementById("hero-prose").textContent = d.hero.prose;
    document.getElementById("hero-cta-primary").textContent = d.hero.ctaPrimary;
    document.getElementById("hero-cta-secondary").textContent = d.hero.ctaSecondary;
    document.getElementById("hero-figures").innerHTML = d.hero.figures
      .map((f) => `<div><div class="figure-num">${f.num}<em>${f.unit}</em></div><div class="figure-caption">${f.cap}</div></div>`)
      .join("");


    byId("mobile-toggle").textContent=tr("目录","Menu");
    byId("theme-switch").title=tr("切换玄墨与宣纸","Switch ink and paper themes");
    byId("street-label").textContent=tr("回到上海","Shanghai");
    byId("street-back").setAttribute("aria-label",tr("返回上海版个人网站","Back to Shanghai edition"));
    byId("mobile-toggle").setAttribute("aria-label",tr("目录","Menu"));
    byId("camera-hud").setAttribute("aria-label",tr("七个观景视角","Seven viewpoints"));
    document.querySelector(".snow-whisper").setAttribute("aria-label",tr("画面控制","Scenery controls"));
    document.querySelector(".skip").textContent=tr("跳到正文","Skip to content");
    byId("back-top-droplet").title=tr("返回顶部","Back to top");
    byId("back-top-droplet").setAttribute("aria-label",byId("back-top-droplet").title);
    document.title=tr("刘恒言 · 霁雪水墨长卷","Hengyan Liu · Winter in Ink");
    for (const [prefix,chapter] of [["about",d.about],["pub",d.publications],["proj",d.projects],["exp",d.experience],["honors",d.honors],["contact",d.contact]]) {
      byId(prefix+"-num").textContent=chapter.numeral;
      byId(prefix+"-title").textContent=chapter.title;
      if(prefix!=="contact") byId(prefix+"-lead").textContent=chapter.lead;
    }
    byId("work-heading").textContent=d.experience.workTitle;
    byId("edu-heading").textContent=d.experience.eduTitle;
    byId("colophon-left").textContent=d.contact.colophonLeft;
    document.getElementById("contact-essay").textContent = d.contact.essay;
    document.getElementById("btn-mail-text").textContent = d.contact.btnMail;
    document.getElementById("btn-print-text").textContent = d.contact.btnPrint;
    document.getElementById("ch-email-lbl").textContent = d.contact.chEmailLbl;
    document.getElementById("ch-github-lbl").textContent = d.contact.chGithubLbl;
    document.getElementById("ch-paper-lbl").textContent = d.contact.chPaperLbl;
  }

  // A single page for visitors. No application-specific details, phone number or draft.
  function renderPrintCV(d) {
    let cv=byId("cv-print");
    if(!cv){
      cv=document.createElement("article");
      cv.id="cv-print";
      document.body.append(cv);
    }
    const {paper,patent}=d.publications, [school]=d.experience.edu;
    const [logic,shangyan]=d.experience.work;
    const site="https://lawhayee-bit.github.io/"+tr("","?lang=en");
    const highlights=tr({
      chia:"分析上海 16 区的 795 份有效问卷与消费评论，以 K-Prototypes 识别三类人群。企业采纳细分策略，获正大杯全国总决赛一等奖（前 15 名）。",
      mcm:"结合混合整数线性规划与 300 次蒙特卡洛模拟，对比成本、工期与风险。报告方案为太空电梯 92%、火箭 8%，获 MCM Honorable Mention。",
      sync:"用 Bash 递归比对文件内容与版本记录，识别双端修改，保留操作日志并支持回退。",
      canteen:"用 LSTM 预测分时段用餐需求，将餐盘图像与称重读数配对，为备餐和余量管理提供可视化依据。",
      voice:"在 MATLAB 中实现巴特沃斯低通滤波与重采样，使用 FFT 对比语音频谱，撰写技术报告。"
    },{
      chia:"Segmented 795 Shanghai survey responses with K-prototypes and analysed review sentiment. The firm adopted the strategy. Chia Tai Cup national first prize, top 15 teams.",
      mcm:"Compared three strategies with MILP and 300 Monte Carlo runs. The selected plan used 92% space elevators and 8% rockets. MCM Honorable Mention.",
      sync:"Built a Bash tool for recursive comparison, two-sided change detection, conflict resolution and rollback.",
      canteen:"Combined LSTM demand forecasts, computer vision and weight sensors in a dashboard for kitchen staff.",
      voice:"Implemented Butterworth filtering and resampling in MATLAB. Compared FFT spectra and wrote the technical report."
    });
    const entry=(title,time,text)=>`<div class="cv-entry"><div class="cv-key"><h3>${title}</h3><span>${time}</span></div><p>${text}</p></div>`;
    const section=(title,content)=>`<section><h2>${title}</h2>${content}</section>`;
    const proj=d.projects.items.map(p=>entry(`<a href="${site}#project-${p.id}">${p.title}</a>`,p.date,
      `<b>${p.role.split(" · ")[0]}</b> · ${highlights[p.id]}`)).join("");
    const company=tr("上研智联","Shangyan Zhilian Intelligent Mobility Technology (Shanghai)");
    cv.innerHTML=`
      <header><div><h1>${tr("刘恒言","Hengyan Liu")} <i>${tr("Hengyan Liu","刘恒言")}</i></h1>
        <p>${tr("信息工程　·　推荐系统与时间序列","Information Engineering · Recommender systems and time series")}</p></div>
        <div><a href="mailto:hengyan@shu.edu.cn">hengyan@shu.edu.cn</a><br>
        <a href="${site}">lawhayee-bit.github.io</a></div></header>
      ${section(d.experience.eduTitle,entry(school.place,school.time,"<b>"+school.role+"</b> · "+tr(
        "绩点 3.67 / 4.00，均分 89.53，推免综合排名 4 / 149。已获中山大学推免录取。",
        "GPA 3.67/4.00, mean 89.53/100. Ranked 4/149 in the graduate recommendation assessment. Admitted to Sun Yat-sen University by recommendation.")))}
      ${section(tr("论文与专利申请","Research & patent application"),
        entry(`<a href="https://doi.org/10.3390/risks14060129">${paper.title}</a>`,"",
          `${paper.authorsHtml}. <i>Risks</i> 2026, 14(6), 129. DOI 10.3390/risks14060129<br>${tr(
            "用单侧小波滤波构建 126 个溢出特征，在 2,513 个样本外交易日上滚动预测。高波动预警的平均 PR-AUC 从 0.478 提升至 0.528。",
            "Built 126 spillover features with one-sided wavelet filters. Across 2,513 out-of-sample dates, mean PR-AUC for high-volatility warnings rose from 0.478 to 0.528.")}`)
        +entry(patent.title,"",tr("第一发明人 · 国家发明专利申请 CN 202611087108.8，国家知识产权局于 2026 年 7 月 21 日受理。","First inventor · Chinese invention patent application CN 202611087108.8, accepted by CNIPA on 21 July 2026.")))}
      ${section(d.experience.workTitle,entry(company,shangyan.time,"<b>"+shangyan.role+"</b> · "+tr(
        "搭建自动化测试环境，使用智能体生成测试用例并恢复控件定位。对照手机与车端日志，定位连接中断和状态不同步的问题。",
        "Used AI agents for test generation and locator recovery. Traced app and vehicle logs to diagnose connectivity and state mismatches."))
        +entry(logic.place,logic.time,"<b>"+logic.role+"</b> · "+tr(
        "用 Python 和 PyTorch 构建变长行为序列处理流程。对比生成式与级联推荐，使用 OneRec 将离线 Recall@20 提升 12%。",
        "Built PyTorch pipelines for variable-length sequences. Compared generative and cascaded approaches. OneRec improved offline Recall@20 by 12%.")))}
      ${section(tr("项目与竞赛","Selected projects"),proj)}
      ${section(tr("荣誉与技能","Awards & skills"),`<p>${tr(
        "比亚迪奖学金（前 0.4%） · 国家励志奖学金（前 3%） · 上海大学优秀学生（前 3%）",
        "BYD Scholarship (top 0.4%) · National Encouragement Scholarship (top 3%) · SHU Outstanding Student (top 3%)")}</p>
        <p>${d.about.techs.join(" · ")}</p><p>${tr("中文（母语）　英语（IELTS 7.0）　法语（B1）","Mandarin (native) · English (IELTS 7.0) · French (B1)")}</p>`)}
    `;
  }

  function renderPage() {
    const d = DATA[currentLang];
    document.documentElement.lang = currentLang === "zh" ? "zh-CN" : "en";
    renderPrintCV(d);

    document.getElementById("lang-switch").textContent = currentLang === "zh" ? "EN" : "中文";
    setAtmosphere();
    byId("plate-close").textContent=tr("关闭","Close");
    byId("modal-close-btn").title=tr("关闭 (Esc)","Close (Esc)");
    byId("modal-close-btn").setAttribute("aria-label",byId("modal-close-btn").title);
    byId("reader-share").title=tr("复制链接","Copy link");
    byId("reader-share").setAttribute("aria-label",byId("reader-share").title);
    byId("lang-switch").setAttribute("aria-label",tr("Switch to English","切换到中文"));
    byId("lang-switch").title=currentLang==="zh"?"切换为英语":"Switch to Chinese";
    document.querySelectorAll("[data-ink-link],#street-back").forEach(link=>{
      const url=new URL(link.href);
      if(requestedLang||currentLang==="en")url.searchParams.set("lang",currentLang);
      else url.searchParams.delete("lang");
      link.href=url.href;
    });
    if (inkEdition) renderInkPage(d);
    else {
      document.querySelectorAll("[data-ink-link]").forEach(link=>{
        if(!link.querySelector("span")) link.textContent=tr("水墨版","Ink edition");
        link.title=tr("打开完整水墨版个人网站","Open the full winter ink portfolio");
      });
      renderStory();
      renderSets();
    }
    const paragraphs=inkEdition ? d.hero.paragraphs : d.about.paragraphs;
    byId("about-essay").innerHTML=paragraphs.map(p=>`<p>${p}</p>`).join("");
    if(!inkEdition) recallStreet();
    document.getElementById("about-coords").innerHTML = d.about.coordinates
      .map(
        (c, idx) => `
      <div class="coord-row ${idx === activeLabIdx ? "active" : ""}" data-coord-idx="${idx}" title="${currentLang==="zh"?"切换交互实验":"Select experiment"}">
        <div class="coord-roman">${c.roman}</div>
        <div>
          <div class="coord-title">${c.title}</div>
          <div class="coord-desc">${c.desc}</div>
        </div>
        <div class="coord-arrow">→</div>
      </div>
    `
      )
      .join("");

    document.querySelectorAll(".coord-row").forEach((row) => {
      row.addEventListener("click", () => {
        selectMajorLab(Number(row.getAttribute("data-coord-idx")));
        const labEl = document.getElementById("major-lab");
        if (labEl) labEl.scrollIntoView({ behavior: motion.matches?"instant":"smooth", block: "nearest" });
      });
    });

    renderMajorLabUI(d);

    document.getElementById("ledger-course-lbl").textContent = d.about.ledgerCourseLabel;
    document.getElementById("ledger-course-note").textContent = d.about.ledgerCourseNote;
    document.getElementById("score-ledger").innerHTML = d.about.courses
      .map((c) => `<div class="score-line"><span>${c.name}</span><span class="val">${c.val}</span></div>`)
      .join("");

    document.getElementById("ledger-lang-lbl").textContent = d.about.ledgerLangLabel;
    document.getElementById("tri-lang-row").innerHTML = d.about.langs
      .map((l) => `<div class="tri-lang-cell"><div class="tri-lang-title">${l.title}</div><div class="tri-lang-sub">${l.sub}</div></div>`)
      .join("");

    document.getElementById("ledger-tech-lbl").textContent = d.about.ledgerTechLabel;
    document.getElementById("tech-lexicon").innerHTML = d.about.techs.map((t) => `<span>${t}</span>`).join("");

    document.getElementById("ledger-life-lbl").textContent = d.about.ledgerLifeLabel;
    document.getElementById("ledger-life-note").textContent = d.about.lifeNote;
    document.getElementById("life-lexicon").innerHTML = d.about.interests.map((i) => `<span>${i}</span>`).join("");

    const p = d.publications.paper;
    const pat = d.publications.patent;
    const msCls = inkEdition ? 'manuscript-card lg-surface lg-card" data-lg="card' : "manuscript-card";
    document.getElementById("writings-stack").innerHTML = `
      <article class="${msCls}">
        <div class="paper-split">
          <div>
            <div class="manuscript-meta">${p.meta.map((m) => `<span>${m}</span>`).join("<span>/</span>")}</div>
            <h3 class="manuscript-title">${p.title}</h3>
            <div class="manuscript-sub">${p.sub}</div>
            <div class="manuscript-authors">${p.authorsHtml}</div>
            <p class="manuscript-narrative">${p.narrative}</p>
            <div class="manuscript-evidence">
              ${p.evidence.map((ev) => `<div><div class="evidence-val">${ev.val}</div><div class="evidence-lbl">${ev.lbl}</div></div>`).join("")}
            </div>
            <div class="manuscript-links">
              <button class="editorial-btn" id="btn-open-paper">${p.btnModal}</button>
              <a class="editorial-link" href="https://doi.org/10.3390/risks14060129" target="_blank" rel="noopener noreferrer">${p.btnDoi} ↗</a>
              <button class="editorial-link" id="btn-copy-bib">${p.btnBib}</button>
            </div>
          </div>
          <div class="paper-thumb-card" id="paper-inline-thumb" title="${currentLang==="zh"?"放大首页":"Enlarge first page"}">
            <img src="assets/paper-risks.jpg" ${sizeOf("assets/paper-risks.jpg")} alt="Risks 2026 First Page" loading="lazy" />
            <div class="plate-micro-caption">Risks 2026, 14(6), 129 · Published First Page</div>
          </div>
        </div>
      </article>

      <article class="${msCls}">
        <div class="manuscript-meta">${pat.meta.map((m) => `<span>${m}</span>`).join("<span>/</span>")}</div>
        <h3 class="manuscript-title">${pat.title}</h3>
        <div class="manuscript-sub">${pat.sub}</div>
        <p class="manuscript-narrative" style="margin-bottom:0;">${pat.narrative}</p>
      </article>
    `;

    document.getElementById("btn-open-paper").addEventListener("click", openPaperModal);
    byId("paper-inline-thumb").onclick=()=>openImageLightbox("assets/paper-risks.jpg",p.title);
    document.getElementById("btn-copy-bib").addEventListener("click", () => copyText(DATA.bibtex, d.contact.bibCopiedToast));

    if (inkEdition) renderInkWorks(d); else renderWorks(d);

    const renderChronicle = (arr) =>
      arr
        .map(
          (e) => `
        <div class="chronicle-entry">
          <div class="chronicle-top"><h3 class="chronicle-place">${e.place}</h3><span class="chronicle-time">${e.time}</span></div>
          <div class="chronicle-role">${e.role}</div>
          <ul class="chronicle-notes">${e.notes.map((n) => `<li>${n}</li>`).join("")}</ul>
        </div>
      `
        )
        .join("");
    document.getElementById("work-chronicle").innerHTML = renderChronicle(d.experience.work);
    document.getElementById("edu-chronicle").innerHTML = renderChronicle(d.experience.edu);

    document.getElementById("distinctions-table").innerHTML = d.honors.list
      .map(
        (hItem) => `
      <div class="distinction-row">
        <span class="dist-year">${hItem.year}</span>
        <span class="dist-scope">${hItem.scope}</span>
        <span class="dist-name">${hItem.name}</span>
        <span class="dist-grantor">${hItem.grantor}</span>
      </div>
    `
      )
      .join("");

    if (d.honors.certificates) {
      document.getElementById("certs-heading").textContent = d.honors.certsHeading;
      const cGrid = document.getElementById("certs-grid");
      cGrid.innerHTML = d.honors.certificates
        .map(
          (c) => `
        <div class="cert-frame" data-cert-src="${c.img}" data-cert-title="${c.title}">
          <img src="${c.img}" ${sizeOf(c.img)} alt="" loading="lazy" />
          <div class="cert-caption">${c.title}</div>
        </div>
      `
        )
        .join("");
      cGrid.querySelectorAll(".cert-frame").forEach((cf) => {
        cf.addEventListener("click", () => openImageLightbox(cf.getAttribute("data-cert-src"), cf.getAttribute("data-cert-title")));
      });
    }

    document.querySelectorAll(".cert-frame,.paper-thumb-card,.coord-row").forEach(keyboardCard);
    document.getElementById("colophon-right").textContent = d.contact.colophonRight;

    if (lgSyncConfig) lgSyncConfig();
    if (lgRefreshTargets) lgRefreshTargets();
    if (lgSyncNavIndicator) requestAnimationFrame(() => lgSyncNavIndicator());
    if (inkEdition) wakeWorld();
  }

  /* =========================================================================
     4. 双版本 APPLE LIQUID GLASS 引擎
        - 街景版: CSS --lg-* 参数实时同步 + 超椭圆斯涅尔位移贴图 + 指针追光
        - 水墨版: WebGL 2D 圆角 SDF + smin 流体融合 + 超椭圆边缘斯涅尔折射
     ========================================================================= */
  function initLiquidGlass() {
    function readCSSVar(styles, name, fallback) {
      const raw = parseFloat(styles.getPropertyValue(name));
      return Number.isFinite(raw) ? raw : fallback;
    }

    lgSyncConfig = function syncConfigFromCSS() {
      const st = getComputedStyle(document.documentElement);
      LIQUID_GLASS_CONFIG.ior = readCSSVar(st, "--lg-ior", LIQUID_GLASS_CONFIG.ior);
      LIQUID_GLASS_CONFIG.refractStrength = readCSSVar(st, "--lg-refract-strength", LIQUID_GLASS_CONFIG.refractStrength);
      LIQUID_GLASS_CONFIG.bevelWidth = readCSSVar(st, "--lg-bevel-width", LIQUID_GLASS_CONFIG.bevelWidth);
      LIQUID_GLASS_CONFIG.sminK = readCSSVar(st, "--lg-smin-k", LIQUID_GLASS_CONFIG.sminK);
      LIQUID_GLASS_CONFIG.fresnelAlpha = readCSSVar(st, "--lg-fresnel-alpha", LIQUID_GLASS_CONFIG.fresnelAlpha);
      LIQUID_GLASS_CONFIG.pointerGlow = readCSSVar(st, "--lg-pointer-glow", LIQUID_GLASS_CONFIG.pointerGlow);
      LIQUID_GLASS_CONFIG.innerShadow = readCSSVar(st, "--lg-inner-shadow", LIQUID_GLASS_CONFIG.innerShadow);
      LIQUID_GLASS_CONFIG.dispersion = readCSSVar(st, "--lg-dispersion", LIQUID_GLASS_CONFIG.dispersion);
      LIQUID_GLASS_CONFIG.interiorBlur = readCSSVar(st, "--lg-interior-blur", LIQUID_GLASS_CONFIG.interiorBlur);
      LIQUID_GLASS_CONFIG.tintAlpha = readCSSVar(st, "--lg-tint-alpha", LIQUID_GLASS_CONFIG.tintAlpha);
      LIQUID_GLASS_CONFIG.pillRadius = readCSSVar(st, "--lg-radius-pill", LIQUID_GLASS_CONFIG.pillRadius);
      LIQUID_GLASS_CONFIG.cardRadius = readCSSVar(st, "--lg-radius-card", LIQUID_GLASS_CONFIG.cardRadius);
    };
    lgSyncConfig();

    if (!inkEdition) return;

    const glCanvas = byId("glass-gl-canvas");
    const navUl = byId("nav-index");
    const navIndicator = byId("nav-glaze-indicator");
    const backTopBtn = byId("back-top-droplet");

    let hoveredNavLink = null;
    lgSyncNavIndicator = function updateNavIndicator() {
      if (!navUl || !navIndicator || window.innerWidth <= 1020) return;
      const target = hoveredNavLink || navUl.querySelector("a.active");
      if (!target) {
        navIndicator.style.opacity = "0";
        return;
      }
      const ulRect = navUl.getBoundingClientRect();
      const aRect = target.getBoundingClientRect();
      if (aRect.width < 4) return;
      const x = aRect.left - ulRect.left;
      navIndicator.style.width = `${aRect.width}px`;
      navIndicator.style.transform = `translate3d(${x.toFixed(1)}px, -50%, 0)`;
      navIndicator.style.opacity = "1";
    };

    if (navUl) {
      navUl.querySelectorAll("a").forEach((a) => {
        a.addEventListener("mouseenter", () => {
          hoveredNavLink = a;
          lgSyncNavIndicator();
        });
      });
      navUl.addEventListener("mouseleave", () => {
        hoveredNavLink = null;
        lgSyncNavIndicator();
      });
    }

    if (backTopBtn) {
      backTopBtn.addEventListener("click", () => {
        stopJourney();
        window.scrollTo({ top: 0, behavior: motion.matches ? "instant" : "smooth" });
      });
    }

    const mouse = {
      x: window.innerWidth * 0.5,
      y: window.innerHeight * 0.25,
      tx: window.innerWidth * 0.5,
      ty: window.innerHeight * 0.25,
      pressPulse: 0
    };

    let lgElements = [];
    lgRefreshTargets = function refreshTargets() {
      lgElements = Array.from(document.querySelectorAll("[data-lg]"));
    };
    lgRefreshTargets();

    window.addEventListener(
      "pointermove",
      (e) => {
        if (motion.matches) return;
        mouse.tx = e.clientX;
        mouse.ty = e.clientY;
        const surf = e.target && e.target.closest ? e.target.closest(".lg-surface") : null;
        if (surf) {
          const r = surf.getBoundingClientRect();
          surf.style.setProperty("--mouse-x", `${(e.clientX - r.left).toFixed(1)}px`);
          surf.style.setProperty("--mouse-y", `${(e.clientY - r.top).toFixed(1)}px`);
          wakeWorld();
        }
      },
      { passive: true }
    );

    window.addEventListener(
      "pointerdown",
      (e) => {
        if (e.target && e.target.closest && e.target.closest(".lg-surface")) {
          mouse.pressPulse = 1.0;
          wakeWorld();
        }
      },
      { passive: true }
    );

    if (!glCanvas || location.protocol==="file:" || navigator.connection?.saveData ||
        motion.matches || solid.matches ||
        window.innerWidth<=760) return;
    let gl = null;
    try {
      gl = glCanvas.getContext("webgl", {
        alpha: true,
        premultipliedAlpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: false
      });
    } catch (_) {
      gl = null;
    }
    if (!gl) return;

    const MAX_SHAPES = 12;

    const vsSource = `
      attribute vec2 a_pos;
      varying vec2 v_uv;
      void main() {
        v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
        gl_Position = vec4(a_pos, 0.0, 1.0);
      }
    `;

    const fsSource = `
      precision highp float;
      varying vec2 v_uv;

      uniform sampler2D u_bgTex;
      uniform vec2 u_res;
      uniform vec2 u_mouse;
      uniform float u_isLight;
      uniform int u_count;
      uniform vec4 u_rects[${MAX_SHAPES}];
      uniform vec2 u_meta[${MAX_SHAPES}];
      uniform vec4 u_bounds;

      uniform float u_ior;
      uniform float u_refractStrength;
      uniform float u_bevel;
      uniform float u_sminK;
      uniform float u_fresnelAlpha;
      uniform float u_pointerGlow;
      uniform float u_innerShadow;
      uniform float u_dispersion;
      uniform float u_interiorBlur;
      uniform float u_tintAlpha;

      float sdRoundBox(vec2 p, vec2 c, vec2 b, float r) {
        vec2 q = abs(p - c) - (b - vec2(r));
        return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
      }

      float smin(float a, float b, float k) {
        if (k <= 0.001) return min(a, b);
        float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
        return mix(b, a, h) - k * h * (1.0 - h);
      }

      vec2 sceneSDFInfo(vec2 p) {
        float dNav = 1e5;
        float dCard = 1e5;
        for (int i = 0; i < ${MAX_SHAPES}; i++) {
          if (i >= u_count) break;
          vec4 rc = u_rects[i];
          vec2 mt = u_meta[i];
          float di = sdRoundBox(p, rc.xy, rc.zw, mt.x);
          if (mt.y > 0.5) {
            dNav = smin(dNav, di, u_sminK);
          } else {
            dCard = min(dCard, di);
          }
        }
        if (dNav < dCard) return vec2(dNav, 1.0);
        return vec2(dCard, 0.0);
      }

      float sceneSDF(vec2 p) {
        return sceneSDFInfo(p).x;
      }

      vec3 sampleSoftBg(vec2 uv, float radiusPx) {
        if (radiusPx <= 0.25) {
          return texture2D(u_bgTex, clamp(uv, 0.001, 0.999)).rgb;
        }
        vec2 stepUV = radiusPx / u_res;
        vec3 c = texture2D(u_bgTex, clamp(uv, 0.001, 0.999)).rgb * 0.28;
        c += texture2D(u_bgTex, clamp(uv + vec2(stepUV.x, 0.0), 0.001, 0.999)).rgb * 0.12;
        c += texture2D(u_bgTex, clamp(uv - vec2(stepUV.x, 0.0), 0.001, 0.999)).rgb * 0.12;
        c += texture2D(u_bgTex, clamp(uv + vec2(0.0, stepUV.y), 0.001, 0.999)).rgb * 0.12;
        c += texture2D(u_bgTex, clamp(uv - vec2(0.0, stepUV.y), 0.001, 0.999)).rgb * 0.12;
        vec2 diag = stepUV * 0.72;
        c += texture2D(u_bgTex, clamp(uv + diag, 0.001, 0.999)).rgb * 0.06;
        c += texture2D(u_bgTex, clamp(uv - diag, 0.001, 0.999)).rgb * 0.06;
        c += texture2D(u_bgTex, clamp(uv + vec2(diag.x, -diag.y), 0.001, 0.999)).rgb * 0.06;
        c += texture2D(u_bgTex, clamp(uv + vec2(-diag.x, diag.y), 0.001, 0.999)).rgb * 0.06;
        return c;
      }

      void main() {
        vec2 p = v_uv * u_res;

        if (u_count == 0 || p.x < u_bounds.x || p.y < u_bounds.y || p.x > u_bounds.z || p.y > u_bounds.w) {
          gl_FragColor = vec4(0.0);
          return;
        }

        vec2 sInfo = sceneSDFInfo(p);
        float d = sInfo.x;
        float isNav = sInfo.y;
        if (d > 1.0) {
          gl_FragColor = vec4(0.0);
          return;
        }

        float alpha = 1.0 - smoothstep(-0.85, 0.85, d);
        float edgeDepth = max(-d, 0.0);
        float t = clamp(1.0 - edgeDepth / max(u_bevel, 1.0), 0.0, 1.0);

        float eps = 1.25;
        vec2 grad = vec2(
          sceneSDF(p + vec2(eps, 0.0)) - sceneSDF(p - vec2(eps, 0.0)),
          sceneSDF(p + vec2(0.0, eps)) - sceneSDF(p - vec2(0.0, eps))
        );
        float gLen = length(grad);
        grad = gLen > 1e-5 ? (grad / gLen) : vec2(0.0, -1.0);

        float rimCurve = pow(t, 1.48);
        float sinTheta = rimCurve * 0.84;
        float cosTheta = sqrt(max(1.0 - sinTheta * sinTheta, 0.04));
        vec3 N = normalize(vec3(grad * sinTheta, cosTheta));

        vec3 I = vec3(0.0, 0.0, -1.0);
        vec3 R = refract(I, N, 1.0 / max(u_ior, 1.02));
        vec2 offsetUV = (R.xy / max(-R.z, 0.26)) * (u_refractStrength / u_res);

        float blurPx = u_interiorBlur * (1.0 - 0.78 * t);
        vec2 baseUV = v_uv + offsetUV;
        vec3 refracted = sampleSoftBg(baseUV, blurPx);

        if (u_dispersion > 0.00005 && t > 0.35) {
          float dispScale = u_dispersion * smoothstep(0.35, 1.0, t);
          refracted.r = mix(refracted.r, texture2D(u_bgTex, clamp(baseUV - grad * dispScale, 0.001, 0.999)).r, 0.55);
          refracted.b = mix(refracted.b, texture2D(u_bgTex, clamp(baseUV + grad * dispScale, 0.001, 0.999)).b, 0.55);
        }

        float bgLum = dot(refracted, vec3(0.299, 0.587, 0.114));
        float navTintScale = mix(1.0, 0.48, isNav);
        vec3 col;
        if (u_isLight < 0.5) {
          vec3 inkVeil = vec3(0.035, 0.055, 0.078);
          float veilA = clamp((u_tintAlpha + bgLum * 0.22 - pow(t, 1.3) * 0.24) * navTintScale, 0.16, 0.86);
          col = mix(refracted, inkVeil, veilA);
        } else {
          vec3 xuanVeil = vec3(0.968, 0.953, 0.922);
          float veilA = clamp((u_tintAlpha + (1.0 - bgLum) * 0.20 - pow(t, 1.3) * 0.26) * navTintScale, 0.18, 0.88);
          col = mix(refracted, xuanVeil, veilA);
        }

        float bottomBand = clamp(dot(grad, vec2(0.34, 0.94)), 0.0, 1.0)
                         * smoothstep(0.06, 0.52, t) * smoothstep(1.0, 0.42, t);
        col *= (1.0 - bottomBand * u_innerShadow);

        float fresnel = pow(1.0 - cosTheta, 2.85);
        float skyLight = clamp(dot(grad, vec2(-0.46, -0.88)) * 0.5 + 0.5, 0.0, 1.0);

        vec2 toMouse = u_mouse - p;
        float mDist = length(toMouse);
        vec2 mDir = toMouse / max(mDist, 1.0);
        float pointerSheen = pow(clamp(dot(grad, mDir) * 0.5 + 0.5, 0.0, 1.0), 2.2)
                           * exp(-mDist / 360.0);

        vec3 rimTint = mix(vec3(0.91, 0.95, 0.94), vec3(1.0, 0.995, 0.975), u_isLight);
        float rimAmt = fresnel * (0.34 + 0.66 * skyLight) * u_fresnelAlpha
                     + fresnel * pointerSheen * u_pointerGlow * 1.5
                     + smoothstep(0.90, 1.0, t) * (0.08 + 0.10 * skyLight) * u_fresnelAlpha;

        col += rimTint * rimAmt;
        col = clamp(col, 0.0, 1.0);

        gl_FragColor = vec4(col * alpha, alpha);
      }
    `;

    function compileShader(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }

    const vs = compileShader(gl.VERTEX_SHADER, vsSource);
    const fs = compileShader(gl.FRAGMENT_SHADER, fsSource);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPosLoc = gl.getAttribLocation(prog, "a_pos");
    const uLoc = {
      bgTex: gl.getUniformLocation(prog, "u_bgTex"),
      res: gl.getUniformLocation(prog, "u_res"),
      mouse: gl.getUniformLocation(prog, "u_mouse"),
      isLight: gl.getUniformLocation(prog, "u_isLight"),
      count: gl.getUniformLocation(prog, "u_count"),
      rects: gl.getUniformLocation(prog, "u_rects[0]"),
      meta: gl.getUniformLocation(prog, "u_meta[0]"),
      bounds: gl.getUniformLocation(prog, "u_bounds"),
      ior: gl.getUniformLocation(prog, "u_ior"),
      refractStrength: gl.getUniformLocation(prog, "u_refractStrength"),
      bevel: gl.getUniformLocation(prog, "u_bevel"),
      sminK: gl.getUniformLocation(prog, "u_sminK"),
      fresnelAlpha: gl.getUniformLocation(prog, "u_fresnelAlpha"),
      pointerGlow: gl.getUniformLocation(prog, "u_pointerGlow"),
      innerShadow: gl.getUniformLocation(prog, "u_innerShadow"),
      dispersion: gl.getUniformLocation(prog, "u_dispersion"),
      interiorBlur: gl.getUniformLocation(prog, "u_interiorBlur"),
      tintAlpha: gl.getUniformLocation(prog, "u_tintAlpha")
    };

    const bgTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, bgTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    const rectData = new Float32Array(MAX_SHAPES * 4);
    const metaData = new Float32Array(MAX_SHAPES * 2);

    let glW = 0;
    let glH = 0;
    let glDpr = 1;
    let webglEnabled = false, lost=false;
    function disableRefraction(){
      webglEnabled=false;lost=true;
      document.documentElement.classList.remove("lg-webgl-active");
    }
    glCanvas.addEventListener("webglcontextlost",disableRefraction);

    function evaluateEnableState() {
      const shouldEnable = !lost && window.innerWidth>760 && !motion.matches && !solid.matches;
      if (shouldEnable !== webglEnabled) {
        webglEnabled = shouldEnable;
        document.documentElement.classList.toggle("lg-webgl-active", webglEnabled);
      }
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1,1.6,Math.sqrt(2350000/Math.max(1,w*h)));
      if (w !== glW || h !== glH || dpr !== glDpr) {
        glW = w;
        glH = h;
        glDpr = dpr;
        glCanvas.width = Math.round(w * dpr);
        glCanvas.height = Math.round(h * dpr);
      }
    }

    evaluateEnableState();
    window.addEventListener("resize", () => {
      evaluateEnableState();
      lgSyncConfig();
      lgSyncNavIndicator();
      wakeWorld();
    });
    for (const setting of [motion,solid]) setting.addEventListener("change", () => {
      evaluateEnableState();
      wakeWorld();
    });

    lgRenderFrame = function renderLiquidGlass(worldCanvas, isLight) {
      if (!webglEnabled || !worldCanvas || !worldCanvas.width || !worldCanvas.height) return;

      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      if (cinema) return;

      const dxM = mouse.tx - mouse.x;
      const dyM = mouse.ty - mouse.y;
      mouse.x += dxM * 0.16;
      mouse.y += dyM * 0.16;
      mouse.pressPulse *= 0.86;
      if (Math.hypot(dxM, dyM) > 0.6 || mouse.pressPulse > 0.02) {
        requestAnimationFrame(() => wakeWorld());
      }

      const W = glW;
      const H = glH;
      const pad = Math.max(LIQUID_GLASS_CONFIG.sminK + 6, 22);
      let count = 0;
      let minX = 1e6;
      let minY = 1e6;
      let maxX = -1e6;
      let maxY = -1e6;

      for (let i = 0; i < lgElements.length && count < MAX_SHAPES; i++) {
        const el = lgElements[i];
        if (!el.isConnected) continue;

        if (el.id === "back-top-droplet" && !el.classList.contains("visible")) {
          const op = parseFloat(getComputedStyle(el).opacity);
          if (op < 0.04) continue;
        }

        const r = el.getBoundingClientRect();
        if (r.width < 4 || r.height < 4) continue;
        if (r.bottom < -pad || r.top > H + pad || r.right < -pad || r.left > W + pad) continue;

        const kind = el.getAttribute("data-lg");
        const halfW = r.width * 0.5;
        const halfH = r.height * 0.5;
        const cx = r.left + halfW;
        const cy = r.top + halfH;
        const rawRadius = kind === "card" ? LIQUID_GLASS_CONFIG.cardRadius : LIQUID_GLASS_CONFIG.pillRadius;
        const radius = Math.min(rawRadius, Math.min(halfW, halfH));
        const group = kind === "nav" ? 1.0 : 0.0;

        const b4 = count * 4;
        rectData[b4] = cx;
        rectData[b4 + 1] = cy;
        rectData[b4 + 2] = halfW;
        rectData[b4 + 3] = halfH;

        const b2 = count * 2;
        metaData[b2] = radius;
        metaData[b2 + 1] = group;

        if (r.left - pad < minX) minX = r.left - pad;
        if (r.top - pad < minY) minY = r.top - pad;
        if (r.right + pad > maxX) maxX = r.right + pad;
        if (r.bottom + pad > maxY) maxY = r.bottom + pad;

        count++;
      }

      if (count === 0) return;

      gl.useProgram(prog);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, bgTex);
      try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,worldCanvas);}
      catch{disableRefraction();return;}

      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.enableVertexAttribArray(aPosLoc);
      gl.vertexAttribPointer(aPosLoc, 2, gl.FLOAT, false, 0, 0);

      const pulseScale = 1.0 + mouse.pressPulse * 0.14;
      gl.uniform1i(uLoc.bgTex, 0);
      gl.uniform2f(uLoc.res, W, H);
      gl.uniform2f(uLoc.mouse, mouse.x, mouse.y);
      gl.uniform1f(uLoc.isLight, isLight ? 1.0 : 0.0);
      gl.uniform1i(uLoc.count, count);
      gl.uniform4fv(uLoc.rects, rectData);
      gl.uniform2fv(uLoc.meta, metaData);
      gl.uniform4f(uLoc.bounds, minX, minY, maxX, maxY);

      gl.uniform1f(uLoc.ior, LIQUID_GLASS_CONFIG.ior);
      gl.uniform1f(uLoc.refractStrength, LIQUID_GLASS_CONFIG.refractStrength * pulseScale);
      gl.uniform1f(uLoc.bevel, LIQUID_GLASS_CONFIG.bevelWidth * pulseScale);
      gl.uniform1f(uLoc.sminK, LIQUID_GLASS_CONFIG.sminK);
      gl.uniform1f(uLoc.fresnelAlpha, LIQUID_GLASS_CONFIG.fresnelAlpha);
      gl.uniform1f(uLoc.pointerGlow, LIQUID_GLASS_CONFIG.pointerGlow);
      gl.uniform1f(uLoc.innerShadow, LIQUID_GLASS_CONFIG.innerShadow);
      gl.uniform1f(uLoc.dispersion, LIQUID_GLASS_CONFIG.dispersion);
      gl.uniform1f(uLoc.interiorBlur, LIQUID_GLASS_CONFIG.interiorBlur);
      gl.uniform1f(uLoc.tintAlpha, LIQUID_GLASS_CONFIG.tintAlpha);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };
  }

  function initScrollAndReveal() {
    const reveals = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      reveals.forEach((r) => r.classList.add("visible"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("visible");
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0, rootMargin: "100px" }
    );
    reveals.forEach((r) => io.observe(r));
  }

  function initInkControls() {
    for (const event of ["wheel","touchstart","pointerdown","keydown"]) {
      window.addEventListener(event,stopJourney,{passive:true,capture:true});
    }
    byId("listen").onclick=sound;
    byId("lab-slider").addEventListener("input",tuneControls);
    if (session.getItem("hl_street_position")) byId("street-back").hash="return";
    document.getElementById("snow-sweep-btn").addEventListener("click", () => {
      for (let i = 0; i < 45; i++) {
        snowSpray.push({
          x: Math.random() * window.innerWidth, y: window.innerHeight - 28,
          vx: (Math.random() - 0.5) * 3, vy: -1.8 - Math.random() * 3.2,
          r: 1.4 + Math.random() * 2.2, alpha: 0.88, deposits: false
        });
      }
      resetSnowBank(); wakeWorld();
    });

    // Cycle 3 poetic atmosphere modes: 雪樱同舞 -> 风雪 -> 满庭落樱
    document.getElementById("snow-switch").addEventListener("click", () => {
      const order = ["snow_sakura", "gale", "sakura"];
      weatherMode = order[(order.indexOf(weatherMode) + 1) % order.length];
      setAtmosphere();
      if(innerWidth<=760) showToast(byId("snow-switch").title.split(" · ")[0]);
    });
  }

  // Only an explicit return from the ink edition restores the street bookmark.
  function initStreetLinks() {
    const key="hl_street_position";
    const folds=[...document.querySelectorAll("details")];
    document.querySelectorAll("[data-ink-link]").forEach(link=>link.addEventListener("click",()=>{
      byId("nav-index").classList.remove("open");
      byId("nav-index").inert=true;
      document.body.classList.remove("menu-open");
      byId("mobile-toggle").setAttribute("aria-expanded","false");
      const state={y:scrollY,open:folds.map(d=>d.open),reel,stop,pin,market,period,brier,firstChoice,solved,
        scene:cover.scene,activeLabIdx,labValues,currentFilter,dim:byId("window").classList.contains("dim"),
        day:byId("day-range").value,street:byId("street-scroll").scrollLeft};
      session.setItem(key,JSON.stringify(state));
    }));
    if (location.hash!=="#return") return;
    const bookmark=session.getItem(key);
    session.removeItem(key);
    history.replaceState(null,"",location.pathname+location.search);
    if(!bookmark) return;
    let saved;
    try{saved=JSON.parse(bookmark);}catch{return;}
    if(!saved || !Array.isArray(saved.open))return;
    const num=(n,max,lo=0)=>Number.isInteger(n)?clamp(n,lo,max):lo;
    const d=DATA[currentLang];
    folds.forEach((el,i)=>el.open=Boolean(saved.open[i]));
    market=num(saved.market,2);period=num(saved.period,2);brier=!!saved.brier;
    firstChoice=num(saved.firstChoice,8,-1);solved=!!saved.solved;
    recallStreet();writeOpening();
    chart();showReel(num(saved.reel,4));arrive(num(saved.stop,2));exhibit(num(saved.pin,d.honors.certificates.length-1));
    if(d.projects.filters.some(f=>f.id===saved.currentFilter)){
      currentFilter=saved.currentFilter;
      renderWorks(d);
    }
    if(Array.isArray(saved.labValues))d.about.labs.forEach((lab,i)=>{
      if(Number.isFinite(saved.labValues[i]))labValues[i]=clamp(saved.labValues[i],lab.min,lab.max);
    });
    selectMajorLab(num(saved.activeLabIdx,3));
    if(saved.day){byId("day-range").value=saved.day;drawDays();}
    if(saved.dim)byId("lamp").click();
    if(saved.scene)cover.select(saved.scene);
    const restore=()=>{
      scrollTo({top:Number(saved.y)||0,behavior:"instant"});
      if(cover.scene==="street"&&Number.isFinite(saved.street))byId("street-scroll").scrollLeft=saved.street;
    };
    restore();
    document.fonts.ready.then(()=>requestAnimationFrame(restore));
  }
  document.addEventListener("DOMContentLoaded", () => {
    initLiquidGlass();
    renderPage();
    if (inkEdition) {
      initSumiInkWorld();
      initInkControls();
    } else {
      initStory();
      cover=window.createPortfolioCover({tr,motion,clearPerson,centerStreet,showToast,reflectScene});
      initSets();
      initAtmosphere();
      initStreetLinks();
    }
    fx.init();
    // The film itself pans to its three details. The title, captions and
    // project controls browse films; the sliders retain their native gestures.
    fx.swipe(byId("modal-body"),{
      accept:e=>activeReader.startsWith("project-") &&
        e.target.closest(".film-title,.film-caption,.film-desk") && !e.target.closest("input,label"),
      span:()=>Math.min(360,innerWidth*.76),
      move:amount=>{
        if (!motion.matches) byId("film-pan")?.style.setProperty("--peek",(-amount*32)+"px");
      },
      end:step=>{
        byId("film-pan")?.style.removeProperty("--peek");
        if(step) adjacentFilm(step);
      }
    });
    initMajorLab();
    initScrollAndReveal();
    initPlate();
    byId("modal-backdrop").inert=true;
    window.addEventListener("popstate",syncReader);
    window.addEventListener("hashchange",syncReader);
    syncReader();
    if (linkedScene) {
      if (inkEdition) {
        toggleCinema();
        inkDirector.select(Number(sceneParam)-1,0);
      } else cover.select(sceneParam);
    }
    document.querySelectorAll("[data-cinema]").forEach(btn=>btn.addEventListener("click",toggleCinema));
    document.addEventListener("keydown",e=>{
      if(byId("plate-view").open || byId("modal-backdrop").classList.contains("open") || byId("postcard")?.open) return;
      if(e.repeat || e.metaKey || e.altKey || e.ctrlKey || e.target.closest("input,textarea,select,[contenteditable]")) return;
      if(e.key.toLowerCase()==="v" || (cinema && e.key==="Escape")) {
        if(inkEdition) toggleCinema();
        else if(!byId("postcard").open && !byId("plate-view").open && !byId("modal-backdrop").classList.contains("open")) {
          byId("nav-index").querySelector("[data-ink-link]").click();
        }
      }
      if(cinema && ["ArrowRight","ArrowLeft","ArrowUp","ArrowDown","Home","End"].includes(e.key)) {
        e.preventDefault();
        const step=["ArrowRight","ArrowDown"].includes(e.key)?1:-1;
        const index=e.key==="Home"?0:e.key==="End"?6:clamp(activeShotIdx+step,0,6);
        inkDirector.select(index);
        if (e.target.closest(".cam-node")) document.querySelectorAll(".cam-node")[index].focus({preventScroll:true});
      }
    });

    document.getElementById("lang-switch").addEventListener("click", () => {
      currentLang = currentLang === "zh" ? "en" : "zh";
      local.setItem("hl_lang", currentLang);
      if(location.protocol!=="file:"){
        const url=new URL(location.href);
        url.searchParams.set("lang",currentLang);
        try{history.replaceState(history.state,"",url);}catch{}
      }
      renderPage();
      fx.refresh();
    });

    // Freeze just the previous landscape. The live canvas keeps animating underneath.
    let previousWash = null;
    byId("theme-switch").addEventListener("click", () => {
      previousWash?.remove();
      previousWash = null;
      if (inkEdition && !motion.matches) {
        const world = byId("world-canvas");
        const veil = document.createElement("canvas");
        veil.width = world.width;
        veil.height = world.height;
        veil.className = "wash-veil";
        veil.setAttribute("aria-hidden", "true");
        veil.getContext("2d").drawImage(world, 0, 0);
        document.body.append(veil);
        previousWash = veil;
        const fade = fx.wash(veil);
        fade.onfinish = fade.oncancel = () => {
          veil.remove();
          if (previousWash === veil) previousWash = null;
        };
      }
      currentTheme = currentTheme === "dark" ? "light" : "dark";
      local.setItem(themeKey, currentTheme);
      document.documentElement.dataset.theme = currentTheme;
      if (lgSyncConfig) lgSyncConfig();
      if (!inkEdition) mapGlass();
      setAtmosphere();
      if(inkEdition) paintTheme(); else drawDays();
      wakeLab();
    });

    const mobBtn = document.getElementById("mobile-toggle");
    const navIdx = document.getElementById("nav-index");
    function setMenu(open) {
      if(!inkEdition)navIdx.inert=!open;
      document.body.classList.toggle("menu-open",open);
      navIdx.classList.toggle("open",open);
      mobBtn.setAttribute("aria-expanded",String(open));
    }
    if(inkEdition){
      // A fixed popover inside a filtered surface would be clipped on WebKit.
      const narrow=matchMedia("(max-width:1020px)");
      const moveMenu=()=>{
        setMenu(false);
        if(narrow.matches)document.querySelector(".masthead").append(navIdx);
        else mobBtn.before(navIdx);
        if(lgSyncNavIndicator)requestAnimationFrame(lgSyncNavIndicator);
      };
      moveMenu();
      narrow.addEventListener("change",moveMenu);
      document.addEventListener("pointerdown",event=>{
        if(!event.target.closest(".masthead") && navIdx.classList.contains("open"))setMenu(false);
      },{passive:true});
    }else document.querySelector(".brand").onclick=()=>setMenu(false);
    mobBtn.addEventListener("click",event=>{
      setMenu(!navIdx.classList.contains("open"));
      if(event.detail===0 && navIdx.classList.contains("open"))navIdx.querySelector("a").focus({preventScroll:true});
    });
    navIdx.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>setMenu(false)));
    document.addEventListener("keydown",e=>{
      if(e.key==="Escape" && navIdx.classList.contains("open")){
        setMenu(false);mobBtn.focus({preventScroll:true});
      }
    });
    document.addEventListener("focusin",e=>{
      if(navIdx.classList.contains("open") && !navIdx.contains(e.target) && e.target!==mobBtn) setMenu(false);
    });

    document.getElementById("copy-email-row").addEventListener("click", (e) => {
      e.preventDefault();
      copyText("hengyan@shu.edu.cn", DATA[currentLang].contact.copiedToast);
    });

    document.getElementById("btn-print").addEventListener("click", () => window.print());
    window.addEventListener("beforeprint",()=>renderPrintCV(DATA[currentLang]));
    byId("modal-close-btn").addEventListener("click",closeModal);
    document.getElementById("modal-backdrop").addEventListener("click", (e) => {
      if (e.target.id === "modal-backdrop") closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (byId("plate-view").open || !byId("modal-backdrop").classList.contains("open")) return;
      // WebKit can move focus to the body after a pointer click on a dialog button.
      if(turnFilm && !e.altKey && !e.metaKey && !e.ctrlKey && !e.target.closest("input,textarea,select,[contenteditable]") &&
         (e.key==="ArrowLeft" || e.key==="ArrowRight")){
        e.preventDefault();
        turnFilm(e.key==="ArrowRight"?1:-1);
      }
      if(e.key==="Escape"&&!e.repeat) closeModal();
      if(e.key==="Tab"){
        const nodes=byId("modal-backdrop").querySelectorAll("button,input,[tabindex='0'],a[href]");
        const first=nodes[0],last=nodes[nodes.length-1];
        if(e.shiftKey && document.activeElement===first){e.preventDefault();last.focus();}
        else if(!e.shiftKey && document.activeElement===last){e.preventDefault();first.focus();}
      }
    });
  });
})();
