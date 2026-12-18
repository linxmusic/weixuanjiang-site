/* 星火镇 · 四栋建筑独立室内场景外挂（拦截 booking/topics/branches/reports，进门入室漫游交互） */
(function(){
  const W = 900, H = 560;
  const ROOMS = {
    booking: {
      title: '预约中心 · 宣培调度大厅',
      sub: '走近登记桌填写预约单，或走到调度沙盘挑战全校派单大作战',
      floor: '#EAE1CE', wall: '#8C3B32', trim: '#5B3A24',
      npcs: [{ x: 260, y: 155, label: '值班调度员' }, { x: 670, y: 165, label: '宣讲团骨干' }],
      spots: [
        { id: 'desk', x: 260, y: 235, w: 140, h: 64, label: '预约登记桌', hint: '填写十项宣讲预约', color: '#9E2B25', act: () => window.TownBridge && window.TownBridge.open('booking') },
        { id: 'sand', x: 630, y: 255, w: 160, h: 78, label: '跨校区调度沙盘', hint: '挑战 60 秒派单大作战', color: '#5D8A58', act: () => window.SparkExtraModes && window.SparkExtraModes.openDispatchGame() },
        { id: 'exit', x: 450, y: 492, w: 130, h: 42, label: '出门回广场', hint: '返回星火镇室外', color: '#6B4423', act: () => closeRoom() }
      ]
    },
    topics: {
      title: '课单馆 · 暖木书阁',
      sub: '翻看十三个可预约宣讲专题，或在磨稿圆桌体验三回合策略卡牌',
      floor: '#ECE4D2', wall: '#6B4C35', trim: '#473020',
      npcs: [{ x: 240, y: 160, label: '课单管理员' }],
      spots: [
        { id: 'shelf', x: 250, y: 230, w: 160, h: 68, label: '十三专题书架', hint: '浏览课单并一键预约', color: '#9E2B25', act: () => window.TownBridge && window.TownBridge.open('topics') },
        { id: 'table', x: 635, y: 260, w: 150, h: 76, label: '磨稿圆桌', hint: '体验磨稿工坊卡牌', color: '#3F628F', act: () => window.SparkExtraModes && window.SparkExtraModes.openCardGame() },
        { id: 'exit',  x: 450, y: 492, w: 130, h: 42, label: '出门回广场', hint: '返回星火镇室外', color: '#6B4423', act: () => closeRoom() }
      ]
    },
    branches: {
      title: '分团街 · 十二分团联展长廊',
      sub: '两侧陈列各书院学院分团展台，点击或走近即可查看台账与详情',
      floor: '#E7E3D7', wall: '#3F628F', trim: '#283E5C',
      npcs: [{ x: 185, y: 165, label: '崇实先锋' }, { x: 450, y: 155, label: '总团讲解员' }, { x: 715, y: 165, label: '医学部仁心' }],
      spots: [
        { id: 'all',  x: 450, y: 215, w: 170, h: 66, label: '十二分团总览台', hint: '查看全部分团与场次', color: '#9E2B25', act: () => window.TownBridge && window.TownBridge.open('branches') },
        { id: 'b0',   x: 205, y: 285, w: 145, h: 60, label: '崇实先锋展台', hint: '直达崇实书院分团页', color: '#2E7D5B', act: () => window.open('../branch.html?b=0', '_blank', 'noopener') },
        { id: 'b2',   x: 695, y: 285, w: 145, h: 60, label: '仁心宣讲展台', hint: '直达医学部仁心分团页', color: '#B44332', act: () => window.open('../branch.html?b=2', '_blank', 'noopener') },
        { id: 'exit', x: 450, y: 492, w: 130, h: 42, label: '出门回广场', hint: '返回星火镇室外', color: '#6B4423', act: () => closeRoom() }
      ]
    },
    reports: {
      title: '月报馆 · 红砖档案室',
      sub: '查阅近一年九期公众号工作月报，或在票根打印台保存你的宣讲纪念卡',
      floor: '#E8DFCF', wall: '#7C382B', trim: '#4E221A',
      npcs: [{ x: 255, y: 160, label: '档案编审员' }],
      spots: [
        { id: 'rack',   x: 255, y: 235, w: 160, h: 68, label: '九期月报报架', hint: '阅读公众号月报原文', color: '#9E2B25', act: () => window.TownBridge && window.TownBridge.open('reports') },
        { id: 'ticket', x: 635, y: 255, w: 160, h: 72, label: '纪念票根打印台', hint: '生成星火镇纪念 PNG', color: '#E6A835', act: () => window.SparkExtraModes && window.SparkExtraModes.openTicketMaker() },
        { id: 'exit',   x: 450, y: 492, w: 130, h: 42, label: '出门回广场', hint: '返回星火镇室外', color: '#6B4423', act: () => closeRoom() }
      ]
    }
  };

  let mask = null, cv = null, ctx = null, raf = 0, room = null;
  let px = 450, py = 420, tx = 450, ty = 420, walkT = 0;
  const keys = {};

  function ensureDOM(){
    if (mask) return;
    const st = document.createElement('style');
    st.textContent = `
      .int-mask{position:fixed;inset:0;z-index:9850;background:rgba(24,20,18,.82);display:none;align-items:center;justify-content:center;padding:12px;font-family:"Microsoft YaHei",system-ui,sans-serif;opacity:0;transition:opacity .22s ease}
      .int-mask.on{display:flex;opacity:1}
      .int-box{width:min(940px,100%);background:#F7F4EC;border:4px solid #1E1B18;box-shadow:8px 8px 0 #1E1B18;padding:14px;color:#1E1B18}
      .int-head{display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:3px solid #1E1B18;padding-bottom:8px;margin-bottom:10px;flex-wrap:wrap}
      .int-head h2{margin:0;font-size:19px;color:#9E2B25}
      .int-head p{margin:2px 0 0;font-size:12px;color:#555}
      .int-bar{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
      .int-btn{background:#fff;border:2px solid #1E1B18;box-shadow:2px 2px 0 #1E1B18;padding:5px 11px;font-size:12px;font-weight:700;cursor:pointer;color:#1E1B18}
      .int-btn.pri{background:#9E2B25;color:#fff}
      .int-wrap{border:3px solid #1E1B18;background:#EFE9DA}
      .int-wrap canvas{width:100%;display:block;image-rendering:pixelated;touch-action:none}
    `;
    document.head.appendChild(st);

    mask = document.createElement('div');
    mask.className = 'int-mask';
    mask.innerHTML = `
      <div class="int-box">
        <div class="int-head">
          <div><h2 id="intTitle"></h2><p id="intSub"></p></div>
          <button type="button" class="int-btn pri" id="intExit">出门回广场 (Esc)</button>
        </div>
        <div class="int-bar" id="intBar"></div>
        <div class="int-wrap"><canvas id="intCanvas" width="900" height="560"></canvas></div>
      </div>`;
    document.body.appendChild(mask);
    cv = mask.querySelector('#intCanvas');
    ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    mask.querySelector('#intExit').onclick = closeRoom;

    cv.addEventListener('pointerdown', e => {
      if (!room) return;
      const r = cv.getBoundingClientRect();
      const x = (e.clientX - r.left) * W / r.width;
      const y = (e.clientY - r.top) * H / r.height;
      for (const s of room.spots) {
        if (Math.abs(x - s.x) <= s.w / 2 + 10 && Math.abs(y - s.y) <= s.h / 2 + 10) {
          s.act();
          return;
        }
      }
      tx = Math.max(70, Math.min(W - 70, x));
      ty = Math.max(175, Math.min(H - 55, y));
    });

    addEventListener('keydown', e => {
      if (!room) return;
      keys[e.key.toLowerCase()] = true;
      if (e.key === 'Escape') {
        // 若真数据弹层或扩展玩法弹层开着，不抢它们的 Esc
        const tbOn = document.querySelector('.tb-mask.on');
        const exOn = document.querySelector('.ex-mask.on');
        if (!tbOn && !exOn) { e.preventDefault(); closeRoom(); }
      }
      if (e.key.toLowerCase() === 'e') {
        const near = nearestSpot();
        if (near) near.act();
      }
    });
    addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
  }

  function nearestSpot(){
    if (!room) return null;
    let best = null, bestD = 95;
    for (const s of room.spots) {
      const d = Math.hypot(px - s.x, py - s.y);
      if (d < bestD) { bestD = d; best = s; }
    }
    return best;
  }

  function drawChar(x, y, shirt, label, bob){
    ctx.fillStyle = 'rgba(30,27,24,0.22)';
    ctx.fillRect(x - 14, y + 14, 28, 8);
    ctx.fillStyle = shirt; ctx.fillRect(x - 12, y - 6 + bob, 24, 22);
    ctx.fillStyle = '#F5D0A9'; ctx.fillRect(x - 10, y - 24 + bob, 20, 18);
    ctx.fillStyle = '#1E1B18'; ctx.fillRect(x - 10, y - 28 + bob, 20, 6);
    if (shirt === '#3F628F') { ctx.fillStyle = '#9E2B25'; ctx.fillRect(x - 12, y - 6 + bob, 24, 5); }
    if (label) {
      ctx.fillStyle = '#1E1B18'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(label, x, y - 34);
    }
  }

  function loop(ts){
    if (!room) return;
    const dt = 0.016;
    let mx = 0, my = 0;
    if (keys['w'] || keys['arrowup']) my -= 1;
    if (keys['s'] || keys['arrowdown']) my += 1;
    if (keys['a'] || keys['arrowleft']) mx -= 1;
    if (keys['d'] || keys['arrowright']) mx += 1;
    if (mx || my) {
      const len = Math.hypot(mx, my);
      px = Math.max(70, Math.min(W - 70, px + (mx / len) * 240 * dt));
      py = Math.max(175, Math.min(H - 55, py + (my / len) * 240 * dt));
      tx = px; ty = py; walkT += dt * 10;
    } else if (Math.hypot(tx - px, ty - py) > 4) {
      const dx = tx - px, dy = ty - py, d = Math.hypot(dx, dy);
      px += (dx / d) * 220 * dt;
      py += (dy / d) * 220 * dt;
      walkT += dt * 10;
    }

    // 地板与墙体
    ctx.fillStyle = room.floor; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(30,27,24,0.045)';
    for (let x = 0; x < W; x += 32) ctx.fillRect(x, 120, 1, H - 120);
    for (let y = 120; y < H; y += 32) ctx.fillRect(0, y, W, 1);

    ctx.fillStyle = room.wall; ctx.fillRect(0, 0, W, 120);
    ctx.fillStyle = room.trim; ctx.fillRect(0, 114, W, 12);
    // 室内窗户
    [160, 450, 740].forEach(wx => {
      ctx.fillStyle = '#1E1B18'; ctx.fillRect(wx - 36, 26, 72, 56);
      ctx.fillStyle = '#FBE29D'; ctx.fillRect(wx - 32, 30, 64, 48);
      ctx.fillStyle = room.trim; ctx.fillRect(wx - 2, 30, 4, 48); ctx.fillRect(wx - 32, 52, 64, 4);
    });

    // NPC
    room.npcs.forEach(n => drawChar(n.x, n.y, '#7A6F5D', n.label, 0));

    // 交互家具
    const near = nearestSpot();
    room.spots.forEach(s => {
      const hot = near && near.id === s.id;
      ctx.fillStyle = hot ? '#E6A835' : '#1E1B18';
      ctx.fillRect(s.x - s.w/2 - 3, s.y - s.h/2 - 3, s.w + 6, s.h + 6);
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - s.w/2, s.y - s.h/2, s.w, s.h);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(s.label, s.x, s.y + 4);
      if (hot) {
        ctx.fillStyle = '#1E1B18'; ctx.fillRect(s.x - 86, s.y - s.h/2 - 30, 172, 22);
        ctx.fillStyle = '#F7F4EC'; ctx.font = 'bold 12px sans-serif';
        ctx.fillText(`[E] ${s.hint}`, s.x, s.y - s.h/2 - 15);
      }
    });

    // 主角
    const bob = Math.sin(walkT) * (Math.hypot(tx - px, ty - py) > 4 || mx || my ? 3 : 0);
    drawChar(px, py, '#3F628F', '你', bob);

    ctx.fillStyle = '#1E1B18'; ctx.font = '12px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('WASD/方向键或点击地板走动 · 靠近按 E 或直接点击家具互动', 20, H - 14);

    raf = requestAnimationFrame(loop);
  }

  function openRoom(id){
    const cfg = ROOMS[id];
    if (!cfg) return false;
    ensureDOM();
    room = cfg;
    px = 450; py = 415; tx = 450; ty = 415;
    mask.querySelector('#intTitle').textContent = cfg.title;
    mask.querySelector('#intSub').textContent = cfg.sub;
    const bar = mask.querySelector('#intBar');
    bar.innerHTML = cfg.spots.filter(s => s.id !== 'exit').map((s, idx) =>
      `<button type="button" class="int-btn" data-sp="${idx}">${s.label} · ${s.hint}</button>`
    ).join('');
    bar.querySelectorAll('[data-sp]').forEach(b => {
      b.onclick = () => cfg.spots[+b.dataset.sp].act();
    });
    mask.classList.add('on');
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
    return true;
  }

  function closeRoom(){
    cancelAnimationFrame(raf);
    room = null;
    if (mask) mask.classList.remove('on');
  }

  // 捕获阶段优先拦截四栋建筑，放行 stage 给 town-bridge -> games-v2
  window.addEventListener('town-interact', e => {
    const id = e && e.detail && e.detail.id;
    if (id && ROOMS[id]) {
      e.stopImmediatePropagation();
      openRoom(id);
    }
  }, true);

  window.SparkInteriors = { openRoom, closeRoom };
})();
