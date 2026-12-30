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

  // Preserve edge navigation, pinch zoom and vertical reading. On iOS the
  // toolbar changes viewport height while the finger is still on the page.
  function swipe(el, {accept, start, move, end, vertical=false, span}) {
    let hand, suppressUntil=0;
    function complete(step, cancelled, speed=0) {
      const h=hand;
      hand=null;
      if (!h?.axis) return;
      suppressUntil=performance.now()+480;
      if (el.hasPointerCapture?.(h.id)) {
        try { el.releasePointerCapture(h.id); } catch {}
      }
      end(step,cancelled,{speed,span:h.span,distance:h.d,axis:h.axis});
    }
    const cancel=()=>complete(0,true);
    const offset=e=>hand.axis==="y"?hand.y-e.clientY:hand.x-e.clientX;
    function track(e) {
      const d=offset(e), dt=Math.max(1,e.timeStamp-hand.t);
      if (dt>95) hand.speed=0;
      const v=bound((d-hand.d)/dt,-3.2,3.2);
      const weight=v*hand.speed<0?.88:1-Math.exp(-dt/19);
      hand.speed+=(v-hand.speed)*weight;
      hand.t=e.timeStamp;
      hand.d=d;
      if (Math.abs(d)>Math.abs(hand.extreme) || d*hand.extreme<0) hand.extreme=d;
    }
    el.addEventListener("pointerdown", e => {
      if (hand) return cancel();
      suppressUntil=0;
      if (!e.isPrimary || e.button || e.metaKey || e.ctrlKey || e.altKey ||
          (e.pointerType==="touch" && (e.clientX<16 || innerWidth-e.clientX<16)) ||
          (accept && !accept(e))) return;
      hand={id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp,d:0,speed:0,extreme:0,width:innerWidth};
    },passive);
    window.addEventListener("pointerdown",e=>{
      if(hand && hand.id!==e.pointerId && e.pointerType==="touch") cancel();
    },{passive:true,capture:true});
    window.addEventListener("pointermove",e=>{
      if (!hand || hand.id!==e.pointerId) return;
      const dx=Math.abs(hand.x-e.clientX), dy=Math.abs(hand.y-e.clientY);
      if (!hand.axis) {
        if (Math.max(dx,dy)<7) return;
        if (!vertical && dx<dy*1.1) {
          if (dy>dx*1.18 || dy>14) cancel();
          return;
        }
        hand.axis=dy>dx?"y":"x";
        hand.span=Math.max(1,span?span(hand.axis):el.clientWidth);
        try { el.setPointerCapture(e.pointerId); } catch { return cancel(); }
        start?.(e);
      }
      track(e);
      move(bound(hand.d/hand.span,-1,1),e);
    },passive);
    window.addEventListener("pointerup",e=>{
      if (!hand || hand.id!==e.pointerId) return;
      if(!hand.axis){hand=null;return;}
      // WebKit may repeat the last sample on lift. Keep its velocity unless
      // the user paused. A deliberate pull back can cancel a long swipe.
      const h=hand;
      if (Math.abs(offset(e)-h.d)>1) track(e);
      const gap=Math.max(0,e.timeStamp-h.t);
      const speed=h.speed*Math.exp(-Math.max(0,gap-18)/36);
      const dir=Math.sign(h.d), distance=Math.abs(h.d);
      const retreat=Math.abs(h.extreme)-distance;
      const back=retreat>24 && distance<h.span*.62 && speed*dir<-.22;
      const flick=speed*dir>.42 && distance>17;
      complete(!back && (flick||distance>bound(h.span*.235,30,100))?dir:0,false,speed);
    },passive);
    window.addEventListener("pointercancel",e=>{ if(hand?.id===e.pointerId) cancel(); },passive);
    el.addEventListener("lostpointercapture",e=>{
      // The initial target can be a child. Its implicit capture is handed
      // over to this element when the first deliberate movement arrives.
      if(hand?.id===e.pointerId && e.target===el && hand.axis)cancel();
    },passive);
    window.addEventListener("blur",cancel);
    window.addEventListener("pagehide",cancel);
    window.addEventListener("resize",()=>{
      if(hand && Math.abs(innerWidth-hand.width)>2) cancel();
    },passive);
    el.addEventListener("click",e=>{
      if (!e.detail || performance.now()>suppressUntil) return;
      suppressUntil=0;
      e.preventDefault();e.stopPropagation();
    },true);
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
  // A single small GPU surface for the thumb control. Its texture covers
  // just the glass and a few pixels beyond it, never the whole scene.
  function directorLens(item) {
    const canvas=item.c;
    const gl=canvas.getContext("webgl",{
      antialias:false,depth:false,stencil:false,alpha:true,premultipliedAlpha:true,
      preserveDrawingBuffer:false,powerPreference:"low-power"
    });
    if (!gl) return null;
    const vs=`attribute vec2 xy;
      varying vec2 uv;
      void main() {
        uv=vec2(0.5+xy.x*.5,0.5-xy.y*.5);
        gl_Position=vec4(xy,0.,1.);
      }`;
    const fs=`precision highp float;
      varying vec2 uv;
      uniform sampler2D photo;
      uniform vec2 size;
      uniform vec3 finger;
      uniform float inset;
      uniform float radius;
      uniform float ivory;
      vec3 sampleAt(vec2 p) {
        return texture2D(photo,(p+inset)/(size+inset*2.)).rgb;
      }
      void main(){
        vec2 p=uv*size, c=p-.5*size;
        vec2 q=abs(c)-(.5*size-radius);
        vec2 corner=max(q,vec2(0.));
        float di=radius-length(corner)-min(0.,max(q.x,q.y));
        float band=min(radius*.63,13.);
        if (di<0. || di>band+1.) {gl_FragColor=vec4(0.);return;}
        vec2 axis=dot(corner,corner)>.00001 ? normalize(corner) : (q.x>q.y?vec2(1.,0.):vec2(0.,1.));
        vec2 normal=sign(c)*axis;
        vec2 away=p-finger.xy;
        float press=finger.z*exp(-dot(away,away)/4300.);
        float slope=1.-smoothstep(0.,band,di);
        float angle=slope*(1.22+.17*press);
        vec3 surface=vec3(normal*sin(angle),cos(angle));
        // Bend only at the bevel. Keep the optical centre transparent.
        vec3 ray=refract(vec3(0.,0.,-1.),surface,.686);
        vec2 bend=ray.xy*(15.5+4.5*press)/max(.4,-ray.z);
        vec2 hit=p+bend+away*.054*press;
        vec2 split=normal*(.27+.44*press)*slope;
        vec3 light=sampleAt(hit);
        light.r=sampleAt(hit+split).r;
        light.b=sampleAt(hit-split).b;
        vec3 mirror=sampleAt(p+normal*(6.-di));
        float fresnel=pow(1.-surface.z,3.);
        light=mix(light,mirror,.28*fresnel+.09*slope);
        vec2 torch=normalize(mix(vec2(-.54,-.84),normalize(finger.xy-p+vec2(.001)),finger.z*.57));
        float facing=dot(normal,torch);
        float glint=pow(max(facing,0.),6.)+.57*pow(max(-facing,0.),11.);
        float line=1.-smoothstep(.38,1.65,abs(di-1.12));
        float caustic=1.-smoothstep(0.,2.1,abs(di-6.6+press));
        vec3 hue=mix(vec3(.74,.9,1.),vec3(1.,.89,.73),.5+.5*normal.x);
        light=light*(.95+.12*slope)+hue*(line*(.17+.69*glint)+caustic*(.052+.17*glint)+press*.18);
        float a=(1.-smoothstep(2.,band,di))*smoothstep(0.,.8,di);
        a*=.73+press*.18-.085*ivory;
        gl_FragColor=vec4(min(light,vec3(1.))*a,a);
      }`;
    const prog=gl.createProgram();
    for(const [kind,code] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const part=gl.createShader(kind);
      gl.shaderSource(part,code);gl.compileShader(part);
      gl.attachShader(prog,part);gl.deleteShader(part);
    }
    gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS))return null;
    gl.useProgram(prog);
    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const vertex=gl.getAttribLocation(prog,"xy");
    gl.vertexAttribPointer(vertex,2,gl.FLOAT,false,0,0);
    gl.enableVertexAttribArray(vertex);
    const uniform=name=>gl.getUniformLocation(prog,name);
    const size=uniform("size"), finger=uniform("finger"), radius=uniform("radius"), ivory=uniform("ivory");
    const pad=9;
    gl.uniform1f(uniform("inset"),pad);
    const tex=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,tex);
    for(const v of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,v,gl.LINEAR);
    for(const v of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,v,gl.CLAMP_TO_EDGE);
    const strip=document.createElement("canvas"), brush=strip.getContext("2d",{alpha:false});
    if (!brush) return null;
    canvas.classList.add("lens");
    let w,h;
    function shine() {
      if (!w || !h || gl.isContextLost()) return;
      const touch=touches.get(item.el);
      gl.uniform3f(finger,touch?.x??w*.21,touch?.y??0,touch?.pressure||0);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
    function draw(rect,sources) {
      if(gl.isContextLost())return;
      w=item.el.offsetWidth;h=item.el.offsetHeight;
      if(!w || !h)return;
      const density=Math.min(2,devicePixelRatio||1);
      const cw=Math.round(w*density),ch=Math.round(h*density);
      const bw=Math.ceil((w+2*pad)*density),bh=Math.ceil((h+2*pad)*density);
      const resize=canvas.width!==cw || canvas.height!==ch;
      if (resize){
        canvas.width=cw;canvas.height=ch;
        strip.width=bw;strip.height=bh;
        gl.viewport(0,0,cw,ch);
        gl.uniform2f(size,w,h);
        gl.uniform1f(radius,Math.min(w/2,h/2,parseFloat(getComputedStyle(item.el).borderTopLeftRadius)||h/2));
      }
      const day=ink && root.dataset.theme==="light";
      gl.uniform1f(ivory,Number(day));
      const sx=w/rect.width, sy=h/rect.height;
      const left=rect.left-pad/sx,top=rect.top-pad/sy;
      const right=rect.right+pad/sx,bottom=rect.bottom+pad/sy;
      const kx=bw/(right-left),ky=bh/(bottom-top);
      brush.fillStyle=day?"#eee8df":root.dataset.scene==="desk"?"#10172b":"#13293e";
      brush.fillRect(0,0,bw,bh);
      for(const s of sources){
        if(!s) continue;
        const x=Math.max(left,s.left,s.crop?.left??left), y=Math.max(top,s.top);
        const dx=Math.min(right,s.left+s.width,s.crop?.right??right)-x;
        const dy=Math.min(bottom,s.top+s.height)-y;
        if(dx<=0 || dy<=0)continue;
        brush.drawImage(s.img,(x-s.left)*s.sx,(y-s.top)*s.sy,dx*s.sx,dy*s.sy,
          (x-left)*kx,(y-top)*ky,dx*kx,dy*ky);
        if(!ink && s.img.parentElement?.classList.contains("dim")){
          brush.fillStyle="rgba(7,12,25,.48)";
          brush.fillRect((x-left)*kx,(y-top)*ky,dx*kx,dy*ky);
        }
      }
      if (resize) gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,strip);
      else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,strip);
      shine();
    }
    return {draw,shine};
  }


  const touches=new WeakMap(),lenses=new WeakMap();
  const contrast=matchMedia("(prefers-contrast: more), (forced-colors: active)");
  const limited=()=>opaque.matches||contrast.matches||navigator.connection?.saveData;
  function sampleLayers(source,turning) {
    if(ink)return [source,sourceBox(get("fg-snow-canvas"))];
    if(!turning)return [source];
    // Both pictures can be under the same control during a drag.
    return [...document.querySelectorAll(".shot.entering,.shot.departing")]
      .sort((a,b)=>Number(a.style.zIndex)-Number(b.style.zIndex))
      .map(el=>{
        const box=sourceBox(el.querySelector("#river-view,.scene-print,img.street-art,#window>img"));
        if(box)box.crop=el.getBoundingClientRect();
        return box;
      });
  }
  function paint(now) {
    dirty=0;
    lastPaint=now;
    if (!optics.length || document.hidden || limited()) return;
    const reading=!document.body.classList.contains("cinema");
    const desktop=ink && reading && root.classList.contains("lg-webgl-active");
    const turning=!ink && get("top").classList.contains("turning");
    const visible=[];
    let sources,source,prepared=false;
    for(const item of optics) {
      const {el,c}=item;
      if(turning && !item.director)continue;
      const rect=el.getBoundingClientRect();
      if (rect.height<2 || rect.width<2 || rect.bottom<0 || rect.top>innerHeight ||
          (ink && (desktop || reading===item.scenic)) ||
          (!ink && (el.closest(".compact") || (el.closest(".shot") && root.dataset.scene!=="river")))) {
        if (!c.hidden)c.hidden=true;
        continue;
      }
      if (!prepared) {
        source=sourceBox(ink?get("world-canvas"):document.querySelector(".shot.is-active :is(#river-view,.scene-print,img.street-art,#window>img)"));
        prepared=true;
      }
      if(item.gpu) sources??=sampleLayers(source,turning);
      // A narrow phone leaves a strip below the desk image. Keep the
      // photograph in the upper rim and the room colour underneath it.
      const margin=item.director?rect.height/2:0;
      const outside=!source || rect.top+rect.height/2+margin<source.top || rect.top+rect.height/2-margin>source.top+source.height;

      if (outside && !(turning && item.gpu && sources.some(Boolean))) {
        if (!c.hidden)c.hidden=true;
      } else visible.push([item,rect]);
    }
    for(const [item,rect] of visible) {
      if(item.c.hidden)item.c.hidden=false;
      if (item.gpu) {
        try { item.gpu.draw(rect,sources); }
        catch { fallback(item); }
      } else refract(item,rect,source);
    }
    // A compositor-only transition otherwise sends no scroll events.
    if(turning && get("top").classList.contains("coasting") && !reduce.matches && !dirty)dirty=requestAnimationFrame(paint);
  }
  function refresh() {
    if (!dirty && optics.length && !document.hidden && !limited()) dirty=requestAnimationFrame(paint);
  }
  function frame(now,moving=false) {
    if (!dirty && now-lastPaint>=(moving?24:85) && !reduce.matches)refresh();
  }
  function makeFacet(){
    const c=document.createElement("canvas");
    c.className="facet";c.setAttribute("aria-hidden","true");
    c.hidden=true;
    return c;
  }
  function fallback(item){
    if(!item.gpu)return;
    lenses.delete(item.el);
    item.gpu=null;
    const c=makeFacet();
    item.c.replaceWith(c);item.c=c;item.ctx=c.getContext("2d");
    if(!item.ctx?.roundRect)optics.splice(optics.indexOf(item),1);
    else refresh();
  }
  function opticsFor(el) {
    const scenic=el.id==="camera-hud";
    const director=scenic||el.classList.contains("scene-picker");
    const item={el,c:makeFacet(),scenic,director};
    if(director && !limited() && !reduce.matches && location.protocol!=="file:"){
      try{item.gpu=directorLens(item);}catch{}
    }
    if(item.gpu){
      lenses.set(el,item);
      item.c.addEventListener("webglcontextlost",()=>fallback(item),{once:true});
    }else{
      item.c=makeFacet();
      item.ctx=item.c.getContext("2d");
      if (!item.ctx?.roundRect)return;
    }
    el.append(item.c);
    optics.push(item);
  }


  // Keep the highlight and the local refraction centred on the same
  // contact. A hold stays compressed until lift, cancel or navigation.
  const wired=new WeakSet();
  function surface(el) {
    if (!el || wired.has(el))return;
    wired.add(el);
    el.classList.add("liquid");
    const flex=el.matches(".scene-picker,.camera-hud,.settings,.masthead-ctrl-capsule,.masthead-main-capsule,.film-turns,.reader-tools");
    let job=0, id=null, x=0, y=0, over=false, pressure=0, last=0;
    let px,py;
    function tick(now) {
      job=0;
      const step=bound(now-last,6,40);
      last=now;
      const down=id!==null;
      const goal=down?1:over?.42:0;
      pressure+=(goal-pressure)*(1-Math.exp(-step/(down?30:68)));
      if(Math.abs(goal-pressure)<.009)pressure=goal;
      if (!pressure || !el.isConnected || limited() || reduce.matches){
        for(const key of ["--shine","--shine-y","--angle-glass","--pull-x","--pull-y","--spark"])el.style.removeProperty(key);
        touches.delete(el);
        lenses.get(el)?.gpu?.shine();
        px=py=undefined;
        return;
      }
      const r=el.getBoundingClientRect();
      const tx=bound(x-r.left,0,r.width),ty=bound(y-r.top,0,r.height);
      const gain=1-Math.exp(-step/14);
      px=px===undefined?tx:px+(tx-px)*gain;
      py=py===undefined?ty:py+(ty-py)*gain;
      const nx=px/Math.max(1,r.width)-.5, ny=py/Math.max(1,r.height)-.5;
      const glow=pressure*pressure;
      el.style.setProperty("--shine",px.toFixed(2)+"px");
      el.style.setProperty("--shine-y",py.toFixed(2)+"px");
      el.style.setProperty("--angle-glass",(Math.atan2(ny,nx)*57.3+90).toFixed(1)+"deg");
      el.style.setProperty("--spark",glow.toFixed(3));
      if(flex && down) {
        el.style.setProperty("--pull-x",(nx*5*pressure).toFixed(2)+"px");
        el.style.setProperty("--pull-y",(ny*3*pressure).toFixed(2)+"px");
      }
      touches.set(el,{x:px,y:py,pressure});
      lenses.get(el)?.gpu?.shine();
      if(pressure!==goal || Math.abs(px-tx)+Math.abs(py-ty)>.24)queue();
    }
    function queue(){if(!job) job=requestAnimationFrame(tick);}
    function move(e){
      if (id!==null && e.pointerId!==id)return;
      if (reduce.matches || limited())return;
      x=e.clientX;y=e.clientY;
      over=e.pointerType==="mouse" && e.type==="pointermove" && !e.buttons;
      queue();
    }
    function lift(e) {
      if(e?.pointerId!=null && e.pointerId!==id)return;
      id=null;over=false;
      el.classList.remove("pressing");
      for(const k of ["pointerup","pointercancel","blur","pagehide"])window.removeEventListener(k,lift,true);
      window.removeEventListener("pointermove",move,true);
      queue();
    }
    el.addEventListener("pointerdown",e=>{
      if (!e.isPrimary || e.button || reduce.matches || limited() || e.target.closest("input,label"))return;
      id=e.pointerId;move(e);
      if(flex)el.classList.add("pressing");
      for(const k of ["pointerup","pointercancel","blur","pagehide"])window.addEventListener(k,lift,{capture:true,passive:true});
      window.addEventListener("pointermove",move,{capture:true,passive:true});
    },passive);
    el.addEventListener("pointermove",e=>{if(id===null && e.pointerType==="mouse")move(e);},passive);
    el.addEventListener("pointerleave",()=>{if(id===null){over=false;queue();}},passive);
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
    contrast.addEventListener("change",refresh);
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
