(function(){
  const L = CFG.labels || {};
  const m = boot();
  m.innerHTML = `
  <div class="card">
    <h2>${esc(L.t1||'')}</h2>
    <div class="field"><label>${esc(L.items||'')}</label>
      <textarea id="ta" rows="5" spellcheck="false" placeholder="${esc(L.ph||'')}"></textarea></div>
    <div class="note" id="cnt" style="margin:-2px 0 10px"></div>
    <div class="field"><label>${esc(L.size||'')}</label>
      <div class="seg" id="size">
        <button data-v="160">160 px</button>
        <button data-v="220" class="on">220 px</button>
        <button data-v="300">300 px</button>
      </div></div>
    <div class="field"><label>${esc(L.level||'')}</label>
      <div class="seg" id="lvl">
        <button data-v="L">L · 7%</button>
        <button data-v="M" class="on">M · 15%</button>
        <button data-v="Q">Q · 25%</button>
        <button data-v="H">H · 30%</button>
      </div></div>
    <div class="field"><label>${esc(L.cols||'')}</label>
      <div class="seg" id="cols">
        <button data-v="2">2</button>
        <button data-v="3" class="on">3</button>
        <button data-v="4">4</button>
      </div></div>
    <label class="switch"><span>${esc(L.cap||'')}</span><input type="checkbox" id="cap" checked></label>
  </div>
  <div class="card">
    <h2>${esc(L.t2||'')}</h2>
    <div class="preview" style="background:#e9edf2;padding:8px"><canvas id="sheet" style="width:100%;height:auto;max-height:none;border-radius:8px"></canvas></div>
    <div class="note" id="dim"></div>
    <div class="row" style="margin-top:10px">
      <button class="btn ghost" id="each">${esc(L.each||'')}</button>
      <button class="btn grad" id="dl">${esc(L.sheet||'')}</button>
    </div>
    <div class="err" id="err"></div>
    <div class="note">${esc(L.hint||'')}</div>
  </div>`;
  const MAX = 40, MAXLEN = 300;
  let size = 220, lvl = 'M', cols = 3, caps = true, items = [], skipped = 0;
  function seg(id, fn){ $$('#'+id+' button').forEach(function(b){ b.onclick = function(){ $$('#'+id+' button').forEach(function(x){ x.classList.remove('on'); }); b.classList.add('on'); fn(b.dataset.v); }; }); }
  function drawQR(ctx, x, y, px, text){
    const qr = qrcode(0, lvl); qr.addData(text, 'Byte'); qr.make();
    const n = qr.getModuleCount(), quiet = 3, total = n + quiet*2;
    const s = px / total;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, px, px);
    ctx.fillStyle = '#000000';
    for(let r=0;r<n;r++) for(let c=0;c<n;c++) if(qr.isDark(r,c)) ctx.fillRect(Math.floor(x + (c+quiet)*s), Math.floor(y + (r+quiet)*s), Math.ceil(s), Math.ceil(s));
    return n;
  }
  function fit(ctx, text, maxW){
    if(ctx.measureText(text).width <= maxW) return text;
    let t = text;
    while(t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
    return t + '…';
  }
  function parse(){
    const raw = $('#ta').value.split(/\r?\n/).map(function(s){ return s.trim(); }).filter(Boolean);
    const ok = [], skip = [];
    raw.forEach(function(s){ if(s.length > MAXLEN) skip.push(s); else ok.push(s); });
    const over = ok.length > MAX;
    skipped = skip.length;
    return {list: ok.slice(0, MAX), over: over, rawCount: raw.length};
  }
  function render(){
    const cv = $('#sheet'), ctx = cv.getContext('2d');
    const err = $('#err'); err.style.display = 'none';
    const r = parse();
    items = r.list;
    $('#cnt').textContent = (L.count||'') + ' ' + items.length + ' / ' + MAX + ' · ' + (L.maxlen||'');
    if(r.over){ err.style.display = 'block'; err.textContent = L.over || ''; }
    else if(skipped){ err.style.display = 'block'; err.textContent = (L.skip||'') + ' ' + skipped; }
    if(!items.length){
      cv.width = 320; cv.height = 110;
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0,0,320,110);
      ctx.fillStyle = '#98a2b3'; ctx.font = '600 15px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(L.empty || '', 160, 62);
      $('#dim').textContent = '';
      return;
    }
    const pad = 16, capH = caps ? 30 : 0;
    const cellW = size + pad, cellH = size + pad + capH;
    const rows = Math.ceil(items.length / cols);
    const W = cols * cellW + pad, H = rows * cellH + pad;
    const dpr = 1;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0,0,cv.width,cv.height);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    let done = 0, bad = 0;
    for(let i=0;i<items.length;i++){
      const col = i % cols, row = Math.floor(i / cols);
      const x = pad + col * cellW, y = pad + row * cellH;
      try{
        drawQR(ctx, x, y, size, items[i]);
        if(caps){
          ctx.fillStyle = '#101828'; ctx.font = '700 14px sans-serif';
          ctx.fillText(fit(ctx, items[i], size), x + size/2, y + size + 20);
        }
        done++;
      }catch(e){
        bad++;
        ctx.strokeStyle = '#f04438'; ctx.lineWidth = 2; ctx.strokeRect(x, y, size, size);
        ctx.fillStyle = '#b42318'; ctx.font = '700 13px sans-serif';
        ctx.fillText(L.big || '', x + size/2, y + size/2);
      }
    }
    $('#dim').textContent = W + ' × ' + H + ' px · ' + done + ' ' + (L.codes||'') + (bad ? ' · ' + bad + ' ' + (L.bad||'') : '');
  }
  function single(text, px){
    const cv = document.createElement('canvas'); cv.width = px; cv.height = px;
    const ctx = cv.getContext('2d');
    drawQR(ctx, 0, 0, px, text);
    return cv;
  }
  function saveEach(){
    if(!items.length){ toast(T('err')); return; }
    const px = Math.max(size, 300);
    let i = 0;
    (function next(){
      if(i >= items.length){ toast(T('saved')); return; }
      let cv;
      try{ cv = single(items[i], px); }catch(e){ i++; next(); return; }
      const name = 'qr-' + String(i+1).padStart(2, '0') + '.png';
      i++;
      cv.toBlob(function(b){ if(b){ saveBlob(b, name); } setTimeout(next, 450); }, 'image/png');
    })();
  }
  seg('size', function(v){ size = +v; render(); });
  seg('lvl', function(v){ lvl = v; render(); });
  seg('cols', function(v){ cols = +v; render(); });
  $('#cap').onchange = function(){ caps = this.checked; render(); };
  $('#ta').addEventListener('input', render);
  $('#dl').onclick = function(){
    if(!items.length){ toast(T('err')); return; }
    const cv = $('#sheet');
    cv.toBlob(function(b){ if(b) saveBlob(b, 'batch-qr-sheet.png'); }, 'image/png');
  };
  $('#each').onclick = saveEach;
  const D = CFG.demo || {};
  if(isDemo() && D.items && D.items.length){
    $('#ta').value = D.items.join('\n');
  }
  render();
})();
