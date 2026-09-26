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
      hint:kind=>{
        const base=kind==='radar'?520:kind==='region'?440:360;
        tone(base,.1,'triangle',.026);
        tone(base*1.25,.12,'triangle',.022,.08);
        tone(base*1.5,.16,'sine',.018,.16);
      },
      rescue:()=>[392,523,659,784,1046].forEach((f,i)=>tone(f,.14,'triangle',.04,i*.07)),
      // Vote clock: rises in pitch as the 5s window closes.
      voteTick:secondsLeft=>{
        const urgency=Math.max(0,1-(secondsLeft/5));
        const frequency=430+urgency*430;
        const volume=(.008+urgency*.03)*TIMER_TICK_VOLUME*4;
        tone(frequency,.05,urgency<.5?'sine':'square',volume);
        if(secondsLeft<=1) tone(frequency*1.5,.07,'triangle',volume*.5,.03);
      },
      voteLock:()=>{ tone(540,.07,'square',.03); tone(760,.12,'triangle',.026,.05); },
      voteEmpty:()=>{ tone(200,.1,'sine',.02); tone(160,.14,'sine',.016,.07); },
      chatVote:()=>tone(880,.02,'sine',.006),
      eliminate:()=>{ tone(300,.07,'triangle',.022); tone(420,.09,'sine',.018,.05); },
      erase:()=>{ tone(320,.1,'sawtooth',.024); tone(180,.16,'sawtooth',.02,.07); },
      // Saboteur buzzer: harsh descending two-tone.
      buzzer:()=>{ tone(150,.26,'sawtooth',.075); tone(112,.32,'square',.06,.1); tone(84,.36,'sawtooth',.05,.2); },
      conquest:()=>[523,659,784,1046,1318].forEach((f,i)=>tone(f,.16,'triangle',.04,i*.07)),
      // Full goal-complete fanfare: a bigger rising run plus a chord stab at the end.
      victory:()=>{
        [523,659,784,1046,1318,1568].forEach((f,i)=>tone(f,.2,'triangle',.045,i*.09));
        setTimeout(()=>{ [784,1046,1318,1568].forEach(f=>tone(f,.5,'triangle',.05)); },560);
      },
      mapExplode:()=>{ tone(110,.35,'sawtooth',.08); tone(70,.45,'square',.06,.12); },
      win:()=>[523,659,784,1046].forEach((f,i)=>tone(f,.18,'triangle',.035,i*.1)),
      lose:()=>[260,210,160].forEach((f,i)=>tone(f,.18,'sawtooth',.022,i*.12))
    };
  })();
  document.addEventListener('pointerdown',()=>Sound.unlock(),{once:true});
  document.addEventListener('keydown',()=>Sound.unlock(),{once:true});

  // Stream-safe input: block the right-click menu and drag-select highlight
  // so nothing browser-y (Inspect, Save As, a stray text selection) can pop
  // up on screen mid-stream. Typing in the two real inputs still works.
  document.addEventListener('contextmenu', e=>e.preventDefault());
  document.addEventListener('dragstart', e=>e.preventDefault());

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

  const pathByName={}, centerPxByName={}, dByName={}, bboxPxByName={}, clearPathByName={};
  const svgNS='http://www.w3.org/2000/svg';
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
  // Revealed provinces sit on their own top layer so a guessed color can
  // never be painted over by a neighboring province path.
  svg.appendChild(revealLayer);

  const revealedProvinces=[];
  let lastHintedArea=[];
  function addClearProvince(name){
    const source=pathByName[name];
    if(!source || clearPathByName[name]) return;
    const clearPath=source.cloneNode(false);
    clearPath.classList.add('province-top-layer');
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
      path.classList.remove('prov-guessed','prov-correct','land-highlight','prov-eliminated');
      path.style.fill='';
    }
    streak=0;
    bestPctSoFar=guesses.reduce((best,guess)=>Math.max(best,guess.pct),-1);
    renderGuessList();
    updateCounters();
  }
  function revealProvince(name){
    const path=pathByName[name];
    if(!path) return;
    addClearProvince(name);
    if(!revealedProvinces.includes(name)) revealedProvinces.push(name);
  }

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
  // `bad` swaps the white win-flash for the red sabotage flash.
  function flashScreen(bad){
    const f=document.getElementById('flashOverlay');
    f.classList.remove('go','bad'); void f.offsetWidth;
    if(bad) f.classList.add('bad');
    f.classList.add('go');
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

  // =====================================================================
  //  ENDLESS CHAT TUG-OF-WAR ENGINE
  //  No manual input, no round clock, no tries limit. The chat votes for
  //  5 seconds, the top province is auto-submitted, repeat forever until
  //  the Conquest Goal is filled.
  // =====================================================================

  // ---------------- game state ----------------
  let target=null, guesses=[], animating=false, streak=0, bestPctSoFar=-1;
  let conquest=0, conquestGoal=10, campaignComplete=false;
  let voteSeconds=10, voteCountdown=10, voteHandle=null;
  let votes=new Map();            // province name -> vote count (spam counts every time)
  let voteTotal=0, roundNumber=0, lastVoters=new Map(), firstVoterByProvince=new Map();

  // ---------------- conquest bar ----------------
  function renderConquest(pulse){
    const fill=document.getElementById('conquestFill');
    const label=document.getElementById('conquestLabel');
    const wrap=document.getElementById('goalTimer');
    if(!fill||!label) return;
    const pct=Math.max(0,Math.min(100,(conquest/conquestGoal)*100));
    fill.style.width=pct+'%';
    label.textContent=conquest+'/'+conquestGoal;
    if(pulse && wrap){
      wrap.classList.remove('gain','loss'); void wrap.offsetWidth;
      wrap.classList.add(pulse);
      setTimeout(()=>wrap.classList.remove(pulse),900);
    }
  }

  // ---------------- fuzzy chat parsing ----------------
  // Every province (plus the alias table) is indexed by its normalized name so
  // the parser can do an exact hit first and only fall back to edit distance.
  const LOOKUP=guessable.map(p=>({province:p, norm:normalize(p.n)}));
  // Consonant skeleton ("cebu" -> "cb") catches vowel-mangled spam like "cboo"
  // that edit distance alone scores as ambiguous. No two provinces collide here.
  const skeleton=s=>normalize(s).replace(/[^a-z]/g,'').replace(/[aeiou]/g,'').replace(/(.)\1+/g,'$1');
  const BY_SKELETON={};
  guessable.forEach(p=>{ BY_SKELETON[skeleton(p.n)]=p; });
  const ALIAS_KEYS=Object.keys(ALIASES);
  const MAX_NAME_WORDS=Math.max(
    ...LOOKUP.map(item=>item.norm.split(' ').length),
    ...ALIAS_KEYS.map(key=>key.split(' ').length)
  );
  // Chat noise that must never fuzzy-snap onto a province.
  const STOPWORDS=new Set(['the','and','for','you','yes','yeah','yep','nope','lol','omg','hahaha','haha',
    'guess','vote','votes','next','try','answer','correct','wrong','hello','hallo','hala','sana','please',
    'lang','yung','yun','ito','iyan','ayan','mga','ako','ikaw','siya','kami','tayo','naman','talaga','grabe',
    'this','that','with','from','what','where','here','there','gogo','game','chat','live','nice','good']);

  // Classic Levenshtein edit distance (iterative, single row).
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
  // How many typos we forgive, scaled to how long the typed word is.
  function fuzzyThreshold(length){
    if(length<4) return 0;
    if(length<=5) return 2;
    if(length<=9) return 3;
    return 4;
  }
  // Returns the province a token most likely meant, or null.
  function resolveToken(token){
    if(!token) return null;
    if(ALIASES[token]) return byNorm[ALIASES[token]]||null;
    if(byNorm[token]) return byNorm[token];
    const limit=fuzzyThreshold(token.length);
    if(!limit || STOPWORDS.has(token)) return null;
    let best=null, bestDist=Infinity, runnerUp=Infinity;
    LOOKUP.forEach(({province,norm})=>{
      // Length gate keeps "cebu" from being compared against "Davao Occidental".
      if(Math.abs(norm.length-token.length)>limit) return;
      const distance=editDistance(token,norm);
      if(distance<bestDist){ runnerUp=bestDist; bestDist=distance; best=province; }
      else if(distance<runnerUp){ runnerUp=distance; }
    });
    ALIAS_KEYS.forEach(key=>{
      if(Math.abs(key.length-token.length)>limit) return;
      const distance=editDistance(token,key);
      if(distance<bestDist){ runnerUp=bestDist; bestDist=distance; best=byNorm[ALIASES[key]]||null; }
    });
    if(!best || bestDist>limit) return null;
    // Ambiguous typo (equally close to two provinces) is discarded rather than guessed.
    if(runnerUp===bestDist) return null;
    // Loose matches must at least agree on the first letter, which keeps real
    // words ("please", "bakit") from snapping onto a short province name.
    if(bestDist>1 && normalize(best.n)[0]!==token[0]) return null;
    return best;
  }
  function resolveSkeleton(token){
    if(!token || token.length<4 || STOPWORDS.has(token)) return null;
    const key=skeleton(token);
    if(key.length<2) return null;
    const match=BY_SKELETON[key];
    if(!match || normalize(match.n)[0]!==token[0]) return null;
    return match;
  }

  // Scans a whole chat line and returns every province mention found, in order.
  // Longest word-windows win first so "Davao del Sur" never registers as "Davao".
  function parseChatMessage(text){
    const words=normalize(String(text||'')).replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(Boolean);
    const found=[];
    let i=0;
    while(i<words.length){
      let matched=null, used=1;
      for(let size=Math.min(MAX_NAME_WORDS,words.length-i); size>=1; size--){
        const candidate=words.slice(i,i+size).join(' ');
        const exact=ALIASES[candidate] ? byNorm[ALIASES[candidate]] : byNorm[candidate];
        if(exact){ matched=exact; used=size; break; }
      }
      if(!matched){
        for(let size=Math.min(MAX_NAME_WORDS,words.length-i); size>=1; size--){
          const candidate=words.slice(i,i+size).join(' ');
          const guessMatch=resolveToken(candidate)||resolveSkeleton(candidate);
          if(guessMatch){ matched=guessMatch; used=size; break; }
        }
      }
      if(matched){ found.push(matched); i+=used; }
      else i+=1;
    }
    return found;
  }

  // ---------------- vote intake ----------------
  function handleChatMessage(username,text){
    if(campaignComplete) return;
    const hits=parseChatMessage(text);
    if(!hits.length) return;
    let counted=0;
    hits.forEach(province=>{
      // Provinces already painted on this map are dead votes.
      if(guesses.some(g=>g.name===province.n)) return;
      // NO debounce on purpose: 10 identical comments in the window = 10 votes.
      votes.set(province.n,(votes.get(province.n)||0)+1);
      voteTotal++;
      counted++;
      if(!firstVoterByProvince.has(province.n)) firstVoterByProvince.set(province.n,username||'chat');
      const voters=lastVoters.get(province.n)||new Set();
      voters.add(username||'chat');
      lastVoters.set(province.n,voters);
    });
    if(counted){
      Sound.chatVote();
      renderVoteBoard();
    }
  }

  function topVotes(limit){
    return [...votes.entries()]
      .sort((a,b)=> b[1]-a[1] || a[0].localeCompare(b[0]))
      .slice(0,limit);
  }

  function renderVoteBoard(){
    const list=document.getElementById('voteBoardList');
    const board=document.getElementById('voteBoard');
    if(!list) return;
    const top=topVotes(3);
    document.getElementById('voteTotal').textContent=voteTotal+(voteTotal===1?' vote':' votes');
    document.getElementById('chatVoteChip').textContent=voteTotal;
    if(!top.length){
      list.innerHTML='<div class="vote-empty">Type a province in chat…</div>';
      board.classList.remove('live');
      return;
    }
    board.classList.add('live');
    const leader=top[0][1];
    list.innerHTML=top.map(([name,count],index)=>{
      const width=Math.max(8,(count/leader)*100);
      const voters=lastVoters.get(name);
      const firstVoter=firstVoterByProvince.get(name)||(voters&&voters.size?[...voters][0]:'');
      const othersCount=voters?Math.max(0,voters.size-1):0;
      const who=firstVoter
        ? `<div class="vote-who"><b>@${firstVoter}</b>${othersCount>0?`<span class="vote-more">+${othersCount} more</span>`:''}</div>`
        : '';
      return `<div class="vote-row${index===0?' lead':''}">
        <span class="vote-rank">${index+1}</span>
        <div class="vote-body">
          <div class="vote-name">${name}</div>
          <div class="vote-track"><i style="width:${width}%"></i></div>
          ${who}
        </div>
        <span class="vote-count">${count}</span>
      </div>`;
    }).join('');
  }

  function renderVoteTimer(){
    const el=document.getElementById('voteCountdown');
    if(!el) return;
    el.querySelector('b').textContent=Math.max(0,voteCountdown);
    el.classList.toggle('urgent',voteCountdown<=2);
    el.classList.toggle('paused',animating||campaignComplete);
  }

  function resetVoteRound(){
    votes=new Map();
    lastVoters=new Map();
    firstVoterByProvince=new Map();
    voteTotal=0;
    voteCountdown=voteSeconds;
    renderVoteBoard();
    renderVoteTimer();
  }

  function startVoteLoop(){
    clearInterval(voteHandle);
    voteHandle=setInterval(()=>{
      // The clock holds while a guess flies onto the map, so chat never loses
      // a window to the landing animation.
      if(animating||campaignComplete){ renderVoteTimer(); return; }
      voteCountdown=Math.max(0,voteCountdown-1);
      renderVoteTimer();
      Sound.voteTick(voteCountdown);
      if(voteCountdown===0) resolveVote();
    },1000);
  }

  function resolveVote(){
    roundNumber++;
    const top=topVotes(1)[0];
    if(!top){
      Sound.voteEmpty();
      bigCallout('NO VOTES — TYPE A PROVINCE!','#ff9baa');
      resetVoteRound();
      return;
    }
    Sound.voteLock();
    const winner=byNorm[normalize(top[0])];
    bigCallout(top[0].toUpperCase()+' · '+top[1]+(top[1]===1?' VOTE':' VOTES'),'var(--cyan)');
    resetVoteRound();
    if(winner) submitGuess(winner,'chat');
  }

  // ---------------- guessing ----------------
  function recordGuess(match,{source='chat',forceColor=null}={}){
    const isCorrect=match.n===target.n;
    const dist=isCorrect?0:haversine(match.c[0],match.c[1],target.c[0],target.c[1]);
    const brg=isCorrect?0:bearing(match.c[0],match.c[1],target.c[0],target.c[1]);
    const pct=isCorrect?100:percentFor(dist);
    const color=forceColor||(isCorrect?'#ffd23f':colorForPercent(pct));
    const hotter=pct>bestPctSoFar;
    guesses.unshift({name:match.n, dist, brg, pct, correct:isCorrect, hotter, source});
    colorProvince(match.n,pct,isCorrect,forceColor);
    revealProvince(match.n);
    bestPctSoFar=Math.max(bestPctSoFar,pct);
    renderNearbySuggestions();
    renderGuessList(); updateCounters();
    return {isCorrect,pct,color,hotter};
  }

  function submitGuess(match,source){
    if(animating||campaignComplete||!match||!target) return;
    if(guesses.some(g=>g.name===match.n)) return;

    const isCorrect=match.n===target.n;
    const dist=isCorrect?0:haversine(match.c[0],match.c[1],target.c[0],target.c[1]);
    const pct=isCorrect?100:percentFor(dist);
    const color=isCorrect?'#ffd23f':colorForPercent(pct);

    animating=true;
    renderVoteTimer();
    updateHeatMeter(pct);

    flyGuessShape(match,pct,isCorrect,color,()=>{
      const result=recordGuess(match,{source});
      Sound.heat(pct);
      animating=false;

      if(result.isCorrect){ winRound(); return; }

      if(result.hotter){
        streak++;
        bigCallout(streak>=2?'HOTTER!':'WARMING UP!',color);
        if(streak>=2){ showStreak(streak); Sound.streak(streak); }
      } else streak=0;

      resetVoteRound();
    });
  }

  // ---------------- conquest win / wipe ----------------
  function winRound(){
    conquest=Math.min(conquestGoal,conquest+1);
    renderConquest('gain');
    Sound.win(); Sound.conquest();
    flashScreen(); shakeScreen();
    bigCallout('CORRECT! · '+target.n.toUpperCase(),'#ffd23f');
    const banner=document.getElementById('winBanner');
    banner.style.display='block';
    banner.classList.remove('show','lose'); void banner.offsetWidth; banner.classList.add('show');
    document.getElementById('winTitle').textContent='WE GOT IT! 🎉';
    document.getElementById('winSub').textContent=target.n+' — taken in '+guesses.length+(guesses.length===1?' guess.':' guesses.');
    const lp=document.querySelector('.left-panel').getBoundingClientRect();
    burstConfetti(lp.left+lp.width/2, lp.top+lp.height/2, 140);

    if(conquest>=conquestGoal){ completeCampaign(); return; }

    animating=true;            // hold the vote clock through the celebration
    renderVoteTimer();
    setTimeout(()=>{
      newTarget();
      animating=false;
      renderVoteTimer();
    },2200);
  }

  // Big finale when chat hits the goal: this is the moment gifters and
  // guessers should feel paid off for, so it stacks sound, screen shake,
  // color flashes and several waves of confetti instead of just one burst.
  function completeCampaign(){
    campaignComplete=true;
    clearInterval(voteHandle);
    const overlay=document.getElementById('streamGameOver');
    document.getElementById('streamGameOverTitle').textContent='GOAL COMPLETE! 🏆';
    document.getElementById('streamGameOverSub').textContent=conquestGoal+' / '+conquestGoal+' provinces won by chat!';
    overlay.classList.remove('lose');
    overlay.style.display='block';
    overlay.classList.remove('show'); void overlay.offsetWidth; overlay.classList.add('show');
    document.body.classList.add('grand-win');
    bigCallout('🏆 GOAL COMPLETE! 🏆','#ffd23f');
    Sound.victory();
    burstMapExplosion();
    const lp=document.querySelector('.left-panel').getBoundingClientRect();
    const rp=document.querySelector('.right-panel').getBoundingClientRect();
    // A few staggered confetti waves across the whole screen feel much
    // bigger than one burst, and the repeated flash sells the "jackpot" moment.
    [0,350,700,1100].forEach((delay,i)=>{
      setTimeout(()=>{
        flashScreen();
        burstConfetti(lp.left+lp.width*(0.25+Math.random()*0.5), lp.top+lp.height*(0.2+Math.random()*0.4), 90);
        burstConfetti(rp.left+rp.width*(0.25+Math.random()*0.5), rp.top+rp.height*(0.15+Math.random()*0.3), 70);
        if(i===0) shakeScreen();
      },delay);
    });
    setTimeout(()=>document.body.classList.remove('grand-win'),4200);
  }

  // Clears every painted province and rolls a fresh secret target.
  function wipeMap(){
    guesses=[]; streak=0; bestPctSoFar=-1;
    revealedProvinces.length=0;
    lastHintedArea=[];
    Object.values(pathByName).forEach(el=>{
      el.classList.remove('prov-guessed','prov-correct','prov-eliminated','land-highlight','gift-target-hint');
      el.style.fill='';
    });
    Object.keys(clearPathByName).forEach(removeClearProvince);
    document.getElementById('heatMeterWrap').style.display='none';
    hideProvincePopup();
    zoom=1; panX=0; panY=0; targetPanX=0; targetPanY=0; applyTransform();
    renderGuessList(); updateCounters();
  }

  function newTarget(){
    wipeMap();
    target=pickRandomTarget();
    document.getElementById('secretTargetName').textContent=target.n;
    document.getElementById('winBanner').style.display='none';
    document.getElementById('streamGameOver').style.display='none';
    renderNearbySuggestions();
    resetVoteRound();
  }

  function pickRandomTarget(){ return guessable[Math.floor(Math.random()*guessable.length)]; }

  // ---------------- shared render helpers ----------------
  function updateCounters(){
    document.getElementById('guessNum').textContent=guesses.length;
    document.getElementById('guessCount').textContent=guesses.length;
  }
  function updateHeatMeter(pct){
    const wrap=document.getElementById('heatMeterWrap');
    wrap.style.display='block';
    document.getElementById('heatKnob').style.left=pct+'%';
    const [txt,color]=heatLabel(pct);
    const lbl=document.getElementById('heatLabel');
    lbl.textContent=txt; lbl.style.color=color;
  }
  function colorProvince(name,pct,correct,forceColor){
    const el=pathByName[name]; if(!el) return;
    el.classList.add('prov-guessed');
    if(correct) el.classList.add('prov-correct');
    else el.style.fill=forceColor||colorForPercent(pct);
  }

  const provincePopup=document.getElementById('provincePopup');
  let lastPopupName=null;
  function hideProvincePopup(){ provincePopup.classList.remove('show','pop'); lastPopupName=null; }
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
    // Only replay the pop-in bounce when we've landed on a *different*
    // guessed province — mousemove fires constantly, and re-triggering the
    // animation on every pixel would make it jitter instead of pop.
    if(lastPopupName!==name){
      provincePopup.classList.remove('pop');
      void provincePopup.offsetWidth;
      provincePopup.classList.add('pop');
      lastPopupName=name;
    }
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

  // -------- floating REAL-SHAPE flight: Pixel-Perfect landing --------
  function flyGuessShape(match, pct, correct, colorHex, onDone){
    const layer=document.getElementById('flyLayer');
    const bb=bboxPxByName[match.n];
    const pad=Math.max(bb.w,bb.h)*0.12;
    const vbLocal=[bb.x-pad, bb.y-pad, bb.w+2*pad, bb.h+2*pad];
    const aspect = vbLocal[2]/vbLocal[3];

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

    const popIn = wrap.animate([
      { transform:'scale(.3) rotate(-8deg)', opacity:0 },
      { transform:'scale(1.15) rotate(3deg)', opacity:1, offset:.55 },
      { transform:'scale(1) rotate(0deg)', opacity:1 }
    ], { duration:460, easing:'cubic-bezier(.2,1.5,.4,1)', fill:'forwards' });

    popIn.onfinish = ()=>{
      wrap.style.transform='none';
      const provinceCenter=centerPxByName[match.n];
      if(provinceCenter){
        smoothPanToSVGCoords(provinceCenter[0],provinceCenter[1],zoom);
      }
      setTimeout(()=>{
        const tl = svgToScreen(bb.x - pad, bb.y - pad);
        const br = svgToScreen(bb.x + bb.w + pad, bb.y + bb.h + pad);

        let dest = { left: tl.x, top: tl.y, width: br.x - tl.x, height: br.y - tl.y };
        const mapRect = mapwrap.getBoundingClientRect();
        const edgePad = 10;
        const captionSpace = 58;
        const maxWidth = Math.max(1, mapRect.width - edgePad * 2);
        const maxHeight = Math.max(1, mapRect.height - captionSpace - edgePad * 2);
        const fitScale = Math.min(1, maxWidth / dest.width, maxHeight / dest.height);
        if (fitScale < 1) { dest.width *= fitScale; dest.height *= fitScale; }
        dest.left = Math.max(mapRect.left + edgePad, Math.min(dest.left, mapRect.right - edgePad - dest.width));
        dest.top = Math.max(mapRect.top + edgePad, Math.min(dest.top, mapRect.bottom - captionSpace - edgePad - dest.height));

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

  // =====================================================================
  //  GIFT ACTIONS
  // =====================================================================

  // HELPER — "Province Unlock": each Rose reveals exactly ONE new province,
  // chosen so the cleared area looks like it's *spreading* outward from
  // whatever chat has already guessed, rather than a random dot dropped
  // anywhere on the map. It always keeps a buffer of distance from the real
  // target, and it will never hand out the actual target while any other
  // province is still available to reveal.
  const ROSE_MIN_PCT=30;     // heat floor a rose pick must clear — keeps it from landing somewhere meaninglessly far/cold
  const ROSE_SAFE_PCT=75;    // heat ceiling a rose pick is allowed to reach — keeps it from landing right on top of the target
  const ROSE_START_PCT=40;   // heat ceiling for the very first rose of a round (still respects ROSE_MIN_PCT)
  const ROSE_SPREAD_POOL=5;  // randomize among the N closest-to-guessed options

  function pickGiftRevealProvince(){
    const taken=new Set(guesses.map(g=>g.name));
    const remaining=guessable.filter(p=>!taken.has(p.n));
    if(!remaining.length) return null;

    // Exclude the real target as long as anything else is left to give away.
    const nonTargetRemaining=remaining.filter(p=>p.n!==target.n);
    if(!nonTargetRemaining.length) return target;

    const heatOf=p=>percentFor(haversine(p.c[0],p.c[1],target.c[0],target.c[1]));
    // A rose should read as a real clue: not so close it basically hands over
    // the target, not so far it tells chat nothing. Prefer a mid band, and
    // only widen out from there if the band happens to be empty.
    const bandPool=nonTargetRemaining.filter(p=>{ const h=heatOf(p); return h>=ROSE_MIN_PCT && h<ROSE_SAFE_PCT; });
    const safePool=bandPool.length?bandPool:nonTargetRemaining.filter(p=>heatOf(p)<ROSE_SAFE_PCT);
    const candidatePool=safePool.length?safePool:nonTargetRemaining;

    const guessedCoords=guesses
      .map(g=>guessable.find(p=>p.n===g.name))
      .filter(Boolean)
      .map(p=>p.c);

    if(guessedCoords.length){
      // Spread outward: rank candidates by distance to their nearest already
      // -guessed province, then pick randomly among the closest handful so
      // it reads as the cleared area growing, not a deterministic line.
      const ranked=candidatePool
        .map(p=>({p,nearest:Math.min(...guessedCoords.map(gc=>haversine(p.c[0],p.c[1],gc[0],gc[1])))}))
        .sort((a,b)=>a.nearest-b.nearest)
        .slice(0,Math.min(ROSE_SPREAD_POOL,candidatePool.length));
      return ranked[Math.floor(Math.random()*ranked.length)].p;
    }
    // First rose of the round — nothing painted yet, so start somewhere
    // reasonably cold (but still within the min band) rather than spreading
    // from nothing.
    const coldStart=candidatePool.filter(p=>{ const h=heatOf(p); return h>=ROSE_MIN_PCT && h<ROSE_START_PCT; });
    const startPool=coldStart.length?coldStart:candidatePool;
    return startPool[Math.floor(Math.random()*startPool.length)];
  }

  // Plays the same fly-and-pop-into-place animation used for a resolved
  // chat vote, then paints the province in and calls back so the reveal
  // queue can move on to the next rose (or resume the vote clock).
  function giftEliminate(rule,onComplete){
    const done=()=>{ if(onComplete) onComplete(); };
    if(campaignComplete||!target){ done(); return; }
    const picked=pickGiftRevealProvince();
    if(!picked){ bigCallout('MAP FULLY REVEALED',rule.color); done(); return; }

    if(picked.n===target.n){
      // Nothing else was left to give away, so this rose lands on the real
      // target — let it play out as a genuine win rather than a flat reveal.
      submitGuess(picked,'chat');
      setTimeout(done,2600);
      return;
    }

    // A rose is just a free guess dropped into chat's own line: it gets the
    // same green-to-red heat color as a normal chat guess (not a fixed
    // "eliminated" color), and is recorded with source:'chat' so it sits in
    // the same guess trail and can be erased by GG one at a time, just like
    // any guess chat typed themselves.
    const pct=percentFor(haversine(picked.c[0],picked.c[1],target.c[0],target.c[1]));
    const color=colorForPercent(pct);
    flyGuessShape(picked,pct,false,color,()=>{
      recordGuess(picked,{source:'chat'});
      Sound.eliminate();
      bigCallout('🌹 '+picked.n.toUpperCase()+' · '+pct.toFixed(0)+'% CLOSE',rule.color);
      done();
    });
  }

  // Roses are queued and animated one at a time — even if several roses (or
  // several gifts) land at once — so the pop-into-place reveal never
  // overlaps itself. The vote countdown is held for the whole queue via
  // `animating`, but chat votes keep counting the entire time since
  // handleChatMessage never checks that flag.
  let giftRevealQueue=[];
  let giftRevealRunning=false;
  function queueGiftReveals(rule,count){
    for(let i=0;i<count;i++) giftRevealQueue.push(rule);
    runGiftRevealQueue();
  }
  function runGiftRevealQueue(){
    if(giftRevealRunning || !giftRevealQueue.length) return;
    giftRevealRunning=true;
    animating=true;
    renderVoteTimer();
    const rule=giftRevealQueue.shift();
    giftEliminate(rule,()=>{
      giftRevealRunning=false;
      if(giftRevealQueue.length){
        runGiftRevealQueue();
      } else {
        animating=false;
        renderVoteTimer();
      }
    });
  }

  // TROLL — "The Eraser": wipes the single most recent chat guess back to
  // default fill, destroying that bit of the red/yellow trail chat was
  // following. One gift = one province erased.
  function giftErase(rule){
    if(campaignComplete) return;
    // Victims are anything in chat's own guess trail — including rose reveals,
    // which are recorded as source:'chat' so GG erases them the same way it
    // erases a typed guess: most recent first, one at a time.
    const victims=guesses.filter(g=>!g.correct && g.source==='chat').slice(0,1).map(g=>g.name);
    if(!victims.length){ bigCallout('NOTHING TO ERASE',rule.color); return; }
    victims.forEach(name=>{
      resetGuessRecord(name);
      removeClearProvince(name);
      const index=revealedProvinces.indexOf(name);
      if(index>=0) revealedProvinces.splice(index,1);
    });
    renderNearbySuggestions();
    Sound.erase();
    shakeScreen();
    bigCallout('ERASED × '+victims.length+' · GUESS AGAIN',rule.color);
  }

  // TROLL — "The Point Stealer": steals exactly one point off the conquest bar.
  function giftSabotage(rule){
    if(campaignComplete) return;
    if(conquest<=0){
      bigCallout('GOAL ALREADY AT 0',rule.color);
      Sound.buzzer();
      flashScreen(true);
      return;
    }
    conquest=Math.max(0,conquest-1);
    renderConquest('loss');
    flashScreen(true);
    shakeScreen();
    Sound.buzzer();
    bigCallout('−1 FROM GOAL',rule.color);
  }

  // PREMIUM TROLL — "The Wipeout": resets the entire conquest goal back to 0.
  function giftWipeout(rule){
    if(campaignComplete) return;
    if(conquest<=0){
      bigCallout('GOAL ALREADY AT 0',rule.color);
      Sound.buzzer();
      flashScreen(true);
      return;
    }
    conquest=0;
    renderConquest('loss');
    flashScreen(true);
    shakeScreen();
    Sound.buzzer();
    bigCallout('WIPEOUT · GOAL RESET TO 0',rule.color);
  }

  function applyGift(data){
    const rule=GIFT_RULES[data.giftName]||GIFT_RULES.default;
    const amount=Math.max(1,Number(data.amount)||1);
    const capped=Math.min(amount,10);
    if(rule.effect==='eliminate'){
      // Each rose reveals one province — run them through the sequential
      // reveal queue instead of the fixed-delay loop below, so every reveal
      // gets its own full fly-in animation without overlapping the next.
      queueGiftReveals(rule,capped);
      return;
    }
    for(let i=0;i<capped;i++){
      setTimeout(()=>{
        if(rule.effect==='erase') giftErase(rule);
        else if(rule.effect==='sabotage') giftSabotage(rule);
        else if(rule.effect==='wipeout') giftWipeout(rule);
        else bigCallout((data.username||'Someone')+' · '+rule.label,rule.color);
      },i*500);
    }
  }

  // ---------------- socket: gifts + chat ----------------
  function connectGiftSocket(){
    if(!window.WebSocket) return;
    let reconnectTimer=null;
    let socket=null;
    const setStatus=(state,text)=>{
      const el=document.getElementById('socketStatus');
      if(!el) return;
      el.className='socket-status '+state;
      el.textContent=text;
    };
    const connect=()=>{
      socket=new WebSocket('ws://localhost:8080');
      socket.addEventListener('open',()=>{
        console.info('[TikTok] Live connector connected');
        setStatus('on','● LIVE CONNECTED');
      });
      socket.addEventListener('message',event=>{
        let data;
        try{ data=JSON.parse(event.data); }catch(error){ console.error('[TikTok] Invalid event',error); return; }
        if(data.event==='gift') applyGift(data);
        else if(data.event==='chat') handleChatMessage(data.username,data.comment);
      });
      socket.addEventListener('error',()=>setStatus('off','● CONNECTOR OFFLINE'));
      socket.addEventListener('close',()=>{
        setStatus('off','● RECONNECTING…');
        clearTimeout(reconnectTimer);
        reconnectTimer=setTimeout(connect,3000);
      });
    };
    connect();
  }

  // ---------------- streamer controls ----------------
  document.querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>{
    Sound.click();
    button.classList.remove('sound-tap'); void button.offsetWidth; button.classList.add('sound-tap');
  }));

  document.getElementById('giveUpBtn').addEventListener('click',()=>{
    if(animating||campaignComplete) return;
    bigCallout('SKIPPED · '+target.n.toUpperCase(),'#ff9baa');
    newTarget();
  });
  document.getElementById('newGameBtn').addEventListener('click',()=>{
    if(animating) return;
    newTarget();
  });
  document.getElementById('streamRestartBtn').addEventListener('click',()=>{
    campaignComplete=false;
    conquest=0;
    renderConquest();
    document.getElementById('streamGameOver').style.display='none';
    newTarget();
    startVoteLoop();
  });
  document.getElementById('applyConfigBtn').addEventListener('click',()=>{
    voteSeconds=Math.max(3,Math.min(15,parseInt(document.getElementById('voteSecondsSelect').value,10)||5));
    conquestGoal=Math.max(1,Math.min(999,parseInt(document.getElementById('conquestGoalInput').value,10)||50));
    conquest=Math.min(conquest,conquestGoal);
    campaignComplete=false;
    document.getElementById('streamGameOver').style.display='none';
    renderConquest();
    newTarget();
    startVoteLoop();
  });
  document.getElementById('themeToggle').addEventListener('click',()=>{
    const darkMode=document.body.classList.toggle('dark-mode');
    const button=document.getElementById('themeToggle');
    button.textContent=darkMode?'☀️ Light mode':'🌙 Dark mode';
    button.setAttribute('aria-pressed',String(darkMode));
  });

  // Local gift buttons
  document.querySelectorAll('[data-test-gift]').forEach(button=>{
    button.addEventListener('click',()=>{
      applyGift({event:'gift', giftName:button.dataset.testGift, username:'Local test', amount:1});
    });
  });
  // Local chat simulator — feeds the exact same parser the live socket uses.
  const chatSimForm=document.getElementById('chatSimForm');
  if(chatSimForm){
    chatSimForm.addEventListener('submit',e=>{
      e.preventDefault();
      const field=document.getElementById('chatSimInput');
      const value=field.value.trim();
      if(!value) return;
      handleChatMessage('KuyaRenz',value);
      field.value='';
      field.focus();
    });
  }

  // "Chat gone wild" preview: fires a burst of fake chat messages through the
  // exact same parser the live socket uses, so the streamer can see what a
  // busy vote round looks like without waiting for real viewers. Mostly
  // random noise, with a few messages nudged toward the real target so the
  // vote board fills up in a realistic way.
  const FRENZY_NAMES=['ate_jhen','kuya_bossing','viewer1023','maria_08','pojie','loveyourself143','justpassingby','renzfan','bebengmo','tropang_live'];
  function simulateChatFrenzy(){
    if(!target) return;
    const near=guessable
      .map(p=>({p,dist:haversine(p.c[0],p.c[1],target.c[0],target.c[1])}))
      .sort((a,b)=>a.dist-b.dist)
      .slice(0,8)
      .map(x=>x.p);
    const messageCount=18+Math.floor(Math.random()*14);
    for(let i=0;i<messageCount;i++){
      const delay=Math.floor(Math.random()*3200);
      setTimeout(()=>{
        const user=FRENZY_NAMES[Math.floor(Math.random()*FRENZY_NAMES.length)];
        const useNear=Math.random()<0.55;
        const pool=useNear?near:guessable;
        const pick=pool[Math.floor(Math.random()*pool.length)];
        // Occasionally mangle the spelling so the fuzzy matcher gets exercised too.
        const text=Math.random()<0.25 ? pick.n.replace(/[aeiou]/i,'') : pick.n;
        handleChatMessage(user,text);
      },delay);
    }
  }
  const frenzyBtn=document.getElementById('frenzyBtn');
  if(frenzyBtn){
    frenzyBtn.addEventListener('click',()=>simulateChatFrenzy());
  }

  // map hover
  function centerProvince(el){
    const name=el.dataset.name;
    if(!name || !guessable.some(p=>p.n===name)) return;
    const [cx,cy]=centerPxByName[name];
    smoothPanToSVGCoords(cx,cy,Math.max(zoom,3.2));
  }
  Object.entries(pathByName).forEach(([name,el])=>{
    const info=guessable.find(p=>p.n===name);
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

  const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let parallaxFrame=0, parallaxX=0, parallaxY=0;
  window.addEventListener('pointermove', e=>{
    if(reduceMotion.matches || e.pointerType==='touch') return;
    parallaxX=(e.clientX/window.innerWidth-.5)*32;
    parallaxY=(e.clientY/window.innerHeight-.5)*22;
    if(parallaxFrame) return;
    parallaxFrame=requestAnimationFrame(()=>{
      document.documentElement.style.setProperty('--parallax-x',parallaxX.toFixed(2));
      document.documentElement.style.setProperty('--parallax-y',parallaxY.toFixed(2));
      parallaxFrame=0;
    });
  },{passive:true});
  window.addEventListener('resize', ()=>{
    clampPan(); targetPanX=panX; targetPanY=panY; applyTransform();
  });

  // ---------------- boot ----------------
  renderConquest();
  newTarget();
  startVoteLoop();
  connectGiftSocket();

  // Exposed so the streamer can fire events from the browser console too.
  window.PROVINCE_TUG={
    chat:(user,text)=>handleChatMessage(user,text),
    gift:name=>applyGift({event:'gift',giftName:name,username:'console',amount:1}),
    frenzy:()=>simulateChatFrenzy(),
    state:()=>({conquest,conquestGoal,target:target&&target.n,votes:[...votes.entries()]})
  };
})();