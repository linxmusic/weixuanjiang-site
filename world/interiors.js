/* 星火镇 · 四栋建筑独立室内场景外挂（精修木纹像素美术 + 窗外光束 + 对话栏） */
(function(){
  const W = 900, H = 560;
  const ROOMS = {
    booking: {
      title: '预约中心 · 宣培调度大厅',
      sub: '走近登记桌填写预约单，或走到调度沙盘挑战全校派单大作战',
      floor: '#DFD2B8', plank: '#CBB997', wall: '#7C322B', trim: '#4F2A1A',
      npcs: [{ x: 260, y: 162, label: '值班调度员', line: '预约中心每天受理校内外宣讲需求，提前三天提交最稳妥。' }, { x: 660, y: 168, label: '宣讲团骨干', line: '右边沙盘可以体验兴庆、雁塔、创新港跨校区调度。' }],
      spots: [
        { id: 'desk', kind: 'desk', x: 260, y: 245, w: 150, h: 68, label: '预约登记桌', hint: '填写十项宣讲预约', color: '#9E2B25', act: () => window.TownBridge && window.TownBridge.open('booking') },
        { id: 'sand', kind: 'sand', x: 635, y: 262, w: 170, h: 84, label: '跨校区调度沙盘', hint: '挑战 60 秒派单大作战', color: '#5D8A58', act: () => window.SparkExtraModes && window.SparkExtraModes.openDispatchGame() },
        { id: 'exit', kind: 'exit', x: 450, y: 492, w: 140, h: 42, label: '出门回广场', hint: '返回星火镇室外', color: '#6B4423', act: () => closeRoom() }
      ]
    },
    topics: {
      title: '课单馆 · 暖木书阁',
      sub: '翻看十三个可预约宣讲专题，或在磨稿圆桌体验三回合策略卡牌',
      floor: '#E5D8BF', plank: '#D2C1A1', wall: '#63432D', trim: '#3D281A',
      npcs: [{ x: 240, y: 162, label: '课单管理员', line: '最新加入了「建军百年（1927–2027）」专题，欢迎预约。' }],
      spots: [
        { id: 'shelf', kind: 'shelf', x: 255, y: 238, w: 170, h: 74, label: '十三专题书架', hint: '浏览课单并一键预约', color: '#9E2B25', act: () => window.TownBridge && window.TownBridge.open('topics') },
        { id: 'table', kind: 'table', x: 635, y: 262, w: 158, h: 78, label: '磨稿圆桌', hint: '体验磨稿工坊卡牌', color: '#3F628F', act: () => window.SparkExtraModes && window.SparkExtraModes.openCardGame() },
        { id: 'exit',  kind: 'exit',  x: 450, y: 492, w: 140, h: 42, label: '出门回广场', hint: '返回星火镇室外', color: '#6B4423', act: () => closeRoom() }
      ]
    },
    branches: {
      title: '分团街 · 十二分团联展长廊',
      sub: '两侧陈列各书院学院分团展台，点击或走近即可查看台账与详情',
      floor: '#DFDBD0', plank: '#CAC5B6', wall: '#314D72', trim: '#1F3148',
      npcs: [{ x: 185, y: 168, label: '崇实先锋', line: '崇实书院党员先锋宣讲团近一年完成 30 场宣讲。' }, { x: 450, y: 160, label: '总团讲解员', line: '这里汇总了全校十二支书院与学院分团的月报台账。' }, { x: 715, y: 168, label: '医学部仁心', line: '仁心分团将医学科普与思政宣讲结合，很受欢迎。' }],
      spots: [
        { id: 'all',  kind: 'desk', x: 450, y: 222, w: 174, h: 66, label: '十二分团总览台', hint: '查看全部分团与场次', color: '#9E2B25', act: () => window.TownBridge && window.TownBridge.open('branches') },
        { id: 'b0',   kind: 'rack', x: 205, y: 295, w: 150, h: 64, label: '崇实先锋展台', hint: '直达崇实书院分团页', color: '#2E7D5B', act: () => window.open('../branch.html?b=0', '_blank', 'noopener') },
        { id: 'b2',   kind: 'rack', x: 695, y: 295, w: 150, h: 64, label: '仁心宣讲展台', hint: '直达医学部仁心分团页', color: '#B44332', act: () => window.open('../branch.html?b=2', '_blank', 'noopener') },
        { id: 'exit', kind: 'exit', x: 450, y: 492, w: 140, h: 42, label: '出门回广场', hint: '返回星火镇室外', color: '#6B4423', act: () => closeRoom() }
      ]
    },
    reports: {
      title: '月报馆 · 红砖档案室',
      sub: '查阅近一年九期公众号工作月报，或在票根打印台保存你的宣讲纪念卡',
      floor: '#E2D6C1', plank: '#CEBEA3', wall: '#6F2F24', trim: '#461C15',
      npcs: [{ x: 255, y: 164, label: '档案编审员', line: '九期工作月报都在左手报架上，点击直达公众号原文。' }],
      spots: [
        { id: 'rack',   kind: 'rack',    x: 255, y: 242, w: 164, h: 72, label: '九期月报报架', hint: '阅读公众号月报原文', color: '#9E2B25', act: () => window.TownBridge && window.TownBridge.open('reports') },
        { id: 'ticket', kind: 'printer', x: 635, y: 262, w: 164, h: 76, label: '纪念票根打印台', hint: '生成星火镇纪念 PNG', color: '#C88E26', act: () => window.SparkExtraModes && window.SparkExtraModes.openTicketMaker() },
        { id: 'exit',   kind: 'exit',    x: 450, y: 492, w: 140, h: 42, label: '出门回广场', hint: '返回星火镇室外', color: '#6B4423', act: () => closeRoom() }
      ]
    }
  };

  let mask = null, cv = null, ctx = null, raf = 0, room = null;
  let px = 450, py = 415, tx = 450, ty = 415, walkT = 0;
  const keys = {};

  function ensureDOM(){
    if (mask) return;
    const st = document.createElement('style');
    st.textContent = `
      .int-mask{position:fixed;inset:0;z-index:9850;background:rgba(20,16,14,.84);display:none;align-items:center;justify-content:center;padding:12px;font-family:"Microsoft YaHei",system-ui,sans-serif}
      .int-mask.on{display:flex}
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
        if (Math.abs(x - s.x) <= s.w / 2 + 12 && Math.abs(y - s.y) <= s.h / 2 + 12) { s.act(); return; }
      }
      tx = Math.max(66, Math.min(W - 66, x));
      ty = Math.max(185, Math.min(H - 68, y));
    });

    addEventListener('keydown', e => {
      if (!room) return;
      keys[e.key.toLowerCase()] = true;
      if (e.key === 'Escape') {
        if (!document.querySelector('.tb-mask.on') && !document.querySelector('.ex-mask.on')) { e.preventDefault(); closeRoom(); }
      }
      if (e.key.toLowerCase() === 'e') { const n = nearestSpot(); if (n) n.act(); }
    });
    addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
  }

  function nearestSpot(){
    if (!room) return null;
    let best = null, bestD = 100;
    for (const s of room.spots) {
      const d = Math.hypot(px - s.x, py - s.y);
      if (d < bestD) { bestD = d; best = s; }
    }
    return best;
  }

  function drawFurniture(s, hot){
    const x = s.x - s.w/2, y = s.y - s.h/2;
    // 接地投影
    ctx.fillStyle = 'rgba(30,27,24,0.22)';
    ctx.fillRect(x + 4, y + s.h - 4, s.w, 12);
    // 外框高亮
    ctx.fillStyle = hot ? '#E6A835' : '#1E1B18';
    ctx.fillRect(x - 4, y - 4, s.w + 8, s.h + 8);
    ctx.fillStyle = s.color;
    ctx.fillRect(x, y, s.w, s.h);

    if (s.kind === 'shelf') {
      // 彩色像素书脊
      const books = ['#E6A835','#F7F4EC','#5D8A58','#3F628F','#C79B63'];
      for (let ry = 0; ry < 2; ry++) {
        ctx.fillStyle = '#3B2314'; ctx.fillRect(x + 8, y + 10 + ry * 24, s.w - 16, 18);
        for (let bx = 0; bx < 10; bx++) {
          ctx.fillStyle = books[(bx + ry * 2) % books.length];
          ctx.fillRect(x + 12 + bx * 14, y + 12 + ry * 24, 10, 14);
        }
      }
    } else if (s.kind === 'sand') {
      // 微缩校园沙盘
      ctx.fillStyle = '#7AA86B'; ctx.fillRect(x + 10, y + 10, s.w - 20, s.h - 20);
      ctx.fillStyle = '#E6DEC9'; ctx.fillRect(x + 16, y + 36, s.w - 32, 12);
      ctx.fillStyle = '#9E2B25'; ctx.fillRect(x + 30, y + 18, 12, 12);
      ctx.fillStyle = '#3F628F'; ctx.fillRect(x + 80, y + 18, 12, 12);
      ctx.fillStyle = '#E6A835'; ctx.fillRect(x + 128, y + 20, 12, 12);
    } else if (s.kind === 'desk') {
      // 电脑屏与红印泥盒
      ctx.fillStyle = '#F7F4EC'; ctx.fillRect(x + 12, y + 10, 44, 28);
      ctx.fillStyle = '#3F628F'; ctx.fillRect(x + 16, y + 14, 36, 20);
      ctx.fillStyle = '#E6A835'; ctx.fillRect(x + s.w - 36, y + 16, 20, 16);
    } else if (s.kind === 'rack') {
      // 九期报刊格子
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = '#F7F4EC'; ctx.fillRect(x + 12 + i * 36, y + 12, 28, 36);
        ctx.fillStyle = '#9E2B25'; ctx.fillRect(x + 16 + i * 36, y + 16, 20, 6);
      }
    } else if (s.kind === 'printer') {
      // 复古像素票根打印台
      ctx.fillStyle = '#4B453F'; ctx.fillRect(x + 28, y + 8, s.w - 56, 36);
      ctx.fillStyle = '#F7F4EC'; ctx.fillRect(x + 48, y + 36, s.w - 96, 18);
      ctx.fillStyle = '#9E2B25'; ctx.fillRect(x + 56, y + 40, s.w - 112, 6);
    }

    ctx.fillStyle = 'rgba(30,27,24,0.82)';
    ctx.fillRect(x + 6, y + s.h - 22, s.w - 12, 18);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(s.label, s.x, y + s.h - 9);
    if (hot) {
      ctx.fillStyle = '#1E1B18'; ctx.fillRect(s.x - 90, y - 28, 180, 22);
      ctx.fillStyle = '#FFE08A'; ctx.font = 'bold 12px sans-serif';
      ctx.fillText(`[E] ${s.hint}`, s.x, y - 13);
    }
  }

  function drawChar(x, y, shirt, label, bob){
    ctx.fillStyle = 'rgba(30,27,24,0.26)';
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

  function loop(){
    if (!room) return;
    const dt = 0.016;
    let mx = 0, my = 0;
    if (keys['w'] || keys['arrowup']) my -= 1;
    if (keys['s'] || keys['arrowdown']) my += 1;
    if (keys['a'] || keys['arrowleft']) mx -= 1;
    if (keys['d'] || keys['arrowright']) mx += 1;
    if (mx || my) {
      const len = Math.hypot(mx, my);
      px = Math.max(66, Math.min(W - 66, px + (mx / len) * 240 * dt));
      py = Math.max(185, Math.min(H - 68, py + (my / len) * 240 * dt));
      tx = px; ty = py; walkT += dt * 10;
    } else if (Math.hypot(tx - px, ty - py) > 4) {
      const dx = tx - px, dy = ty - py, d = Math.hypot(dx, dy);
      px += (dx / d) * 220 * dt; py += (dy / d) * 220 * dt; walkT += dt * 10;
    }

    // 交错木纹地板
    ctx.fillStyle = room.floor; ctx.fillRect(0, 0, W, H);
    for (let y = 126; y < H; y += 28) {
      ctx.fillStyle = room.plank; ctx.fillRect(0, y, W, 2);
      const off = ((y / 28) % 2) * 48;
      for (let x = off; x < W; x += 96) ctx.fillRect(x, y, 2, 28);
    }

    // 墙面与踢脚线
    ctx.fillStyle = room.wall; ctx.fillRect(0, 0, W, 120);
    ctx.fillStyle = room.trim; ctx.fillRect(0, 112, W, 14);
    ctx.fillStyle = '#3B281B'; ctx.fillRect(0, 126, W, 6);

    // 窗户与暖金斜射光束
    [160, 450, 740].forEach(wx => {
      ctx.fillStyle = '#1E1B18'; ctx.fillRect(wx - 38, 24, 76, 58);
      ctx.fillStyle = '#FBE29D'; ctx.fillRect(wx - 34, 28, 68, 50);
      ctx.fillStyle = room.trim; ctx.fillRect(wx - 2, 28, 4, 50); ctx.fillRect(wx - 34, 51, 68, 4);
      ctx.fillStyle = 'rgba(255,224,138,0.13)';
      ctx.beginPath(); ctx.moveTo(wx - 34, 78); ctx.lineTo(wx + 34, 78); ctx.lineTo(wx + 95, 290); ctx.lineTo(wx - 5, 290); ctx.closePath(); ctx.fill();
    });

    room.npcs.forEach(n => drawChar(n.x, n.y, '#7A6F5D', n.label, 0));
    const near = nearestSpot();
    room.spots.forEach(s => drawFurniture(s, near && near.id === s.id));
    drawChar(px, py, '#3F628F', '你', Math.sin(walkT) * (mx || my || Math.hypot(tx-px,ty-py)>4 ? 3 : 0));

    // 底部 NPC 对话栏
    let dialog = 'WASD / 方向键 / 点击地板走动 · 靠近家具按 E 或直接点击互动';
    let nearNpc = room.npcs.find(n => Math.hypot(px - n.x, py - n.y) < 130);
    if (nearNpc) dialog = `${nearNpc.label}：“${nearNpc.line}”`;
    ctx.fillStyle = 'rgba(30,27,24,0.88)'; ctx.fillRect(16, H - 38, W - 32, 28);
    ctx.fillStyle = '#F7F4EC'; ctx.font = '13px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(dialog, 28, H - 19);

    raf = requestAnimationFrame(loop);
  }

  function openRoom(id){
    const cfg = ROOMS[id]; if (!cfg) return false;
    ensureDOM(); room = cfg; px = 450; py = 415; tx = 450; ty = 415;
    mask.querySelector('#intTitle').textContent = cfg.title;
    mask.querySelector('#intSub').textContent = cfg.sub;
    const bar = mask.querySelector('#intBar');
    bar.innerHTML = cfg.spots.filter(s => s.id !== 'exit').map((s, idx) =>
      `<button type="button" class="int-btn" data-sp="${idx}">${s.label} · ${s.hint}</button>`
    ).join('');
    bar.querySelectorAll('[data-sp]').forEach(b => { b.onclick = () => cfg.spots[+b.dataset.sp].act(); });
    mask.classList.add('on');
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    return true;
  }
  function closeRoom(){ cancelAnimationFrame(raf); room = null; if (mask) mask.classList.remove('on'); }

  window.addEventListener('town-interact', e => {
    const id = e && e.detail && e.detail.id;
    if (id && ROOMS[id]) { e.stopImmediatePropagation(); openRoom(id); }
  }, true);
  window.SparkInteriors = { openRoom, closeRoom };
})();
