"use strict";
/* The three Shanghai scenes are independent of the research and CV readers. */
window.createPortfolioCover = function createPortfolioCover({ tr, motion, clearPerson, centerStreet, showToast, reflectScene }) {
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
      frame.querySelector(".cover-veil")?.remove();
      if(!motion.matches&&photo.complete&&photo.naturalWidth&&inView){
        veil=document.createElement("img");veil.alt="";veil.className="cover-veil";veil.src=photo.currentSrc;
        photo.parentElement.after(veil);
      }
      photo.parentElement.querySelector("source").srcset="assets/views/"+base+"-v.webp";
      photo.setAttribute("src","assets/views/"+base+".webp");
      if(veil){
        const fade=fx.wash(veil);
        fade.onfinish=fade.oncancel=()=>veil.remove();
      }
      measure();
    };
    img.src=source;
  }
  portrait.addEventListener("change",setArtwork);
  const fx=window.PortfolioMotion;
  const frames=get("scene-frames"), picker=frames.parentElement;
  const point=fx.cursor(frames,choices);
  let slide=null;
  const neighbor=step=>(active+step+scenes.length)%scenes.length;
  async function prepare(index) {
    const image=slides[index].querySelector("img[data-src]");
    if (!image) return;
    const url=image.dataset.src;
    delete image.dataset.src;
    // The small print on the strip is already available even on a slow link.
    const thumb=choices[index].querySelector("img").src;
    const back=image.parentElement;
    back.style.setProperty("--preview","url("+JSON.stringify(thumb)+")");
    back.classList.add("developing");
    function ready(art) {
      back.classList.remove("developing");
      back.style.removeProperty("--preview");
      if (!motion.matches && slides[index].classList.contains("is-active"))
        art.animate([{opacity:.4},{opacity:1}],{duration:215,easing:"ease-out"});
      fx.refresh();
    }
    const bitmap=await fx.decode(url);
    if (bitmap) {
      try {
        const print=document.createElement("canvas");
        print.className="scene-print "+image.className;
        print.setAttribute("aria-hidden","true");
        print.width=bitmap.width;
        print.height=bitmap.height;
        const target=print.getContext("bitmaprenderer");
        if (target) target.transferFromImageBitmap(bitmap);
        else print.getContext("2d",{alpha:false}).drawImage(bitmap,0,0);
        bitmap.close();
        image.replaceWith(print);
        ready(print);
        return;
      } catch { bitmap.close(); }
    }
    image.decoding="async";
    image.onload=()=>ready(image);
    image.onerror=()=>{
      image.dataset.src=url;
      image.removeAttribute("src");
      if (active===index) showToast(tr("大图未能载入，点缩略图重试。","Select this thumbnail to retry the artwork."));
    };
    image.src=url;
  }
  function center(index) {
    if(index===1)centerStreet(false);
    if(index===2){
      const desk=get("desk-scroll");
      desk.scrollLeft=(desk.scrollWidth-desk.clientWidth)*.5;
    }
  }
  function commit(index) {
    if (index!==active) clearPerson();
    setZoom(false);
    slides.forEach((el,i)=>{
      el.inert=i!==index;
      el.setAttribute("aria-hidden",String(i!==index));
      el.classList.toggle("is-active",i===index);
    });
    html.dataset.scene=scenes[index];
    reflectScene(scenes[index]);
    active=index;
    labelScenes();
    point(index);
    wake();
    fx.refresh();
  }
  function finishSlide() {
    if (!slide) return;
    const {outgoing,incoming,effects}=slide;
    slide=null;
    for(const effect of effects)effect.cancel();
    for(const pane of [outgoing,incoming]){
      pane.classList.remove("departing","entering");
      pane.style.removeProperty("transform");
      pane.style.removeProperty("border-radius");
    }
    top.classList.remove("turning");
    fx.refresh();
  }
  function begin(index,dir) {
    finishSlide();
    prepare(index);
    center(index);
    const outgoing=slides[active],incoming=slides[index];
    slide={outgoing,incoming,index,dir,t:0,effects:[]};
    outgoing.classList.add("departing");
    incoming.classList.add("entering");
    top.classList.add("turning");
  }
  const transformIn=(d,t)=>"translate3d("+d*100*(1-t)+"%,0,0)";
  const transformOut=(d,t)=>"translate3d("+(-d*19*t)+"%,0,0)";
  const curve=(d,t)=>{
    const r=Math.round(32*(1-t))+"px";
    return d===1?r+" 0 0 "+r:"0 "+r+" "+r+" 0";
  };
  function preview(amount) {
    if (motion.matches) return;
    const dir=amount<0?-1:1, t=Math.abs(amount);
    const index=neighbor(dir);
    if (!slide || slide.dir!==dir) begin(index,dir);
    slide.t=t;
    slide.incoming.style.transform=transformIn(dir,t);
    slide.incoming.style.borderRadius=curve(dir,t);
    slide.outgoing.style.transform=transformOut(dir,t);
    point(active+(index-active)*t,true);
  }
  function settle(forward) {
    const {outgoing,incoming,index,dir,t,effects}=slide;
    const end=forward?1:0;
    if (forward) commit(index);
    else point(active);
    if (Math.abs(t-end)<.003 || motion.matches) return finishSlide();
    const options={
      duration:forward?Math.round(285+325*(1-t)):Math.round(190+180*t),
      easing:forward?"cubic-bezier(.19,.79,.19,1)":"cubic-bezier(.2,.74,.27,1)",
      fill:"both"
    };
    const enter=incoming.animate([t,end].map(p=>({
      transform:transformIn(dir,p),borderRadius:curve(dir,p)
    })),options);
    effects.push(enter,outgoing.animate([t,end].map(p=>({transform:transformOut(dir,p)})),options));
    const token=slide;
    enter.onfinish=()=>{ if(slide===token)finishSlide(); };
    if (!forward) return;
    const copy=incoming.querySelector(".cover-copy,#question,.desk-title");
    if(copy)effects.push(copy.animate([
      {opacity:Math.max(.32,t),translate:dir*24*(1-t)+"px 0"},
      {opacity:1,translate:"0px 0px"}
    ],{duration:options.duration+10,easing:"cubic-bezier(.18,.66,.38,1)"}));
  }
  function select(name,go=false){
    const index=scenes.indexOf(name);
    if(index<0)return;
    finishSlide();
    prepare(index);
    if(index!==active && !motion.matches && inView && !go) {
      begin(index,neighbor(1)===index?1:-1);
      settle(true);
    } else {
      if(index!==active || index===1)center(index);
      commit(index);
    }
    if(go){
      choices[index].focus({preventScroll:true});
      top.scrollIntoView({behavior:motion.matches?"instant":"smooth"});
    }
  }
  choices.forEach((button,i)=>{
    button.addEventListener("click",()=>select(scenes[i]));
    button.addEventListener("focus",()=>prepare(i));
    button.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse")prepare(i);});
  });
  get("next-scene").addEventListener("pointerdown",()=>prepare(neighbor(1)),{passive:true});
  get("next-scene").addEventListener("click",()=>select(scenes[neighbor(1)]));
  get("try-street").addEventListener("click",()=>select("street",true));
  frames.addEventListener("keydown",e=>{
    const d=e.key==="ArrowRight"?1:e.key==="ArrowLeft"?-1:0;
    if(d&&!e.altKey){e.preventDefault();select(scenes[neighbor(d)]);choices[active].focus({preventScroll:true});}
  });
  for(const zone of [picker,frame,get("question"),top.querySelector(".desk-title")]){
    fx.swipe(zone,{
      accept:e=>zone===picker || (!zoom && !e.target.closest("button:not(#loupe-switch),a")),
      span:()=>zone===picker?Math.min(picker.clientWidth*.65,220):Math.min(top.clientWidth*.9,680),
      start:finishSlide,
      move:preview,
      end(step){
        if (slide && !slide.effects.length && (!step || slide.dir===step)) settle(Boolean(step));
        else if(step)select(scenes[neighbor(step)]);
        else finishSlide();
      }
    });
  }
  motion.addEventListener("change",()=>{finishSlide();point(active);});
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
