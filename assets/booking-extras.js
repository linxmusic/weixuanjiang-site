/* 全站共用增强模块：星火镇实景入口卡 + 三步智能选课推荐 + 预约回执/日历/群文案 */
(function(){
  const BADGE_KEY = 'xyyj_games';
  const MAPS_KEY = 'xyyj_maps';

  function esc(s){
    return String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  function getBadgeStats(){
    let stageWon = 0, nangou = 0, relics = 0, stamps = 0, title = '见习宣讲员';
    try {
      const g = JSON.parse(localStorage.getItem(BADGE_KEY) || '{}');
      if (Array.isArray(g)) stageWon = g.length;
      else if (g && typeof g === 'object') stageWon = Object.keys(g).filter(k => g[k] && g[k].won).length;
    } catch(e){}
    try {
      const c = JSON.parse(localStorage.getItem('xyyj_career_v1') || '{}');
      const xp = Number(c.xp || 0);
      if (xp >= 480) title = '星火领航员';
      else if (xp >= 280) title = '金牌主讲人';
      else if (xp >= 120) title = '骨干宣讲人';
      nangou = Object.values(c.nangouSteps || {}).filter(Boolean).length;
      relics = Object.values(c.armyRelics || {}).filter(Boolean).length;
      stamps = Array.isArray(c.branchStamps) ? c.branchStamps.length : 0;
    } catch(e){}
    return { stageWon, nangou, relics, stamps, title };
  }

  /* 1. 星火镇 2.5D 像素漫游大展示卡 */
  function renderTownBanner(el){
    if (!el) return;
    const { stageWon, nangou, relics, stamps, title } = getBadgeStats();
    el.innerHTML = `
      <div style="border:2px solid #1E1B18;background:#F7F4EC;display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));box-shadow:6px 6px 0 #1E1B18;overflow:hidden;margin:28px 0">
        <a href="world/index.html" style="display:block;position:relative;min-height:220px;background:#2D1B10;overflow:hidden">
          <img src="assets/img/world-preview.jpg" alt="星火镇 2.5D 等距像素漫游实景" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block">
          <span style="position:absolute;left:12px;top:12px;background:#9E2B25;color:#fff;font-size:12px;font-weight:700;padding:4px 10px;border:2px solid #1E1B18">统一大世界 · 3 大地图 + 4 室内场馆</span>
        </a>
        <div style="padding:22px 24px;display:flex;flex-direction:column;justify-content:space-between;gap:12px;color:#1E1B18">
          <div>
            <div style="font-size:12px;color:#9E2B25;font-weight:700;letter-spacing:.06em;margin-bottom:6px">SPARK TOWN · 宣讲人成长大世界</div>
            <h3 style="margin:0 0 8px;font-size:24px;line-height:1.25;font-family:inherit">星火镇 · 宣讲漫游世界</h3>
            <p style="margin:0;font-size:14px;line-height:1.7;color:#4C463E">在同一套 2.5D 像素引擎里漫游兴庆主城、延安南沟梯田山谷、建军百年（1927–2027）时空长廊与四间主题场馆，采风、收集信物、打卡十二分团印章。</p>
          </div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;justify-content:space-between">
            <span style="font-size:12px;background:#EFE9DA;border:1px solid #1E1B18;padding:4px 10px">${esc(title)} · 舞台${stageWon}/6 · 南沟${nangou}/4 · 信物${relics}/5 · 印章${stamps}/12</span>
            <a href="world/index.html" style="background:#9E2B25;color:#fff;border:2px solid #1E1B18;box-shadow:3px 3px 0 #1E1B18;padding:8px 18px;font-size:14px;font-weight:700;text-decoration:none">进入星火镇 ›</a>
          </div>
        </div>
      </div>`;
  }

  /* 2. 三步问答式「智能选课推荐器」 */
  function openMatcher(onPickTopic){
    let mask = document.getElementById('xyMatcherMask');
    if (!mask) {
      const st = document.createElement('style');
      st.textContent = `
        #xyMatcherMask{position:fixed;inset:0;z-index:9990;background:rgba(24,20,18,.68);display:none;align-items:center;justify-content:center;padding:16px;font-family:inherit}
        #xyMatcherMask.on{display:flex}
        .xm-box{width:min(560px,100%);background:#F7F4EC;border:3px solid #1E1B18;box-shadow:7px 7px 0 #1E1B18;padding:20px;color:#1E1B18;max-height:90vh;overflow:auto}
        .xm-hd{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #1E1B18;padding-bottom:10px;margin-bottom:14px}
        .xm-hd h3{margin:0;font-size:19px;color:#9E2B25}
        .xm-opts{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}
        @media(max-width:520px){.xm-opts{grid-template-columns:1fr}}
        .xm-opt{background:#fff;border:2px solid #1E1B18;padding:12px;text-align:left;cursor:pointer;font-size:14px;font-weight:600;color:#1E1B18}
        .xm-opt:hover{background:#FFF6DF}
        .xm-rec{border:2px solid #1E1B18;background:#fff;padding:12px 14px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:10px}
        .xm-btn{background:#9E2B25;color:#fff;border:2px solid #1E1B18;padding:7px 14px;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap}
      `;
      document.head.appendChild(st);
      mask = document.createElement('div');
      mask.id = 'xyMatcherMask';
      mask.innerHTML = `<div class="xm-box"><div class="xm-hd"><h3>智能选课推荐器</h3><button type="button" id="xmClose" style="background:none;border:2px solid #1E1B18;padding:2px 9px;cursor:pointer;font-weight:700">关闭</button></div><div id="xmBody"></div></div>`;
      document.body.appendChild(mask);
      mask.querySelector('#xmClose').onclick = () => mask.classList.remove('on');
      mask.addEventListener('click', e => { if (e.target === mask) mask.classList.remove('on'); });
    }
    const body = mask.querySelector('#xmBody');
    const ans = {};
    const STEPS = [
      { k: 'aud', q: '第一步：这场宣讲主要面向谁？', opts: ['本科新生团支部', '科研与工科党支部', '中小学研学团', '校外社区与企事业单位'] },
      { k: 'dur', q: '第二步：预计需要多长时间？', opts: ['15 分钟微宣讲', '30 分钟专题课', '45 分钟深度分享'] },
      { k: 'pref', q: '第三步：更希望侧重哪种内容？', opts: ['百年党史与强军脉络', '西迁精神与校史故事', '科创前沿与新质生产力', '基层实践与乡村振兴'] }
    ];
    function renderStep(i){
      if (i < STEPS.length) {
        const s = STEPS[i];
        body.innerHTML = `<div style="font-size:12px;color:#666">进度 ${i+1} / 3</div><p style="font-size:16px;font-weight:700;margin:6px 0">${s.q}</p><div class="xm-opts">${s.opts.map(o => `<button type="button" class="xm-opt" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>${i>0?`<button type="button" id="xmBack" style="background:none;border:0;color:#666;cursor:pointer;text-decoration:underline;font-size:13px">上一步</button>`:''}`;
        body.querySelectorAll('.xm-opt').forEach(b => b.onclick = () => { ans[s.k] = b.dataset.v; renderStep(i+1); });
        const bk = body.querySelector('#xmBack'); if (bk) bk.onclick = () => renderStep(i-1);
        return;
      }
      // 根据选择匹配专题
      const recs = [];
      if (ans.pref.includes('强军')) recs.push({ tp: '庆祝中国人民解放军建军100周年', br: '总团 / 彭康西迁之光宣讲团', why: '契合建军百年（1927–2027）主线' });
      if (ans.pref.includes('西迁') || ans.aud.includes('新生')) recs.push({ tp: '西迁精神永放光芒', br: '南洋西迁精神 / 崇实先锋宣讲团', why: '适合校史启蒙与精神传承' });
      if (ans.pref.includes('科创') || ans.aud.includes('科研')) recs.push({ tp: '新质生产力', br: '电信笃信 / 能动澎湃宣讲团', why: '紧贴工科科研与报国担当' });
      if (ans.pref.includes('实践') || ans.aud.includes('社区')) recs.push({ tp: '习近平新时代中国特色社会主义思想的生动实践', br: '马克思主义学院筑梦社 / 总团', why: '结合延安南沟等真实实践案例' });
      if (ans.aud.includes('中小学')) recs.push({ tp: '传承“两弹一星”精神', br: '宗濂星火 / 总团科普组', why: '故事性强，便于互动问答' });
      if (recs.length < 2) recs.push({ tp: '“大先生”系列', br: '学生微宣讲团总团', why: '榜样人物鲜活，受众面广' });
      body.innerHTML = `<div style="font-size:13px;color:#555;margin-bottom:12px">已按「${esc(ans.aud)} · ${esc(ans.dur)} · ${esc(ans.pref)}」匹配：</div>`
        + recs.slice(0, 3).map(r => `<div class="xm-rec"><div><b style="font-size:15px">${esc(r.tp)}</b><div style="font-size:12px;color:#666;margin-top:3px">推荐分团：${esc(r.br)} · ${esc(r.why)}</div></div><button type="button" class="xm-btn" data-pick="${esc(r.tp)}">选这个并预约</button></div>`).join('')
        + `<button type="button" id="xmRestart" style="background:none;border:0;color:#666;cursor:pointer;text-decoration:underline;font-size:13px;margin-top:6px">重新回答</button>`;
      body.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => {
        mask.classList.remove('on');
        if (onPickTopic) onPickTopic(b.dataset.pick);
      });
      body.querySelector('#xmRestart').onclick = () => renderStep(0);
    }
    mask.classList.add('on');
    renderStep(0);
  }

  /* 3. 提交成功页三大实用工具：回执 PNG / 手机日历 .ics / 微信群对接文案 */
  function drawReceiptPNG(rec){
    const cv = document.createElement('canvas');
    cv.width = 760; cv.height = 980;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#EFE9DA'; ctx.fillRect(0, 0, 760, 980);
    ctx.fillStyle = '#F7F4EC'; ctx.fillRect(36, 36, 688, 908);
    ctx.strokeStyle = '#1E1B18'; ctx.lineWidth = 6; ctx.strokeRect(36, 36, 688, 908);
    ctx.fillStyle = '#9E2B25'; ctx.fillRect(39, 39, 682, 130);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 34px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('西安交通大学学生微宣讲团', 380, 98);
    ctx.font = '20px "Microsoft YaHei", sans-serif';
    ctx.fillText('宣讲预约回执凭证', 380, 140);

    const rows = [
      ['预约单号', rec.no],
      ['预约单位', rec.org],
      ['联系人', `${rec.name}（${rec.tel || ''}）`],
      ['联系微信', rec.phone],
      ['宣讲对象', `${rec.audience || ''} · ${rec.people || ''} 人`],
      ['预约时间', `${rec.date} ${rec.time}–${rec.time2}`],
      ['方式地点', `${rec.mode || '线下'} · ${rec.place}`],
      ['时长讲师', `${rec.dur || ''} · 预计 ${rec.teachers || '1 人'}`],
      ['意向主题', rec.topic || '']
    ];
    ctx.textAlign = 'left';
    let y = 240;
    rows.forEach(([k, v]) => {
      ctx.fillStyle = '#6E675C'; ctx.font = 'bold 18px "Microsoft YaHei", sans-serif';
      ctx.fillText(k, 80, y);
      ctx.fillStyle = '#1E1B18'; ctx.font = 'bold 20px "Microsoft YaHei", sans-serif';
      const txt = String(v || '');
      ctx.fillText(txt.length > 26 ? txt.slice(0, 26) + '…' : txt, 200, y);
      ctx.fillStyle = '#DDD5C4'; ctx.fillRect(80, y + 20, 600, 2);
      y += 66;
    });

    // 红章
    ctx.save(); ctx.translate(580, 815); ctx.rotate(-0.15);
    ctx.strokeStyle = '#9E2B25'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 64, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#9E2B25'; ctx.font = 'bold 22px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('已登记待排', 0, -4);
    ctx.font = '14px sans-serif'; ctx.fillText(rec.no.slice(2, 10), 0, 22);
    ctx.restore();

    ctx.fillStyle = '#666'; ctx.font = '16px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('工作人员将通过微信与您对接具体安排。', 80, 880);
    const a = document.createElement('a');
    a.download = `宣讲预约回执-${rec.no}.png`;
    a.href = cv.toDataURL('image/png');
    a.click();
  }

  function downloadICS(rec){
    const d = (rec.date || '').replace(/-/g, '');
    const t1 = (rec.time || '14:00').replace(':', '') + '00';
    const t2 = (rec.time2 || '15:00').replace(':', '') + '00';
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//XJTU WeiXuanJiang//Booking//CN',
      'BEGIN:VEVENT',
      `UID:${rec.no}@weixuanjiang.xjtu`,
      `DTSTART:${d}T${t1}`,
      `DTEND:${d}T${t2}`,
      `SUMMARY:微宣讲：${rec.topic}`,
      `LOCATION:${rec.place || ''}`,
      `DESCRIPTION:预约单号 ${rec.no} | 单位 ${rec.org} | 联系人 ${rec.name}`,
      'BEGIN:VALARM',
      'TRIGGER:-PT30M',
      'ACTION:DISPLAY',
      'DESCRIPTION:30 分钟后开始微宣讲',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `宣讲日程-${rec.no}.ics`;
    a.click();
  }

  function renderSuccessTools(container, rec){
    if (!container || !rec) return;
    if (container.querySelector('.xy-suc-tools')) return;
    const wrap = document.createElement('div');
    wrap.className = 'xy-suc-tools';
    wrap.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:16px';
    const btnCss = 'background:#F7F4EC;color:#1E1B18;border:2px solid #1E1B18;box-shadow:2px 2px 0 #1E1B18;padding:8px 12px;font-size:13px;font-weight:700;cursor:pointer';
    const groupMsg = `【宣讲预约报备】单号 ${rec.no}\n单位：${rec.org}\n时间：${rec.date} ${rec.time}–${rec.time2}\n地点：${rec.mode || '线下'} · ${rec.place}\n人数：${rec.people} 人\n主题：${rec.topic}\n联系人：${rec.name}（微信 ${rec.phone}）`;
    wrap.innerHTML = `
      <button type="button" data-act="png" style="${btnCss};background:#9E2B25;color:#fff">保存回执凭证 PNG</button>
      <button type="button" data-act="ics" style="${btnCss}">加入手机日历 (.ics)</button>
      <button type="button" data-act="copy" style="${btnCss}">复制微信群对接文案</button>`;
    wrap.querySelector('[data-act="png"]').onclick = () => drawReceiptPNG(rec);
    wrap.querySelector('[data-act="ics"]').onclick = () => downloadICS(rec);
    wrap.querySelector('[data-act="copy"]').onclick = async e => {
      try { await navigator.clipboard.writeText(groupMsg); e.target.textContent = '已复制文案 ✓'; }
      catch(err){ prompt('请复制以下文案：', groupMsg); }
    };
    container.appendChild(wrap);
  }

  window.XYYJExtras = {
    getBadgeStats,
    renderTownBanner,
    openMatcher,
    renderSuccessTools
  };
})();
