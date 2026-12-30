/* Interaction and optics shared by the two editions. No external dependencies. */
(() => {
  "use strict";
  const root = document.documentElement;
  const ink = root.dataset.edition === "ink";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const opaque = matchMedia("(prefers-reduced-transparency: reduce)");
  const bound = (n, a=0, b=1) => Math.min(b, Math.max(a, n));
  const get = id => document.getElementById(id);
  const passive = {passive:true};

  // A collapsing browser toolbar can invalidate a cross-page snapshot.
  window.addEventListener("pageswap",event=>{
    const transition=event.viewTransition;
    if (!transition) return;
    transition.ready.catch(()=>{}); // The new page supplies the fallback.
    if (reduce.matches) transition.skipTransition();
  });

  // Lock one axis after intent is clear. Browsers still own vertical reading,
  // edge navigation, and pinch zoom. Capture is delayed to preserve taps.
  function swipe(el, {accept, start, move, end, vertical=false, span}) {
    let hand, swallow = false;
    const cancel = () => {
      const live = hand?.axis;
      hand = null;
      if (live) end(0, true);
    };
    function delta(e) {
      return hand.axis === "y" ? hand.y-e.clientY : hand.x-e.clientX;
    }
    el.addEventListener("pointerdown", e => {
      if (hand) return cancel();
      swallow = false;
      if (!e.isPrimary || e.button || e.metaKey || e.ctrlKey || e.altKey ||
          (e.pointerType === "touch" && (e.clientX < 15 || innerWidth-e.clientX < 15)) ||
          (accept && !accept(e))) return;
      hand = {id:e.pointerId, x:e.clientX, y:e.clientY, t:e.timeStamp, d:0, speed:0};
    }, passive);
    window.addEventListener("pointermove", e => {
      if (!hand || hand.id !== e.pointerId) return;
      const dx = Math.abs(hand.x-e.clientX), dy = Math.abs(hand.y-e.clientY);
      if (!hand.axis) {
        if (Math.max(dx,dy)<8) return;
        if (!vertical && dx<dy*1.15) return cancel();
        hand.axis = dy>dx ? "y" : "x";
        hand.span = Math.max(1, span ? span(hand.axis) : el.clientWidth);
        try { el.setPointerCapture(e.pointerId); } catch { return cancel(); }
        start?.(e);
      }
      const d = delta(e);
      const dt = Math.max(1, e.timeStamp-hand.t);
      hand.speed = .68*(d-hand.d)/dt + .32*hand.speed;
      hand.d = d;
      hand.t = e.timeStamp;
      move(bound(d/hand.span,-1,1), e);
    }, passive);
    function finish(e) {
      if (!hand || hand.id !== e.pointerId) return;
      const h = hand, d = delta(e);
      hand = null;
      if (!h.axis) return;
      swallow = true;
      const flick = e.timeStamp-h.t < 85 && h.speed*Math.sign(d) > .43 && Math.abs(d)>17;
      end(flick || Math.abs(d)>bound(h.span*.24,30,105) ? Math.sign(d) : 0, false);
    }
    window.addEventListener("pointerup", finish, passive);
    for (const name of ["pointercancel","lostpointercapture"]) {
      el.addEventListener(name,e=>{
        // Touch starts with implicit capture on the image or button. Its
        // bubbling release is part of the handoff to the swipe region.
        if (hand?.id===e.pointerId && (name==="pointercancel" || e.target===el)) cancel();
      },passive);
    }
    window.addEventListener("blur",cancel);
    window.addEventListener("resize",cancel,passive);
    el.addEventListener("click",e=>{
      if (!e.detail || !swallow) return;
      swallow = false;
      e.preventDefault();
      e.stopPropagation();
    }, true);
    return cancel;
  }

  // One continuous keyline stretches between selections, including while dragging.
  function cursor(el, nodes, initial=0) {
    let index=initial, offsets=[], reset=0;
    function measure() {
      offsets = nodes.map(b=>({x:b.offsetLeft,y:b.offsetTop,w:b.offsetWidth,h:b.offsetHeight}));
      point(index,false);
    }
    function point(to, direct=false) {
      const moving = to!==index;
      index = bound(to,0,nodes.length-1);
      const a = offsets[Math.floor(index)], b = offsets[Math.ceil(index)];
      if (!a || !a.w) return;
      let t = index % 1;
      el.classList.toggle("scrubbing",direct);
      el.classList.add("has-cursor");
      if (direct) el.classList.remove("flowing");
      else if (moving && !reduce.matches) {
        clearTimeout(reset);
        el.classList.add("flowing");
        reset=setTimeout(()=>el.classList.remove("flowing"),490);
      }
      const value = key => a[key]*(1-t)+b[key]*t;
      el.style.setProperty("--slot-x",value("x")+"px");
      el.style.setProperty("--slot-y",value("y")+"px");
      el.style.setProperty("--slot-w",value("w")+"px");
      el.style.setProperty("--slot-h",value("h")+"px");
      el.style.setProperty("--stretch",1+Math.sin(Math.PI*t)*.15);
    }
    const layout = new ResizeObserver(measure);
    layout.observe(el);
    nodes.forEach(node=>layout.observe(node));
    measure();
    point.disconnect=()=>{layout.disconnect();clearTimeout(reset);el.classList.remove("flowing");};
    return point;
  }

  // Ask the browser to decode a local WebP asynchronously, before first
  // paint. Embedded web views and file URLs can still use a normal image.
  async function decode(url) {
    if (!window.createImageBitmap || !/^https?:$/.test(location.protocol)) return null;
    try {
      const response=await fetch(url,{mode:"same-origin"});
      if (response.ok) return await createImageBitmap(await response.blob());
    } catch {}
    return null;
  }

  // A narrow sample of the real local painting is drawn through concentric
  // rounded apertures. The centre is cut out, leaving the browser's own blur.
  // There is no pixel readback, extra full-screen texture or animation loop.
  const optics = [];
  let dirty = 0, lastPaint = 0;
  function sourceBox(img) {
    const canvas=img instanceof HTMLCanvasElement;
    if (!img || (!canvas && (!img.complete || !img.naturalWidth))) return;
    const rect = img.getBoundingClientRect();
    if (!rect.width || !rect.height || rect.bottom < 0 || rect.top>innerHeight) return;
    const sw = canvas ? img.width : img.naturalWidth, sh = canvas ? img.height : img.naturalHeight;
    if (!sw || !sh) return;
    let {left,top,width,height} = rect;
    if (!canvas) {
      const css = getComputedStyle(img);
      if (css.objectFit==="cover") {
        const scale = Math.max(width/sw,height/sh);
        const [x,y] = css.objectPosition.split(" ").map(v=>parseFloat(v)/100);
        left += (width-sw*scale)*x;
        top += (height-sh*scale)*y;
        width = sw*scale; height = sh*scale;
      }
    }
    return {img,left,top,width,height,sx:sw/width,sy:sh/height};
  }
  function refract(item, rect, source) {
    const {c, ctx} = item;
    const w = rect.width, h = rect.height;
    const scale = Math.min(1.5, devicePixelRatio || 1);
    const pw = Math.round(w*scale), ph = Math.round(h*scale);
    if (!pw || !ph) return;
    if (c.width!==pw || c.height!==ph) { c.width=pw; c.height=ph; }
    ctx.setTransform(pw/w,0,0,ph/h,0,0);
    ctx.clearRect(0,0,w,h);
    const cx = (rect.left-source.left+w/2)*source.sx;
    const cy = (rect.top-source.top+h/2)*source.sy;
    const radius = Math.min(h/2,w/2,parseFloat(getComputedStyle(item.el).borderTopLeftRadius)||h/2);
    const band = Math.min(radius*.57, 10);
    const depth = Math.min(13,band*1.32);
    const path = inset => {
      ctx.beginPath();
      ctx.roundRect(inset,inset,w-2*inset,h-2*inset,Math.max(0,radius-inset));
    };
    const steps = Math.ceil(band);
    for (let i=0; i<steps; i++) {
      const t = i/steps;
      const shift = depth*(1-Math.sqrt(t*(2-t)));
      const dx = (w/2-shift)*source.sx, dy = (h/2-shift)*source.sy;
      ctx.save();
      path(t*band); ctx.clip();
      ctx.drawImage(source.img,cx-dx,cy-dy,dx*2,dy*2,0,0,w,h);
      ctx.restore();
    }
    ctx.globalCompositeOperation="destination-out";
    for (let i=1; i<=4; i++) {
      ctx.globalAlpha=1/(5-i);
      path(band*(.38+.155*i)); ctx.fill();
    }
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation="source-over";
  }
  function paint(now) {
    dirty=0;
    lastPaint=now;
    if (!optics.length || document.hidden || opaque.matches) return;
    let source, prepared=false;
    const reading = !document.body.classList.contains("cinema");
    const desktopGL = ink && reading && root.classList.contains("lg-webgl-active");
    const visible = [];
    for (const item of optics) {
      const {el, c} = item;
      const rect = el.getBoundingClientRect();
      const skip = rect.height<2 || rect.width<2 || rect.bottom<0 || rect.top>innerHeight ||
        (ink && (desktopGL || (reading===item.scenic))) ||
        (!ink && (el.closest(".compact") || (el.closest(".shot") && root.dataset.scene!=="river")));
      if (skip) { if (!c.hidden) c.hidden=true; continue; }
      if (!prepared) {
        source=sourceBox(ink?get("world-canvas"):document.querySelector(".shot.is-active :is(#river-view,.scene-print,img.street-art,#window>img)"));
        prepared=true;
      }
      const src=source;
      if (!src || rect.top+rect.height/2<src.top || rect.top+rect.height/2>src.top+src.height) {
        if (!c.hidden) c.hidden=true;
      } else visible.push([item,rect,src]);
    }
    for (const row of visible) {
      if (row[0].c.hidden) row[0].c.hidden=false;
      refract(...row);
    }
  }
  function refresh() {
    if (!dirty && optics.length && !document.hidden && !opaque.matches) dirty=requestAnimationFrame(paint);
  }
  function frame(now) {
    if (!dirty && now-lastPaint>=80 && !opaque.matches && !reduce.matches && !navigator.connection?.saveData) refresh();
  }

  function opticsFor(el) {
    const c=document.createElement("canvas"), ctx=c.getContext("2d");
    if (!ctx?.roundRect) return;
    c.className="facet";
    c.setAttribute("aria-hidden","true");
    c.hidden=true;
    el.append(c);
    optics.push({el,c,ctx,scenic:el.id==="camera-hud"});
  }

  // Specular light follows a finger, mouse or stylus. Only composited transform
  // and opacity change during the release. Buttons and text never get filtered.
  function surface(el) {
    el.classList.add("liquid");
    let job=0, x, y, pulse;
    function light(e) {
      if (reduce.matches || opaque.matches) return;
      x=e.clientX; y=e.clientY;
      if (job) return;
      job=requestAnimationFrame(()=>{
        job=0;
        const box=el.getBoundingClientRect(), dx=x-box.left, dy=y-box.top;
        el.style.setProperty("--shine",bound(dx,0,box.width)+"px");
        el.style.setProperty("--shine-y",bound(dy,0,box.height)+"px");
        el.style.setProperty("--angle-glass",Math.atan2(dy-box.height/2,dx-box.width/2)*57.3+90+"deg");
      });
    }
    el.addEventListener("pointermove",light,passive);
    el.addEventListener("pointerdown",e=>{
      if (!e.isPrimary || e.button || reduce.matches || opaque.matches) return;
      light(e);
      pulse?.cancel();
      if (!el.animate || el.id==="dock" || el.classList.contains("masthead-main-capsule") ||
          e.target.closest("input,label")) return;
      const s = el.clientWidth>180 ? .986 : .965;
      pulse=el.animate([{scale:"1"},{scale:s+" .945",offset:.2},
        {scale:"1.013 1.028",offset:.56},{scale:"1"}],{
        duration:410,easing:"cubic-bezier(.22,.72,.3,1)"});
    },passive);
    el.addEventListener("pointerleave",()=>{
      cancelAnimationFrame(job); job=0;
      for(const name of ["--shine","--shine-y","--angle-glass"]) el.style.removeProperty(name);
    },passive);
  }

  function init() {
    const selector = ink ? ".masthead-main-capsule,.masthead-ctrl-capsule,.snow-whisper,#camera-hud" :
      "#dock,.edition-link,.settings,.scene-picker,.cover-actions a,.down,#loupe-switch,#reels";
    const layout=new ResizeObserver(refresh);
    document.querySelectorAll(".reader-tools,#advance,#rewind").forEach(surface);
    document.querySelectorAll(selector).forEach(el=>{
      surface(el);
      if (!el.matches("#dock,.primary,#reels")) {
        opticsFor(el);
        layout.observe(el);
      }
    });
    for(const evt of ["scroll","resize","pageshow"]) window.addEventListener(evt,refresh,passive);
    for(const scroller of document.querySelectorAll("#street-scroll,#desk-scroll")) scroller.addEventListener("scroll",refresh,passive);
    document.addEventListener("visibilitychange",refresh);
    document.addEventListener("load",e=>{if (e.target instanceof HTMLImageElement) refresh();},true);
    opaque.addEventListener("change",refresh);
    refresh();
  }

  // The old light recedes outwards from the palette switch. A plain fade
  // remains available to engines without animatable custom lengths.
  function wash(veil) {
    const b=get("theme-switch").getBoundingClientRect();
    const x=b.left+b.width/2, y=b.top+b.height/2;
    const r=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
    const responsive=window.CSS?.registerProperty && CSS.supports("mask-image","radial-gradient(black,transparent)");
    if (responsive) {
      veil.style.maskImage="radial-gradient(circle at "+x+"px "+(y-veil.getBoundingClientRect().top)+"px, transparent var(--pool), #000 calc(var(--pool) + 155px))";
    }
    return veil.animate(responsive ? [
      {"--pool":"-155px",opacity:1},
      {"--pool":r+"px",opacity:0}
    ] : [{opacity:1},{opacity:0}],{
      duration:765,easing:"cubic-bezier(.4,0,.16,1)",fill:"both"
    });
  }

  // Use the visible project or illustration as the aperture, leaving the
  // actual controls, focus order, and navigation history in the live DOM.
  let aperture;
  function openFilm(trigger, direction) {
    const pan=get("film-pan"), sheet=pan.closest(".modal-sheet");
    const section=pan.closest(".feature");
    const tool=get("film-tools");
    surface(tool);
    surface(get("film-turns"));
    aperture?.cancel();
    if (reduce.matches || !pan.animate) return;
    const timing={easing:"cubic-bezier(.2,.74,.17,1)",duration:560};
    const source=trigger?.closest(".auditorium,[data-work-id]");
    if (source && !direction) {
      const box=(source.querySelector(".work-plate,.work-real-plate") || source).getBoundingClientRect();
      const l=bound(box.left,0,innerWidth), r=bound(box.right,0,innerWidth);
      const t=bound(box.top,0,innerHeight), b=bound(box.bottom,0,innerHeight);
      if (b-t>24 && r-l>24) {
        const start=`inset(${t}px ${innerWidth-r}px ${innerHeight-b}px ${l}px round 24px)`;
        aperture=sheet.animate([{clipPath:start},{clipPath:"inset(0px 0px 0px 0px round 0px)"}],timing);
      }
    }
    const travel=direction?direction*Math.min(150,innerWidth*.26):0;
    pan.animate([
      {opacity:.42,transform:`translate3d(${travel}px,0,0) scale(1.045)`},
      {opacity:1,transform:"translate3d(0,0,0) scale(1)"}
    ],{...timing,duration:640});
    for(const [i,el] of [section.querySelector(".film-title"),section.querySelector(".film-caption"),tool].entries()){
      el.animate([{opacity:0,translate:direction?direction*22+"px 0":"0 12px"},{opacity:1,translate:"0 0"}],
        {...timing,duration:390,delay:70+i*54,fill:"backwards"});
    }
  }
  function closeFilm() { aperture?.cancel(); aperture=null; }

  // Directional reveal over the previous image; the old picture does not
  // disappear while the new one is downloading.
  function revealStill(panel, image, direction) {
    const before=panel.querySelector(".show");
    if(before===image) return;
    for(const el of panel.children) {
      el.getAnimations().forEach(animation=>animation.cancel());
      el.classList.toggle("show",el===image);
      el.classList.remove("under");
    }
    if(!before || reduce.matches) return;
    before.classList.add("under");
    const reveal=image.animate([
      {clipPath:direction<0?"inset(0% 100% 0% 0%)":"inset(0% 0% 0% 100%)",transform:"scale(1.034)"},
      {clipPath:"inset(0% 0% 0% 0%)",transform:"scale(1)"}
    ],{duration:580,easing:"cubic-bezier(.18,.73,.19,1)"});
    reveal.onfinish=()=>before.classList.remove("under");
  }


  window.PortfolioMotion = {decode,swipe,cursor,init,refresh,frame,wash,openFilm,closeFilm,revealStill};
})();
