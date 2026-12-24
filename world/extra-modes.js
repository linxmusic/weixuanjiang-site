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

  /* =============================================================
     1. 全校派单大作战（60 秒轻调度模拟）
     ============================================================= */
  function openDispatchGame(){
    ensureModal();
    cancelAnimationFrame(raf);
    titleEl.textContent = '全校派单大作战 · 60 秒跨校区调度';
    bodyEl.innerHTML = `
      <p style="margin:0 0 10px;font-size:13px">先点底部宣讲员卡片，再点三校区上方冒出的预约需求气泡完成派单；主题对口得双倍分，跨校区需要赶路时间。</p>
      <div class="ex-canvas-wrap"><canvas id="exDispCanvas" width="900" height="520"></canvas></div>
    `;
    mask.classList.add('on');

    const cv = bodyEl.querySelector('#exDispCanvas');
    const ctx = cv.getContext('2d');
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
    const orders = [], flights = [], pops = [];

    function spawnOrder(){
      if (orders.length >= 4) return;
      const camp = (Math.random() * 3)|0;
      const tp = TOPICS[(Math.random() * TOPICS.length)|0];
      orders.push({
        campus: camp, topic: tp,
        x: CAMPUSES[camp].x + (Math.random() * 60 - 30),
        y: 88 + (orders.filter(o => o.campus === camp).length * 46),
        ttl: 11, max: 11
      });
    }
    spawnOrder();

    function endGame(){
      ended = true;
      const ok = done >= 8 && missed < 3;
      if (ok) saveExtra({ dispatchBest: Math.max(loadExtra().dispatchBest || 0, score) });
      ctx.fillStyle = 'rgba(30,27,24,0.8)';
      ctx.fillRect(0, 0, 900, 520);
      ctx.fillStyle = PAL.paper;
      ctx.fillRect(230, 150, 440, 220);
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 4;
      ctx.strokeRect(230, 150, 440, 220);
      ctx.fillStyle = ok ? PAL.green : PAL.red;
      ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(ok ? '调度圆满完成！' : '调度还差一点', 450, 210);
      ctx.fillStyle = PAL.ink; ctx.font = '16px sans-serif';
      ctx.fillText(`成功派单 ${done} 场 · 超时 ${missed} 场 · 综合得分 ${score}`, 450, 258);
      ctx.font = '14px sans-serif';
      ctx.fillText('点击画布任意位置再来一局', 450, 315);
    }

    let last = performance.now();
    function loop(ts){
      if (!mask.classList.contains('on')) return;
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      if (!ended) {
        timeLeft -= dt;
        spawnT -= dt;
        if (spawnT <= 0) { spawnOrder(); spawnT = 2.4; }
        SPEAKERS.forEach(s => { if (s.busy > 0) s.busy = Math.max(0, s.busy - dt); });
        for (let i = orders.length - 1; i >= 0; i--) {
          orders[i].ttl -= dt;
          if (orders[i].ttl <= 0) { orders.splice(i, 1); missed++; pops.push({ x: 450, y: 120, txt: '有订单超时违约!', c: PAL.red, t: 1 }); }
        }
        for (let i = flights.length - 1; i >= 0; i--) {
          const f = flights[i];
          f.t += dt / f.dur;
          if (f.t >= 1) flights.splice(i, 1);
        }
        for (let i = pops.length - 1; i >= 0; i--) {
          pops[i].t -= dt; pops[i].y -= 28 * dt;
          if (pops[i].t <= 0) pops.splice(i, 1);
        }
        if (timeLeft <= 0 || missed >= 3) { endGame(); return; }
      }

      // 绘制
      ctx.fillStyle = '#EFE9DA'; ctx.fillRect(0, 0, 900, 520);
      ctx.fillStyle = PAL.ink; ctx.fillRect(0, 0, 900, 38);
      ctx.fillStyle = PAL.paper; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(`剩余 ${Math.ceil(timeLeft)}s   已派 ${done} 场   违约 ${missed}/3`, 20, 24);
      ctx.textAlign = 'right';
      ctx.fillText(`调度得分：${score}`, 880, 24);

      // 校区连线与站点
      ctx.strokeStyle = '#C7BDAA'; ctx.lineWidth = 6;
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
          const travel = spk.campus === o.campus ? 1.5 : 3.0;
          const match = spk.spec === o.topic;
          const pts = match ? 20 : 10;
          score += pts; done++;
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
    openDispatchGame,
    openCardGame,
    openTicketMaker
  };
})();
