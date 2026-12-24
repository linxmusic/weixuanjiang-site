/* 星火镇 · 宣讲台六大像素小游戏 v2（零依赖，WebAudio 8-bit 音效 + 粒子 + 徽章） */
(function(){
  const W = 900, H = 560;
  const BADGE_KEY = 'xyyj_games';

  const GAMES = [
    { id: 'attention', name: '控场大师', badge: '稳场金话筒', tag: '传染清场 · 30s', desc: '点醒打瞌睡、刷手机与聊天的听众，防止分心传染邻座；三连醒触发共鸣波' },
    { id: 'mic',       name: '麦霸平衡术', badge: '稳音调音台', tag: '波形避峰 · 20s', desc: '按住推高音量跟紧绿区波形，避开啸叫红峰，抓紧金色爆发点顶满暴击' },
    { id: 'clap',      name: '掌声节拍器', badge: '合拍指挥棒', tag: '8-bit 鼓点 · 20拍', desc: '随鼓点在光圈收束到中心时按下空格或点按左右侧，连击触发安可加速' },
    { id: 'passmic',   name: '飞麦大作战', badge: '飞麦接力手', tag: '抛物线传麦 · 30s', desc: '点击举手听众抛物线传麦，避开起身摄影师，相邻接力与金星嘉宾双倍分' },
    { id: 'catch',     name: '金句拼装师', badge: '金句聚宝盆', tag: '按序拼句 · 30s', desc: '按顶部待拼短句的从左到右字序接住正确汉字，避开错别字，接取增益道具' },
    { id: 'flip',      name: '提词快手',   badge: '救场提词卡', tag: '大屏救场 · 30s', desc: '根据顶部历史关键词与像素图标从四张幻灯片中秒选正确页，连对进脱稿飞驰' }
  ];

  const PAL = {
    paper: '#F7F4EC',
    ink: '#1E1B18',
    red: '#9E2B25',
    gold: '#E6A835',
    green: '#5D8A58',
    blue: '#3F628F',
    wood: '#6B4423',
    woodLt: '#9B6B3B',
    curtain: '#86201B',
    stage: '#C79B63'
  };

  /* ---------------- 徽章存储（兼容旧版数组） ---------------- */
  function readBadges(){
    try {
      const raw = localStorage.getItem(BADGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const obj = {};
        parsed.forEach(id => { obj[id] = { won: true, best: 1 }; });
        return obj;
      }
      if (parsed && typeof parsed === 'object') return parsed;
    } catch(e){}
    return {};
  }

  function saveBadge(id, score){
    const map = readBadges();
    const prev = map[id] || {};
    map[id] = {
      won: true,
      best: Math.max(prev.best || 0, Math.round(score || 0)),
      at: Date.now()
    };
    try { localStorage.setItem(BADGE_KEY, JSON.stringify(map)); } catch(e){}
    return map;
  }

  /* ---------------- WebAudio 8-bit 合成器 ---------------- */
  const SFX = {
    ctx: null,
    muted: false,
    ensure(){
      if (this.muted) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(()=>{});
      return this.ctx;
    },
    tone(freq, dur, type, vol, delay){
      const ac = this.ensure();
      if (!ac) return;
      const t = ac.currentTime + (delay || 0);
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(vol || 0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain); gain.connect(ac.destination);
      osc.start(t); osc.stop(t + dur + 0.01);
    },
    click(){ this.tone(540, 0.05, 'square', 0.06); },
    hit(combo){
      const base = 440 * Math.pow(1.06, Math.min(combo || 0, 12));
      this.tone(base, 0.09, 'square', 0.07);
      this.tone(base * 1.5, 0.08, 'triangle', 0.05, 0.04);
    },
    power(){
      this.tone(523, 0.07, 'square', 0.08, 0);
      this.tone(659, 0.07, 'square', 0.08, 0.06);
      this.tone(784, 0.12, 'square', 0.09, 0.12);
    },
    miss(){
      this.tone(200, 0.12, 'sawtooth', 0.07, 0);
      this.tone(145, 0.16, 'sawtooth', 0.07, 0.09);
    },
    drum(kind){
      const ac = this.ensure();
      if (!ac) return;
      const t = ac.currentTime;
      if (kind === 'kick') {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(140, t);
        o.frequency.exponentialRampToValueAtTime(42, t + 0.11);
        g.gain.setValueAtTime(0.16, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        o.connect(g); g.connect(ac.destination);
        o.start(t); o.stop(t + 0.13);
      } else {
        this.tone(310, 0.05, 'triangle', 0.06);
      }
    },
    win(){
      [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.14, 'square', 0.08, i * 0.09));
    },
    lose(){
      [392, 349, 311, 261].forEach((f, i) => this.tone(f, 0.16, 'sawtooth', 0.06, i * 0.11));
    }
  };

  /* ---------------- 舞台通用粒子 / 震动 / 画布绘制 ---------------- */
  class StageFX {
    constructor(){
      this.particles = [];
      this.popups = [];
      this.shake = 0;
    }
    burst(x, y, color, count){
      for (let i = 0; i < (count || 10); i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 50 + Math.random() * 140;
        this.particles.push({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
          life: 0.45 + Math.random() * 0.25, max: 0.7,
          size: 4 + ((Math.random() * 4) | 0), color
        });
      }
    }
    text(x, y, msg, color){
      this.popups.push({ x, y, msg, color: color || PAL.ink, life: 0.85, max: 0.85 });
    }
    bump(s){ this.shake = Math.max(this.shake, s || 5); }
    update(dt){
      this.shake = Math.max(0, this.shake - dt * 28);
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const t = this.popups[i];
        t.y -= 36 * dt; t.life -= dt;
        if (t.life <= 0) this.popups.splice(i, 1);
      }
    }
    draw(ctx){
      for (const p of this.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.max);
        ctx.fillStyle = p.color;
        ctx.fillRect((p.x - p.size/2)|0, (p.y - p.size/2)|0, p.size, p.size);
      }
      ctx.globalAlpha = 1;
      ctx.font = 'bold 16px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      for (const t of this.popups) {
        ctx.globalAlpha = Math.min(1, t.life / t.max * 1.4);
        ctx.fillStyle = PAL.paper;
        ctx.fillText(t.msg, t.x + 1, t.y + 1);
        ctx.fillStyle = t.color;
        ctx.fillText(t.msg, t.x, t.y);
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawPixelStageBg(ctx){
    ctx.fillStyle = '#EFE9DA';
    ctx.fillRect(0, 0, W, H);
    // 背景网格纹理
    ctx.fillStyle = 'rgba(30,27,24,0.035)';
    for (let x = 0; x < W; x += 20) ctx.fillRect(x, 0, 1, H);
    for (let y = 0; y < H; y += 20) ctx.fillRect(0, y, W, 1);
    // 顶部红幕与聚光灯
    ctx.fillStyle = PAL.curtain;
    ctx.fillRect(0, 0, W, 38);
    ctx.fillStyle = PAL.red;
    for (let x = 0; x < W; x += 36) ctx.fillRect(x + 2, 34, 32, 10);
    // 左右侧红幕
    ctx.fillStyle = PAL.curtain;
    ctx.fillRect(0, 0, 26, H);
    ctx.fillRect(W - 26, 0, 26, H);
    ctx.fillStyle = PAL.gold;
    ctx.fillRect(26, 0, 3, H);
    ctx.fillRect(W - 29, 0, 3, H);
    // 底部木台边
    ctx.fillStyle = PAL.wood;
    ctx.fillRect(29, H - 20, W - 58, 20);
    ctx.fillStyle = PAL.stage;
    ctx.fillRect(29, H - 26, W - 58, 6);
  }

  function drawHUD(ctx, title, timeLeft, totalTime, combo, scoreText){
    ctx.fillStyle = PAL.ink;
    ctx.fillRect(40, 10, W - 80, 26);
    ctx.fillStyle = PAL.paper;
    ctx.fillRect(42, 12, W - 84, 22);
    // 进度条
    const pct = Math.max(0, Math.min(1, timeLeft / totalTime));
    ctx.fillStyle = pct < 0.25 ? PAL.red : PAL.green;
    ctx.fillRect(46, 15, ((W - 340) * pct)|0, 16);
    ctx.strokeStyle = PAL.ink;
    ctx.strokeRect(46, 15, W - 340, 16);

    ctx.fillStyle = PAL.ink;
    ctx.font = 'bold 13px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${title}  ${Math.ceil(timeLeft)}s`, W - 284, 28);

    ctx.textAlign = 'right';
    const rightTxt = combo > 1 ? `${scoreText}  ${combo}连击!` : scoreText;
    ctx.fillStyle = combo > 2 ? PAL.red : PAL.ink;
    ctx.fillText(rightTxt, W - 48, 28);
  }

  function drawPixelBox(ctx, x, y, w, h, bg, border){
    ctx.fillStyle = border || PAL.ink;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = bg || PAL.paper;
    ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
  }

  /* =================================================================
     六个升级版小游戏构造器：每个返回 { update(dt), draw(ctx), onDown(x,y), onUp(x,y), onMove(x,y), onKey(k, down) }
     ================================================================= */

  // 1. 控场大师：4 态听众 + 邻座传染 + 三连唤醒共鸣波
  function makeAttentionGame(fx, finish){
    const COLS = 6, ROWS = 4;
    const seats = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        seats.push({
          r, c,
          x: 135 + c * 124,
          y: 145 + r * 92,
          state: 'focus', // focus | sleep | phone | chat
          infectTimer: 0
        });
      }
    }
    let attention = 85, timeLeft = 30, spawnAcc = 0, combo = 0, woke = 0;

    function triggerWave(center){
      SFX.power();
      fx.bump(6);
      fx.text(center.x, center.y - 36, '全场共鸣波!', PAL.red);
      for (const s of seats) {
        if (Math.abs(s.r - center.r) <= 1 && Math.abs(s.c - center.c) <= 1 && s.state !== 'focus') {
          s.state = 'focus'; s.infectTimer = 0; woke++;
          attention = Math.min(100, attention + 3);
          fx.burst(s.x, s.y, PAL.gold, 8);
        }
      }
    }

    return {
      update(dt){
        timeLeft -= dt;
        spawnAcc += dt;
        const interval = Math.max(0.45, 1.05 - (30 - timeLeft) * 0.018);
        if (spawnAcc >= interval) {
          spawnAcc = 0;
          const idle = seats.filter(s => s.state === 'focus');
          if (idle.length) {
            const pick = idle[(Math.random() * idle.length)|0];
            pick.state = ['sleep', 'phone', 'chat'][(Math.random() * 3)|0];
            pick.infectTimer = 4.0;
          }
        }
        let badCount = 0;
        for (const s of seats) {
          if (s.state !== 'focus') {
            badCount++;
            s.infectTimer -= dt;
            if (s.infectTimer <= 0) {
              s.infectTimer = 4.2;
              const nbrs = seats.filter(n => n.state === 'focus' && Math.abs(n.r - s.r) + Math.abs(n.c - s.c) === 1);
              if (nbrs.length) {
                const target = nbrs[(Math.random() * nbrs.length)|0];
                target.state = s.state;
                target.infectTimer = 4.0;
                fx.text(target.x, target.y - 26, '传染!', PAL.red);
              }
            }
          }
        }
        attention -= badCount * 0.95 * dt;
        if (attention <= 0) {
          attention = 0;
          finish(false, '全场注意力耗尽', `成功唤醒 ${woke} 次，下次多留意传染源`, woke);
          return;
        }
        if (timeLeft <= 0) {
          finish(true, '稳稳控住全场', `剩余注意力 ${Math.round(attention)}%，累计唤醒 ${woke} 次`, Math.round(attention + woke * 4));
        }
      },
      draw(ctx){
        drawPixelStageBg(ctx);
        drawHUD(ctx, '控场大师', timeLeft, 30, combo, `注意力 ${Math.round(attention)}%`);
        // 注意力条
        drawPixelBox(ctx, 110, 56, 680, 22, '#DFD8C8');
        ctx.fillStyle = attention > 40 ? PAL.green : PAL.red;
        ctx.fillRect(114, 60, Math.round(672 * attention / 100), 14);

        for (const s of seats) {
          // 像素座椅与人物
          ctx.fillStyle = '#B8AD99';
          ctx.fillRect(s.x - 28, s.y + 8, 56, 22);
          ctx.fillStyle = s.state === 'focus' ? '#4B6584' : '#7D7466';
          ctx.fillRect(s.x - 16, s.y - 10, 32, 24);
          ctx.fillStyle = '#F5D0A9';
          ctx.fillRect(s.x - 11, s.y - 28, 22, 18);
          ctx.fillStyle = PAL.ink;
          ctx.fillRect(s.x - 11, s.y - 32, 22, 6);

          if (s.state === 'focus') {
            ctx.fillStyle = PAL.green;
            ctx.fillRect(s.x - 4, s.y - 40, 8, 5);
          } else {
            const tag = s.state === 'sleep' ? 'Zzz' : s.state === 'phone' ? '刷屏' : '聊!';
            const bg = s.infectTimer < 1.3 ? PAL.red : PAL.gold;
            drawPixelBox(ctx, s.x - 22, s.y - 54, 44, 20, bg);
            ctx.fillStyle = s.infectTimer < 1.3 ? '#fff' : PAL.ink;
            ctx.font = 'bold 12px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(tag, s.x, s.y - 40);
          }
        }
        ctx.fillStyle = PAL.ink;
        ctx.font = '13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('点击分心听众唤醒；每连醒 3 人触发 3×3 共鸣波，防止分心传染邻座', W/2, H - 36);
      },
      onDown(x, y){
        for (const s of seats) {
          if (Math.abs(x - s.x) < 38 && Math.abs(y - (s.y - 10)) < 42) {
            if (s.state !== 'focus') {
              s.state = 'focus'; s.infectTimer = 0;
              combo++; woke++;
              attention = Math.min(100, attention + 4);
              SFX.hit(combo);
              fx.burst(s.x, s.y - 14, PAL.green, 10);
              fx.text(s.x, s.y - 34, '+专注', PAL.green);
              if (combo % 3 === 0) triggerWave(s);
            } else {
              combo = 0;
              SFX.miss();
              fx.text(s.x, s.y - 34, '在认真听', '#777');
            }
            return;
          }
        }
      }
    };
  }

  // 2. 麦霸平衡术：动态绿区 + 啸叫红峰避让 + 金句爆发点
  function makeMicGame(fx, finish){
    let vol = 0.45, holding = false, timeLeft = 20, t = 0;
    let score = 0, goodSec = 0, burstHold = 0, burstActive = false;

    return {
      update(dt){
        t += dt;
        timeLeft -= dt;
        vol += (holding ? 1.05 : -0.92) * dt;
        vol = Math.max(0.02, Math.min(0.98, vol));

        const greenCenter = 0.48 + Math.sin(t * 1.65) * 0.21;
        const greenLow = greenCenter - 0.13, greenHigh = greenCenter + 0.13;
        const redPeak = (Math.sin(t * 2.1) > 0.68); // 周期性啸叫红峰
        burstActive = (Math.floor(t) % 8 >= 5 && Math.floor(t) % 8 <= 7);

        if (redPeak && vol > 0.80) {
          score = Math.max(0, score - 22 * dt);
          if (Math.random() < 0.2) { SFX.miss(); fx.bump(4); }
        } else if (burstActive && vol >= 0.84) {
          burstHold += dt;
          score += 36 * dt;
          if (burstHold >= 0.9) {
            burstHold = 0;
            score += 45;
            SFX.power();
            fx.burst(450, 180, PAL.gold, 22);
            fx.text(450, 150, '金句暴击 +45!', PAL.red);
          }
        } else if (vol >= greenLow && vol <= greenHigh) {
          goodSec += dt;
          score += 18 * dt;
        }

        if (timeLeft <= 0) {
          const ok = goodSec >= 10 || score >= 210;
          finish(ok, ok ? '声场稳健又有爆发力' : '音量还需要再稳一些', `绿区保持 ${goodSec.toFixed(1)}s，综合得分 ${Math.round(score)}`, score);
        }
      },
      draw(ctx){
        drawPixelStageBg(ctx);
        drawHUD(ctx, '麦霸平衡术', timeLeft, 20, 0, `得分 ${Math.round(score)} · 绿区 ${goodSec.toFixed(1)}s`);

        const greenCenter = 0.48 + Math.sin(t * 1.65) * 0.21;
        const redPeak = (Math.sin(t * 2.1) > 0.68);
        const barX = 370, barY = 100, barW = 160, barH = 360;

        drawPixelBox(ctx, barX, barY, barW, barH, '#E6E0D0');
        // 绿区
        const gy = barY + barH * (1 - (greenCenter + 0.13));
        const gh = barH * 0.26;
        ctx.fillStyle = 'rgba(93,138,88,0.45)';
        ctx.fillRect(barX + 6, gy, barW - 12, gh);
        ctx.strokeStyle = PAL.green;
        ctx.strokeRect(barX + 6, gy, barW - 12, gh);

        // 顶部金句爆发或红峰警告
        if (redPeak) {
          ctx.fillStyle = 'rgba(158,43,37,0.65)';
          ctx.fillRect(barX + 6, barY + 6, barW - 12, barH * 0.2);
          ctx.fillStyle = '#fff'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('啸叫红峰! 别顶', W/2, barY + 34);
        } else if (burstActive) {
          ctx.fillStyle = 'rgba(230,168,53,0.65)';
          ctx.fillRect(barX + 6, barY + 6, barW - 12, barH * 0.16);
          ctx.fillStyle = PAL.ink; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('金句爆发点! 顶满1s', W/2, barY + 30);
        }

        // 当前音量指针
        const vy = barY + barH * (1 - vol);
        ctx.fillStyle = PAL.ink;
        ctx.fillRect(barX - 16, vy - 7, barW + 32, 14);
        ctx.fillStyle = PAL.red;
        ctx.fillRect(barX - 12, vy - 4, barW + 24, 8);

        // 左侧像素话筒装饰
        drawPixelBox(ctx, 130, 210, 170, 130, PAL.paper);
        ctx.fillStyle = PAL.ink;
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(holding ? '正在发声推高' : '松手回落中', 215, 268);
        ctx.font = '13px sans-serif';
        ctx.fillText('按住鼠标或空格推高', 215, 302);
      },
      onDown(){ holding = true; SFX.click(); },
      onUp(){ holding = false; },
      onKey(k, down){ if (k === ' ' || k === 'Spacebar') holding = down; }
    };
  }

  // 3. 掌声节拍器：真实 8-bit 鼓点音轨 + 左右双轨收束 + 安可加速
  function makeClapGame(fx, finish){
    const TOTAL = 20;
    let beatsDone = 0, nextBeatIn = 0.9, activeBeat = null;
    let score = 0, combo = 0, perfects = 0, goods = 0;

    function spawnBeat(){
      if (beatsDone >= TOTAL) return;
      beatsDone++;
      const fast = beatsDone > 14;
      SFX.drum(beatsDone % 2 === 1 ? 'kick' : 'snare');
      activeBeat = {
        side: beatsDone % 2 === 1 ? 'left' : 'right',
        r: 120,
        speed: fast ? 145 : 108,
        hit: false
      };
    }

    function judge(){
      if (!activeBeat || activeBeat.hit) return;
      const diff = Math.abs(activeBeat.r - 36);
      activeBeat.hit = true;
      const bx = activeBeat.side === 'left' ? 280 : 620;
      if (diff <= 16) {
        combo++; perfects++; score += 10 + Math.min(combo, 5);
        SFX.hit(combo);
        fx.burst(bx, 280, PAL.gold, 14);
        fx.text(bx, 220, `PERFECT!`, PAL.red);
      } else if (diff <= 34) {
        combo++; goods++; score += 6;
        SFX.hit(combo);
        fx.burst(bx, 280, PAL.green, 8);
        fx.text(bx, 220, 'GREAT', PAL.green);
      } else {
        combo = 0; SFX.miss();
        fx.text(bx, 220, '偏了', '#777');
      }
      activeBeat = null;
      if (beatsDone >= TOTAL) setTimeout(checkEnd, 260);
    }

    function checkEnd(){
      const rate = (perfects + goods * 0.65) / TOTAL;
      const ok = rate >= 0.7;
      finish(ok, ok ? '掌声与鼓点严丝合缝' : '节拍差一点合上', `20 拍中 Perfect ${perfects} 次、Great ${goods} 次`, score);
    }

    return {
      update(dt){
        if (!activeBeat) {
          nextBeatIn -= dt;
          if (nextBeatIn <= 0) {
            if (beatsDone >= TOTAL) { checkEnd(); return; }
            spawnBeat();
            nextBeatIn = beatsDone > 14 ? 0.62 : 0.92;
          }
        } else {
          activeBeat.r -= activeBeat.speed * dt;
          if (activeBeat.r < 12) {
            activeBeat = null;
            combo = 0;
            SFX.miss();
            fx.text(450, 220, 'MISS', '#888');
            if (beatsDone >= TOTAL) { checkEnd(); return; }
          }
        }
      },
      draw(ctx){
        drawPixelStageBg(ctx);
        drawHUD(ctx, '掌声节拍器', TOTAL - beatsDone, TOTAL, combo, `得分 ${score} · 拍 ${beatsDone}/${TOTAL}`);

        // 左右双轨靶环
        [280, 620].forEach((cx, idx) => {
          ctx.strokeStyle = PAL.ink; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(cx, 280, 36, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = PAL.paper;
          ctx.beginPath(); ctx.arc(cx, 280, 32, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = PAL.ink; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(idx === 0 ? '左区' : '右区', cx, 285);
        });
        ctx.lineWidth = 1;

        if (activeBeat) {
          const cx = activeBeat.side === 'left' ? 280 : 620;
          ctx.strokeStyle = beatsDone > 14 ? PAL.red : PAL.gold;
          ctx.lineWidth = 6;
          ctx.beginPath(); ctx.arc(cx, 280, activeBeat.r, 0, Math.PI * 2); ctx.stroke();
          ctx.lineWidth = 1;
        }
        if (beatsDone > 14) {
          drawPixelBox(ctx, 360, 68, 180, 30, PAL.red);
          ctx.fillStyle = '#fff'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('安可加速段!', 450, 88);
        }
        ctx.fillStyle = PAL.ink; ctx.font = '13px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('金圈收缩进黑圈时按空格键或点击画面即可打拍', W/2, H - 36);
      },
      onDown(){ judge(); },
      onKey(k, down){ if (down && (k === ' ' || k === 'Spacebar')) judge(); }
    };
  }

  // 4. 飞麦大作战：抛物线传麦 + 摄影师障碍 + 金星双倍 + 相邻连传
  function makePassMicGame(fx, finish){
    let timeLeft = 30, hits = 0, score = 0, combo = 0, spawnT = 0;
    let mic = null; // { sx, sy, tx, ty, t, dur, target }
    let targets = [];
    let blocker = { x: 450, y: 260, dir: 1, active: true };
    let lastZone = -1;

    function spawnTarget(){
      if (targets.length >= 3) return;
      const zone = (Math.random() * 3)|0;
      const tx = 170 + zone * 280 + (Math.random() * 80 - 40);
      const ty = 175 + Math.random() * 210;
      targets.push({ x: tx, y: ty, zone, star: Math.random() < 0.3, ttl: 3.2 });
    }
    spawnTarget();

    return {
      update(dt){
        timeLeft -= dt;
        spawnT += dt;
        if (spawnT > 1.05) { spawnT = 0; spawnTarget(); }

        blocker.x += blocker.dir * 125 * dt;
        if (blocker.x > 680 || blocker.x < 220) blocker.dir *= -1;

        for (let i = targets.length - 1; i >= 0; i--) {
          targets[i].ttl -= dt;
          if (targets[i].ttl <= 0) targets.splice(i, 1);
        }

        if (mic) {
          mic.t += dt / mic.dur;
          const u = Math.min(1, mic.t);
          const mx = mic.sx + (mic.tx - mic.sx) * u;
          const my = mic.sy + (mic.ty - mic.sy) * u - Math.sin(u * Math.PI) * 110;
          // 撞到半路摄影师
          if (u > 0.2 && u < 0.85 && Math.abs(mx - blocker.x) < 34 && Math.abs(my - blocker.y) < 38) {
            mic = null; combo = 0;
            SFX.miss(); fx.bump(5);
            fx.text(blocker.x, blocker.y - 34, '被摄影师挡住了!', PAL.red);
          } else if (u >= 1) {
            const tgt = mic.target;
            const bonus = (tgt.star ? 2 : 1) * (lastZone >= 0 && Math.abs(lastZone - tgt.zone) === 1 ? 2 : 1);
            lastZone = tgt.zone;
            hits++; combo++; score += 10 * bonus;
            SFX.hit(combo);
            fx.burst(tgt.x, tgt.y, tgt.star ? PAL.gold : PAL.green, 12);
            fx.text(tgt.x, tgt.y - 26, bonus > 1 ? `接力×${bonus}!` : '+1', PAL.green);
            mic = null;
          }
        }

        if (timeLeft <= 0) {
          const ok = hits >= 10;
          finish(ok, ok ? '全场接力传麦成功' : '传麦次数还差一点', `成功传麦 ${hits} 次，得分 ${score}`, score);
        }
      },
      draw(ctx){
        drawPixelStageBg(ctx);
        drawHUD(ctx, '飞麦大作战', timeLeft, 30, combo, `传麦 ${hits}/10 · ${score}分`);

        // 障碍物：起身摄影师
        drawPixelBox(ctx, blocker.x - 24, blocker.y - 28, 48, 56, '#3B3A36');
        ctx.fillStyle = PAL.gold; ctx.fillRect(blocker.x - 10, blocker.y - 12, 20, 14);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('摄影师', blocker.x, blocker.y + 42);

        // 举手听众
        for (const t of targets) {
          drawPixelBox(ctx, t.x - 28, t.y - 28, 56, 56, t.star ? PAL.gold : PAL.paper);
          ctx.fillStyle = PAL.ink; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(t.star ? '★提问' : '举手', t.x, t.y + 5);
        }

        // 飞行中的话筒
        if (mic) {
          const u = Math.min(1, mic.t);
          const mx = mic.sx + (mic.tx - mic.sx) * u;
          const my = mic.sy + (mic.ty - mic.sy) * u - Math.sin(u * Math.PI) * 110;
          ctx.fillStyle = PAL.red;
          ctx.fillRect(mx - 8, my - 14, 16, 22);
          ctx.fillStyle = PAL.ink;
          ctx.fillRect(mx - 4, my + 8, 8, 12);
        }

        ctx.fillStyle = PAL.ink; ctx.font = '13px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('点击举手听众抛出话筒；避开摄影师，相邻区接力与 ★ 嘉宾双倍计分', W/2, H - 36);
      },
      onDown(x, y){
        if (mic) return;
        for (let i = targets.length - 1; i >= 0; i--) {
          const t = targets[i];
          if (Math.abs(x - t.x) < 34 && Math.abs(y - t.y) < 34) {
            targets.splice(i, 1);
            SFX.click();
            mic = { sx: 450, sy: 495, tx: t.x, ty: t.y, t: 0, dur: 0.36, target: t };
            return;
          }
        }
      }
    };
  }

  // 5. 金句拼装师：真实按序拼句 + 错别字干扰 + 磁铁/慢动作道具
  function makeCatchGame(fx, finish){
    const PHRASES = ['胸怀大局无私奉献', '青春向党挺膺担当', '微言之中自有大义'];
    const DECOYS = ['摸', '鱼', '水', '错', '乱', '晃'];
    let pIdx = 0, charIdx = 0, completed = 0, totalCorrect = 0, timeLeft = 30;
    let basketX = 450, slowTimer = 0, magnetTimer = 0, spawnAcc = 0, combo = 0;
    const drops = [];

    function spawnDrop(){
      const phrase = PHRASES[pIdx % PHRASES.length];
      const needChar = phrase[charIdx];
      const r = Math.random();
      let kind = 'char', ch = needChar;
      if (r < 0.14) { kind = 'magnet'; ch = '磁铁'; }
      else if (r < 0.24) { kind = 'slow'; ch = '减速'; }
      else if (r < 0.50) { kind = 'decoy'; ch = DECOYS[(Math.random() * DECOYS.length)|0]; }
      drops.push({
        x: 90 + Math.random() * (W - 180),
        y: 80,
        vy: (155 + Math.random() * 55),
        kind, ch
      });
    }

    return {
      update(dt){
        timeLeft -= dt;
        if (slowTimer > 0) slowTimer -= dt;
        if (magnetTimer > 0) magnetTimer -= dt;
        spawnAcc += dt;
        if (spawnAcc > 0.58) { spawnAcc = 0; spawnDrop(); }

        const phrase = PHRASES[pIdx % PHRASES.length];
        const needChar = phrase[charIdx];
        const speedMul = slowTimer > 0 ? 0.5 : 1;

        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          d.y += d.vy * speedMul * dt;
          if (magnetTimer > 0 && d.kind === 'char' && d.ch === needChar) {
            d.x += (basketX - d.x) * 4.5 * dt;
          }
          if (d.y >= 460 && d.y <= 505 && Math.abs(d.x - basketX) < 56) {
            drops.splice(i, 1);
            if (d.kind === 'magnet') {
              magnetTimer = 5; SFX.power(); fx.text(basketX, 435, '磁铁吸字 5s!', PAL.gold);
            } else if (d.kind === 'slow') {
              slowTimer = 5; SFX.power(); fx.text(basketX, 435, '全场慢动作 5s!', PAL.blue);
            } else if (d.kind === 'char' && d.ch === needChar) {
              charIdx++; totalCorrect++; combo++;
              SFX.hit(combo); fx.burst(basketX, 468, PAL.green, 10);
              if (charIdx >= phrase.length) {
                completed++; pIdx++; charIdx = 0;
                SFX.power(); fx.bump(6);
                fx.burst(450, 260, PAL.gold, 28);
                fx.text(450, 240, `整句拼成: ${phrase}`, PAL.red);
              }
            } else {
              combo = 0; SFX.miss(); fx.bump(4);
              fx.text(basketX, 435, '接错字了!', PAL.red);
            }
            continue;
          }
          if (d.y > H - 25) drops.splice(i, 1);
        }

        if (timeLeft <= 0 || completed >= 2) {
          const ok = completed >= 2 || totalCorrect >= 10;
          finish(ok, ok ? '金句一字不差接稳了' : '还没凑齐整句金句', `完整拼出 ${completed} 句，累计接对 ${totalCorrect} 个序字`, completed * 100 + totalCorrect * 12);
        }
      },
      draw(ctx){
        drawPixelStageBg(ctx);
        drawHUD(ctx, '金句拼装师', timeLeft, 30, combo, `已拼 ${completed} 句 · 接对 ${totalCorrect} 字`);

        // 顶部待拼字槽
        const phrase = PHRASES[pIdx % PHRASES.length];
        const startX = W/2 - phrase.length * 24;
        for (let i = 0; i < phrase.length; i++) {
          const bx = startX + i * 48;
          const done = i < charIdx, cur = i === charIdx;
          drawPixelBox(ctx, bx, 56, 42, 42, done ? PAL.green : cur ? PAL.gold : PAL.paper);
          ctx.fillStyle = done ? '#fff' : PAL.ink;
          ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(phrase[i], bx + 21, 84);
        }

        // 掉落物
        for (const d of drops) {
          const bg = d.kind === 'magnet' ? PAL.gold : d.kind === 'slow' ? PAL.blue : d.kind === 'decoy' ? '#D6CFC2' : PAL.paper;
          drawPixelBox(ctx, d.x - 22, d.y - 22, 44, 44, bg);
          ctx.fillStyle = d.kind === 'slow' ? '#fff' : PAL.ink;
          ctx.font = d.ch.length > 1 ? 'bold 13px sans-serif' : 'bold 22px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(d.ch, d.x, d.y + 7);
        }

        // 托盘
        drawPixelBox(ctx, basketX - 50, 470, 100, 26, PAL.red);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(magnetTimer > 0 ? '磁吸接字盘' : '按序接字', basketX, 488);
      },
      onMove(x){ basketX = Math.max(85, Math.min(W - 85, x)); },
      onKey(k, down){
        if (!down) return;
        if (k === 'ArrowLeft' || k === 'a' || k === 'A') basketX = Math.max(85, basketX - 42);
        if (k === 'ArrowRight' || k === 'd' || k === 'D') basketX = Math.min(W - 85, basketX + 42);
      }
    };
  }

  // 6. 提词快手：大屏历史关键词提示 + 四张幻灯片缩略图救场
  function makeFlipGame(fx, finish){
    const SLIDES = [
      { id: 0, title: '1956 西迁专列', tag: '交通大学西迁', icon: '🚂', color: '#9E2B25' },
      { id: 1, title: '延安南沟苹果', tag: '绿水青山答卷', icon: '🍎', color: '#5D8A58' },
      { id: 2, title: '1927 建军百年', tag: '赓续红色血脉', icon: '🚩', color: '#B44332' },
      { id: 3, title: '筑言计划十三期', tag: '宣讲骨干培训', icon: '🎙️', color: '#3F628F' },
      { id: 4, title: '新质生产力', tag: '科创报国专题', icon: '⚡', color: '#C68B24' },
      { id: 5, title: '星火约讲平台', tag: '全校宣讲调度', icon: '📜', color: '#6B4423' }
    ];
    let timeLeft = 30, hits = 0, score = 0, combo = 0;
    let target = null, choices = [];

    function nextRound(){
      const pool = SLIDES.slice().sort(() => Math.random() - 0.5);
      choices = pool.slice(0, 4);
      target = choices[(Math.random() * 4)|0];
    }
    nextRound();

    return {
      update(dt){
        timeLeft -= dt;
        if (timeLeft <= 0) {
          const ok = hits >= 10;
          finish(ok, ok ? '大屏卡壳完美救场' : '翻页速度还可以更快', `累计救场 ${hits} 次，得分 ${score}`, score);
        }
      },
      draw(ctx){
        drawPixelStageBg(ctx);
        drawHUD(ctx, '提词快手', timeLeft, 30, combo, `救场 ${hits}/10 · ${score}分`);

        // 顶部大屏提词框
        drawPixelBox(ctx, 210, 62, 480, 128, '#1E1B18', PAL.gold);
        ctx.fillStyle = PAL.gold; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(combo >= 4 ? '脱稿飞驰模式 · 双倍积分!' : '大屏卡壳! 请立刻翻出对应幻灯片:', 450, 96);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 28px sans-serif';
        ctx.fillText(`${target.icon}  ${target.tag}`, 450, 146);

        // 4 张缩略图按钮
        choices.forEach((s, i) => {
          const bx = 95 + i * 185, by = 240, bw = 160, bh = 210;
          drawPixelBox(ctx, bx, by, bw, bh, PAL.paper);
          ctx.fillStyle = s.color;
          ctx.fillRect(bx + 12, by + 14, bw - 24, 92);
          ctx.font = '40px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(s.icon, bx + bw/2, by + 76);
          ctx.fillStyle = PAL.ink; ctx.font = 'bold 15px sans-serif';
          ctx.fillText(s.title, bx + bw/2, by + 148);
          ctx.fillStyle = '#666'; ctx.font = '12px sans-serif';
          ctx.fillText(`按 [${i + 1}] 或点击`, bx + bw/2, by + 184);
        });
      },
      onDown(x, y){
        for (let i = 0; i < 4; i++) {
          const bx = 95 + i * 185, by = 240;
          if (x >= bx && x <= bx + 160 && y >= by && y <= by + 210) {
            this.pick(i);
            return;
          }
        }
      },
      onKey(k, down){
        if (!down) return;
        const idx = ['1','2','3','4'].indexOf(k);
        if (idx >= 0) this.pick(idx);
      },
      pick(idx){
        const c = choices[idx];
        if (!c) return;
        const bx = 175 + idx * 185;
        if (c.id === target.id) {
          combo++; hits++;
          const pts = combo >= 4 ? 20 : 10;
          score += pts;
          SFX.hit(combo); fx.burst(bx, 310, PAL.green, 12);
          fx.text(bx, 224, `+${pts}`, PAL.green);
          nextRound();
        } else {
          combo = 0; score = Math.max(0, score - 5);
          SFX.miss(); fx.bump(4);
          fx.text(bx, 224, '翻错了!', PAL.red);
        }
      }
    };
  }

  const FACTORIES = {
    attention: makeAttentionGame,
    mic: makeMicGame,
    clap: makeClapGame,
    passmic: makePassMicGame,
    catch: makeCatchGame,
    flip: makeFlipGame
  };

  /* ---------------- 街机外框与生命周期管理 ---------------- */
  let root = null, canvas = null, ctx = null, raf = 0, lastTs = 0;
  let mode = 'closed'; // closed | menu | playing | result
  let activeGame = null, activeMeta = null, fx = null, closeCb = null, badgeCb = null;

  function ensureDOM(){
    if (root) return;
    const style = document.createElement('style');
    style.textContent = `
      .sg2-mask{position:fixed;inset:0;z-index:9990;background:rgba(30,27,24,.72);display:none;align-items:center;justify-content:center;padding:14px;font-family:"Microsoft YaHei",system-ui,sans-serif}
      .sg2-mask.on{display:flex}
      .sg2-box{width:min(940px,100%);background:#F7F4EC;border:4px solid #1E1B18;box-shadow:8px 8px 0 #1E1B18;padding:16px;color:#1E1B18;position:relative;max-height:94vh;overflow:auto}
      .sg2-top{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:3px solid #1E1B18;padding-bottom:10px;margin-bottom:12px}
      .sg2-top h2{margin:0;font-size:20px;color:#9E2B25}
      .sg2-btns{display:flex;gap:8px;align-items:center}
      .sg2-btn{background:#F7F4EC;border:2px solid #1E1B18;box-shadow:2px 2px 0 #1E1B18;padding:5px 12px;font-size:13px;font-weight:700;cursor:pointer;color:#1E1B18}
      .sg2-btn:active{transform:translate(1px,1px);box-shadow:1px 1px 0 #1E1B18}
      .sg2-btn.pri{background:#9E2B25;color:#fff}
      .sg2-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
      @media(max-width:720px){.sg2-grid{grid-template-columns:1fr}}
      .sg2-card{background:#fff;border:3px solid #1E1B18;box-shadow:4px 4px 0 #1E1B18;padding:12px;text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:6px}
      .sg2-card:hover{background:#FFF9EB}
      .sg2-card .tag{display:inline-block;font-size:11px;background:#EFE9DA;border:1px solid #1E1B18;padding:2px 6px;align-self:flex-start}
      .sg2-card .bdg{margin-top:auto;font-size:12px;font-weight:700;color:#5D8A58}
      .sg2-stage-wrap{position:relative;width:100%;aspect-ratio:900/560;background:#EFE9DA;border:3px solid #1E1B18}
      .sg2-stage-wrap canvas{width:100%;height:100%;display:block;image-rendering:pixelated;touch-action:none}
      .sg2-res{position:absolute;inset:0;background:rgba(30,27,24,.75);display:none;align-items:center;justify-content:center}
      .sg2-res.on{display:flex}
      .sg2-res-card{background:#F7F4EC;border:4px solid #1E1B18;box-shadow:6px 6px 0 #1E1B18;padding:22px 26px;text-align:center;max-width:420px}
      .sg2-res-card h3{margin:0 0 8px;font-size:22px}
      .sg2-res-card p{margin:0 0 16px;font-size:14px;line-height:1.6}
    `;
    document.head.appendChild(style);

    root = document.createElement('div');
    root.className = 'sg2-mask';
    root.innerHTML = `
      <div class="sg2-box">
        <div class="sg2-top">
          <h2 id="sg2Title">宣讲台试讲街机 · 六大像素玩法</h2>
          <div class="sg2-btns">
            <button type="button" class="sg2-btn" id="sg2Mute">音效：开</button>
            <button type="button" class="sg2-btn" id="sg2Back" style="display:none">返回选单</button>
            <button type="button" class="sg2-btn pri" id="sg2Close">关闭 (Esc)</button>
          </div>
        </div>
        <div id="sg2Menu" class="sg2-grid"></div>
        <div id="sg2Stage" class="sg2-stage-wrap" style="display:none">
          <canvas width="900" height="560"></canvas>
          <div class="sg2-res" id="sg2Res">
            <div class="sg2-res-card">
              <h3 id="sg2ResT"></h3>
              <p id="sg2ResD"></p>
              <div class="sg2-btns" style="justify-content:center">
                <button type="button" class="sg2-btn pri" id="sg2Retry">再玩一次</button>
                <button type="button" class="sg2-btn" id="sg2Pick">换个游戏</button>
              </div>
            </div>
          </div>
        </div>
      </div>`;
    document.body.appendChild(root);
    canvas = root.querySelector('canvas');
    ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const toMenu = () => showMenu();
    root.querySelector('#sg2Close').onclick = () => closeArcade();
    root.querySelector('#sg2Back').onclick = toMenu;
    root.querySelector('#sg2Pick').onclick = toMenu;
    root.querySelector('#sg2Retry').onclick = () => activeMeta && startGame(activeMeta.id);
    root.querySelector('#sg2Mute').onclick = e => {
      SFX.muted = !SFX.muted;
      e.target.textContent = SFX.muted ? '音效：关' : '音效：开';
    };

    const getPos = ev => {
      const r = canvas.getBoundingClientRect();
      const pt = ev.touches ? ev.touches[0] : ev;
      return [(pt.clientX - r.left) * W / r.width, (pt.clientY - r.top) * H / r.height];
    };
    canvas.addEventListener('pointerdown', e => {
      if (mode !== 'playing' || !activeGame || !activeGame.onDown) return;
      const [x, y] = getPos(e);
      activeGame.onDown(x, y);
    });
    canvas.addEventListener('pointermove', e => {
      if (mode !== 'playing' || !activeGame || !activeGame.onMove) return;
      const [x, y] = getPos(e);
      activeGame.onMove(x, y);
    });
    addEventListener('pointerup', () => {
      if (mode === 'playing' && activeGame && activeGame.onUp) activeGame.onUp();
    });
    addEventListener('keydown', e => {
      if (mode === 'closed') return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (mode === 'playing' || mode === 'result') showMenu();
        else closeArcade();
        return;
      }
      if (mode === 'playing' && activeGame && activeGame.onKey) {
        if (e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault();
        activeGame.onKey(e.key, true);
      }
    }, true);
    addEventListener('keyup', e => {
      if (mode === 'playing' && activeGame && activeGame.onKey) activeGame.onKey(e.key, false);
    });
  }

  function showMenu(){
    cancelAnimationFrame(raf);
    activeGame = null;
    mode = 'menu';
    const badges = readBadges();
    root.querySelector('#sg2Title').textContent = '宣讲台试讲街机 · 六大像素玩法';
    root.querySelector('#sg2Back').style.display = 'none';
    root.querySelector('#sg2Stage').style.display = 'none';
    root.querySelector('#sg2Res').classList.remove('on');
    const menu = root.querySelector('#sg2Menu');
    menu.style.display = 'grid';
    menu.innerHTML = GAMES.map(g => {
      const b = badges[g.id];
      return `<button type="button" class="sg2-card" data-gid="${g.id}">
        <span class="tag">${g.tag}</span>
        <strong>${g.name}</strong>
        <span style="font-size:12px;color:#555;line-height:1.5">${g.desc}</span>
        <span class="bdg">${b && b.won ? `★ 已点亮「${g.badge}」` : `未点亮：${g.badge}`}</span>
      </button>`;
    }).join('');
    menu.querySelectorAll('[data-gid]').forEach(btn => {
      btn.onclick = () => { SFX.click(); startGame(btn.dataset.gid); };
    });
  }

  function startGame(id){
    const meta = GAMES.find(g => g.id === id);
    if (!meta || !FACTORIES[id]) return;
    cancelAnimationFrame(raf);
    activeMeta = meta;
    mode = 'playing';
    fx = new StageFX();
    root.querySelector('#sg2Title').textContent = `${meta.name} · ${meta.badge}`;
    root.querySelector('#sg2Menu').style.display = 'none';
    root.querySelector('#sg2Back').style.display = 'inline-block';
    root.querySelector('#sg2Stage').style.display = 'block';
    root.querySelector('#sg2Res').classList.remove('on');

    const finish = (won, title, detail, score) => {
      if (mode !== 'playing') return;
      mode = 'result';
      if (won) {
        SFX.win();
        const map = saveBadge(meta.id, score);
        if (badgeCb) badgeCb(map);
      } else {
        SFX.lose();
      }
      root.querySelector('#sg2ResT').textContent = won ? `过关！点亮「${meta.badge}」` : title;
      root.querySelector('#sg2ResD').textContent = won ? `${title} — ${detail}` : detail;
      root.querySelector('#sg2Res').classList.add('on');
    };

    activeGame = FACTORIES[id](fx, finish);
    lastTs = performance.now();
    const loop = ts => {
      if (mode !== 'playing') return;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      activeGame.update(dt);
      fx.update(dt);
      ctx.save();
      if (fx.shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * fx.shake, (Math.random() - 0.5) * fx.shake);
      }
      activeGame.draw(ctx);
      fx.draw(ctx);
      ctx.restore();
      if (mode === 'playing') raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }

  function openArcade(opts){
    ensureDOM();
    closeCb = opts && opts.onClose;
    badgeCb = opts && opts.onBadgesChange;
    root.classList.add('on');
    showMenu();
  }

  function closeArcade(){
    if (!root) return;
    cancelAnimationFrame(raf);
    activeGame = null;
    mode = 'closed';
    root.classList.remove('on');
    if (closeCb) closeCb();
  }

  window.SparkGamesV2 = {
    GAMES,
    readBadges,
    openArcade,
    closeArcade,
    startGame
  };
})();
