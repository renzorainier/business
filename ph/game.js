(function(){
  // ---------------- helpers ----------------
  const Sound = (() => {
    let ctx=null;
    let master=null;
    let ambientTimer=null;
    const MASTER_VOLUME=20;
    const TIMER_TICK_VOLUME=.22;
    function unlock(){
      const AudioContext=window.AudioContext||window.webkitAudioContext;
      if(!AudioContext) return null;
      if(!ctx) ctx=new AudioContext();
      if(!master){
        master=ctx.createGain();
        master.gain.value=MASTER_VOLUME;
        master.connect(ctx.destination);
      }
      if(ctx.state==='suspended') ctx.resume();
      if(!ambientTimer){
        ambientTimer=setInterval(()=>{
          const notes=[659,784,988,1175];
          const base=notes[Math.floor(Math.random()*notes.length)];
          tone(base,.16,'sine',.006);
          if(Math.random()>.45) tone(base*1.5,.2,'triangle',.004,.12);
        },9000+Math.random()*5000);
      }
      return ctx;
    }
    function tone(freq,duration=.08,type='sine',volume=.035,delay=0){
      const audio=unlock(); if(!audio) return;
      const osc=audio.createOscillator(), gain=audio.createGain();
      const start=audio.currentTime+delay;
      osc.type=type; osc.frequency.setValueAtTime(freq,start);
      gain.gain.setValueAtTime(.0001,start);
      gain.gain.exponentialRampToValueAtTime(Math.min(.2,volume),start+.012);
      gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
      osc.connect(gain); gain.connect(master); osc.start(start); osc.stop(start+duration+.02);
    }
    return {
      unlock,
      hover:()=>tone(520,.035,'sine',.012),
      click:()=>tone(260,.055,'square',.018),
      type:()=>tone(680,.025,'sine',.009),
      submit:()=>{ tone(330,.08,'triangle',.025); tone(520,.12,'triangle',.02, .06); },
      zoom:()=>tone(390,.09,'sine',.018),
      pan:()=>tone(230,.04,'sine',.008),
      error:()=>{ tone(180,.12,'sawtooth',.025); tone(130,.16,'sawtooth',.018,.08); },
      heat:pct=>{ const f=260+pct*4.2; tone(f,.11,'triangle',.025); tone(f*1.5,.13,'sine',.016,.07); },
      streak:n=>{ for(let i=0;i<Math.min(n,5);i++) tone(440+i*90,.11,'triangle',.025,i*.06); },
      gift:positive=>{ tone(positive?620:170,.13,'square',.025); tone(positive?880:120,.16,'triangle',.02,.08); },
      cloudClear:()=>{ tone(760,.08,'sine',.028); tone(1040,.14,'triangle',.024,.06); },
      cloudCover:()=>{ tone(240,.1,'sawtooth',.024); tone(150,.18,'triangle',.02,.07); },
      hint:kind=>{
        const base=kind==='radar'?520:kind==='region'?440:360;
        tone(base,.1,'triangle',.026);
        tone(base*1.25,.12,'triangle',.022,.08);
        tone(base*1.5,.16,'sine',.018,.16);
      },
      rescue:()=>[392,523,659,784,1046].forEach((f,i)=>tone(f,.14,'triangle',.04,i*.07)),
      timerTick:seconds=>{
        const urgency=Math.max(0,1-(seconds/120));
        const tension=urgency*urgency;
        const frequency=390+(tension*490);
        const volume=(.0015+tension*.035)*TIMER_TICK_VOLUME;
        const type=urgency<.45?'sine':'square';
        tone(frequency,.055,type,volume);
        if(urgency<.2) tone(frequency*1.5,.08,'triangle',volume*.28,.035);
        if(seconds<=10) tone(frequency*.72,.09,'sawtooth',volume*.7,.06);
      },
      saveTick:seconds=>tone(280+seconds*18,.08,'square',.025),
      saveSuccess:()=>{ tone(520,.12,'triangle',.05); tone(780,.18,'triangle',.04,.08); },
      mapExplode:()=>{ tone(110,.35,'sawtooth',.08); tone(70,.45,'square',.06,.12); },
      win:()=>[523,659,784,1046].forEach((f,i)=>tone(f,.18,'triangle',.035,i*.1)),
      lose:()=>[260,210,160].forEach((f,i)=>tone(f,.18,'sawtooth',.022,i*.12))
    };
  })();
  document.addEventListener('pointerdown',()=>Sound.unlock(),{once:true});
  document.addEventListener('keydown',()=>Sound.unlock(),{once:true});

  const normalize = s => s.toLowerCase().trim().replace(/\s+/g,' ').replace(/[.'']/g,'').replace(/-/g,' ');
  const ALIASES = {
    'ncr':'metro manila','manila':'metro manila','metro manila ncr':'metro manila','national capital region':'metro manila',
    'north cotabato':'cotabato','cotabato province':'cotabato',
    'compostela valley':'davao de oro','davao de oro compostela valley':'davao de oro'
  };
  const toRad = d => d*Math.PI/180;
  function haversine(lon1,lat1,lon2,lat2){
    const R=6371, dphi=toRad(lat2-lat1), dl=toRad(lon2-lon1);
    const a=Math.sin(dphi/2)**2+Math.cos(toRad(lat1))*Math.cos(toRad(lat2))*Math.sin(dl/2)**2;
    return 2*R*Math.asin(Math.sqrt(a));
  }
  function bearing(lon1,lat1,lon2,lat2){
    const p1=toRad(lat1), p2=toRad(lat2), dl=toRad(lon2-lon1);
    const y=Math.sin(dl)*Math.cos(p2), x=Math.cos(p1)*Math.sin(p2)-Math.sin(p1)*Math.cos(p2)*Math.cos(dl);
    return (Math.atan2(y,x)*180/Math.PI+360)%360;
  }
  
  const MAX_DIST = typeof MAX_DIST_KM !== 'undefined' ? MAX_DIST_KM : 1200;
  const percentFor = dist => Math.max(0, Math.min(100, 100*(1-dist/MAX_DIST)));
  
  // Custom Red-Yellow-Green HSL mapping: 0% = 120(Green), 50% = 60(Yellow), 100% = 0(Red)
  const colorForPercent = pct => `hsl(${120 - (pct * 1.2)}, 95%, 50%)`;
  
  function heatLabel(pct){
    if(pct>=90) return ['🔥🔥 SUPER HOT!', 'hsl(0, 95%, 50%)'];
    if(pct>=70) return ['🔥 Hot!', 'hsl(20, 95%, 50%)'];
    if(pct>=45) return ['😅 Warm', 'hsl(60, 95%, 50%)'];
    if(pct>=25) return ['🌿 Cool', 'hsl(90, 95%, 50%)'];
    return ['🥶 Cold!!', 'hsl(120, 95%, 50%)'];
  }

  // ---------------- data ----------------
  const guessable = PROVINCES.filter(p=>p.g);
  const byNorm = {};
  guessable.forEach(p=> byNorm[normalize(p.n)] = p);

  // ---------------- projection ----------------
  let minLon=Infinity,maxLon=-Infinity,minLat=Infinity,maxLat=-Infinity;
  PROVINCES.forEach(p=>{ minLon=Math.min(minLon,p.b[0]); minLat=Math.min(minLat,p.b[1]); maxLon=Math.max(maxLon,p.b[2]); maxLat=Math.max(maxLat,p.b[3]); });
  const centerLat=(minLat+maxLat)/2, cosLat=Math.cos(centerLat*Math.PI/180);
  const project = (lon,lat) => [(lon-minLon)*cosLat, (maxLat-lat)];
  const spanX=(maxLon-minLon)*cosLat, spanY=(maxLat-minLat);
  const pad=0.035*Math.max(spanX,spanY);
  const vb=[-pad,-pad,spanX+2*pad,spanY+2*pad];

  const svg=document.getElementById('map');
  svg.setAttribute('viewBox', vb.join(' '));

  function coordsToPath(type, coords){
    const polygons = type==='Polygon' ? [coords] : coords;
    let d='';
    polygons.forEach(poly=> poly.forEach(ring=>{
      ring.forEach((pt,i)=>{ const [x,y]=project(pt[0],pt[1]); d += (i===0?'M':'L')+x.toFixed(2)+','+y.toFixed(2)+' '; });
      d += 'Z ';
    }));
    return d.trim();
  }

  const pathByName={}, centerPxByName={}, dByName={}, bboxPxByName={}, cloudByName={}, cloudRegions=[], ambientClouds=[], cloudParticles=[], clearPathByName={};
  const svgNS='http://www.w3.org/2000/svg';
  const cloudLayer=document.createElementNS(svgNS,'g');
  cloudLayer.classList.add('cloud-layer');
  const revealLayer=document.createElementNS(svgNS,'g');
  revealLayer.classList.add('province-reveal-layer');
  const ordered = PROVINCES.slice().sort((a,b)=> (a.g===b.g)?0:(a.g?1:-1));
  ordered.forEach(p=>{
    const d = coordsToPath(p.type,p.coords);
    const path=document.createElementNS(svgNS,'path');
    path.setAttribute('d', d);
    path.dataset.name=p.n;
    path.setAttribute('fill-rule','evenodd');
    path.setAttribute('vector-effect','non-scaling-stroke');
    path.setAttribute('class', p.g?'prov':'prov prov-nonguessable');
    svg.appendChild(path);
    pathByName[p.n]=path;
    dByName[p.n]=d;
    centerPxByName[p.n]=project(p.c[0],p.c[1]);
    const tl=project(p.b[0],p.b[3]), br=project(p.b[2],p.b[1]);
    bboxPxByName[p.n]={x:tl[0], y:tl[1], w:br[0]-tl[0], h:br[1]-tl[1]};
  });
  // Province clouds must be painted after the map paths so they float above land.
  svg.appendChild(cloudLayer);

  function seededRandom(seed){
    let value=seed>>>0;
    return ()=>{
      value=(value*1664525+1013904223)>>>0;
      return value/4294967296;
    };
  }
  function createCloudParticles(name, d, bbox){
    const group=document.createElementNS(svgNS,'g');
    group.classList.add('cloud-particles');
    group.dataset.name=name;
    const random=seededRandom(name.length*2654435761);
    const size=Math.max(bbox.w,bbox.h);
    const count=Math.max(6,Math.min(12,Math.round(size*1.25)));
    const centerX=bbox.x+bbox.w/2;
    const centerY=bbox.y+bbox.h/2;
    const bridge=document.createElementNS(svgNS,'path');
    const bridgeWidth=Math.max(bbox.w,size*.55)*.42;
    const bridgeHeight=Math.max(.25,size*.16);
    bridge.classList.add('cloud-bridge');
    bridge.setAttribute('d',[
      `M${(centerX-bridgeWidth).toFixed(2)},${(centerY+bridgeHeight*.45).toFixed(2)}`,
      `C${(centerX-bridgeWidth*.9).toFixed(2)},${(centerY-bridgeHeight*.8).toFixed(2)} ${(centerX-bridgeWidth*.45).toFixed(2)},${(centerY-bridgeHeight*.85).toFixed(2)} ${centerX.toFixed(2)},${(centerY-bridgeHeight*.2).toFixed(2)}`,
      `C${(centerX+bridgeWidth*.45).toFixed(2)},${(centerY-bridgeHeight*.85).toFixed(2)} ${(centerX+bridgeWidth*.9).toFixed(2)},${(centerY-bridgeHeight*.8).toFixed(2)} ${(centerX+bridgeWidth).toFixed(2)},${(centerY+bridgeHeight*.45).toFixed(2)}`,
      `C${(centerX+bridgeWidth*.45).toFixed(2)},${(centerY+bridgeHeight*.9).toFixed(2)} ${(centerX-bridgeWidth*.45).toFixed(2)},${(centerY+bridgeHeight*.9).toFixed(2)} ${(centerX-bridgeWidth).toFixed(2)},${(centerY+bridgeHeight*.45).toFixed(2)}Z`
    ].join(' '));
    group.appendChild(bridge);
    cloudParticles.push({circle:bridge,x:centerX,y:centerY,radius:bridgeWidth});
    for(let i=0;i<count;i++){
      const circle=document.createElementNS(svgNS,'circle');
      circle.classList.add(i<3?'cloud-puff-large':'cloud-puff-small');
      const puffScale=i<3 ? .14+random()*.08 : .07+random()*.1;
      const radius=Math.max(.12,Math.min(1.25,size*puffScale));
      const spreadX=Math.max(bbox.w,size*.55);
      const spreadY=Math.max(bbox.h,size*.3);
      const cx=centerX+(random()-.5)*spreadX;
      const cy=centerY+(random()-.5)*spreadY;
      circle.setAttribute('cx',cx.toFixed(2));
      circle.setAttribute('cy',cy.toFixed(2));
      circle.setAttribute('r',radius.toFixed(2));
      const baseOpacity=(.7+random()*.3).toFixed(2);
      circle.style.opacity=baseOpacity;
      circle.dataset.baseOpacity=baseOpacity;
      group.appendChild(circle);
      cloudParticles.push({circle,x:cx,y:cy,radius});
    }
    cloudLayer.appendChild(group);
    cloudByName[name]=group;
    const cloudPad=size*.2;
    cloudRegions.push({
      group,
      x:bbox.x-cloudPad,
      y:bbox.y-cloudPad,
      w:bbox.w+cloudPad*2,
      h:bbox.h+cloudPad*2
    });
  }
  function createAmbientClouds(){
    const group=document.createElementNS(svgNS,'g');
    group.classList.add('ambient-clouds');
    const random=seededRandom(873421);
    const margin=Math.max(vb[2],vb[3])*.12;
    for(let i=0;i<18;i++){
      const cloud=document.createElementNS(svgNS,'g');
      const cx=vb[0]-margin+random()*(vb[2]+margin*2);
      const cy=vb[1]-margin+random()*(vb[3]+margin*2);
      const radius=Math.max(.35,Math.min(1.5,Math.sqrt(vb[2]*vb[3])*(.006+random()*.006)));
      cloud.setAttribute('transform',`translate(${cx.toFixed(2)} ${cy.toFixed(2)})`);
      for(let j=0;j<4;j++){
        const circle=document.createElementNS(svgNS,'circle');
        circle.setAttribute('cx',((j-1.5)*radius*.7).toFixed(2));
        circle.setAttribute('cy',((random()-.5)*radius*.35).toFixed(2));
        circle.setAttribute('r',(radius*(.75+random()*.65)).toFixed(2));
        cloud.appendChild(circle);
        ambientClouds.push({
          circle,
          cx:cx+Number(circle.getAttribute('cx')),
          cy:cy+Number(circle.getAttribute('cy')),
          radius:Number(circle.getAttribute('r'))
        });
      }
      group.appendChild(cloud);
    }
    // Keep ambient puffs above the map as well, so sea and edge clouds remain visible.
    svg.appendChild(group);
  }
  ordered.forEach(p=>createCloudParticles(p.n,dByName[p.n],bboxPxByName[p.n]));
  createAmbientClouds();
  // Revealed provinces sit above the map and cloud layers so neighboring paths
  // cannot paint over a selected province during or after its landing.
  svg.appendChild(revealLayer);

  // ---------------- animated cloud dissolve / restore ----------------
  // These two helpers are the actual fix: instead of yanking clouds out with a
  // synchronous `display:none` (which cancels any transition/animation before
  // it can render a single frame), each puff is faded + drifted + scaled out
  // via the Web Animations API, staggered slightly per-puff for a "dispersing"
  // look, and only hidden once its own animation has actually finished.
  const CLOUD_DISPERSE_MS = 560;
  const CLOUD_DISPERSE_MAX_DELAY = 180;
  function dissolveCloudCircle(circle, cx, cy, originX, originY){
    if(!circle) return;
    if(circle.dataset.dissolving==='1') return; // already animating out
    if(circle.style.display==='none') return;   // already gone
    circle.dataset.dissolving='1';
    if(circle.dataset.baseOpacity===undefined){
      circle.dataset.baseOpacity = circle.style.opacity || getComputedStyle(circle).opacity || '1';
    }
    const startOpacity = circle.dataset.baseOpacity;
    const dx = (cx-originX)*0.55 + (Math.random()-0.5)*6;
    const dy = (cy-originY)*0.55 - (1+Math.random()*3);
    const delay = Math.random()*CLOUD_DISPERSE_MAX_DELAY;
    const finish=()=>{
      circle.style.display='none';
      circle.dataset.dissolving='';
    };
    let anim=null;
    if(typeof circle.animate==='function'){
      try{
        anim=circle.animate([
          { opacity:startOpacity, transform:'translate(0px,0px) scale(1)' },
          { opacity:0, transform:`translate(${dx}px,${dy}px) scale(1.7)` }
        ], { duration:CLOUD_DISPERSE_MS, delay, easing:'cubic-bezier(.25,.65,.3,1)', fill:'forwards' });
      }catch(err){ anim=null; }
    }
    if(anim) anim.onfinish=finish;
    else setTimeout(finish, CLOUD_DISPERSE_MS+delay);
  }
  function restoreCloudCircle(circle){
    if(!circle) return;
    if(typeof circle.getAnimations==='function'){
      circle.getAnimations().forEach(a=>a.cancel());
    }
    circle.dataset.dissolving='';
    circle.style.display='';
    circle.style.opacity = circle.dataset.baseOpacity!==undefined ? circle.dataset.baseOpacity : '1';
    circle.style.transform='';
  }
  function restoreCloudGroup(name){
    const group=cloudByName[name];
    if(!group) return;
    group.classList.remove('cloud-particles-dispersing');
    group.style.opacity='1';
    group.style.display='';
    group.querySelectorAll('*').forEach(restoreCloudCircle);
    // Keep restored province clouds above every province path and other cloud groups.
    cloudLayer.appendChild(group);
  }
  function cloudGroupNeedsRestore(name){
    const group=cloudByName[name];
    return Boolean(group && [...group.querySelectorAll('*')]
      .some(element=>element.style.display==='none' || element.dataset.dissolving==='1'));
  }

  function setAmbientCloudsForProvince(name, visible){
    const provincePath=pathByName[name];
    const bbox=bboxPxByName[name];
    if(!provincePath || !bbox) return;
    const originX=bbox.x+bbox.w/2, originY=bbox.y+bbox.h/2;
    ambientClouds.forEach(({circle,cx,cy,radius})=>{
      if(circleTouchesProvince(provincePath,cx,cy,radius)){
        if(visible) restoreCloudCircle(circle);
        else dissolveCloudCircle(circle,cx,cy,originX,originY);
      }
    });
  }
  function circleTouchesProvince(provincePath,cx,cy,radius){
    const points=[
      [cx,cy],
      [cx+radius,cy],[cx-radius,cy],
      [cx,cy+radius],[cx,cy-radius],
      [cx+radius*.7,cy+radius*.7],
      [cx-radius*.7,cy+radius*.7],
      [cx+radius*.7,cy-radius*.7],
      [cx-radius*.7,cy-radius*.7]
    ];
    return points.some(([x,y])=>provincePath.isPointInFill(new DOMPoint(x,y)));
  }
  function setCloudsForProvince(name, visible){
    const provincePath=pathByName[name];
    if(!provincePath) return;
    const bbox=bboxPxByName[name];
    const originX=bbox ? bbox.x+bbox.w/2 : 0;
    const originY=bbox ? bbox.y+bbox.h/2 : 0;
    cloudParticles.forEach(({circle,x,y,radius})=>{
      if(circleTouchesProvince(provincePath,x,y,radius)){
        if(visible) restoreCloudCircle(circle);
        else dissolveCloudCircle(circle,x,y,originX,originY);
      }
    });
    if(visible){
      const pad=Math.max(1,Math.min(3,Math.max(bbox.w,bbox.h)*.12));
      const area={
        x:bbox.x-pad,
        y:bbox.y-pad,
        w:bbox.w+pad*2,
        h:bbox.h+pad*2
      };
      cloudRegions.forEach(({group,x,y,w,h})=>{
        const overlaps=x<=area.x+area.w && x+w>=area.x &&
          y<=area.y+area.h && y+h>=area.y;
        if(overlaps){
          group.classList.remove('cloud-particles-dispersing');
          group.style.opacity='1';
          group.style.display='';
          group.querySelectorAll('*').forEach(restoreCloudCircle);
        }
      });
    }
  }

  const revealedProvinces=[];
  let lastHintedArea=[];
  function addClearProvince(name){
    const source=pathByName[name];
    if(!source || clearPathByName[name]) return;
    const clearPath=source.cloneNode(false);
    clearPath.classList.add('cloud-clear-path');
    // Prefer the explicit guess color so the reveal layer cannot capture the
    // previous fill while the province transition is still running.
    clearPath.style.fill=source.style.fill || getComputedStyle(source).fill;
    clearPath.style.stroke=getComputedStyle(source).stroke;
    clearPath.style.strokeWidth=getComputedStyle(source).strokeWidth;
    clearPath.style.animation='none';
    revealLayer.appendChild(clearPath);
    clearPathByName[name]=clearPath;
  }
  function removeClearProvince(name){
    if(clearPathByName[name]){
      clearPathByName[name].remove();
      delete clearPathByName[name];
    }
  }
  function provinceNearestScreenCenter(provinces){
    const rect=mapwrap.getBoundingClientRect();
    const screenX=rect.left+rect.width/2;
    const screenY=rect.top+rect.height/2;
    return provinces
      .map(province=>{
        const center=centerPxByName[province.n];
        if(!center) return null;
        const point=svgToScreen(center[0],center[1]);
        return {province,distance:Math.hypot(point.x-screenX,point.y-screenY)};
      })
      .filter(Boolean)
      .sort((a,b)=>a.distance-b.distance)[0]?.province || null;
  }
  function resetGuessRecord(name){
    const guessIndex=guesses.findIndex(guess=>guess.name===name);
    if(guessIndex<0) return;
    guesses.splice(guessIndex,1);
    const path=pathByName[name];
    if(path){
      path.classList.remove('prov-guessed','prov-correct','land-highlight');
      path.style.fill='';
    }
    streak=0;
    bestPctSoFar=guesses.reduce((best,guess)=>Math.max(best,guess.pct),-1);
    renderGuessList();
    updateCounters();
    updateTriesUI();
    const latest=guesses[0];
    if(latest) updateLatestGuess(latest);
    else {
      const latestCard=document.getElementById('latestGuess');
      latestCard.classList.remove('show');
      document.getElementById('latestGuessName').textContent='';
      document.getElementById('latestGuessHeat').textContent='';
      document.getElementById('latestGuessDistance').textContent='';
    }
  }
  function initializeCloudCover(){
    svg.querySelectorAll('path').forEach(path=>path.classList.add('cloud-cover'));
  }
  function revealProvince(name){
    const path=pathByName[name];
    if(!path || !path.classList.contains('cloud-cover')) return;
    path.classList.remove('cloud-cover');
    addClearProvince(name);
    const bbox=bboxPxByName[name];
    const originX=bbox ? bbox.x+bbox.w/2 : 0;
    const originY=bbox ? bbox.y+bbox.h/2 : 0;
    const cloud=cloudByName[name];
    if(cloud){
      cloud.classList.add('cloud-particles-dispersing');
      // Dissolve every puff that belongs to this province's own cloud group...
      cloud.querySelectorAll('circle').forEach(circle=>{
        const cx=Number(circle.getAttribute('cx'));
        const cy=Number(circle.getAttribute('cy'));
        dissolveCloudCircle(circle, isNaN(cx)?originX:cx, isNaN(cy)?originY:cy, originX, originY);
      });
    }
    // ...plus any nearby puffs (from neighboring provinces' groups, or ambient
    // decoration) that visually overlap this province's shape.
    setCloudsForProvince(name,false);
    setAmbientCloudsForProvince(name,false);
    if(!revealedProvinces.includes(name)) revealedProvinces.push(name);
  }
  function recloudLastGuess(){
    while(revealedProvinces.length){
      const name=revealedProvinces.pop();
      const path=pathByName[name];
      if(path){
        removeClearProvince(name);
        path.classList.add('cloud-cover');
        const cloud=cloudByName[name];
        if(cloud){
          // GG restores this province's complete original cloud cluster.
          // Neighboring and ambient clouds stay in their current state.
          restoreCloudGroup(name);
        }
        resetGuessRecord(name);
        if(won){
          won=false;
          document.getElementById('winBanner').style.display='none';
          document.getElementById('streamGameOver').style.display='none';
          document.getElementById('guessInput').disabled=false;
          startTimer();
        }
        return name;
      }
    }
    if(lastHintedArea.length){
      while(lastHintedArea.length){
        const name=lastHintedArea.shift();
        const path=pathByName[name];
        if(path && path.classList.contains('cloud-cover') && cloudGroupNeedsRestore(name)){
          restoreCloudGroup(name);
          return name;
        }
      }
    }
    const centerProvince=provinceNearestScreenCenter(
      guessable.filter(province=>cloudGroupNeedsRestore(province.n))
    );
    if(centerProvince){
      const name=centerProvince.n;
      const path=pathByName[name];
      if(path){
        removeClearProvince(name);
        path.classList.add('cloud-cover');
        restoreCloudGroup(name);
        resetGuessRecord(name);
        return name;
      }
    }
    return null;
  }
  function autoScoutCloud(){
    const clouded=guessable.filter(province=>{
      const path=pathByName[province.n];
      return path && path.classList.contains('cloud-cover');
    });
    const closest=provinceNearestScreenCenter(clouded);
    if(!closest) return null;
    revealProvince(closest.n);
    return closest.n;
  }
  initializeCloudCover();

  // ---------------- zoom / pan ----------------
  const mapwrap=document.getElementById('mapwrap'), viewport=document.getElementById('mapviewport');
  let zoom=1, panX=0, panY=0;
  
  function applyTransform(){
    viewport.style.transform = `translate(${panX}px,${panY}px) scale(${zoom})`;
  }
  function readCameraZoom(){
    const match=viewport.style.transform.match(/scale\(([-\d.]+)\)/);
    const rendered=match ? Number(match[1]) : zoom;
    return Number.isFinite(rendered) && rendered>0 ? rendered : zoom;
  }
  
  function clampPan(){
    const clamped=clampPanValues(panX,panY);
    panX=clamped.x;
    panY=clamped.y;
  }
  function clampPanValues(x,y,scale=zoom){
    const w = mapwrap.clientWidth, h = mapwrap.clientHeight;
    // Allow dragging up to 85% of the width/height off-screen.
    // This removes the "hitting the edge" feeling and lets you easily reach islands on the borders.
    const padX = w * 0.85; 
    const padY = h * 0.85;
    
    const minX = -w * scale + (w - padX); 
    const maxX = padX;
    
    const minY = -h * scale + (h - padY);
    const maxY = padY;
    
    return {
      x:Math.max(minX, Math.min(maxX, x)),
      y:Math.max(minY, Math.min(maxY, y))
    };
  }
  
  let isBouncing = false;
  function setZoom(nz, cx, cy){
    // Elastic Scroll UI when zooming out too much
    if (nz < 1) {
      if (!isBouncing && zoom === 1) {
        isBouncing = true;
        viewport.style.transition = 'transform 0.25s cubic-bezier(0.2, 0.8, 0.3, 1.2)';
        zoom = 0.92; // dip scale temporarily
        applyTransform();
        setTimeout(() => {
          zoom = 1; clampPan(); targetPanX=panX; targetPanY=panY; applyTransform();
        }, 150);
        setTimeout(() => { viewport.style.transition = ''; isBouncing = false; }, 450);
      }
      return;
    }
    
    nz=Math.max(1,Math.min(8,nz));
    if(Math.abs(nz-zoom)>.01) Sound.zoom();
    if(cx===undefined){ cx=mapwrap.clientWidth/2; cy=mapwrap.clientHeight/2; }
    const scaleRatio = nz/zoom;
    panX = cx - (cx-panX)*scaleRatio;
    panY = cy - (cy-panY)*scaleRatio;
    zoom = nz;
    clampPan();
    targetPanX=panX; targetPanY=panY;
    applyTransform();
  }

  // --- ABSOLUTE MATH PROJECTION (Guarantees Pixel-Perfect Alignment) ---
  // Transforms an internal SVG coordinate (like vb[0]) into an absolute screen pixel coordinate.
  // This accounts for the SVG's internal "preserveAspectRatio" letterboxing, your current zoom, and panning.
  function svgToScreen(sx, sy) {
    const w = mapwrap.clientWidth;
    const h = mapwrap.clientHeight;
    const vbW = vb[2], vbH = vb[3];
    
    // SVG preserves aspect ratio (xMidYMid meet), meaning it fits within the container
    const scale = Math.min(w / vbW, h / vbH);
    const offsetX = (w - (vbW * scale)) / 2;
    const offsetY = (h - (vbH * scale)) / 2;
    
    // Calculate the raw pixel coordinate inside the unzoomed container
    const basePx = (sx - vb[0]) * scale + offsetX;
    const basePy = (sy - vb[1]) * scale + offsetY;
    
    // Apply user zoom and pan
    const localX = basePx * zoom + panX;
    const localY = basePy * zoom + panY;
    
    const wrapRect = mapwrap.getBoundingClientRect();
    return {
      x: wrapRect.left + localX,
      y: wrapRect.top + localY
    };
  }

  // Smooth UI camera pan to center a specific province perfectly on the screen
  function smoothPanToSVGCoords(sx, sy, targetZoom) {
    dragging=false;
    mapwrap.classList.remove('grabbing');
    viewport.style.transition='';
    viewport.style.transition = 'transform 0.4s cubic-bezier(0.25, 0.8, 0.25, 1)';
    targetZoom = Math.max(1, Math.min(8, targetZoom));
    
    const w = mapwrap.clientWidth;
    const h = mapwrap.clientHeight;
    const vbW = vb[2], vbH = vb[3];
    
    // Account for letterboxing
    const scale = Math.min(w / vbW, h / vbH);
    const offsetX = (w - (vbW * scale)) / 2;
    const offsetY = (h - (vbH * scale)) / 2;
    
    // Figure out exactly where this point is before zooming
    const px = (sx - vb[0]) * scale + offsetX;
    const py = (sy - vb[1]) * scale + offsetY;
    
    // Calculate what panX/panY needs to be so that this px/py ends up at w/2, h/2
    panX = (w / 2) - (px * targetZoom);
    panY = (h / 2) - (py * targetZoom);
    zoom = targetZoom;
    targetPanX=panX; targetPanY=panY;
    
    // Do not clamp this camera move: edge provinces must be allowed to reach
    // the exact center even when that temporarily exposes empty map space.
    applyTransform();
    setTimeout(() => { viewport.style.transition = ''; }, 400);
  }

  document.getElementById('zoomIn').addEventListener('click', ()=>{
    zoom=readCameraZoom();
    setZoom(zoom*1.4);
  });
  document.getElementById('zoomOut').addEventListener('click', ()=>{
    zoom=readCameraZoom();
    setZoom(zoom/1.4);
  });
  document.getElementById('zoomReset').addEventListener('click', ()=>{
    zoom=1; panX=0; panY=0; targetPanX=0; targetPanY=0;
    viewport.style.transition='transform .24s cubic-bezier(.2,.8,.3,1)';
    applyTransform();
    setTimeout(()=>{ viewport.style.transition=''; },240);
  });
  
  let wheelTransitionTimer=0;
  mapwrap.addEventListener('wheel', e=>{
    e.preventDefault();
    const r=mapwrap.getBoundingClientRect();
    const anchorX=e.clientX-r.left, anchorY=e.clientY-r.top;
    viewport.style.transition='';
    const mapX=(anchorX-panX)/zoom;
    const mapY=(anchorY-panY)/zoom;
    const previousZoom=zoom;
    const nextZoom=Math.max(1,Math.min(8,zoom*(e.deltaY<0?1.15:1/1.15)));
    panX=anchorX-mapX*nextZoom;
    panY=anchorY-mapY*nextZoom;
    const clamped=clampPanValues(panX,panY,nextZoom);
    panX=clamped.x; panY=clamped.y; zoom=nextZoom;
    targetPanX=panX; targetPanY=panY;
    if(Math.abs(nextZoom-previousZoom)>.01) Sound.zoom();
    viewport.style.transition='transform .18s cubic-bezier(.2,.8,.3,1)';
    applyTransform();
    clearTimeout(wheelTransitionTimer);
    wheelTransitionTimer=setTimeout(()=>{ viewport.style.transition=''; },180);
  }, {passive:false});
  
  let dragging=false, lastX=0, lastY=0, pointerDownX=0, pointerDownY=0;
  let targetPanX=0, targetPanY=0, dragFrame=0;
  function animateDrag(){
    dragFrame=0;
    const ease=dragging ? .24 : .16;
    panX += (targetPanX-panX)*ease;
    panY += (targetPanY-panY)*ease;
    applyTransform();
    if(Math.abs(targetPanX-panX)>.08 || Math.abs(targetPanY-panY)>.08){
      dragFrame=requestAnimationFrame(animateDrag);
    }
  }
  function startDragAnimation(){
    if(!dragFrame) dragFrame=requestAnimationFrame(animateDrag);
  }
  mapwrap.addEventListener('pointerdown', e=>{ 
    dragging=true; lastX=e.clientX; lastY=e.clientY; pointerDownX=e.clientX; pointerDownY=e.clientY;
    targetPanX=panX; targetPanY=panY;
    viewport.style.transition = ''; 
    mapwrap.classList.add('grabbing'); mapwrap.setPointerCapture(e.pointerId); 
  });
  let lastPanSound=0;
  mapwrap.addEventListener('pointermove', e=>{
    if(!dragging) return;
    targetPanX += e.clientX-lastX; targetPanY += e.clientY-lastY; lastX=e.clientX; lastY=e.clientY;
    const clamped=clampPanValues(targetPanX,targetPanY);
    targetPanX=clamped.x; targetPanY=clamped.y;
    if(performance.now()-lastPanSound>120){ Sound.pan(); lastPanSound=performance.now(); }
    startDragAnimation();
  });
  mapwrap.addEventListener('pointerup', e=>{
    const moved = Math.hypot(e.clientX-pointerDownX, e.clientY-pointerDownY);
    if (moved < 6 && !animating) {
      const province = document.elementFromPoint(e.clientX, e.clientY)?.closest('path.prov');
      if (province) {
        document.querySelectorAll('path.prov-hover').forEach(path=>path.classList.remove('prov-hover'));
        centerProvince(province);
      }
    }
    dragging=false; mapwrap.classList.remove('grabbing'); startDragAnimation();
  });
  ['pointercancel','pointerleave'].forEach(ev=> mapwrap.addEventListener(ev, ()=>{
    dragging=false; mapwrap.classList.remove('grabbing'); startDragAnimation();
  }));

  // ---------------- juice fx: confetti / flash / shake / callout ----------------
  const confettiColors=['#1b9fbd','#ffd23f','#1fe8ff','#39ff88','#0d5c78','#ff8a3d'];
  function burstConfetti(x,y,count){
    const layer=document.getElementById('confettiLayer');
    for(let i=0;i<count;i++){
      const el=document.createElement('div');
      el.className='confetto';
      const ang=Math.random()*Math.PI*2, dist=120+Math.random()*260;
      const tx=Math.cos(ang)*dist, ty=Math.sin(ang)*dist - 60;
      const rot=(Math.random()*720-360).toFixed(0);
      el.style.setProperty('--tf', `translate(${tx}px,${ty}px) rotate(${rot}deg)`);
      el.style.left=x+'px'; el.style.top=y+'px';
      el.style.background=confettiColors[i%confettiColors.length];
      el.style.borderRadius = Math.random()<0.5?'50%':'2px';
      el.style.animation=`confettoFly ${0.9+Math.random()*0.7}s cubic-bezier(.2,.6,.3,1) forwards`;
      layer.appendChild(el);
      el.addEventListener('animationend', ()=> el.remove());
    }
  }
  function burstMapExplosion(){
      const layer=document.getElementById('confettiLayer');
      const rect=document.getElementById('mapwrap').getBoundingClientRect();
      const x=rect.left+rect.width/2, y=rect.top+rect.height/2;
      flashScreen();
      shakeScreen();
      for(let i=0;i<90;i++){
        const el=document.createElement('div');
        const angle=Math.random()*Math.PI*2;
        const distance=90+Math.random()*Math.max(rect.width,rect.height)*.7;
        const tx=Math.cos(angle)*distance;
        const ty=Math.sin(angle)*distance+80;
        el.className='explosion-particle';
        el.style.left=x+'px';
        el.style.top=y+'px';
        el.style.setProperty('--ex',tx+'px');
        el.style.setProperty('--ey',ty+'px');
        el.style.setProperty('--er',(Math.random()*900-450).toFixed(0)+'deg');
        el.style.background=confettiColors[i%confettiColors.length];
        el.style.animationDuration=(.65+Math.random()*.75)+'s';
        layer.appendChild(el);
        el.addEventListener('animationend',()=>el.remove(),{once:true});
    }
  }
  function flashScreen(){
    const f=document.getElementById('flashOverlay');
    f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
  }
  function shakeScreen(){
    document.body.classList.remove('shake'); void document.body.offsetWidth; document.body.classList.add('shake');
  }
  function bigCallout(text,color){
    const el=document.getElementById('bigCallout');
    const lp = document.querySelector('.left-panel').getBoundingClientRect();
    el.style.left = (lp.left + lp.width / 2) + 'px';
    
    el.textContent=text; el.style.color=color||'var(--gold)';
    el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
  }
  function showStreak(n){
    const t=document.getElementById('streakToast');
    t.textContent='🔥 STREAK x'+n+'!';
    t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
  }

  // ---------------- game state ----------------
  let target=null, guesses=[], won=false, triesLimit=0, animating=false, streak=0, bestPctSoFar=-1;
  let roundSeconds=120, saveAvailable=false, saveWindowSeconds=0, savePending=false, explosionTimer=null;
  let secondsLeft=roundSeconds, timerHandle=null;
  let wins=0, losses=0;

  function renderTimer(){
    const timer=document.getElementById('pressureTimer');
    const mins=Math.floor(secondsLeft/60), secs=secondsLeft%60;
    timer.textContent=String(mins).padStart(2,'0')+':'+String(secs).padStart(2,'0');
    timer.classList.toggle('urgent',secondsLeft<=15);
    timer.classList.toggle('critical',secondsLeft<=10);
    timer.classList.toggle('danger',secondsLeft<=30);
  }
  function startTimer(){
    clearInterval(timerHandle);
    timerHandle=setInterval(()=>{
      if(won || animating) return;
      if(savePending){
        saveWindowSeconds=Math.max(0,saveWindowSeconds-1);
        Sound.saveTick(saveWindowSeconds);
        renderSaveStatus();
        if(saveWindowSeconds===0){
          savePending=false;
          won=true;
          document.body.classList.add('map-explosion');
          burstMapExplosion();
          Sound.mapExplode();
          clearTimeout(explosionTimer);
          explosionTimer=setTimeout(()=>endGame(false),900);
        }
        return;
      }
      secondsLeft=Math.max(0,secondsLeft-1); renderTimer();
      Sound.timerTick(secondsLeft);
      if(secondsLeft===0){
        savePending=true;
        saveAvailable=false;
        saveWindowSeconds=15;
        document.body.classList.add('save-pending');
        renderSaveStatus();
        bigCallout('SAVE MAP · 15s', '#ffc857');
      }
    },1000);
  }
  function adjustTimer(delta){
    secondsLeft=Math.max(0,Math.min(900,secondsLeft+delta)); renderTimer();
    const timer=document.getElementById('pressureTimer');
    timer.classList.remove('gift-flash'); void timer.offsetWidth; timer.classList.add('gift-flash');
  }
  function playGiftTone(positive){
    Sound.gift(positive);
  }
  function applyGift(data){
    const rule=GIFT_RULES[data.giftName]||GIFT_RULES.default;
    const amount=Math.max(1,Number(data.amount)||1);
    const cloudAction=data.giftName==='GG' ? recloudLastGuess() : null;
    if(data.giftName==='Rose') Sound.cloudClear();
    if(data.giftName==='GG' && cloudAction) Sound.cloudCover();
    if(data.giftName==='GG' && !cloudAction){
      bigCallout('CLOUDS FULL',rule.color);
      return;
    }
    if(data.giftName==='Rose') autoScoutCloud();
    if(rule.timer){ adjustTimer(rule.timer*amount); playGiftTone(rule.timer>0); }
    if(rule.effect==='troll'){
      document.body.classList.remove('shake'); void document.body.offsetWidth; document.body.classList.add('shake');
    }
    if(rule.effect==='save'){
      if(savePending && saveWindowSeconds>0){
        won=false;
        secondsLeft=30;
        savePending=false;
        saveWindowSeconds=0;
        document.body.classList.remove('save-pending');
        document.getElementById('guessInput').disabled=false;
        document.getElementById('winBanner').style.display='none';
        document.getElementById('streamGameOver').style.display='none';
        renderSaveStatus();
        renderTimer();
        startTimer();
        Sound.saveSuccess();
        Sound.rescue();
        document.body.classList.remove('save-rescued');
        void document.body.offsetWidth;
        document.body.classList.add('save-rescued');
        burstConfetti(
          {x:mapwrap.getBoundingClientRect().left+mapwrap.clientWidth/2,
           y:mapwrap.getBoundingClientRect().top+mapwrap.clientHeight/2},
          90
        );
        bigCallout('MAP SAVED! +30s', rule.color);
        setTimeout(()=>document.body.classList.remove('save-rescued'),1400);
        return;
      } else {
        saveAvailable=true;
        bigCallout('SAVE TOKEN READY', rule.color);
      }
    }
    if(rule.hint) showGiftHint(rule.hint,data.username);
    bigCallout(rule.timer ? (rule.timer>0?'+':'')+rule.timer+'s' : rule.label,rule.color);
  }
  function renderSaveStatus(){
    const el=document.getElementById('streamSaveStatus');
    if(!el) return;
    if(saveWindowSeconds>0){
      el.textContent='SAVE MAP · '+saveWindowSeconds+'s';
      el.classList.add('show');
    } else {
      el.textContent='';
      el.classList.remove('show');
    }
  }
  function focusHintArea(provinces,kind){
    if(!provinces.length || !mapwrap || !viewport) return;
    const centers=provinces
      .map(province=>centerPxByName[province.n])
      .filter(Boolean);
    if(!centers.length) return;
    const center=centers.reduce((sum,point)=>[sum[0]+point[0],sum[1]+point[1]],[0,0]);
    center[0]/=centers.length;
    center[1]/=centers.length;
    const targetZoom=kind==='radar' ? 3.2 : kind==='region' ? 2.2 : 1.7;
    smoothPanToSVGCoords(center[0],center[1],targetZoom);
  }
  function showGiftHint(kind,username){
    const label=username+' unlocked '+kind+' hint';
    bigCallout(label,'var(--cyan)');
    Sound.hint(kind);
    if(!target) return;
    const previousHints=Array.from(document.querySelectorAll('.gift-target-hint'));
    previousHints.forEach(el=>el.classList.remove('gift-target-hint'));
    const candidates=guessable.map(province=>({
      province,
      dist:haversine(province.c[0],province.c[1],target.c[0],target.c[1])
    }));
    let hinted;
    if(kind==='island'){
      const targetBand=target.c[1]>=12?'luzon':target.c[1]>=9?'visayas':'mindanao';
      hinted=candidates.filter(({province})=>{
        const lat=province.c[1];
        const band=lat>=12?'luzon':lat>=9?'visayas':'mindanao';
        return band===targetBand;
      });
    } else if(kind==='region'){
      hinted=candidates.sort((a,b)=>a.dist-b.dist).slice(0,8);
    } else {
      hinted=candidates.sort((a,b)=>a.dist-b.dist).slice(0,5);
    }
    const hintElements=hinted.map(({province})=>pathByName[province.n]).filter(Boolean);
    hintElements.forEach(el=>el.classList.add('gift-target-hint'));
    lastHintedArea=hinted.map(({province})=>province.n);
    hinted.forEach(({province})=>{
      setCloudsForProvince(province.n,false);
      setAmbientCloudsForProvince(province.n,false);
    });
    // An island hint can span most of the map, so use the hidden target's
    // location as the camera anchor instead of centering the whole island.
    const focusProvinces=kind==='island' ? [target] : hinted.map(({province})=>province);
    focusHintArea(focusProvinces,kind);
    setTimeout(()=>hintElements.forEach(el=>el.classList.remove('gift-target-hint')),3000);
  }
  function connectGiftSocket(){
    if(!window.WebSocket) return;
    let reconnectTimer=null;
    let socket=null;
    const connect=()=>{
      socket=new WebSocket('ws://localhost:8080');
      socket.addEventListener('open',()=>console.info('[TikTok] Gift connector connected'));
      socket.addEventListener('message',event=>{
        let data;
        try{ data=JSON.parse(event.data); }catch(error){ console.error('[TikTok] Invalid event',error); return; }
        if(data.event==='gift') applyGift(data);
      });
      socket.addEventListener('error',()=>console.warn('[TikTok] Gift connector unavailable'));
      socket.addEventListener('close',()=>{
        clearTimeout(reconnectTimer);
        reconnectTimer=setTimeout(connect,3000);
      });
    };
    connect();
  }

  function pickRandomTarget(){ return guessable[Math.floor(Math.random()*guessable.length)]; }

  function resetBoard(){
    clearTimeout(explosionTimer);
    target=pickRandomTarget(); guesses=[]; won=false; animating=false; streak=0; bestPctSoFar=-1; saveAvailable=false; saveWindowSeconds=0; savePending=false;
    document.body.classList.remove('save-pending','save-rescued');
    revealedProvinces.length=0;
    lastHintedArea=[];
    secondsLeft=roundSeconds; renderTimer(); startTimer();
    document.getElementById('secretTargetName').textContent=target.n;
    document.body.classList.remove('map-explosion');
    const streamGameOver=document.getElementById('streamGameOver');
    streamGameOver.classList.remove('show','lose');
    streamGameOver.style.display='none';
    renderSaveStatus();
    renderNearbySuggestions();
    Object.values(pathByName).forEach(el=>{
      el.classList.remove('prov-guessed','prov-correct');
      el.style.fill='';
      el.classList.add('cloud-cover');
    });
    Object.keys(clearPathByName).forEach(removeClearProvince);
    Object.values(cloudByName).forEach(cloud=>{
      restoreCloudGroup(cloud.dataset.name);
    });
    cloudParticles.forEach(({circle})=>{ restoreCloudCircle(circle); });
    ambientClouds.forEach(({circle})=>{ restoreCloudCircle(circle); });
    const banner=document.getElementById('winBanner');
    banner.style.display='none'; banner.classList.remove('lose','show');
    document.getElementById('guessInput').disabled=false;
    document.getElementById('guessInput').value='';
    document.getElementById('errorMsg').textContent='';
    document.getElementById('heatMeterWrap').style.display='none';
    document.getElementById('latestGuess').classList.remove('show');
    hideProvincePopup();
    zoom=1; panX=0; panY=0; targetPanX=0; targetPanY=0; applyTransform();
    renderGuessList(); updateCounters(); updateTriesUI();
  }

  function renderNearbySuggestions(){
    const containers={
      nearby:document.getElementById('nearbySuggestions'),
      medium:document.getElementById('mediumSuggestions'),
      far:document.getElementById('farSuggestions')
    };
    if(!containers.nearby || !containers.medium || !containers.far || !target) return;
    const guessed=new Set(guesses.map(g=>g.name));
    const candidates=guessable
      .filter(p=>p.n!==target.n && !guessed.has(p.n))
      .map(p=>({province:p, dist:haversine(p.c[0],p.c[1],target.c[0],target.c[1])}))
      .sort((a,b)=>a.dist-b.dist);
    const nearby=candidates.slice(0,10);
    const medium=candidates.filter(item=>{
      const pct=percentFor(item.dist);
      return pct>=35 && pct<75;
    }).slice(0,10);
    const far=candidates.filter(item=>percentFor(item.dist)<35).slice(-10).reverse();
    const renderGroup=items=>items.map(({province,dist})=>{
      const pct=percentFor(dist);
      const color=colorForPercent(pct);
      return `<div class="nearby-item"><span>${province.n}</span><b style="color:${color}">${pct.toFixed(0)}%</b></div>`;
    }).join('') || '<div class="nearby-empty">No options available</div>';
    containers.nearby.innerHTML=renderGroup(nearby);
    containers.medium.innerHTML=renderGroup(medium);
    containers.far.innerHTML=renderGroup(far);
  }

  function updateCounters(){
    document.getElementById('guessNum').textContent=guesses.length;
    document.getElementById('guessCount').textContent=guesses.length;
  }
  function updateTriesUI(){
    const row=document.getElementById('triesRow');
    const streamTries=document.getElementById('streamTries');
    if(triesLimit<=0){
      row.style.display='none';
      streamTries.textContent='';
      streamTries.classList.remove('limited');
      return;
    }
    row.style.display='flex';
    const left=Math.max(0, triesLimit-guesses.length);
    streamTries.textContent='· '+left+' left';
    streamTries.classList.add('limited');
    document.getElementById('triesLeft').textContent=left;
    const dots=document.getElementById('triesDots');
    dots.innerHTML='';
    for(let i=0;i<triesLimit;i++){
      const d=document.createElement('div');
      d.className='tdot'+(i<guesses.length?' used':'');
      dots.appendChild(d);
    }
  }
  function showError(msg){ document.getElementById('errorMsg').textContent=msg; }

  function updateHeatMeter(pct){
    const wrap=document.getElementById('heatMeterWrap');
    wrap.style.display='block';
    document.getElementById('heatKnob').style.left=pct+'%';
    const [txt,color]=heatLabel(pct);
    const lbl=document.getElementById('heatLabel');
    lbl.textContent=txt; lbl.style.color=color;
  }

  function updateLatestGuess(guess){
    const card=document.getElementById('latestGuess');
    const color=guess.correct?'#ffd23f':colorForPercent(guess.pct);
    document.getElementById('latestGuessName').textContent=guess.name+(guess.correct?' ✓':'');
    document.getElementById('latestGuessHeat').textContent=guess.correct?'FOUND!':heatLabel(guess.pct)[0];
    document.getElementById('latestGuessDistance').textContent=guess.correct?'':guess.dist.toFixed(0)+' km';
    card.style.borderColor=color;
    card.style.boxShadow=`0 0 22px ${color}55, 0 8px 28px rgba(0,0,0,.38)`;
    card.classList.remove('show'); void card.offsetWidth; card.classList.add('show');
  }

  function colorProvince(name,pct,correct){
    const el=pathByName[name]; if(!el) return;
    el.classList.add('prov-guessed');
    if(correct) el.classList.add('prov-correct');
    else el.style.fill=colorForPercent(pct);
  }

  const provincePopup=document.getElementById('provincePopup');
  function hideProvincePopup(){ provincePopup.classList.remove('show'); }
  function showProvincePopup(name,e){
    const guess=guesses.find(g=>g.name===name);
    if(!guess){ hideProvincePopup(); return; }
    const rect=mapwrap.getBoundingClientRect();
    const x=Math.max(70,Math.min(rect.width-70,e.clientX-rect.left));
    const y=Math.max(70,Math.min(rect.height-12,e.clientY-rect.top));
    provincePopup.style.left=x+'px';
    provincePopup.style.top=y+'px';
    provincePopup.innerHTML='<strong>'+name+(guess.correct?' ✓':'')+'</strong><span>'+guess.pct.toFixed(0)+'% close</span>';
    provincePopup.classList.add('show');
  }

  function highlightLandingProvince(name,colorHex){
    const el=pathByName[name];
    if(!el) return;
    el.style.setProperty('--landing-color', colorHex);
    el.classList.remove('land-highlight');
    void el.offsetWidth;
    el.classList.add('land-highlight');
    mapwrap.classList.add('map-spotlight');
    setTimeout(()=>el.classList.remove('land-highlight'), 900);
    setTimeout(()=>mapwrap.classList.remove('map-spotlight'), 900);
  }
  function celebrateCorrectLanding(name,colorHex){
    mapwrap.classList.remove('correct-impact');
    void mapwrap.offsetWidth;
    mapwrap.style.setProperty('--landing-color',colorHex);
    mapwrap.classList.add('correct-impact');
    const center=centerPxByName[name];
    if(center){
      const point=svgToScreen(center[0],center[1]);
      burstConfetti(point.x,point.y,42);
    }
    setTimeout(()=>mapwrap.classList.remove('correct-impact'),900);
  }

  function arrowSVG(bearingDeg,colorHex){
    return `<svg class="garrow" viewBox="0 0 24 24" style="transform:rotate(${bearingDeg}deg)"><path d="M12 2 L19 21 L12 17 L5 21 Z" fill="${colorHex}"/></svg>`;
  }

  function renderGuessList(){
    const list=document.getElementById('guessList');
    list.innerHTML='';
    guesses.forEach((g,i)=>{
      const row=document.createElement('div');
      row.className='grow'+(g.correct?' correct':'')+(i===0&&g.hotter?' hotter':'');
      const color=g.correct?'#ffd23f':colorForPercent(g.pct);
      row.innerHTML=`
        <div class="swatch" style="background:${color}; color:${color}"></div>
        <div class="gname">${g.name}${g.correct?' ✓':''}</div>
        <div class="gdist">${g.correct?'':g.dist.toFixed(0)+' km'}</div>
        ${g.correct?'':arrowSVG(g.brg,color)}
        <div class="gpct" style="color:${color}">${g.pct.toFixed(0)}%</div>`;
      list.appendChild(row);
    });
  }

  function endGame(isWin){
    clearInterval(timerHandle);
    if(isWin) wins++; else losses++;
    document.getElementById('winCount').textContent='WINS '+wins;
    document.getElementById('lossCount').textContent='LOSSES '+losses;
    isWin ? Sound.win() : Sound.lose();
    const banner=document.getElementById('winBanner');
    banner.style.display='block';
    banner.classList.remove('show'); void banner.offsetWidth; banner.classList.add('show');
    banner.classList.toggle('lose', !isWin);
    document.getElementById('winTitle').textContent = isWin ? 'CORRECT! 🎉' : 'Out of guesses 😔';
    document.getElementById('winSub').textContent = isWin
      ? target.n+' — found in '+guesses.length+(guesses.length===1?' guess.':' guesses.')
      : 'The correct answer is '+target.n+'.';
    const streamGameOver=document.getElementById('streamGameOver');
    document.getElementById('streamGameOverTitle').textContent=isWin?'YOU WIN!':'TIME IS UP';
    document.getElementById('streamGameOverSub').textContent=isWin
      ? target.n+' found!'
      : 'SAVE MAP';
    streamGameOver.classList.toggle('lose',!isWin);
    streamGameOver.style.display='block';
    streamGameOver.classList.remove('show'); void streamGameOver.offsetWidth; streamGameOver.classList.add('show');
    
    if(!isWin){
      const el=pathByName[target.n];
      if(el){ el.classList.add('prov-guessed','prov-correct'); }
    } else {
      flashScreen(); shakeScreen();
      bigCallout('CORRECT! 🎉', '#ffd23f');
      const lp=document.querySelector('.left-panel').getBoundingClientRect();
      burstConfetti(lp.left+lp.width/2, lp.top+lp.height/2, 120);
    }
    document.getElementById('guessInput').disabled=true;
  }

  // -------- floating REAL-SHAPE flight: Pixel-Perfect landing --------
  function flyGuessShape(match, pct, correct, colorHex, onDone){
    const layer=document.getElementById('flyLayer');
    const bb=bboxPxByName[match.n];
    const pad=Math.max(bb.w,bb.h)*0.12;
    const vbLocal=[bb.x-pad, bb.y-pad, bb.w+2*pad, bb.h+2*pad];
    const aspect = vbLocal[2]/vbLocal[3];

    // Reveal box centered in LEFT stream panel
    const leftPanel = document.querySelector('.left-panel');
    const bigH = Math.min(260, leftPanel.clientHeight*0.32);
    const bigW = bigH*aspect;
    const cx = leftPanel.getBoundingClientRect().left + leftPanel.clientWidth/2; 
    const cy = leftPanel.getBoundingClientRect().top + leftPanel.clientHeight*0.42;
    const startRect = { left: cx-bigW/2, top: cy-bigH/2, width: bigW, height: bigH };

    const wrap=document.createElement('div');
    wrap.className='fly-wrap'+(correct?' correct-flight':'');
    wrap.style.left=startRect.left+'px'; wrap.style.top=startRect.top+'px';
    wrap.style.width=startRect.width+'px'; wrap.style.height=startRect.height+'px';
    wrap.style.transform='scale(.3) rotate(-8deg)';
    wrap.style.opacity='0';
    wrap.innerHTML = `<svg viewBox="${vbLocal.join(' ')}"><path d="${dByName[match.n]}" fill="${colorHex}"/></svg>
      <div class="fly-caption">
        <div class="fly-name" style="color:${colorHex}">${match.n}</div>
        <div class="fly-pct" style="color:${colorHex}">${correct?'✓ CORRECT!':pct.toFixed(0)+'% close'}</div>
      </div>`;
    layer.appendChild(wrap);

    // phase 1: pop in with an elastic scale/rotate bounce
    const popIn = wrap.animate([
      { transform:'scale(.3) rotate(-8deg)', opacity:0 },
      { transform:'scale(1.15) rotate(3deg)', opacity:1, offset:.55 },
      { transform:'scale(1) rotate(0deg)', opacity:1 }
    ], { duration:460, easing:'cubic-bezier(.2,1.5,.4,1)', fill:'forwards' });

    popIn.onfinish = ()=>{
      wrap.style.transform='none'; 
      // Move the map camera toward the guessed province while the silhouette
      // is floating, so the landing happens in the viewer's focus area.
      const provinceCenter=centerPxByName[match.n];
      if(provinceCenter){
        smoothPanToSVGCoords(provinceCenter[0],provinceCenter[1],zoom);
      }
      setTimeout(()=>{
        // 100% Mathematically accurate projection of the padded bounding box to screen pixels
        const tl = svgToScreen(bb.x - pad, bb.y - pad);
        const br = svgToScreen(bb.x + bb.w + pad, bb.y + bb.h + pad);
        
        let dest = {
          left: tl.x,
          top: tl.y,
          width: br.x - tl.x,
          height: br.y - tl.y
        };
        const mapRect = mapwrap.getBoundingClientRect();
        const edgePad = 10;
        const captionSpace = 58;
        const maxWidth = Math.max(1, mapRect.width - edgePad * 2);
        const maxHeight = Math.max(1, mapRect.height - captionSpace - edgePad * 2);
        const fitScale = Math.min(1, maxWidth / dest.width, maxHeight / dest.height);
        if (fitScale < 1) {
          dest.width *= fitScale;
          dest.height *= fitScale;
        }
        dest.left = Math.max(
          mapRect.left + edgePad,
          Math.min(dest.left, mapRect.right - edgePad - dest.width)
        );
        dest.top = Math.max(
          mapRect.top + edgePad,
          Math.min(dest.top, mapRect.bottom - captionSpace - edgePad - dest.height)
        );

        const flyAnim = wrap.animate([
          { left:startRect.left+'px', top:startRect.top+'px', width:startRect.width+'px', height:startRect.height+'px', opacity:1, offset:0 },
          { left:dest.left+'px', top:dest.top+'px', width:dest.width+'px', height:dest.height+'px', opacity:.9, offset:1 }
        ], { duration:620, easing:'cubic-bezier(.5,0,.15,1)', fill:'forwards' });

        flyAnim.onfinish = ()=>{
          wrap.remove();
          highlightLandingProvince(match.n,colorHex);
          if(correct){
            celebrateCorrectLanding(match.n,colorHex);
            setTimeout(onDone,480);
          } else {
            if(pct>=90) shakeScreen();
            onDone();
          }
        };
      }, 440);
    };
  }

  function submitGuess(raw){
    if(won || animating || !raw){ if(!raw) Sound.error(); return; }
    Sound.submit();
    let norm=normalize(raw);
    if(ALIASES[norm]) norm=ALIASES[norm];
    const already=new Set(guesses.map(g=>g.name));
    const match=byNorm[norm] || rankProvinceMatches(norm,already)[0]?.province;
    if(!match){ showError('Not found in list. Please select from suggestions.'); Sound.error(); return; }
    if(guesses.find(g=>g.name===match.n)){ showError('You already guessed '+match.n+'.'); Sound.error(); return; }

    showError('');
    const isCorrect = match.n===target.n;
    const dist = isCorrect?0:haversine(match.c[0],match.c[1],target.c[0],target.c[1]);
    const brg = isCorrect?0:bearing(match.c[0],match.c[1],target.c[0],target.c[1]);
    const pct = isCorrect?100:percentFor(dist);
    const color = isCorrect?'#ffd23f':colorForPercent(pct);
    const hotter = pct>bestPctSoFar;

    animating=true;
    document.getElementById('guessInput').value='';
    document.getElementById('guessInput').disabled=true;
    document.getElementById('suggestions').style.display='none';
    updateHeatMeter(pct);

    flyGuessShape(match, pct, isCorrect, color, ()=>{
      guesses.unshift({name:match.n, dist, brg, pct, correct:isCorrect, hotter});
      colorProvince(match.n, pct, isCorrect);
      // Every guess lands somewhere on the map — clear the clouds over that
      // province regardless of whether it was the correct target.
      revealProvince(match.n);
      Sound.heat(pct);
      renderNearbySuggestions();
      updateLatestGuess(guesses[0]);
      renderGuessList(); updateCounters(); updateTriesUI();
      animating=false;

      if(hotter && !isCorrect){
        streak++;
        bigCallout(streak>=2?'HOTTER!':'WARMING UP!', color);
        if(streak>=2) showStreak(streak);
        if(streak>=2) Sound.streak(streak);
      }
      else if(!isCorrect){ streak=0; }
      bestPctSoFar=Math.max(bestPctSoFar,pct);

      if(isCorrect){ won=true; endGame(true); return; }

      if(triesLimit>0 && guesses.length>=triesLimit){ won=true; endGame(false); return; }
      document.getElementById('guessInput').disabled=false;
      document.getElementById('guessInput').focus();
    });
  }

  // ---------------- autocomplete ----------------
  const input=document.getElementById('guessInput'), suggBox=document.getElementById('suggestions');
  let activeIdx=-1, currentMatches=[];
  function editDistance(a,b){
    const row=Array.from({length:b.length+1},(_,i)=>i);
    for(let i=1;i<=a.length;i++){
      let diagonal=row[0];
      row[0]=i;
      for(let j=1;j<=b.length;j++){
        const previous=row[j];
        row[j]=Math.min(row[j]+1,row[j-1]+1,diagonal+(a[i-1]===b[j-1]?0:1));
        diagonal=previous;
      }
    }
    return row[b.length];
  }
  function rankProvinceMatches(value,already){
    if(!value) return [];
    return guessable
      .filter(province=>!already.has(province.n))
      .map(province=>{
        const name=normalize(province.n);
        const distance=editDistance(value,name);
        const substring=name.includes(value);
        const prefix=name.startsWith(value);
        return {province,distance,score:(prefix?0:substring?1:2)+distance/Math.max(name.length,value.length)};
      })
      .sort((a,b)=>a.score-b.score || a.province.n.localeCompare(b.province.n))
      .slice(0,8);
  }
  function updateSuggestions(){
    const val=normalize(input.value);
    if(!val){ suggBox.style.display='none'; currentMatches=[]; return; }
    const already=new Set(guesses.map(g=>g.name));
    currentMatches=rankProvinceMatches(val,already).map(item=>item.province);
    activeIdx=-1;
    if(!currentMatches.length){ suggBox.style.display='none'; return; }
    suggBox.innerHTML=currentMatches.map((p,i)=>`<div data-i="${i}">${p.n}</div>`).join('');
    suggBox.style.display='block';
    Array.from(suggBox.children).forEach((el,i)=> el.addEventListener('mousedown', e=>{
      e.preventDefault(); input.value=currentMatches[i].n; suggBox.style.display='none';
    }));
  }
  let lastTypeSound=0;
  input.addEventListener('input', updateSuggestions);
  input.addEventListener('input',()=>{
    const now=performance.now();
    if(now-lastTypeSound>75){ Sound.type(); lastTypeSound=now; }
  });
  input.addEventListener('keydown', e=>{
    if(suggBox.style.display==='block' && currentMatches.length){
      if(e.key==='ArrowDown'){ e.preventDefault(); activeIdx=Math.min(activeIdx+1,currentMatches.length-1); highlight(); }
      else if(e.key==='ArrowUp'){ e.preventDefault(); activeIdx=Math.max(activeIdx-1,0); highlight(); }
      else if(e.key==='Enter'){ e.preventDefault(); submitGuess((currentMatches[activeIdx>=0?activeIdx:0]||{}).n||input.value); }
      else if(e.key==='Escape'){ suggBox.style.display='none'; }
    } else if(e.key==='Enter'){ e.preventDefault(); submitGuess(input.value); }
  });
  function highlight(){
    Array.from(suggBox.children).forEach((el,i)=>{ const active=i===activeIdx; el.classList.toggle('hi', active); if(active){ el.scrollIntoView({block:'nearest'}); Sound.hover(); } });
  }
  document.addEventListener('click', e=>{ if(!suggBox.contains(e.target) && e.target!==input) suggBox.style.display='none'; });
  document.addEventListener('keydown', e=>{
    if(e.key.length!==1 || e.ctrlKey || e.metaKey || e.altKey) return;
    const active=document.activeElement;
    if(active===input || ['TEXTAREA','SELECT','BUTTON'].includes(active?.tagName)) return;
    if(input.disabled) return;
    input.focus();
    input.value+=e.key;
    updateSuggestions();
  });
  document.getElementById('guessForm').addEventListener('submit', e=>{ e.preventDefault(); submitGuess(input.value); });
  document.querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>{
    Sound.click();
    button.classList.remove('sound-tap'); void button.offsetWidth; button.classList.add('sound-tap');
  }));

  document.getElementById('giveUpBtn').addEventListener('click', ()=>{
    if(won || animating) return;
    won=true; endGame(false);
  });
  document.getElementById('streamRestartBtn').addEventListener('click', resetBoard);
  document.querySelectorAll('[data-test-gift]').forEach(button=>{
    button.addEventListener('click',()=>{
      applyGift({
        event:'gift',
        giftName:button.dataset.testGift,
        username:'Local test',
        amount:1
      });
    });
  });

  // map hover & click-to-center
  function centerProvince(el) {
    const name = el.dataset.name;
    if (!name || !guessable.some(p=>p.n===name)) return;
    const [cx, cy] = centerPxByName[name];
    smoothPanToSVGCoords(cx, cy, Math.max(zoom, 3.2));
  }

  Object.entries(pathByName).forEach(([name,el])=>{
    const info = guessable.find(p=>p.n===name);
    if(!info) return;
    el.addEventListener('mouseenter', e=>{
      el.classList.add('prov-hover');
      Sound.hover();
      showProvincePopup(name,e);
      document.getElementById('controlHoverName').textContent=name;
    });
    el.addEventListener('mousemove', e=>showProvincePopup(name,e));
    el.addEventListener('mouseleave', ()=>{
      el.classList.remove('prov-hover');
      hideProvincePopup();
    document.getElementById('controlHoverName').textContent='';
    });
  });

  // ---------------- controls ----------------
  document.getElementById('triesGroup').addEventListener('click', e=>{
    const btn=e.target.closest('button'); if(!btn) return;
    document.querySelectorAll('#triesGroup button').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    triesLimit=parseInt(btn.dataset.tries,10);
    resetBoard();
  });
  document.getElementById('applyConfigBtn').addEventListener('click', ()=>{
    const guessValue=Math.max(0,Math.min(99,parseInt(document.getElementById('maxGuessesInput').value,10)||0));
    const timeValue=Math.max(30,Math.min(900,parseInt(document.getElementById('roundTimeSelect').value,10)||120));
    triesLimit=guessValue;
    roundSeconds=timeValue;
    document.querySelectorAll('#triesGroup button').forEach(b=>b.classList.remove('active'));
    resetBoard();
  });
  document.getElementById('newGameBtn').addEventListener('click', resetBoard);
  document.getElementById('themeToggle').addEventListener('click', ()=>{
    const darkMode=document.body.classList.toggle('dark-mode');
    const button=document.getElementById('themeToggle');
    button.textContent=darkMode?'☀️ Light mode':'🌙 Dark mode';
    button.setAttribute('aria-pressed',String(darkMode));
  });
  const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let parallaxFrame=0;
  let parallaxX=0;
  let parallaxY=0;
  window.addEventListener('pointermove', e=>{
    if (reduceMotion.matches || e.pointerType==='touch') return;
    parallaxX=(e.clientX/window.innerWidth-.5)*32;
    parallaxY=(e.clientY/window.innerHeight-.5)*22;
    if (parallaxFrame) return;
    parallaxFrame=requestAnimationFrame(()=>{
      document.documentElement.style.setProperty('--parallax-x',parallaxX.toFixed(2));
      document.documentElement.style.setProperty('--parallax-y',parallaxY.toFixed(2));
      parallaxFrame=0;
    });
  },{passive:true});
  window.addEventListener('resize', ()=>{
    clampPan(); targetPanX=panX; targetPanY=panY; applyTransform();
  });

  resetBoard();
  connectGiftSocket();
})();