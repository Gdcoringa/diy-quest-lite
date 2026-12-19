(() => {
  const canvas = document.getElementById('vrCanvas');
  const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
  const viewer = document.getElementById('viewer');
  const status = document.getElementById('status');
  const hint = document.getElementById('hint');
  const motionBtn = document.getElementById('motionBtn');
  const vrBtn = document.getElementById('vrBtn');
  const centerBtn = document.getElementById('centerBtn');
  const pauseBtn = document.getElementById('pauseBtn');
  const sensitivity = document.getElementById('sensitivity');
  const sensValue = document.getElementById('sensValue');
  const quality = document.getElementById('quality');
  let yaw = 0, pitch = 0, baseYaw = null, basePitch = null;
  let motionOn = false, paused = false, vrOn = false;
  let sens = 1, scale = Number(quality.value);
  let lastDraw = 0, frame = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25) * scale;
    const w = Math.max(320, Math.floor(canvas.clientWidth * dpr));
    const h = Math.max(180, Math.floor(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h;
    }
  }
  function drawEye(x, y, w, h, eyeOffset, now) {
    const cx = x + w / 2, cy = y + h / 2;
    const shiftX = Math.max(-w * .22, Math.min(w * .22, yaw * sens * w * .002));
    const shiftY = Math.max(-h * .16, Math.min(h * .16, pitch * sens * h * .002));
    const horizon = cy + shiftY;
    const grad = ctx.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, '#142d52'); grad.addColorStop(.58, '#3975a0'); grad.addColorStop(.59, '#1b2935'); grad.addColorStop(1, '#080d14');
    ctx.fillStyle = grad; ctx.fillRect(x, y, w, h);
    // Sol e elementos simples para dar referência de profundidade/movimento.
    ctx.fillStyle = '#ffd36b';
    ctx.beginPath(); ctx.arc(cx - shiftX * .35 + eyeOffset, y + h * .27 - shiftY * .2, Math.max(8, h * .055), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#182b3b';
    ctx.beginPath(); ctx.moveTo(x, horizon); ctx.lineTo(x + w*.18 - shiftX, y+h*.48); ctx.lineTo(x+w*.38-shiftX, y+h*.62); ctx.lineTo(x+w*.58-shiftX, y+h*.46); ctx.lineTo(x+w*.82-shiftX, y+h*.60); ctx.lineTo(x+w, horizon); ctx.lineTo(x+w,y+h); ctx.lineTo(x,y+h); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1;
    for (let i=1;i<5;i++){ const yy=horizon+(h-horizon+y)*i/7; ctx.beginPath(); ctx.moveTo(x,yy); ctx.lineTo(x+w,yy); ctx.stroke(); }
    ctx.fillStyle = '#eaf3ff'; ctx.font = `${Math.max(12, h*.035)}px Arial`; ctx.textAlign='center';
    ctx.fillText('DIY QUEST LITE', cx - shiftX*.15 + eyeOffset, y+h*.82);
  }
  function render(now) {
    requestAnimationFrame(render);
    if (now - lastDraw < 33) return; // limite aproximado de 30 FPS para aliviar o celular
    lastDraw = now;
    resize();
    const w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#000'; ctx.fillRect(0,0,w,h);
    if (vrOn) {
      const half = Math.floor(w/2);
      drawEye(0,0,half,h,-w*.012,now);
      drawEye(half,0,w-half,h,w*.012,now);
      viewer.classList.add('stereo');
    } else {
      drawEye(0,0,w,h,0,now);
      viewer.classList.remove('stereo');
    }
    frame++;
  }
  requestAnimationFrame(render);

  function handleOrientation(e) {
    if (paused) return;
    if (e.alpha == null || e.beta == null || e.gamma == null) return;
    if (baseYaw === null) { baseYaw=e.alpha; basePitch=e.beta; }
    let dy = e.alpha - baseYaw;
    if (dy > 180) dy -= 360; if (dy < -180) dy += 360;
    yaw = dy;
    pitch = e.beta - basePitch;
  }
  async function enableMotion() {
    try {
      if (!window.isSecureContext) throw new Error('Abra pelo endereço HTTPS do GitHub Pages.');
      if (typeof DeviceOrientationEvent === 'undefined') throw new Error('Este navegador não oferece sensor de orientação.');
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        const permission = await DeviceOrientationEvent.requestPermission();
        if (permission !== 'granted') throw new Error('Permissão do sensor não concedida.');
      }
      window.addEventListener('deviceorientation', handleOrientation, true);
      motionOn = true; motionBtn.textContent='Movimento ativado';
      status.textContent='Sensor ativado. Mexa o celular para testar.';
      hint.textContent='Movimento ativado';
    } catch (err) {
      status.textContent=err.message || 'Não foi possível ativar o sensor.';
    }
  }
  motionBtn.addEventListener('click', enableMotion);
  vrBtn.addEventListener('click', () => {
    vrOn = !vrOn;
    document.body.classList.toggle('vr', vrOn);
    vrBtn.textContent = vrOn ? 'Sair do modo VR' : 'Modo VR: desligado';
    status.textContent = vrOn ? 'Modo VR ligado: duas imagens lado a lado.' : 'Modo normal.';
    hint.textContent = '';
    if (screen.orientation && screen.orientation.lock) {
      if (vrOn) screen.orientation.lock('landscape').catch(()=>{});
      else screen.orientation.unlock?.();
    }
  });
  centerBtn.addEventListener('click', () => { baseYaw=null; basePitch=null; yaw=0; pitch=0; status.textContent='Visão centralizada.'; });
  pauseBtn.addEventListener('click', () => { paused=!paused; pauseBtn.textContent=paused?'Continuar':'Pausar'; });
  sensitivity.addEventListener('input', () => { sens=Number(sensitivity.value); sensValue.textContent=sens.toFixed(1)+'x'; });
  quality.addEventListener('change', () => { scale=Number(quality.value); resize(); });
  document.getElementById('menuToggle').addEventListener('click', () => {
    document.getElementById('controls').scrollIntoView({behavior:'smooth',block:'start'});
  });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { if (document.hidden) paused=true; });
  resize();
})();