/* 星火镇 · 招牌模式《大礼堂金牌路演！》（融合星露谷张力条 + 瓦里奥 3.5s 快切 + 逆转裁判证据反杀） */
(function(){
  let mask = null, raf = 0;

  function sfx(kind){
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ac = new AC(), o = ac.createOscillator(), g = ac.createGain();
      o.connect(g); g.connect(ac.destination);
      const t = ac.currentTime;
      if (kind === 'ok') { o.type = 'triangle'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(920, t + 0.12); g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16); o.start(t); o.stop(t + 0.17); }
      else if (kind === 'bad') { o.type = 'sawtooth'; o.frequency.setValueAtTime(200, t); o.frequency.exponentialRampToValueAtTime(85, t + 0.18); g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2); o.start(t); o.stop(t + 0.21); }
      else if (kind === 'boom') { o.type = 'square'; o.frequency.setValueAtTime(660, t); o.frequency.setValueAtTime(990, t + 0.08); g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25); o.start(t); o.stop(t + 0.26); }
      setTimeout(() => ac.close().catch(() => {}), 400);
    } catch(e){}
  }

  function addXp(n){
    try {
      const c = JSON.parse(localStorage.getItem('xyyj_career_v1') || '{}');
      c.xp = Number(c.xp || 0) + n;
      localStorage.setItem('xyyj_career_v1', JSON.stringify(c));
      window.dispatchEvent(new CustomEvent('spark-career-updated', { detail: c }));
    } catch(e){}
  }

  function close(){
    cancelAnimationFrame(raf);
    if (mask) mask.style.display = 'none';
  }

  function open(){
    if (!mask) {
      mask = document.createElement('div');
      mask.className = 'sg-mask';
      mask.style.cssText = 'position:fixed;inset:0;z-index:9996;background:rgba(20,16,14,.86);display:none;align-items:center;justify-content:center;padding:12px;font-family:"Microsoft YaHei",system-ui,sans-serif';
      document.body.appendChild(mask);
      window.addEventListener('keydown', e => {
        if (e.key === 'Escape' && mask.style.display === 'flex') close();
      });
    }
    mask.classList.add('on');
    mask.style.display = 'flex';
    mask.innerHTML = `
      <div style="width:min(760px,100%);max-height:94vh;overflow:auto;background:#F7F4EC;border:4px solid #1E1B18;box-shadow:8px 8px 0 #1E1B18;padding:14px;color:#1E1B18">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #1E1B18;padding-bottom:8px;margin-bottom:10px">
          <div>
            <h2 style="margin:0;font-size:19px;color:#9E2B25">★ 大礼堂金牌路演！</h2>
            <div style="font-size:12px;color:#555">长按屏幕/空格控住共鸣条 · 3 秒化解突发危机 · 终局出示一线证据反杀追问</div>
          </div>
          <button type="button" id="scClose" style="background:#9E2B25;color:#fff;border:2px solid #1E1B18;padding:5px 12px;font-weight:700;cursor:pointer">退出</button>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;margin-bottom:8px">
          <span id="scTime">剩余 50s</span>
          <span id="scScore" style="color:#9E2B25">全场掌声：0</span>
          <span id="scMood">氛围：❤️❤️❤️</span>
        </div>
        <div style="position:relative;border:3px solid #1E1B18;background:#241A15">
          <canvas id="scCanvas" width="700" height="320" style="width:100%;display:block;touch-action:none"></canvas>
          <div id="scOverlay" style="position:absolute;inset:0;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(18,14,12,.76)"></div>
        </div>
        <button type="button" id="scHoldBtn" style="margin-top:10px;width:100%;padding:13px;background:#E6A835;color:#1E1B18;border:3px solid #1E1B18;box-shadow:3px 3px 0 #1E1B18;font-size:15px;font-weight:900;cursor:pointer;touch-action:none">长按此处（或按住空格）抬升语速共鸣条 · 松开下落</button>
      </div>
    `;
    mask.querySelector('#scClose').onclick = () => { mask.classList.remove('on'); close(); };

    const cv = mask.querySelector('#scCanvas');
    const ctx = cv.getContext('2d');
    const ov = mask.querySelector('#scOverlay');
    const holdBtn = mask.querySelector('#scHoldBtn');

    let timeLeft = 50, applause = 0, hp = 3, holding = false, paused = false, ended = false;
    let barY = 160, barV = 0, targetY = 150, targetV = 58, crisisCd = 11, finaleDone = false;

    const setHold = v => { holding = v; };
    holdBtn.onpointerdown = () => setHold(true);
    holdBtn.onpointerup = () => setHold(false);
    holdBtn.onpointerleave = () => setHold(false);
    cv.onpointerdown = () => setHold(true);
    cv.onpointerup = () => setHold(false);
    const kd = e => { if (e.code === 'Space' && mask.style.display === 'flex') { e.preventDefault(); setHold(true); } };
    const ku = e => { if (e.code === 'Space') setHold(false); };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);

    function finishGame(msg){
      ended = true; paused = true;
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      if (applause >= 120) addXp(45);
      ov.style.display = 'flex';
      ov.innerHTML = `<div style="background:#F7F4EC;border:4px solid #1E1B18;padding:20px;max-width:420px;text-align:center;color:#1E1B18">
        <div style="font-size:20px;font-weight:900;color:#9E2B25;margin-bottom:8px">${msg}</div>
        <div style="font-size:14px;margin-bottom:14px">本场收获全场掌声 <b>${Math.round(applause)}</b> 分 · ${applause >= 120 ? '获声望 +45！' : '满 120 掌声拿声望奖励'}</div>
        <button type="button" id="scAgain" style="padding:9px 20px;background:#9E2B25;color:#FFE08A;border:2px solid #1E1B18;font-weight:700;cursor:pointer">再讲一场</button>
      </div>`;
      ov.querySelector('#scAgain').onclick = open;
    }

    function triggerCrisis(){
      paused = true; holding = false; sfx('bad');
      const roll = (Math.random() * 3) | 0;
      let left = 3.5;
      let micClicks = 0;
      ov.style.display = 'flex';
      const timer = setInterval(() => {
        if (!mask.classList.contains('on')) { clearInterval(timer); return; }
        left -= 0.1;
        const ct = ov.querySelector('#crTime');
        if (ct) ct.textContent = left.toFixed(1) + 's';
        if (left <= 0) {
          clearInterval(timer);
          hp--; sfx('bad'); ov.style.display = 'none'; paused = false;
          if (hp <= 0) finishGame('冷场啦，回去再磨两遍稿！');
        }
      }, 100);

      if (roll === 0) {
        ov.innerHTML = `<div style="background:#FFF4D4;border:4px solid #9E2B25;padding:18px;max-width:400px;text-align:center;color:#1E1B18">
          <div style="font-weight:900;color:#9E2B25;font-size:17px">⚠️ 突发：话筒啸叫！<span id="crTime">3.5s</span></div>
          <p style="font-size:13px;margin:8px 0">快连点 3 下「压低增益」救场！</p>
          <button type="button" id="crMic" style="padding:10px 24px;background:#9E2B25;color:#FFE08A;border:3px solid #1E1B18;font-weight:900;cursor:pointer">压低增益 (0/3)</button>
        </div>`;
        ov.querySelector('#crMic').onclick = e => {
          micClicks++; e.target.textContent = `压低增益 (${micClicks}/3)`; sfx('ok');
          if (micClicks >= 3) { clearInterval(timer); applause += 30; sfx('boom'); ov.style.display = 'none'; paused = false; }
        };
      } else if (roll === 1) {
        ov.innerHTML = `<div style="background:#FFF4D4;border:4px solid #9E2B25;padding:18px;max-width:420px;text-align:center;color:#1E1B18">
          <div style="font-weight:900;color:#9E2B25;font-size:17px">⚠️ 突发：PPT 突然黑屏！<span id="crTime">3.5s</span></div>
          <p style="font-size:13px;margin:8px 0">选一句脱稿金句稳住全场：</p>
          <button type="button" class="crOpt" data-ok="1" style="display:block;width:100%;margin:5px 0;padding:8px;background:#fff;border:2px solid #1E1B18;font-weight:700;cursor:pointer">“屏幕黑了没关系，故事早印在我们心里！”</button>
          <button type="button" class="crOpt" data-ok="0" style="display:block;width:100%;margin:5px 0;padding:8px;background:#fff;border:2px solid #1E1B18;font-weight:700;cursor:pointer">“不好意思，我先停下来发会儿呆。”</button>
        </div>`;
        ov.querySelectorAll('.crOpt').forEach(b => b.onclick = () => {
          clearInterval(timer);
          if (b.dataset.ok === '1') { applause += 35; sfx('boom'); } else { hp--; sfx('bad'); }
          ov.style.display = 'none'; paused = false;
          if (hp <= 0) finishGame('冷场啦，回去再磨两遍稿！');
        });
      } else {
        ov.innerHTML = `<div style="background:#FFF4D4;border:4px solid #9E2B25;padding:18px;max-width:400px;text-align:center;color:#1E1B18">
          <div style="font-weight:900;color:#9E2B25;font-size:17px">⚠️ 突发：后排有人低头看手机！<span id="crTime">3.5s</span></div>
          <p style="font-size:13px;margin:8px 0">立即把聚光灯甩过去互动提问：</p>
          <button type="button" id="crSpot" style="padding:10px 24px;background:#3F628F;color:#fff;border:3px solid #1E1B18;font-weight:900;cursor:pointer">💡 甩出聚光灯互动！</button>
        </div>`;
        ov.querySelector('#crSpot').onclick = () => { clearInterval(timer); applause += 30; sfx('boom'); ov.style.display = 'none'; paused = false; };
      }
    }

    function triggerFinale(){
      finaleDone = true; paused = true; holding = false; sfx('boom');
      ov.style.display = 'flex';
      ov.innerHTML = `<div style="background:#F7F4EC;border:4px solid #9E2B25;padding:18px;max-width:460px;color:#1E1B18">
        <div style="font-weight:900;color:#9E2B25;font-size:17px;margin-bottom:6px">🎤 终局追问 · 逆转反杀！</div>
        <p style="font-size:13px;margin:0 0 10px">台下同学举手发难：“南沟变绿、强军百年这些故事听着挺宏大，真的和我们大学生有关系吗？”</p>
        <div style="font-size:12px;font-weight:700;margin-bottom:6px">出示你的王牌一线证据：</div>
        <button type="button" class="fnOpt" data-pts="60" style="display:block;width:100%;text-align:left;margin:5px 0;padding:9px;background:#FFF4D4;border:2px solid #1E1B18;font-weight:700;font-size:12px;cursor:pointer">【出示证据】延安南沟实证：返乡大学生开直播卖山地苹果，冷库直发全国，实打实帮乡亲增收！</button>
        <button type="button" class="fnOpt" data-pts="10" style="display:block;width:100%;text-align:left;margin:5px 0;padding:9px;background:#fff;border:2px solid #1E1B18;font-weight:700;font-size:12px;cursor:pointer">【空泛回答】“反正大家喊喊口号感受一下气氛就好。”</button>
      </div>`;
      ov.querySelectorAll('.fnOpt').forEach(b => b.onclick = () => {
        const pts = Number(b.dataset.pts || 0);
        applause += pts;
        if (pts >= 60) sfx('boom'); else sfx('bad');
        finishGame(applause >= 150 ? '满堂喝彩！金牌主讲人诞生！' : '路演圆满落幕！');
      });
    }

    let last = performance.now();
    function loop(ts){
      if (!mask.classList.contains('on')) return;
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (ts - last) / 1000); last = ts;

      if (!paused && !ended) {
        timeLeft -= dt; crisisCd -= dt;
        // Stardew tension bar physics
        barV += (holding ? -680 : 540) * dt;
        barV *= 0.92;
        barY = Math.max(40, Math.min(280, barY + barV * dt));
        targetY += targetV * dt;
        if (targetY < 50 || targetY > 270) targetV *= -1;
        if (Math.random() < 0.015) targetV = (Math.random() < 0.5 ? -1 : 1) * (48 + Math.random() * 58);
        const inside = Math.abs(barY - targetY) < 42;
        if (inside) applause += 26 * dt;

        if (crisisCd <= 0 && timeLeft > 10) { crisisCd = 13; triggerCrisis(); }
        if (!finaleDone && timeLeft <= 7) { triggerFinale(); return; }
        if (timeLeft <= 0) { finishGame('路演圆满落幕！'); return; }

        mask.querySelector('#scTime').textContent = `剩余 ${Math.max(0, Math.ceil(timeLeft))}s`;
        mask.querySelector('#scScore').textContent = `全场掌声：${Math.round(applause)}`;
        mask.querySelector('#scMood').textContent = `氛围：${'❤️'.repeat(Math.max(0, hp))}`;
      }

      // Draw auditorium stage
      ctx.fillStyle = '#2B1B15'; ctx.fillRect(0, 0, 700, 320);
      // Warm spotlight cone
      ctx.fillStyle = 'rgba(255,224,138,0.14)';
      ctx.beginPath(); ctx.moveTo(390, 0); ctx.lineTo(220, 290); ctx.lineTo(560, 290); ctx.closePath(); ctx.fill();
      // Wooden stage floor
      ctx.fillStyle = '#7E4E2D'; ctx.fillRect(140, 230, 520, 70);
      ctx.strokeStyle = '#1E1B18'; ctx.lineWidth = 3; ctx.strokeRect(140, 230, 520, 70);
      // Audience silhouettes bobbing with applause
      const bob = Math.sin(ts * 0.01) * (Math.abs(barY - targetY) < 42 ? 5 : 1);
      for (let ax = 175; ax < 650; ax += 42) {
        ctx.fillStyle = '#16110E';
        ctx.beginPath(); ctx.arc(ax, 272 - bob * ((ax % 84) ? 1 : -1), 13, 0, Math.PI * 2); ctx.fill();
      }
      // Speaker avatar center stage
      ctx.fillStyle = '#9E2B25'; ctx.fillRect(376, 178, 28, 42);
      ctx.fillStyle = '#F2C9A0'; ctx.beginPath(); ctx.arc(390, 165, 13, 0, Math.PI * 2); ctx.fill();

      // Left vertical Stardew Resonance Bar
      ctx.fillStyle = '#1E1B18'; ctx.fillRect(36, 20, 54, 280);
      ctx.fillStyle = '#3B3028'; ctx.fillRect(42, 26, 42, 268);
      // Player green catch window
      const inZone = Math.abs(barY - targetY) < 42;
      ctx.fillStyle = inZone ? '#5BF09B' : '#4C8F66';
      ctx.fillRect(44, barY - 38, 38, 76);
      // Moving golden target pulse
      ctx.fillStyle = '#FFE08A'; ctx.strokeStyle = '#9E2B25'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(63, targetY, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F7F4EC'; ctx.font = 'bold 12px sans-serif';
      ctx.fillText(inZone ? '共鸣中 +掌声!' : '按住跟上金点', 110, 48);
    }
    raf = requestAnimationFrame(loop);
  }

  window.SparkShowcase = { open };
})();
