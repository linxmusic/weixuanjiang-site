/* 星火镇 · 两张真正独立的外景大地图：延安南沟实践基地 + 建军百年强军研学路 */
(function(){
  const W = 900, H = 560;
  const MAPS_KEY = 'xyyj_maps';

  function loadState(){
    try { return JSON.parse(localStorage.getItem(MAPS_KEY) || '{}'); } catch(e){ return {}; }
  }
  function saveState(st){
    try { localStorage.setItem(MAPS_KEY, JSON.stringify(st)); } catch(e){}
  }

  let mask = null, cv = null, ctx = null, raf = 0, mode = null;
  let px = 140, py = 420, tx = 140, ty = 420, tipMsg = '';
  let appleGame = null;
  const keys = {};

  function ensureDOM(){
    if (mask) return;
    const st = document.createElement('style');
    st.textContent = `
      .om-mask{position:fixed;inset:0;z-index:9920;background:rgba(20,16,14,.86);display:none;align-items:center;justify-content:center;padding:12px;font-family:"Microsoft YaHei",system-ui,sans-serif}
      .om-mask.on{display:flex}
      .om-box{width:min(940px,100%);background:#F7F4EC;border:4px solid #1E1B18;box-shadow:8px 8px 0 #1E1B18;padding:14px;color:#1E1B18}
      .om-top{display:flex;justify-content:space-between;align-items:center;gap:10px;border-bottom:3px solid #1E1B18;padding-bottom:8px;margin-bottom:10px;flex-wrap:wrap}
      .om-top h2{margin:0;font-size:19px;color:#9E2B25}
      .om-bar{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
      .om-btn{background:#fff;border:2px solid #1E1B18;box-shadow:2px 2px 0 #1E1B18;padding:5px 11px;font-size:12px;font-weight:700;cursor:pointer;color:#1E1B18}
      .om-btn.pri{background:#9E2B25;color:#fff}
      .om-wrap{position:relative;border:3px solid #1E1B18;background:#EFE9DA}
      .om-wrap canvas{width:100%;display:block;image-rendering:pixelated;touch-action:none}
      .om-pop{position:absolute;inset:0;background:rgba(24,20,18,.78);display:none;align-items:center;justify-content:center;padding:16px}
      .om-pop.on{display:flex}
      .om-card{width:min(460px,100%);background:#F7F4EC;border:4px solid #1E1B18;box-shadow:6px 6px 0 #1E1B18;padding:18px 20px}
      .om-card h3{margin:0 0 8px;color:#9E2B25;font-size:18px}
      .om-card p{margin:0 0 12px;font-size:13px;line-height:1.6}
      .om-opt{display:block;width:100%;text-align:left;margin:6px 0;padding:8px 12px;background:#fff;border:2px solid #1E1B18;font-size:13px;cursor:pointer;font-weight:600}
      .om-opt:hover{background:#FFF4D4}
    `;
    document.head.appendChild(st);
    mask = document.createElement('div');
    mask.className = 'om-mask';
    mask.innerHTML = `
      <div class="om-box">
        <div class="om-top">
          <div><h2 id="omTitle"></h2><div id="omSub" style="font-size:12px;color:#555"></div></div>
          <div style="display:flex;gap:6px">
            <button type="button" class="om-btn" id="omSwN">延安南沟基地</button>
            <button type="button" class="om-btn" id="omSwA">建军百年研学路</button>
            <button type="button" class="om-btn pri" id="omClose">返回主城</button>
          </div>
        </div>
        <div class="om-bar" id="omBar"></div>
        <div class="om-wrap">
          <canvas id="omCanvas" width="900" height="560"></canvas>
          <div class="om-pop" id="omPop"><div class="om-card" id="omCard"></div></div>
        </div>
      </div>`;
    document.body.appendChild(mask);
    cv = mask.querySelector('#omCanvas');
    ctx = cv.getContext('2d');
    mask.querySelector('#omClose').onclick = close;
    mask.querySelector('#omSwN').onclick = () => open('nangou');
    mask.querySelector('#omSwA').onclick = () => open('army100');

    cv.addEventListener('pointerdown', e => {
      if (mask.querySelector('#omPop').classList.contains('on')) return;
      const r = cv.getBoundingClientRect();
      const x = (e.clientX - r.left) * W / r.width;
      const y = (e.clientY - r.top) * H / r.height;
      if (appleGame) { appleGame.bx = Math.max(70, Math.min(W - 70, x)); return; }
      const nodes = getNodes();
      for (const n of nodes) {
        if (Math.hypot(x - n.x, y - n.y) < 58) { interactNode(n); return; }
      }
      tx = Math.max(55, Math.min(W - 55, x));
      ty = Math.max(120, Math.min(H - 65, y));
    });
    cv.addEventListener('pointermove', e => {
      if (!appleGame) return;
      const r = cv.getBoundingClientRect();
      appleGame.bx = Math.max(70, Math.min(W - 70, (e.clientX - r.left) * W / r.width));
    });
    addEventListener('keydown', e => {
      if (!mode) return;
      keys[e.key.toLowerCase()] = true;
      if (e.key === 'Escape') {
        if (mask.querySelector('#omPop').classList.contains('on')) hidePop();
        else close();
      }
    });
    addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
  }

  function showPop(html){
    mask.querySelector('#omCard').innerHTML = html;
    mask.querySelector('#omPop').classList.add('on');
  }
  function hidePop(){ mask.querySelector('#omPop').classList.remove('on'); }

  const NANGOU_NODES = [
    { id: 'cave', x: 185, y: 185, label: '老村支书窑洞', fact: '南沟村从荒山秃岭变为生态绿洲，村民代代接力植树造林。', tag: '生态治沙' },
    { id: 'coop', x: 455, y: 185, label: '苹果合作社', fact: '矮化密植山地苹果成为南沟支柱产业，带动乡亲在家门口增收。', tag: '山地苹果' },
    { id: 'team', x: 725, y: 185, label: '驻村工作队', fact: '微宣讲团连续多年赴延安南沟调研，记录《种树的人》一线故事。', tag: '青年返乡' },
    { id: 'orchard', x: 455, y: 390, label: '红苹果园采摘', fact: '点击挑战 20 秒助农接苹果，接满 10 颗即完成果园体验！', tag: '助农采摘', isGame: true }
  ];

  const ARMY_NODES = [
    { id: 'nanchang', x: 115, y: 375, label: '1927 南昌起义', q: '人民军队诞生于哪一年？', opts: ['1927 年', '1935 年', '1949 年'], ans: 0, story: '1927 年 8 月 1 日南昌城头一声枪响，中国共产党独立领导武装斗争拉开序幕。' },
    { id: 'jinggang', x: 280, y: 245, label: '1928 井冈山会师', q: '井冈山革命根据地开辟了怎样的革命道路？', opts: ['农村包围城市、武装夺取政权', '单纯城市暴动'], ans: 0, story: '朱毛会师后，人民军队扎根群众、壮大力量，点燃工农武装割据星火。' },
    { id: 'gutian',   x: 455, y: 375, label: '1929 古田会议', q: '古田会议确立的根本原则是什么？', opts: ['思想建党、政治建军', '平均主义'], ans: 0, story: '古田会议明确了党对军队的绝对领导，成为人民军队建设的里程碑。' },
    { id: 'yanan',    x: 625, y: 245, label: '抗战与延安岁月', q: '延安精神的核心灵魂包含以下哪项？', opts: ['全心全意为人民服务', '闭门造车'], ans: 0, story: '在艰苦卓绝的烽火岁月中，军民同心筑起坚不可摧的钢铁长城。' },
    { id: '2027',     x: 785, y: 365, label: '2027 建军百年', q: '2027 年是中国人民解放军建军多少周年？', opts: ['100 周年', '90 周年', '80 周年'], ans: 0, story: '迈向建军一百年奋斗目标，青年宣讲人传承红色基因、讲好强军故事。' }
  ];

  function getNodes(){ return mode === 'nangou' ? NANGOU_NODES : ARMY_NODES; }

  function interactNode(n){
    const st = loadState();
    if (mode === 'nangou') {
      st.nangou = st.nangou || { collected: [], medal: false, apples: 0 };
      if (n.isGame) { startAppleGame(); return; }
      if (!st.nangou.collected.includes(n.id)) st.nangou.collected.push(n.id);
      if (st.nangou.collected.length >= 3 && st.nangou.apples >= 10) st.nangou.medal = true;
      saveState(st);
      tipMsg = `已收集调研碎片：${n.tag}`;
      showPop(`<h3>${n.label} · ${n.tag}</h3><p>${n.fact}</p><p style="color:#5D8A58;font-weight:700">当前进度：调研碎片 ${st.nangou.collected.length}/3 · 采摘达标 ${st.nangou.apples}/10${st.nangou.medal ? '（已点亮南沟实践勋章！）' : ''}</p><button type="button" class="om-btn pri" id="omOk">收下素材</button>`);
      mask.querySelector('#omOk').onclick = hidePop;
    } else {
      st.army100 = st.army100 || { cleared: [], medal: false };
      const cleared = st.army100.cleared.includes(n.id);
      showPop(`<h3>${n.label}</h3><p>${n.story}</p><p style="font-weight:700">${cleared ? '✅ 本站已点亮红旗！' : n.q}</p>
        ${cleared ? '' : n.opts.map((o, i) => `<button type="button" class="om-opt" data-ai="${i}">${o}</button>`).join('')}
        <button type="button" class="om-btn" id="omOk" style="margin-top:8px">返回路线图</button>`);
      mask.querySelector('#omOk').onclick = hidePop;
      mask.querySelectorAll('[data-ai]').forEach(b => b.onclick = () => {
        if (+b.dataset.ai === n.ans) {
          if (!st.army100.cleared.includes(n.id)) st.army100.cleared.push(n.id);
          if (st.army100.cleared.length >= ARMY_NODES.length) st.army100.medal = true;
          saveState(st);
          tipMsg = `点亮营地：${n.label}`;
          showPop(`<h3>答对了！营地红旗已点亮</h3><p>已通关 ${st.army100.cleared.length}/5 站${st.army100.medal ? '，恭喜解锁「建军百年纪念勋章」！' : '，继续沿路线前进吧！'}</p><button type="button" class="om-btn pri" id="omOk2">继续前行</button>`);
          mask.querySelector('#omOk2').onclick = hidePop;
        } else {
          b.style.background = '#FDE8E6'; b.textContent = oText(b) + '（再想想）';
        }
      });
    }
  }
  const oText = b => b.textContent.replace('（再想想）', '');

  function startAppleGame(){
    appleGame = { bx: 450, time: 20, got: 0, drops: [], spawn: 0 };
  }

  function update(dt){
    if (appleGame) {
      appleGame.time -= dt;
      appleGame.spawn += dt;
      if (appleGame.spawn > 0.48) {
        appleGame.spawn = 0;
        appleGame.drops.push({ x: 80 + Math.random() * (W - 160), y: 70, vy: 190 + Math.random() * 70, bad: Math.random() < 0.25 });
      }
      for (let i = appleGame.drops.length - 1; i >= 0; i--) {
        const d = appleGame.drops[i];
        d.y += d.vy * dt;
        if (d.y > 460 && d.y < 515 && Math.abs(d.x - appleGame.bx) < 58) {
          appleGame.drops.splice(i, 1);
          if (d.bad) appleGame.got = Math.max(0, appleGame.got - 1);
          else appleGame.got++;
          continue;
        }
        if (d.y > H) appleGame.drops.splice(i, 1);
      }
      if (appleGame.time <= 0) {
        const got = appleGame.got;
        appleGame = null;
        const st = loadState();
        st.nangou = st.nangou || { collected: [], medal: false, apples: 0 };
        st.nangou.apples = Math.max(st.nangou.apples || 0, got);
        if (st.nangou.collected.length >= 3 && st.nangou.apples >= 10) st.nangou.medal = true;
        saveState(st);
        showPop(`<h3>助农采摘结束</h3><p>本次收获 <b>${got}</b> 颗南沟红苹果${got >= 10 ? '，已达标！' : '（10 颗达标）'}</p><button type="button" class="om-btn pri" id="omOk">确认</button>`);
        mask.querySelector('#omOk').onclick = hidePop;
      }
      return;
    }
    let mx = 0, my = 0;
    if (keys['w'] || keys['arrowup']) my -= 1;
    if (keys['s'] || keys['arrowdown']) my += 1;
    if (keys['a'] || keys['arrowleft']) mx -= 1;
    if (keys['d'] || keys['arrowright']) mx += 1;
    if (mx || my) {
      const l = Math.hypot(mx, my);
      px = Math.max(55, Math.min(W - 55, px + (mx / l) * 240 * dt));
      py = Math.max(120, Math.min(H - 65, py + (my / l) * 240 * dt));
      tx = px; ty = py;
    } else if (Math.hypot(tx - px, ty - py) > 4) {
      const d = Math.hypot(tx - px, ty - py);
      px += ((tx - px) / d) * 220 * dt; py += ((ty - py) / d) * 220 * dt;
    }
  }

  function draw(){
    const st = loadState();
    if (appleGame) {
      ctx.fillStyle = '#E8D6B3'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#5D8A58'; ctx.fillRect(0, 0, W, 62);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`南沟助农采摘 · 剩余 ${Math.ceil(appleGame.time)}s · 已收 ${appleGame.got} 颗（避开枯枝）`, 450, 38);
      appleGame.drops.forEach(d => {
        ctx.font = '32px sans-serif';
        ctx.fillText(d.bad ? '🪵' : '🍎', d.x, d.y);
      });
      ctx.fillStyle = '#6B4423'; ctx.fillRect(appleGame.bx - 52, 475, 104, 34);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 13px sans-serif';
      ctx.fillText('果篮', appleGame.bx, 497);
      return;
    }

    if (mode === 'nangou') {
      // 黄土梯田与窑洞院落
      ctx.fillStyle = '#D9B982'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#C8A367'; ctx.fillRect(0, 90, W, 120);
      ctx.fillStyle = '#6D8E54'; ctx.fillRect(40, 315, W - 80, 180);
      ctx.fillStyle = '#E9D5A7'; ctx.fillRect(0, 248, W, 54);
      // 窑洞拱门
      [185, 455, 725].forEach(cx => {
        ctx.fillStyle = '#B78E54'; ctx.fillRect(cx - 72, 118, 144, 112);
        ctx.fillStyle = '#3B281B'; ctx.beginPath(); ctx.arc(cx, 195, 34, Math.PI, 0); ctx.fill();
        ctx.fillRect(cx - 34, 195, 68, 35);
      });
      // 果树
      [150, 300, 610, 760].forEach(tx => {
        ctx.fillStyle = '#6B4423'; ctx.fillRect(tx - 6, 390, 12, 34);
        ctx.fillStyle = '#4B7B42'; ctx.beginPath(); ctx.arc(tx, 372, 32, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#B92E28'; ctx.fillRect(tx - 14, 362, 7, 7); ctx.fillRect(tx + 8, 376, 7, 7);
      });
    } else {
      // 建军百年微缩山河沙盘
      ctx.fillStyle = '#C8D1BE'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#9BA88F';
      ctx.beginPath(); ctx.moveTo(0, 210); ctx.lineTo(180, 115); ctx.lineTo(390, 195); ctx.lineTo(610, 100); ctx.lineTo(820, 180); ctx.lineTo(900, 135); ctx.lineTo(900, 260); ctx.lineTo(0, 260); ctx.closePath(); ctx.fill();
      // 蜿蜒路线
      ctx.strokeStyle = '#9E2B25'; ctx.lineWidth = 10; ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ARMY_NODES.forEach((n, i) => i === 0 ? ctx.moveTo(n.x, n.y) : ctx.lineTo(n.x, n.y));
      ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1;
    }

    const nodes = getNodes();
    nodes.forEach(n => {
      const done = mode === 'nangou'
        ? (st.nangou && ((st.nangou.collected || []).includes(n.id) || (n.isGame && st.nangou.apples >= 10)))
        : (st.army100 && (st.army100.cleared || []).includes(n.id));
      ctx.fillStyle = done ? '#5D8A58' : '#1E1B18';
      ctx.fillRect(n.x - 62, n.y - 26, 124, 52);
      ctx.fillStyle = done ? '#E7F1EA' : '#F7F4EC';
      ctx.fillRect(n.x - 58, n.y - 22, 116, 44);
      ctx.fillStyle = done ? '#2F6047' : '#9E2B25';
      ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText((done ? '★ ' : '') + n.label, n.x, n.y + 5);
    });

    // 主角
    ctx.fillStyle = '#3F628F'; ctx.fillRect(px - 11, py - 8, 22, 22);
    ctx.fillStyle = '#9E2B25'; ctx.fillRect(px - 11, py - 8, 22, 5);
    ctx.fillStyle = '#F5D0A9'; ctx.fillRect(px - 9, py - 24, 18, 16);
    ctx.fillStyle = '#1E1B18'; ctx.fillRect(px - 9, py - 28, 18, 5);

    ctx.fillStyle = 'rgba(30,27,24,0.88)'; ctx.fillRect(14, H - 36, W - 28, 26);
    ctx.fillStyle = '#F7F4EC'; ctx.font = '12px sans-serif'; ctx.textAlign = 'left';
    const ng = (st.nangou && st.nangou.medal) ? ' · 已获南沟实践勋章' : '';
    const am = (st.army100 && st.army100.medal) ? ' · 已获建军百年勋章' : '';
    ctx.fillText((tipMsg || '点击任意地标节点或走动探索') + ng + am, 24, H - 19);
  }

  function loop(){
    if (!mode) return;
    update(0.016);
    draw();
    raf = requestAnimationFrame(loop);
  }

  function open(id){
    ensureDOM(); mode = id; appleGame = null; tipMsg = '';
    px = id === 'nangou' ? 455 : 115; py = 455; tx = px; ty = py;
    mask.querySelector('#omTitle').textContent = id === 'nangou' ? '延安南沟实践基地（独立大地图）' : '建军百年强军研学路（独立大地图）';
    mask.querySelector('#omSub').textContent = id === 'nangou' ? '收集 3 份《种树的人》调研素材 + 采摘 10 颗红苹果，点亮南沟实践勋章' : '按顺序通关 5 座历史营地，解锁建军百年纪念勋章';
    const bar = mask.querySelector('#omBar');
    bar.innerHTML = getNodes().map((n, i) => `<button type="button" class="om-btn" data-ni="${i}">${n.label}</button>`).join('');
    bar.querySelectorAll('[data-ni]').forEach(b => b.onclick = () => interactNode(getNodes()[+b.dataset.ni]));
    hidePop();
    mask.classList.add('on');
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function close(){ cancelAnimationFrame(raf); mode = null; appleGame = null; if (mask) mask.classList.remove('on'); }

  window.SparkOuterMaps = { open, close, loadState };
})();
