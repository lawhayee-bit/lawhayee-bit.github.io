"use strict";
/* The three Shanghai scenes are independent of the research and CV readers. */
window.createPortfolioCover = function createPortfolioCover({ tr, motion, clearPerson, centerStreet, showToast }) {
  const get = id => document.getElementById(id);
  const html = document.documentElement;
  const top = get("top"), frame = get("waterfront"), photo = get("river-view");
  const scenes = ["river", "street", "desk"];
  const slides = [...top.querySelectorAll("[data-shot]")];
  const choices = [...top.querySelectorAll("[data-change]")];
  const portrait = matchMedia("(max-aspect-ratio: 4/5)");
  const night = () => html.dataset.theme === "dark";
  const clock = new Intl.DateTimeFormat("en-GB", {timeZone:"Asia/Shanghai",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
  const updateTime = () => {
    if (!document.hidden) get("sh-time").textContent = clock.format(new Date());
  };
  updateTime();
  setInterval(updateTime, 30000);
  document.addEventListener("visibilitychange",updateTime);

  let active=0, inView=false, request=0, timer=0;
  const titles = () => tr([night()?"浦江夜色":"浦江暮色","电影院门口","窗前书桌"],
                           [night()?"River at night":"River at dusk","The cinema","My desk"]);
  function labelScenes() {
    const labels=titles();
    get("scene-count").textContent = "0"+(active+1)+" / 03";
    get("scene-title").textContent=labels[active];
    choices.forEach((button,i)=>{
      button.setAttribute("aria-pressed",String(i===active));
      button.setAttribute("aria-label",labels[i]);
      button.title=labels[i];
    });
    get("scene-frames").setAttribute("aria-label",tr("切换上海场景","Switch Shanghai scenes"));
    get("next-scene").setAttribute("aria-label",tr("下一幕，","Next scene, ")+labels[(active+1)%3]);
    get("next-scene").title=get("next-scene").getAttribute("aria-label");
  }

  /* Object-fit coordinates are shared by water reflections and the optical loupe. */
  let fit = null;
  function measure(){
    if(!photo.naturalWidth) return;
    const width=frame.clientWidth, height=frame.clientHeight;
    const scale=Math.max(width/photo.naturalWidth,height/photo.naturalHeight);
    const w=photo.naturalWidth*scale, h=photo.naturalHeight*scale;
    const pos=getComputedStyle(photo).objectPosition.split(" ").map(v=>parseFloat(v)/100);
    fit={w,h,width,height,x:(width-w)*pos[0],y:(height-h)*pos[1]};
    if(zoom) moveLens(x,y);
    const dpr=Math.min(1.5,window.devicePixelRatio||1);
    glints.width=width*dpr;glints.height=height*dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    wake();
  }
  const glints=get("glints"),ctx=glints.getContext("2d");
  const sparkles = Array.from({length:92},(_,i)=>({
    u:(i*.61803399)%1,v:(i*.41421356)%1,shift:(i*3.3)%7,speed:.8+(i%5)*.19
  }));
  /* Short broken reflections stay between the shore, the railing and the figure. */
  function paintWater(){
    timer=0;
    if(!fit||!inView||document.hidden||active!==0||top.closest("[inert]")||motion.matches)return;
    const t=performance.now()*.001;
    const {x,y,w,h,width,height}=fit;
    ctx.clearRect(0,0,width,height);
    const vertical=portrait.matches;
    ctx.fillStyle=night()?"#b0edff":"#fff8ce";
    for(const s of sparkles){
      const u=vertical?.22+s.u*.75:.45+s.u*.53;
      const v=vertical?.663+s.v*.070:.577+s.v*(.135-.065*s.u);
      if(vertical?u>.625&&u<.81:u>.705&&u<.8)continue;
      const power=Math.max(0,Math.sin(s.shift+t*s.speed));
      ctx.globalAlpha=power*power*.52;
      ctx.fillRect(x+w*u+Math.sin(t+s.shift)*3,y+h*v,1+power*w*.007,1.05);
    }
    ctx.globalAlpha=1;
    timer=setTimeout(()=>{timer=0;wake();},65);
  }
  function wake(){
    if(!timer&&fit&&inView&&!document.hidden&&active===0&&!motion.matches)timer=requestAnimationFrame(paintWater);
  }
  new IntersectionObserver(([entry])=>{
    inView=entry.isIntersecting;
    if(!inView) setZoom(false);
    wake();
  }).observe(top);
  motion.addEventListener("change",()=>{
    ctx.clearRect(0,0,glints.width,glints.height);wake();
  });
  document.addEventListener("visibilitychange",wake);
  new MutationObserver(wake).observe(top.closest("main"),{attributes:true,attributeFilter:["inert"]});

  /* Only the small glass disc is redrawn while it moves. The falloff at the
     rim bends distant objects more than the centre. No readback of local files. */
  const lens=get("loupe"),toggle=get("loupe-switch"),surface=lens.querySelector("canvas");
  const g=surface.getContext("2d");
  let zoom=false, x=0, y=0, lensFrame=0;
  function paintLens(){
    lensFrame=0;
    if(!zoom||!fit||!photo.complete||!photo.naturalWidth)return;
    const d=lens.clientWidth, r=d/2, dpr=Math.min(window.devicePixelRatio||1,2);
    if(surface.width!==Math.round(d*dpr))surface.width=surface.height=Math.round(d*dpr);
    g.setTransform(dpr,0,0,dpr,0,0);
    g.clearRect(0,0,d,d);
    const u=(x-fit.x)/fit.w,v=(y-fit.y)/fit.h;
    const span=photo.naturalWidth/fit.w;
    function sample(radius,factor){
      const source=radius*span/factor;
      g.save();
      g.beginPath();g.arc(r,r,radius,0,Math.PI*2);g.clip();
      g.drawImage(photo,u*photo.naturalWidth-source,v*photo.naturalHeight-source,2*source,2*source,r-radius,r-radius,2*radius,2*radius);
      g.restore();
    }
    // Nested circular samples give the glass a continuous increasing optical power.
    for(let n=0;n<=22;n++){
      const q=n/22;
      sample(r*(1-.27*q),1.02+.77*Math.sqrt(q)*(2-q));
    }
    lens.style.translate=(x-r)+"px "+(y-r)+"px";
  }
  function moveLens(cx,cy){
    if(!fit||!zoom)return;
    const bound=lens.offsetWidth*.48;
    x=Math.max(bound,Math.min(fit.width-bound,cx));
    y=Math.max(bound,Math.min(fit.height-bound,cy));
    if(!lensFrame)lensFrame=requestAnimationFrame(paintLens);
  }
  function setZoom(on){
    if(on===zoom)return;
    zoom=on;
    lens.hidden=!on;
    frame.classList.toggle("zooming",on);
    toggle.setAttribute("aria-pressed",String(on));
    labelZoom();
    if(!on){
      get("toast-notice").classList.remove("show");
      return;
    }
    measure();
    if(!fit)return;
    moveLens(fit.x+fit.w*.66,fit.y+fit.h*(portrait.matches?.58:.36));
    if(!motion.matches)lens.animate([{scale:.28,opacity:0},{scale:1.055,opacity:1,offset:.65},{scale:1,opacity:1}],{duration:380,easing:"ease-out"});
    showToast(tr("拖动或按方向键移动镜头，再点一次放大镜退出。","Drag or use the arrow keys. Select the lens again to close."));
  }
  function labelZoom(){
    const label=zoom?tr("关闭放大镜","Close magnifier"):tr("放大画面","Magnify the river view");
    toggle.setAttribute("aria-label",label);toggle.title=label;
  }
  toggle.addEventListener("click",()=>setZoom(!zoom));
  function aim(e){
    if(!zoom||e.target.closest("button,a"))return;
    const b=frame.getBoundingClientRect();
    moveLens(e.clientX-b.left,e.clientY-b.top-(e.pointerType==="touch"?62:0));
  }
  frame.addEventListener("pointermove",aim,{passive:true});
  frame.addEventListener("pointerdown",e=>{
    if(zoom&&!e.target.closest("button,a")){
      frame.setPointerCapture(e.pointerId);aim(e);
    }
  });
  window.addEventListener("keydown",e=>{
    if(!zoom)return;
    if(e.key==="Escape"){setZoom(false);toggle.focus({preventScroll:true});return;}
    if(e.key==="Tab"){setZoom(false);return;}
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];
    if(!delta||e.altKey||e.metaKey||e.ctrlKey)return;
    e.preventDefault();moveLens(x+delta[0]*24,y+delta[1]*24);
  });
  document.addEventListener("pointerdown",e=>{if(!frame.contains(e.target))setZoom(false);},{passive:true});
  new ResizeObserver(measure).observe(frame);
  photo.addEventListener("load",measure);

  function setArtwork(){
    const base=night()?"night":"river";
    const source="assets/views/"+base+(portrait.matches?"-v":"")+".webp";
    const id=++request;
    const thumb="assets/views/small-"+base+".webp";
    const preview=choices[0].querySelector("img");
    if(!preview.src.endsWith(thumb))preview.src=thumb;
    if(photo.currentSrc?.endsWith(source)){if(photo.complete) measure();return;}
    const img=new Image();
    img.onerror=()=>{if(id===request)showToast(tr("图片暂时未能载入","Artwork unavailable"));};
    img.decoding="async";
    img.onload=async()=>{
      try{await img.decode();}catch{}
      if(id!==request)return;
      let veil;
      if(!motion.matches&&photo.complete&&photo.naturalWidth&&inView){
        veil=document.createElement("img");veil.alt="";veil.className="cover-veil";veil.src=photo.currentSrc;
        photo.parentElement.after(veil);
      }
      photo.parentElement.querySelector("source").srcset="assets/views/"+base+"-v.webp";
      photo.setAttribute("src","assets/views/"+base+".webp");
      if(veil){
        const fade=veil.animate([{opacity:1},{opacity:0}],{duration:770,easing:"ease-in-out"});
        fade.onfinish=fade.oncancel=()=>veil.remove();
      }
      measure();
    };
    img.src=source;
  }
  portrait.addEventListener("change",setArtwork);
  function select(name,go=false){
    const index=scenes.indexOf(name);
    if(index<0)return;
    const shot=slides[index],old=slides[active];
    setZoom(false);
    if(index!==active)clearPerson();
    const image=shot.querySelector("img[data-src]");
    if(image){image.src=image.dataset.src;delete image.dataset.src;}
    slides.forEach(el=>{
      el.inert=el!==shot;
      el.setAttribute("aria-hidden",String(el!==shot));
      el.classList.toggle("is-active",el===shot);
    });
    html.dataset.scene=name;
    active=index;
    labelScenes();
    if(index===1)centerStreet(false);
    if(index===2&&old!==shot){
      const desk=get("desk-scroll");
      desk.scrollLeft=(desk.scrollWidth-desk.clientWidth)*.5;
    }
    if(go){
      choices[index].focus({preventScroll:true});
      top.scrollIntoView({behavior:motion.matches?"instant":"smooth"});
    }
    wake();
  }
  choices.forEach(button=>button.addEventListener("click",()=>select(button.dataset.change)));
  get("next-scene").addEventListener("click",()=>select(scenes[(active+1)%3]));
  get("try-street").addEventListener("click",()=>select("street",true));
  get("scene-frames").addEventListener("keydown",e=>{
    const d=e.key==="ArrowRight"?1:e.key==="ArrowLeft"?-1:0;
    if(d&&!e.altKey){e.preventDefault();select(scenes[(active+d+3)%3]);choices[active].focus({preventScroll:true});}
  });
  const frames=get("scene-frames");
  let drag=null, swiped=false;
  frames.addEventListener("pointerdown",e=>{
    if(!e.isPrimary||e.button!==0)return;
    swiped=false;
    drag={id:e.pointerId,x:e.clientX};
  });
  frames.addEventListener("pointercancel",()=>drag=null);
  frames.addEventListener("pointerup",e=>{
    if(drag?.id!==e.pointerId)return;
    const shift=e.clientX-drag.x;
    drag=null;
    if(Math.abs(shift)>32){
      swiped=true;
      select(scenes[(active+(shift<0?1:2))%3]);
    }
  });
  // Suppress only the click paired with this swipe. A new tap starts immediately.
  frames.addEventListener("click",e=>{
    if(swiped && e.detail){swiped=false;e.stopPropagation();e.preventDefault();}
  },true);
  document.querySelectorAll('a[href="#top"]').forEach(el=>el.addEventListener("click",()=>select("river")));
  function update(){
    get("cover-line").textContent=tr("我做推荐系统，也研究市场波动。","I build recommender systems and study market volatility.");
    top.setAttribute("aria-label",tr("上海序幕","Shanghai prologue"));
    photo.alt=tr("背黄书包的学生站在黄浦江边，望向陆家嘴。","A student with a yellow backpack looks across the Huangpu River at Shanghai’s skyline.");
    get("dock").setAttribute("aria-label",tr("主导航","Main navigation"));
    get("street-top-droplet").setAttribute("aria-label",tr("回到顶部","Back to top"));
    get("lab-tabs").setAttribute("aria-label",tr("选择实验","Select experiment"));
    get("reels").setAttribute("aria-label",tr("选择作品","Select project"));
    get("reels").setAttribute("role","group");
    const gallery=get("screen").closest(".auditorium");
    gallery.setAttribute("aria-label",tr("作品放映","Selected projects"));
    gallery.setAttribute("aria-roledescription",tr("轮播","carousel"));
    labelScenes();labelZoom();setArtwork();
  }
  update();
  return {update,select,get scene(){return scenes[active];},get zoom(){return zoom;}};
};
