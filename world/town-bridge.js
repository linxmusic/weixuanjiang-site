/* 星火镇 · 真数据桥接层：把 Playground/小镇交互挂载点连回主站 SITE 与 XYAPI */
(function(){
  const BOOK_KEY = 'xyyj_bookings_v1';

  const FORM_TOPICS = (window.SITE && Array.isArray(window.SITE.formTopics) && window.SITE.formTopics.length) ? window.SITE.formTopics : [
    '主题一：习近平新时代中国特色社会主义思想的生动实践',
    '主题二：西迁精神永放光芒',
    '主题三：庆祝中国人民解放军建军100周年',
    '主题四：西安交通大学建校130周年暨西迁70周年',
    '主题五：弘扬伟大抗战精神',
    '主题六：铸就精神丰碑，奔赴复兴伟业',
    '主题七：铸牢中华民族共同体意识',
    '主题八：全面从严治党',
    '主题九：党的二十届四中全会精神',
    '主题十：新质生产力',
    '主题十一：宣讲技能培训',
    '主题十二：“大先生”系列',
    '主题十三：传承“两弹一星”精神'
  ];

  let memBookings = [];
  function loadBookings(){
    try {
      const v = JSON.parse(localStorage.getItem(BOOK_KEY));
      if (Array.isArray(v)) return v;
    } catch(e){}
    return memBookings.slice();
  }
  function saveBookings(list){
    memBookings = list.slice();
    try { localStorage.setItem(BOOK_KEY, JSON.stringify(list)); } catch(e){}
  }
  function nextNo(list){
    const d = new Date();
    const ymd = '' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    const today = list.filter(x => (x.no || '').indexOf('XY' + ymd) === 0).length;
    return 'XY' + ymd + '-' + String(today + 1).padStart(3, '0');
  }
  function esc(s){
    return String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  function getSiteBranches(){
    if (window.SITE && Array.isArray(window.SITE.branches)) {
      return window.SITE.branches.map((b, i) => ({
        name: b.name,
        stat: `${b.sessions} 场 / ${b.people} 人次`,
        bio: b.bio,
        href: `../branch.html?b=${i}`
      }));
    }
    return [];
  }

  function getSiteReports(){
    if (window.SITE && Array.isArray(window.SITE.columns)) {
      const col = window.SITE.columns.find(c => c.name === '学生宣讲工作月报');
      if (col && Array.isArray(col.items)) {
        return col.items.map(it => ({ name: it.t, date: it.d, href: it.u }));
      }
    }
    return [];
  }

  let mask = null, body = null, titleEl = null, subEl = null;

  function ensureModal(){
    if (mask) return;
    const st = document.createElement('style');
    st.textContent = `
      .tb-mask{position:fixed;inset:0;z-index:9980;background:rgba(30,27,24,.68);display:none;align-items:center;justify-content:center;padding:16px;font-family:"Microsoft YaHei",system-ui,sans-serif}
      .tb-mask.on{display:flex}
      .tb-sheet{width:min(860px,100%);max-height:90vh;overflow:auto;background:#F7F4EC;border:4px solid #1E1B18;box-shadow:8px 8px 0 #1E1B18;padding:18px 20px;color:#1E1B18}
      .tb-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;border-bottom:3px solid #1E1B18;padding-bottom:10px;margin-bottom:14px}
      .tb-head h2{margin:0;font-size:22px;color:#9E2B25}
      .tb-head p{margin:4px 0 0;font-size:13px;color:#555}
      .tb-x{background:#9E2B25;color:#fff;border:2px solid #1E1B18;box-shadow:2px 2px 0 #1E1B18;padding:4px 12px;font-weight:700;cursor:pointer}
      .tb-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
      @media(max-width:680px){.tb-grid{grid-template-columns:1fr}}
      .tb-card{display:block;background:#fff;border:2px solid #1E1B18;box-shadow:3px 3px 0 #1E1B18;padding:12px;text-decoration:none;color:inherit;text-align:left;cursor:pointer}
      .tb-card:hover{background:#FFF8E8}
      .tb-card b{display:block;font-size:15px;margin-bottom:4px}
      .tb-card span{display:block;font-size:12px;color:#555;line-height:1.5}
      .tb-card em{display:inline-block;margin-top:6px;font-style:normal;font-size:12px;color:#9E2B25;font-weight:700}
      .tb-form .row{margin-bottom:12px}
      .tb-form .two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
      @media(max-width:640px){.tb-form .two{grid-template-columns:1fr}}
      .tb-form label.lab{display:block;font-size:13px;font-weight:700;margin-bottom:4px}
      .tb-form input[type="text"],.tb-form input[type="date"],.tb-form input[type="time"],.tb-form textarea{width:100%;box-sizing:border-box;padding:8px 10px;border:2px solid #1E1B18;background:#fff;font-size:14px}
      .tb-form .bad input,.tb-form .bad textarea,.tb-form .bad .checks{border-color:#9E2B25;background:#FFF2F0}
      .tb-form .err{display:none;color:#9E2B25;font-size:12px;margin-top:3px}
      .tb-form .bad .err{display:block}
      .tb-form .checks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;border:2px solid #1E1B18;background:#fff;padding:8px}
      @media(max-width:640px){.tb-form .checks{grid-template-columns:1fr}}
      .tb-form .checks label{font-size:12px;display:flex;align-items:flex-start;gap:6px;cursor:pointer}
      .tb-submit{background:#9E2B25;color:#fff;border:3px solid #1E1B18;box-shadow:4px 4px 0 #1E1B18;padding:10px 22px;font-size:15px;font-weight:700;cursor:pointer}
      .tb-done{background:#fff;border:3px solid #5D8A58;padding:16px;line-height:1.8}
    `;
    document.head.appendChild(st);

    mask = document.createElement('div');
    mask.className = 'tb-mask';
    mask.innerHTML = `
      <div class="tb-sheet">
        <div class="tb-head">
          <div><h2 id="tbTitle"></h2><p id="tbSub"></p></div>
          <button type="button" class="tb-x" id="tbClose">关闭</button>
        </div>
        <div id="tbBody"></div>
      </div>`;
    document.body.appendChild(mask);
    body = mask.querySelector('#tbBody');
    titleEl = mask.querySelector('#tbTitle');
    subEl = mask.querySelector('#tbSub');
    mask.querySelector('#tbClose').onclick = closeModal;
    mask.addEventListener('click', e => { if (e.target === mask) closeModal(); });
    addEventListener('keydown', e => {
      if (e.key === 'Escape' && mask.classList.contains('on')) closeModal();
    });
  }

  function closeModal(){
    if (mask) mask.classList.remove('on');
  }

  function renderBooking(presetTopic){
    titleEl.textContent = '预约中心 · 填写宣讲预约';
    subEl.textContent = '西安交通大学学生微宣讲团 · 至少提前三天预约 · 真实接入主站台账';
    const defDate = new Date();
    defDate.setDate(defDate.getDate() + 4);
    const defStr = defDate.toISOString().slice(0, 10);

    body.innerHTML = `
      <form class="tb-form" id="tbBookForm" novalidate>
        <div class="two">
          <div class="row" data-k="org"><label class="lab">所在集体（全称）*</label><input type="text" name="org" placeholder="例：南洋书院微电子2505团支部"><div class="err">请填写不少于 2 字的单位名称</div></div>
          <div class="row" data-k="name"><label class="lab">联系人姓名 *</label><input type="text" name="name" placeholder="请填写您的姓名"><div class="err">请填写联系人姓名</div></div>
        </div>
        <div class="two">
          <div class="row" data-k="tel"><label class="lab">手机号码 *</label><input type="text" name="tel" placeholder="11 位手机号"><div class="err">请填写有效的 11 位手机号码</div></div>
          <div class="row" data-k="phone"><label class="lab">微信号（用于加好友建群）*</label><input type="text" name="phone" placeholder="4-30 位微信号"><div class="err">请填写 4-30 位微信号</div></div>
        </div>
        <div class="two">
          <div class="row" data-k="audience"><label class="lab">宣讲对象 *</label><input type="text" name="audience" placeholder="例：支部全体团员"><div class="err">请填写宣讲对象</div></div>
          <div class="row" data-k="people"><label class="lab">听众人数 *</label><input type="text" name="people" placeholder="例：45"><div class="err">请填写正整数人数</div></div>
        </div>
        <div class="two">
          <div class="row" data-k="date"><label class="lab">预约日期与时间段 *</label>
            <div class="two"><input type="date" name="date" value="${defStr}"><div style="display:flex;gap:4px;align-items:center"><input type="time" name="time" value="14:00"><span>-</span><input type="time" name="time2" value="15:00"></div></div>
            <div class="err">须至少提前 3 天且结束时间晚于开始时间</div>
          </div>
          <div class="row" data-k="dur"><label class="lab">宣讲时长要求 *</label><input type="text" name="dur" value="25 分钟左右" placeholder="例：20 分钟左右"><div class="err">请填写时长要求</div></div>
        </div>
        <div class="two">
          <div class="row" data-k="place"><label class="lab">方式与地点 *</label>
            <div style="margin-bottom:6px;font-size:13px"><label><input type="radio" name="mode" value="线下" checked> 线下宣讲</label> <label style="margin-left:12px"><input type="radio" name="mode" value="线上"> 线上宣讲</label></div>
            <input type="text" name="place" placeholder="例：兴庆校区主楼 B 座 204；未定可填「暂无」">
            <div class="err">请填写地点或会议号（未定可填「暂无」）</div>
          </div>
          <div class="row"><label class="lab">预计讲师人数</label>
            <div style="padding-top:6px;font-size:13px">
              <label><input type="radio" name="teachers" value="1 人" checked> 1 人</label>
              <label style="margin-left:10px"><input type="radio" name="teachers" value="2 人"> 2 人</label>
              <label style="margin-left:10px"><input type="radio" name="teachers" value="3 人"> 3 人</label>
              <label style="margin-left:10px"><input type="radio" name="teachers" value="更多"> 更多</label>
            </div>
          </div>
        </div>
        <div class="row" data-k="topics">
          <label class="lab">意向宣讲主题（可多选）*</label>
          <div class="checks">${FORM_TOPICS.map(t => `<label><input type="checkbox" name="topics" value="${esc(t)}"${presetTopic && t.indexOf(presetTopic) >= 0 ? ' checked' : ''}><span>${esc(t)}</span></label>`).join('')}</div>
          <div class="err">请至少选择一个宣讲主题</div>
        </div>
        <div class="row"><label class="lab">备注</label><textarea name="note" rows="2" placeholder="其他要求可写在这里（选填）"></textarea></div>
        <button type="submit" class="tb-submit">提交真实预约单</button>
      </form>
      <div style="margin-top:14px;padding-top:12px;border-top:2px dashed #1E1B18;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <span style="font-size:12px;color:#555">想体验宣培中心日常调度？</span>
        <button type="button" class="tb-x" style="background:#5D8A58" id="tbTryDispatch">顺手挑战：全校派单大作战 ›</button>
      </div>`;
    const dispBtn = body.querySelector('#tbTryDispatch');
    if (dispBtn) dispBtn.onclick = () => { closeModal(); if (window.SparkExtraModes) window.SparkExtraModes.openDispatchGame(); };

    const form = body.querySelector('#tbBookForm');
    form.onsubmit = e => {
      e.preventDefault();
      const val = k => (form.elements[k].value || '').trim();
      let ok = true;
      const check = (k, pass) => {
        const el = form.querySelector(`[data-k="${k}"]`);
        if (el) el.classList.toggle('bad', !pass);
        if (!pass) ok = false;
      };
      const topicsRaw = [...form.querySelectorAll('[name="topics"]:checked')].map(x => x.value);
      const topics = topicsRaw.map(t => t.replace(/^主题[一二三四五六七八九十]+：/, ''));
      const d3 = new Date(); d3.setHours(0,0,0,0); d3.setDate(d3.getDate() + 3);
      const earliest = d3.toISOString().slice(0, 10);

      check('org', val('org').length >= 2);
      check('name', val('name').length >= 1);
      check('tel', /^1[3-9]\d{9}$/.test(val('tel')));
      check('phone', /^[A-Za-z0-9_-]{4,30}$/.test(val('phone')));
      check('audience', val('audience').length >= 2);
      check('people', /^\d{1,4}$/.test(val('people')) && +val('people') > 0);
      check('date', !!val('date') && val('date') >= earliest && !!val('time') && !!val('time2') && val('time2') > val('time'));
      check('dur', val('dur').length >= 1);
      check('place', val('place').length >= 2);
      check('topics', topics.length >= 1);
      if (!ok) return;

      const list = loadBookings();
      const rec = {
        no: nextNo(list),
        org: val('org'), name: val('name'), tel: val('tel'), phone: val('phone'),
        speaker: '',
        audience: val('audience'), people: val('people'),
        date: val('date'), time: val('time'), time2: val('time2'),
        teachers: form.elements['teachers'].value,
        dur: val('dur'), mode: form.elements['mode'].value,
        topic: topics.join('、'), topics, topicsRaw,
        place: val('place'), note: val('note'),
        status: '待受理',
        created: new Date().toISOString()
      };
      list.unshift(rec);
      saveBookings(list);
      if (window.XYAPI && window.XYAPI.on) {
        window.XYAPI.createBooking(rec).catch(()=>{});
      }
      window.dispatchEvent(new CustomEvent('booking-submitted', { detail: rec }));
      body.innerHTML = `<div class="tb-done">
        <h3 style="margin:0 0 8px;color:#5D8A58">预约已提交</h3>
        <div>单号：<b>${esc(rec.no)}</b>（已同步写入主站本地台账 <code>xyyj_bookings_v1</code>）</div>
        <div>单位：${esc(rec.org)} · 日期：${esc(rec.date)} ${esc(rec.time)}-${esc(rec.time2)}</div>
        <div>主题：${esc(rec.topic)}</div>
        <p style="margin:10px 0 0;font-size:13px;color:#555">工作人员会通过微信 ${esc(rec.phone)} 与您联系确认时间与地点。</p>
      </div>`;
    };
  }

  function open(id, detail){
    if (id === 'stage') {
      if (window.SparkGamesV2) {
        window.SparkGamesV2.openArcade({
          onBadgesChange: map => {
            if (window.sparkTownAPI && window.sparkTownAPI.refreshBadges) {
              window.sparkTownAPI.refreshBadges(map);
            }
          }
        });
      }
      return;
    }
    ensureModal();
    if (id === 'booking') {
      renderBooking(detail && detail.presetTopic);
    } else if (id === 'topics') {
      titleEl.textContent = '课单馆 · 13 个可预约专题';
      subEl.textContent = '点击任意专题可直接带入预约中心勾选';
      body.innerHTML = `<div style="margin-bottom:12px;display:flex;justify-content:flex-end">
        <button type="button" class="tb-x" style="background:#3F628F" id="tbTryCard">体验磨稿工坊（策略卡牌） ›</button>
      </div><div class="tb-grid">${FORM_TOPICS.map(t => {
        const clean = t.replace(/^主题[一二三四五六七八九十]+：/, '');
        return `<button type="button" class="tb-card" data-tp="${esc(clean)}"><b>${esc(t)}</b><span>每场 15–30 分钟，可单人或多人合讲</span><em>按此主题预约 ›</em></button>`;
      }).join('')}</div>`;
      const cardBtn = body.querySelector('#tbTryCard');
      if (cardBtn) cardBtn.onclick = () => { closeModal(); if (window.SparkExtraModes) window.SparkExtraModes.openCardGame(); };
      body.querySelectorAll('[data-tp]').forEach(btn => {
        btn.onclick = () => renderBooking(btn.dataset.tp);
      });
    } else if (id === 'branches') {
      const list = getSiteBranches();
      titleEl.textContent = `分团街 · ${list.length || 12} 支宣讲分团`;
      subEl.textContent = '数据实时读取自交付站 site.js，点击查看各分团逐月台账';
      body.innerHTML = list.length
        ? `<div class="tb-grid">${list.map(b => `<a class="tb-card" href="${esc(b.href)}" target="_blank" rel="noopener"><b>${esc(b.name)}</b><span>${esc(b.stat)} · ${esc(b.bio)}</span><em>查看分团主页 ›</em></a>`).join('')}</div>`
        : `<p>当前沙盒未加载到 site.js 分团数据。</p>`;
    } else if (id === 'reports') {
      const list = getSiteReports();
      titleEl.textContent = `月报馆 · 近一年工作月报（${list.length} 期）`;
      subEl.textContent = '数据实时读取自交付站 site.js，点击直达公众号原文';
      body.innerHTML = list.length
        ? `<div class="tb-grid">${list.map(r => `<a class="tb-card" href="${esc(r.href)}" target="_blank" rel="noopener"><b>${esc(r.name)}</b><span>发布日期：${esc(r.date)}</span><em>阅读公众号原文 ›</em></a>`).join('')}</div>`
        : `<p>当前沙盒未加载到 site.js 月报数据。</p>`;
    }
    mask.classList.add('on');
  }

  window.addEventListener('town-interact', e => {
    const d = (e && e.detail) || {};
    if (d.id) open(d.id, d);
  });

  window.TownBridge = { open, closeModal };
})();
