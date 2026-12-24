/* 星火镇 · 扩展玩法与传播工具：全校派单大作战 + 磨稿工坊卡牌 + 宣讲纪念票根 PNG 生成器 */
(function(){
  const EXTRA_KEY = 'xyyj_extra';
  const PAL = {
    paper: '#F7F4EC', ink: '#1E1B18', red: '#9E2B25',
    gold: '#E6A835', green: '#5D8A58', blue: '#3F628F'
  };

  function loadExtra(){
    try { return JSON.parse(localStorage.getItem(EXTRA_KEY)) || {}; } catch(e){ return {}; }
  }
  function saveExtra(patch){
    const cur = Object.assign(loadExtra(), patch);
    try { localStorage.setItem(EXTRA_KEY, JSON.stringify(cur)); } catch(e){}
    return cur;
  }

  let mask = null, titleEl = null, bodyEl = null, raf = 0;

  function ensureModal(){
    if (mask) return;
    const st = document.createElement('style');
    st.textContent = `
      .ex-mask{position:fixed;inset:0;z-index:9995;background:rgba(30,27,24,.74);display:none;align-items:center;justify-content:center;padding:14px;font-family:"Microsoft YaHei",system-ui,sans-serif}
      .ex-mask.on{display:flex}
      .ex-box{width:min(940px,100%);max-height:94vh;overflow:auto;background:#F7F4EC;border:4px solid #1E1B18;box-shadow:8px 8px 0 #1E1B18;padding:16px;color:#1E1B18}
      .ex-top{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:3px solid #1E1B18;padding-bottom:10px;margin-bottom:12px}
      .ex-top h2{margin:0;font-size:20px;color:#9E2B25}
      .ex-btn{background:#fff;border:2px solid #1E1B18;box-shadow:2px 2px 0 #1E1B18;padding:6px 14px;font-size:13px;font-weight:700;cursor:pointer;color:#1E1B18}
      .ex-btn.pri{background:#9E2B25;color:#fff}
      .ex-btn:active{transform:translate(1px,1px);box-shadow:1px 1px 0 #1E1B18}
      .ex-canvas-wrap{border:3px solid #1E1B18;background:#EFE9DA;position:relative}
      .ex-canvas-wrap canvas{width:100%;display:block;image-rendering:pixelated}
      .ex-cards-row{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin-top:12px}
      @media(max-width:740px){.ex-cards-row{grid-template-columns:repeat(2,minmax(0,1fr))}}
      .ex-card{background:#fff;border:3px solid #1E1B18;box-shadow:3px 3px 0 #1E1B18;padding:10px;text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:5px}
      .ex-card.sel{background:#FFF4D4;border-color:#9E2B25;transform:translateY(-3px)}
      .ex-card .tag{font-size:11px;background:#EFE9DA;border:1px solid #1E1B18;padding:1px 5px;align-self:flex-start}
      .ex-ticket-ctl{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:12px}
      .ex-ticket-ctl input,.ex-ticket-ctl select{padding:7px 10px;border:2px solid #1E1B18;background:#fff;font-size:14px}
    `;
    document.head.appendChild(st);
    mask = document.createElement('div');
    mask.className = 'ex-mask';
    mask.innerHTML = `
      <div class="ex-box">
        <div class="ex-top">
          <h2 id="exTitle"></h2>
          <button type="button" class="ex-btn pri" id="exClose">关闭</button>
        </div>
        <div id="exBody"></div>
      </div>`;
    document.body.appendChild(mask);
    titleEl = mask.querySelector('#exTitle');
    bodyEl = mask.querySelector('#exBody');
    mask.querySelector('#exClose').onclick = closeModal;
    addEventListener('keydown', e => {
      if (e.key === 'Escape' && mask.classList.contains('on')) closeModal();
    });
  }

  function closeModal(){
    cancelAnimationFrame(raf);
    if (mask) mask.classList.remove('on');
  }

  function playSfx(kind){
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ac = new AC(), o = ac.createOscillator(), g = ac.createGain();
      o.connect(g); g.connect(ac.destination);
      const t = ac.currentTime;
      if (kind === 'stamp') { o.type = 'square'; o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.08); g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1); o.start(t); o.stop(t + 0.11); }
      else if (kind === 'ok') { o.type = 'triangle'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(880, t + 0.1); g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.14); o.start(t); o.stop(t + 0.15); }
      else if (kind === 'bad') { o.type = 'sawtooth'; o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.16); g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.start(t); o.stop(t + 0.19); }
      else if (kind === 'skill') { o.type = 'triangle'; o.frequency.setValueAtTime(440, t); o.frequency.exponentialRampToValueAtTime(1120, t + 0.18); g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22); o.start(t); o.stop(t + 0.23); }
      setTimeout(() => ac.close().catch(() => {}), 400);
    } catch(e){}
  }

  function addCareerXp(xp){
    try {
      const c = JSON.parse(localStorage.getItem('xyyj_career_v1') || '{}');
      c.xp = Number(c.xp || 0) + xp;
      localStorage.setItem('xyyj_career_v1', JSON.stringify(c));
      window.dispatchEvent(new CustomEvent('spark-career-updated', { detail: c }));
    } catch(e){}
  }

  /* =============================================================
     0. 请出示预约单！（致敬 Papers, Please · 60s 高压审单）
     ============================================================= */
  function openPapersPlease(){
    ensureModal();
    cancelAnimationFrame(raf);
    titleEl.textContent = '请出示预约单！· 宣讲调度高压审单';
    bodyEl.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;align-items:start">
        <div style="background:#EAE1CC;border:3px solid #1E1B18;box-shadow:5px 5px 0 #1E1B18;padding:14px;position:relative" id="ppCardWrap">
          <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;border-bottom:2px dashed #7E6A4E;padding-bottom:6px;margin-bottom:10px">
            <span id="ppHudLeft">时间 60s · 连击 0</span>
            <span id="ppHudRight" style="color:#9E2B25">满意度 ❤️❤️❤️</span>
          </div>
          <div id="ppOrder" style="background:#FFFDF6;border:2px solid #1E1B18;padding:14px;font-size:13px;line-height:1.9;min-height:190px;position:relative"></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px">
            <button type="button" id="ppApprove" style="padding:11px;background:#2E7D5B;color:#fff;border:3px solid #1E1B18;box-shadow:3px 3px 0 #1E1B18;font-weight:900;font-size:14px;cursor:pointer">批准派单 ✓</button>
            <button type="button" id="ppReject" style="padding:11px;background:#9E2B25;color:#FFE08A;border:3px solid #1E1B18;box-shadow:3px 3px 0 #1E1B18;font-weight:900;font-size:14px;cursor:pointer">退回补正 ✕</button>
          </div>
          <div id="ppMsg" style="margin-top:8px;font-size:12px;font-weight:700;color:#9E2B25;min-height:18px"></div>
        </div>
        <div style="background:#F7F4EC;border:3px solid #1E1B18;box-shadow:5px 5px 0 #1E1B18;padding:14px">
          <div style="font-weight:900;color:#9E2B25;font-size:15px;border-bottom:2px solid #1E1B18;padding-bottom:6px;margin-bottom:10px">今日调度规则手册</div>
          <ul id="ppRules" style="margin:0;padding-left:18px;font-size:13px;line-height:1.85">
            <li>必须提前 <b>≥ 3 天</b> 提交预约单</li>
            <li><b>创新港</b> 专场必须勾选「配接驳校车」</li>
            <li>单场人数须在 <b>15–300 人</b> 之间</li>
          </ul>
          <div id="ppAlert" style="margin-top:10px;padding:8px 10px;background:#FFF4D4;border:2px solid #9E2B25;font-size:12px;font-weight:700">提示：每过 20 秒会插播一条新规定，眼疾手快啪啪盖章！</div>
        </div>
      </div>
    `;
    mask.classList.add('on');

    const DEPTS = ['能动学院研一支部', '电信学部本科生支部', '医学部仁心班', '钱学森书院团支部', '崇实书院先锋队', '南洋书院大二团支部'];
    const TOPICS = ['西迁精神', '建军百年（1927–2027）', '科创报国', '南沟生态治沙'];
    const CAMPUSES = ['兴庆校区', '雁塔校区', '创新港'];

    let timeLeft = 60, hp = 3, score = 0, combo = 0, phase = 0, ended = false, cur = null;
    const orderEl = bodyEl.querySelector('#ppOrder');
    const msgEl = bodyEl.querySelector('#ppMsg');
    const rulesEl = bodyEl.querySelector('#ppRules');
    const alertEl = bodyEl.querySelector('#ppAlert');

    function makeOrder(){
      const dept = DEPTS[(Math.random()*DEPTS.length)|0];
      const topic = TOPICS[(Math.random()*TOPICS.length)|0];
      const campus = CAMPUSES[(Math.random()*CAMPUSES.length)|0];
      let daysAhead = 3 + ((Math.random()*6)|0);
      let headcount = 35 + ((Math.random()*120)|0);
      let shuttle = campus === '创新港' ? '已勾选' : '不需要';
      let rank = Math.random() < 0.65 ? '骨干宣讲人' : '见习宣讲员';
      let venue = campus === '创新港' ? '涵英楼 5-102' : (campus === '雁塔校区' ? '护理楼报告厅' : '中二 1200');
      let reason = '';

      const makeBad = Math.random() < 0.56;
      if (makeBad) {
        const pool = ['days', 'count'];
        if (campus === '创新港') pool.push('shuttle');
        if (phase >= 1) pool.push('army_rank');
        if (phase >= 2) pool.push('blackout');
        const pick = pool[(Math.random()*pool.length)|0];
        if (pick === 'days') { daysAhead = 1; reason = '提前天数不足 3 天！'; }
        else if (pick === 'count') { headcount = Math.random() < 0.5 ? 8 : 380; reason = `人数 ${headcount} 超出 15–300 人！`; }
        else if (pick === 'shuttle') { shuttle = '未勾选'; reason = '创新港专场漏勾接驳校车！'; }
        else if (pick === 'army_rank') { curTopicForce(); reason = '建军百年专题须由骨干及以上主讲！'; }
        else if (pick === 'blackout') { venue = '涵英楼 5-102（19:00）'; reason = '涵英楼今晚 19:00 临时停电！'; }
      }
      function curTopicForce(){ rank = '见习宣讲员'; }
      const finalTopic = reason.includes('建军百年') ? '建军百年（1927–2027）' : topic;
      // Ensure non-bad orders never violate active rules
      if (!makeBad && phase >= 1 && finalTopic.includes('建军百年')) rank = '骨干宣讲人';
      if (!makeBad && phase >= 2 && venue.includes('涵英楼')) venue = '敏行楼 1-204';
      cur = { dept, topic: finalTopic, campus, daysAhead, headcount, shuttle, rank, venue, valid: !makeBad, reason };
      orderEl.innerHTML = `
        <div style="font-weight:900;font-size:15px;color:#1E1B18;margin-bottom:6px">📋 ${dept} · 宣讲预约单</div>
        <div>申报专题：<b>${cur.topic}</b></div>
        <div>指定主讲级别：<b>${cur.rank}</b></div>
        <div>校区与场地：<b>${cur.campus} · ${cur.venue}</b></div>
        <div>提前天数：<b>提前 ${cur.daysAhead} 天</b>　预计人数：<b>${cur.headcount} 人</b></div>
        <div>接驳校车：<b>${cur.shuttle}</b></div>
      `;
    }

    function updateHud(){
      bodyEl.querySelector('#ppHudLeft').textContent = `时间 ${timeLeft}s · 得分 ${score} · 连击 ${combo}`;
      bodyEl.querySelector('#ppHudRight').textContent = `满意度 ${'❤️'.repeat(Math.max(0,hp))}${'🤍'.repeat(Math.max(0,3-hp))}`;
    }

    function endRound(){
      if (ended) return; ended = true; clearInterval(timer);
      const best = Math.max(loadExtra().papersBest || 0, score);
      saveExtra({ papersBest: best });
      if (score >= 40) addCareerXp(35);
      orderEl.innerHTML = `<div style="text-align:center;padding:22px 0"><div style="font-size:20px;font-weight:900;color:#9E2B25">本班次审单结束！</div><div style="margin:8px 0">得分 <b>${score}</b>（最高 ${best}）</div><button type="button" class="ex-btn pri" id="ppRetry">再来一轮</button></div>`;
      bodyEl.querySelector('#ppRetry').onclick = openPapersPlease;
    }

    function decide(approve){
      if (ended || !cur) return;
      playSfx('stamp');
      const ok = (approve === cur.valid);
      if (ok) {
        combo++;
        const pts = 10 + Math.min(20, combo * 2);
        score += pts;
        playSfx('ok');
        msgEl.style.color = '#2E7D5B';
        msgEl.textContent = `✓ 判断精准！+${pts} 分（${cur.valid ? '合规已派单' : '拦截漏洞：' + cur.reason}）`;
      } else {
        combo = 0; hp--;
        playSfx('bad');
        msgEl.style.color = '#9E2B25';
        msgEl.textContent = `✕ 盖错印章！满意度 -1（${cur.valid ? '这张其实合规！' : '漏看：' + cur.reason}）`;
        if (hp <= 0) { updateHud(); endRound(); return; }
      }
      updateHud();
      makeOrder();
    }

    bodyEl.querySelector('#ppApprove').onclick = () => decide(true);
    bodyEl.querySelector('#ppReject').onclick = () => decide(false);
    makeOrder(); updateHud();

    const timer = setInterval(() => {
      if (!mask.classList.contains('on')) { clearInterval(timer); return; }
      timeLeft--;
      if (timeLeft === 40 && phase < 1) {
        phase = 1; playSfx('skill');
        rulesEl.innerHTML += '<li style="color:#9E2B25;font-weight:700">【新规】「建军百年」专题须由骨干及以上主讲！</li>';
        alertEl.textContent = '📢 突发通告：即日起「建军百年」专题必须指派骨干及以上宣讲人！';
      }
      if (timeLeft === 20 && phase < 2) {
        phase = 2; playSfx('skill');
        rulesEl.innerHTML += '<li style="color:#9E2B25;font-weight:700">【新规】今晚 19:00 涵英楼临时停电，一律退回！</li>';
        alertEl.textContent = '⚡ 突发通告：涵英楼今晚 19:00 停电检修，凡排在该时段的一律退回！';
      }
      updateHud();
      if (timeLeft <= 0) endRound();
    }, 1000);
  }

  /* =============================================================
     1. 三校区极速专线（升级版：高峰爆单 + 2 个主动冷却技能）
     ============================================================= */
  function openDispatchGame(){
    ensureModal();
    cancelAnimationFrame(raf);
    titleEl.textContent = '三校区极速专线 · 高峰爆单调度挑战';
    bodyEl.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
        <span style="font-size:12px">先点底部宣讲员，再点气泡派单；30 秒后迎来高峰爆单！</span>
        <div style="display:flex;gap:8px">
          <button type="button" class="ex-btn" id="dpShuttle" style="background:#FFF4D4">🚌 加开直通车 (冷却0s)</button>
          <button type="button" class="ex-btn" id="dpSupport" style="background:#E8F5EC">🚩 分团支援消单 (冷却0s)</button>
        </div>
      </div>
      <div class="ex-canvas-wrap"><canvas id="exDispCanvas" width="900" height="520"></canvas></div>
    `;
    mask.classList.add('on');

    const cv = bodyEl.querySelector('#exDispCanvas');
    const ctx = cv.getContext('2d');
    const shuttleBtn = bodyEl.querySelector('#dpShuttle');
    const supportBtn = bodyEl.querySelector('#dpSupport');
    const CAMPUSES = [
      { id: 0, name: '兴庆校区', x: 180, y: 195, color: PAL.red },
      { id: 1, name: '雁塔校区', x: 450, y: 195, color: PAL.blue },
      { id: 2, name: '创新港',   x: 720, y: 195, color: PAL.green }
    ];
    const TOPICS = ['西迁精神', '建军百年', '党的创新理论', '科创报国'];
    const SPEAKERS = [
      { id: 0, name: '林同学', spec: '西迁精神', campus: 0, busy: 0 },
      { id: 1, name: '苏同学', spec: '建军百年', campus: 1, busy: 0 },
      { id: 2, name: '陈同学', spec: '党的创新理论', campus: 2, busy: 0 },
      { id: 3, name: '周同学', spec: '科创报国', campus: 0, busy: 0 }
    ];

    let timeLeft = 60, score = 0, done = 0, missed = 0, selSpk = 0, spawnT = 0.6, ended = false;
    let shuttleBuff = 0, shuttleCd = 0, supportCd = 0;
    const orders = [], flights = [], pops = [];

    shuttleBtn.onclick = () => {
      if (ended || shuttleCd > 0) return;
      shuttleBuff = 8; shuttleCd = 18; playSfx('skill');
      pops.push({ x: 450, y: 150, txt: '🚌 直通车开启！8秒赶路减半', c: PAL.blue, t: 1.4 });
    };
    supportBtn.onclick = () => {
      if (ended || supportCd > 0 || orders.length === 0) return;
      orders.sort((a, b) => a.ttl - b.ttl);
      const rm = orders.shift();
      done++; score += 15; supportCd = 20; playSfx('skill');
      pops.push({ x: rm.x, y: rm.y, txt: '🚩 分团支援已接单 +15!', c: PAL.green, t: 1.2 });
    };

    function spawnOrder(){
      if (orders.length >= 6) return;
      const camp = (Math.random() * 3)|0;
      const tp = TOPICS[(Math.random() * TOPICS.length)|0];
      const maxT = timeLeft < 30 ? 9.5 : 11.5;
      orders.push({
        campus: camp, topic: tp,
        x: CAMPUSES[camp].x + (Math.random() * 54 - 27),
        y: 86 + (orders.filter(o => o.campus === camp).length * 44),
        ttl: maxT, max: maxT
      });
    }
    spawnOrder();

    function endGame(){
      ended = true;
      const ok = done >= 8 && missed < 3;
      if (ok) { saveExtra({ dispatchBest: Math.max(loadExtra().dispatchBest || 0, score) }); addCareerXp(30); }
      ctx.fillStyle = 'rgba(30,27,24,0.82)'; ctx.fillRect(0, 0, 900, 520);
      ctx.fillStyle = PAL.paper; ctx.fillRect(230, 150, 440, 220);
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 4; ctx.strokeRect(230, 150, 440, 220);
      ctx.fillStyle = ok ? PAL.green : PAL.red; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(ok ? '高峰专线调度圆满！' : '校区爆单了', 450, 210);
      ctx.fillStyle = PAL.ink; ctx.font = '16px sans-serif';
      ctx.fillText(`成功派单 ${done} 场 · 超时 ${missed}/3 · 综合得分 ${score}`, 450, 258);
      ctx.font = '14px sans-serif'; ctx.fillText('点击画布任意位置再来一局', 450, 315);
    }

    let last = performance.now();
    function loop(ts){
      if (!mask.classList.contains('on')) return;
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      if (!ended) {
        timeLeft -= dt;
        if (shuttleBuff > 0) shuttleBuff = Math.max(0, shuttleBuff - dt);
        if (shuttleCd > 0) shuttleCd = Math.max(0, shuttleCd - dt);
        if (supportCd > 0) supportCd = Math.max(0, supportCd - dt);
        shuttleBtn.textContent = shuttleBuff > 0 ? `🚌 直通车加速中 ${Math.ceil(shuttleBuff)}s` : shuttleCd > 0 ? `🚌 加开直通车 (${Math.ceil(shuttleCd)}s)` : '🚌 加开直通车 (就绪)';
        supportBtn.textContent = supportCd > 0 ? `🚩 分团支援 (${Math.ceil(supportCd)}s)` : '🚩 分团支援消单 (就绪)';

        spawnT -= dt;
        if (spawnT <= 0) { spawnOrder(); spawnT = timeLeft < 30 ? 1.55 : 2.35; }
        SPEAKERS.forEach(s => { if (s.busy > 0) s.busy = Math.max(0, s.busy - dt); });
        for (let i = orders.length - 1; i >= 0; i--) {
          orders[i].ttl -= dt;
          if (orders[i].ttl <= 0) { orders.splice(i, 1); missed++; playSfx('bad'); pops.push({ x: 450, y: 120, txt: '有订单超时爆单!', c: PAL.red, t: 1 }); }
        }
        for (let i = flights.length - 1; i >= 0; i--) {
          const f = flights[i]; f.t += dt / f.dur;
          if (f.t >= 1) flights.splice(i, 1);
        }
        for (let i = pops.length - 1; i >= 0; i--) {
          pops[i].t -= dt; pops[i].y -= 28 * dt;
          if (pops[i].t <= 0) pops.splice(i, 1);
        }
        if (timeLeft <= 0 || missed >= 3) { endGame(); return; }
      }

      ctx.fillStyle = timeLeft < 30 ? '#F2E0CE' : '#EFE9DA'; ctx.fillRect(0, 0, 900, 520);
      ctx.fillStyle = PAL.ink; ctx.fillRect(0, 0, 900, 38);
      ctx.fillStyle = PAL.paper; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(`剩余 ${Math.ceil(timeLeft)}s ${timeLeft < 30 ? '· 🔥高峰爆单期' : ''}   已派 ${done} 场   违约 ${missed}/3`, 20, 24);
      ctx.textAlign = 'right';
      ctx.fillText(`调度得分：${score}`, 880, 24);

      ctx.strokeStyle = shuttleBuff > 0 ? '#3F628F' : '#C7BDAA'; ctx.lineWidth = shuttleBuff > 0 ? 10 : 6;
      ctx.beginPath(); ctx.moveTo(180, 225); ctx.lineTo(720, 225); ctx.stroke();
      ctx.lineWidth = 1;
      CAMPUSES.forEach(c => {
        ctx.fillStyle = PAL.ink; ctx.fillRect(c.x - 68, c.y, 136, 56);
        ctx.fillStyle = c.color; ctx.fillRect(c.x - 65, c.y + 3, 130, 50);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(c.name, c.x, c.y + 34);
      });

      // 需求气泡
      orders.forEach(o => {
        ctx.fillStyle = PAL.ink; ctx.fillRect(o.x - 74, o.y - 18, 148, 38);
        ctx.fillStyle = '#fff'; ctx.fillRect(o.x - 71, o.y - 15, 142, 32);
        ctx.fillStyle = o.ttl < 3.5 ? PAL.red : PAL.green;
        ctx.fillRect(o.x - 71, o.y + 12, Math.round(142 * o.ttl / o.max), 5);
        ctx.fillStyle = PAL.ink; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(o.topic, o.x, o.y + 4);
      });

      // 赶路连线小人
      flights.forEach(f => {
        const x = f.sx + (f.tx - f.sx) * f.t;
        const y = f.sy + (f.ty - f.sy) * f.t - Math.sin(f.t * Math.PI) * 35;
        ctx.fillStyle = PAL.gold; ctx.fillRect(x - 10, y - 10, 20, 20);
        ctx.strokeStyle = PAL.ink; ctx.strokeRect(x - 10, y - 10, 20, 20);
      });

      // 底部宣讲员卡片
      SPEAKERS.forEach((s, i) => {
        const bx = 55 + i * 205, by = 370, bw = 180, bh = 115;
        ctx.fillStyle = selSpk === i ? PAL.red : PAL.ink;
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = s.busy > 0 ? '#DDD6C7' : (selSpk === i ? '#FFF4D4' : '#fff');
        ctx.fillRect(bx + 3, by + 3, bw - 6, bh - 6);
        ctx.fillStyle = PAL.ink; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(s.name, bx + bw/2, by + 30);
        ctx.fillStyle = PAL.red; ctx.font = 'bold 13px sans-serif';
        ctx.fillText(`专长：${s.spec}`, bx + bw/2, by + 56);
        ctx.fillStyle = '#555'; ctx.font = '12px sans-serif';
        ctx.fillText(`所在：${CAMPUSES[s.campus].name}`, bx + bw/2, by + 80);
        ctx.fillStyle = s.busy > 0 ? PAL.red : PAL.green;
        ctx.fillText(s.busy > 0 ? `讲课赶路中 ${s.busy.toFixed(1)}s` : '空闲 · 点击选中', bx + bw/2, by + 102);
      });

      pops.forEach(p => {
        ctx.fillStyle = p.c; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(p.txt, p.x, p.y);
      });

      raf = requestAnimationFrame(loop);
    }

    cv.onclick = ev => {
      if (ended) { openDispatchGame(); return; }
      const r = cv.getBoundingClientRect();
      const x = (ev.clientX - r.left) * 900 / r.width;
      const y = (ev.clientY - r.top) * 520 / r.height;
      for (let i = 0; i < SPEAKERS.length; i++) {
        const bx = 55 + i * 205;
        if (x >= bx && x <= bx + 180 && y >= 370 && y <= 485) { selSpk = i; return; }
      }
      for (let i = orders.length - 1; i >= 0; i--) {
        const o = orders[i];
        if (Math.abs(x - o.x) < 76 && Math.abs(y - o.y) < 22) {
          const spk = SPEAKERS[selSpk];
          if (spk.busy > 0) { pops.push({ x: o.x, y: o.y, txt: '该宣讲员忙碌中!', c: PAL.red, t: 0.9 }); return; }
          const travel = (spk.campus === o.campus ? 1.5 : 3.0) * (shuttleBuff > 0 ? 0.5 : 1);
          const match = spk.spec === o.topic;
          const pts = match ? 20 : 10;
          score += pts; done++;
          playSfx('ok');
          flights.push({ sx: CAMPUSES[spk.campus].x, sy: 225, tx: CAMPUSES[o.campus].x, ty: 225, t: 0, dur: 0.7 });
          spk.campus = o.campus;
          spk.busy = travel;
          orders.splice(i, 1);
          pops.push({ x: o.x, y: o.y, txt: match ? `专业对口 +${pts}!` : `已派单 +${pts}`, c: PAL.green, t: 1.0 });
          return;
        }
      }
    };
    raf = requestAnimationFrame(loop);
  }

  /* =============================================================
     2. 磨稿工坊（3 回合策略卡牌）
     ============================================================= */
  function openCardGame(){
    ensureModal();
    cancelAnimationFrame(raf);
    titleEl.textContent = '磨稿工坊 · 三回合宣讲策略卡牌';
    const AUDIENCES = [
      { name: '工科实验室支部', like: ['数据图表', '实物道具', '科创故事'], dislike: '空泛口号', bonus: '严谨数据最打动科研骨干' },
      { name: '大一新生团课',   like: ['身边故事', '互动快问', '金句收尾'], dislike: '长篇文件', bonus: '青春共鸣与现场互动效果最好' },
      { name: '交大附小研学团', like: ['实物道具', '互动快问', '历史绘本'], dislike: '复杂术语', bonus: '带教具和问答能牢牢吸引小朋友' }
    ];
    const POOL = [
      { name: '1956 西迁老车票', type: '实物道具', base: 24, desc: '亮出泛黄车票，讲述向科学进军的故事' },
      { name: '实验室科研对比图', type: '数据图表', base: 22, desc: '用一组真实成果数据支撑青年报国担当' },
      { name: '学长支教日记', type: '身边故事', base: 22, desc: '以真实同龄人经历拉近与听众的距离' },
      { name: '举手快问快答', type: '互动快问', base: 20, desc: '抛出趣味小问题把全场注意力拉回来' },
      { name: '建军百年史料卡', type: '历史绘本', base: 22, desc: '重温南昌起义与人民军队光辉历程' },
      { name: '科创报国一线采访', type: '科创故事', base: 24, desc: '讲述团队攻克卡脖子难题的真实经历' },
      { name: '铿锵金句收尾', type: '金句收尾', base: 25, desc: '总结全场主旨，把情绪推向掌声高潮' }
    ];

    const aud = AUDIENCES[(Math.random() * AUDIENCES.length)|0];
    let round = 1, resonance = 0, hand = [], selected = [];

    function deal(){
      hand = POOL.slice().sort(() => Math.random() - 0.5).slice(0, 5);
      selected = [];
      render();
    }

    function playTurn(){
      if (selected.length !== 2) return;
      let pts = 0;
      selected.forEach(idx => {
        const c = hand[idx];
        const hit = aud.like.includes(c.type);
        pts += hit ? Math.round(c.base * 1.6) : c.base;
      });
      if (hand[selected[0]].type !== hand[selected[1]].type) pts += 12; // 组合连携
      resonance += pts;
      if (round >= 3) {
        const ok = resonance >= 135;
        if (ok) saveExtra({ cardBest: Math.max(loadExtra().cardBest || 0, resonance) });
        bodyEl.innerHTML = `<div style="background:#fff;border:3px solid #1E1B18;padding:20px;text-align:center">
          <h3 style="margin:0 0 8px;color:${ok ? PAL.green : PAL.red};font-size:22px">${ok ? '磨稿成功，全场共鸣爆棚！' : '共鸣度还差一点火候'}</h3>
          <p style="font-size:15px">本场听众：<b>${aud.name}</b> · 三回合累计共鸣值：<b>${resonance}</b>（目标 135）</p>
          <button type="button" class="ex-btn pri" id="exCardRetry">再磨一场新听众</button>
        </div>`;
        bodyEl.querySelector('#exCardRetry').onclick = openCardGame;
      } else {
        round++;
        deal();
      }
    }

    function render(){
      bodyEl.innerHTML = `
        <div style="background:#fff;border:3px solid #1E1B18;padding:12px 14px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px">
          <div>
            <div style="font-size:12px;color:#666">第 ${round} / 3 回合 · 本场听众</div>
            <div style="font-size:18px;font-weight:700;color:#9E2B25">${aud.name}</div>
            <div style="font-size:12px;margin-top:4px">偏爱：<b>${aud.like.join(' / ')}</b>（${aud.bonus}）</div>
          </div>
          <div style="text-align:right">
            <div style="font-size:12px;color:#666">当前共鸣值（目标 135）</div>
            <div style="font-size:26px;font-weight:700;color:${resonance >= 135 ? PAL.green : PAL.ink}">${resonance}</div>
          </div>
        </div>
        <p style="margin:12px 0 6px;font-size:13px">从下方 5 张素材卡中挑选 <b>2 张</b>（已选 ${selected.length}/2）：</p>
        <div class="ex-cards-row">
          ${hand.map((c, i) => `
            <button type="button" class="ex-card${selected.includes(i) ? ' sel' : ''}" data-ci="${i}">
              <span class="tag">${c.type}${aud.like.includes(c.type) ? ' ★契合' : ''}</span>
              <b>${c.name}</b>
              <span style="font-size:12px;color:#555;line-height:1.45">${c.desc}</span>
              <span style="margin-top:auto;font-size:12px;font-weight:700;color:#9E2B25">基础分 ${c.base}</span>
            </button>`).join('')}
        </div>
        <div style="margin-top:14px;text-align:right">
          <button type="button" class="ex-btn pri" id="exPlayCard" ${selected.length === 2 ? '' : 'disabled style="opacity:.45"'}>打出这两张素材卡</button>
        </div>`;
      bodyEl.querySelectorAll('[data-ci]').forEach(btn => {
        btn.onclick = () => {
          const i = +btn.dataset.ci;
          if (selected.includes(i)) selected = selected.filter(x => x !== i);
          else if (selected.length < 2) selected.push(i);
          render();
        };
      });
      bodyEl.querySelector('#exPlayCard').onclick = playTurn;
    }
    mask.classList.add('on');
    deal();
  }

  /* =============================================================
     3. 星火镇宣讲纪念票根 PNG 生成器
     ============================================================= */
  function openTicketMaker(){
    ensureModal();
    cancelAnimationFrame(raf);
    titleEl.textContent = '星火镇宣讲纪念票根 · 生成与保存 PNG';
    const TOPICS = [
      '西迁精神永放光芒', '庆祝中国人民解放军建军100周年', '西安交通大学建校130周年暨西迁70周年',
      '习近平新时代中国特色社会主义思想的生动实践', '新质生产力', '“大先生”系列', '传承“两弹一星”精神'
    ];
    bodyEl.innerHTML = `
      <div class="ex-ticket-ctl">
        <input type="text" id="tkName" value="星火宣讲人" maxlength="12" placeholder="输入你的昵称">
        <select id="tkTopic">${TOPICS.map(t => `<option>${t}</option>`).join('')}</select>
        <button type="button" class="ex-btn pri" id="tkSave">保存纪念票根 PNG</button>
      </div>
      <div class="ex-canvas-wrap"><canvas id="tkCanvas" width="1080" height="520"></canvas></div>
    `;
    mask.classList.add('on');

    const cv = bodyEl.querySelector('#tkCanvas');
    const ctx = cv.getContext('2d');

    function drawTicket(){
      const nick = (bodyEl.querySelector('#tkName').value || '星火宣讲人').trim();
      const topic = bodyEl.querySelector('#tkTopic').value;
      const badges = (window.SparkGamesV2 && window.SparkGamesV2.readBadges()) || {};
      const wonCnt = Object.keys(badges).filter(k => badges[k] && badges[k].won).length;
      const extra = loadExtra();
      let outerTxt = '';
      let careerTitle = '见习宣讲员';
      try {
        const cr = JSON.parse(localStorage.getItem('xyyj_career_v1') || '{}');
        const xp = Number(cr.xp || 0);
        if (xp >= 480) careerTitle = '星火领航员';
        else if (xp >= 280) careerTitle = '金牌主讲人';
        else if (xp >= 120) careerTitle = '骨干宣讲人';
        const rCnt = Object.values(cr.armyRelics || {}).filter(Boolean).length;
        const nCnt = Object.values(cr.nangouSteps || {}).filter(Boolean).length;
        const bCnt = Array.isArray(cr.branchStamps) ? cr.branchStamps.length : 0;
        if (rCnt || nCnt || bCnt) {
          outerTxt = ` · 南沟${nCnt}/4 · 信物${rCnt}/5 · 印章${bCnt}/12`;
        }
      } catch(e){}
      const today = new Date().toISOString().slice(0, 10);

      // 纸底与锯齿边框
      ctx.fillStyle = '#EFE9DA'; ctx.fillRect(0, 0, 1080, 520);
      ctx.fillStyle = PAL.paper; ctx.fillRect(28, 28, 1024, 464);
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 6; ctx.strokeRect(28, 28, 1024, 464);

      // 左侧红底主视觉区
      ctx.fillStyle = PAL.red; ctx.fillRect(31, 31, 290, 458);
      ctx.fillStyle = PAL.gold; ctx.fillRect(321, 31, 8, 458);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('星火镇', 176, 120);
      ctx.font = '18px sans-serif';
      ctx.fillText('学生微宣讲团 · 2026', 176, 158);
      // 像素小人头像框
      ctx.fillStyle = PAL.paper; ctx.fillRect(106, 195, 140, 140);
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 4; ctx.strokeRect(106, 195, 140, 140);
      ctx.fillStyle = PAL.ink; ctx.fillRect(152, 226, 48, 14);
      ctx.fillStyle = '#F5D0A9'; ctx.fillRect(152, 240, 48, 38);
      ctx.fillStyle = PAL.red; ctx.fillRect(146, 278, 60, 14);
      ctx.fillStyle = PAL.blue; ctx.fillRect(146, 292, 60, 38);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif';
      ctx.fillText(nick, 176, 382);
      ctx.font = '14px sans-serif';
      ctx.fillText(`${careerTitle} · 徽章 ${wonCnt}/6`, 176, 418);

      // 右侧票面正文
      ctx.textAlign = 'left';
      ctx.fillStyle = PAL.red; ctx.font = 'bold 20px sans-serif';
      ctx.fillText('SPARK TOWN · COMMEMORATIVE TICKET', 370, 92);
      ctx.fillStyle = PAL.ink; ctx.font = 'bold 36px sans-serif';
      ctx.fillText('宣讲体验纪念票根', 370, 145);
      ctx.fillRect(370, 170, 630, 3);

      ctx.font = '20px sans-serif'; ctx.fillStyle = '#555';
      ctx.fillText('持票人', 370, 220);
      ctx.fillText('主讲专题', 370, 275);
      ctx.fillText('小镇战绩', 370, 330);
      ctx.fillText('签发日期', 370, 385);

      ctx.fillStyle = PAL.ink; ctx.font = 'bold 22px sans-serif';
      ctx.fillText(nick, 500, 220);
      ctx.fillText(topic.length > 22 ? topic.slice(0, 22) + '…' : topic, 500, 275);
      ctx.fillText(`舞台徽章 ${wonCnt} 枚 · 派单 ${extra.dispatchBest || 0} · 磨稿 ${extra.cardBest || 0}${outerTxt}`, 500, 330);
      ctx.fillText(`${today} · 西安交通大学学生微宣讲团`, 500, 385);

      // 印泥红圆章
      ctx.save();
      ctx.translate(920, 385);
      ctx.rotate(-0.14);
      ctx.strokeStyle = PAL.red; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = PAL.red; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('星火已燃', 0, -4);
      ctx.font = '13px sans-serif';
      ctx.fillText('XJTU·2017', 0, 20);
      ctx.restore();
    }

    drawTicket();
    bodyEl.querySelector('#tkName').oninput = drawTicket;
    bodyEl.querySelector('#tkTopic').onchange = drawTicket;
    bodyEl.querySelector('#tkSave').onclick = () => {
      const a = document.createElement('a');
      a.download = `星火镇纪念票根-${Date.now()}.png`;
      a.href = cv.toDataURL('image/png');
      a.click();
    };
  }

  window.SparkExtraModes = {
    openPapersPlease,
    openDispatchGame,
    openCardGame,
    openTicketMaker
  };
})();
