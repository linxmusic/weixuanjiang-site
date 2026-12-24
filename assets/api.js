/* 后端客户端：支持多角色 RBAC 登录与全事务接口；静态托管时前端自动切回 localStorage */
(function(){
  const DKEY = 'xyyj_device';
  let dev = null;
  try { dev = localStorage.getItem(DKEY); } catch(e){}
  if(!dev){
    dev = 'd_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    try { localStorage.setItem(DKEY, dev); } catch(e){}
  }
  const TOKEN = 'xyyj_admin_token';
  const USER = 'xyyj_admin_user';
  const base = () => (window.API_BASE || '');

  async function req(path, opts){
    opts = opts || {};
    const headers = Object.assign(
      { 'Content-Type': 'application/json', 'X-Device': dev },
      opts.headers || {}
    );
    let tok = null;
    try { tok = sessionStorage.getItem(TOKEN); } catch(e){}
    if(tok) headers.Authorization = 'Bearer ' + tok;
    const r = await fetch(base() + path, Object.assign({}, opts, { headers }));
    let j = null;
    try { j = await r.json(); } catch(e){}
    if(!r.ok) throw new Error((j && j.error) || ('HTTP ' + r.status));
    return j || {};
  }

  window.XYAPI = {
    on: !!window.API_ON,
    device: dev,
    hasToken(){ try { return !!sessionStorage.getItem(TOKEN); } catch(e){ return false; } },
    getUser(){ try { return JSON.parse(sessionStorage.getItem(USER) || 'null'); } catch(e){ return null; } },
    logout(){
      try { sessionStorage.removeItem(TOKEN); sessionStorage.removeItem(USER); } catch(e){}
    },
    async login(user, pass){
      const j = await req('/api/admin/login', { method:'POST', body: JSON.stringify({ user, pass }) });
      try {
        sessionStorage.setItem(TOKEN, j.token);
        sessionStorage.setItem(USER, JSON.stringify(j.user || null));
      } catch(e){}
      return j;
    },
    createBooking: rec => req('/api/bookings', { method:'POST', body: JSON.stringify(rec) }),
    mine: () => req('/api/bookings/mine'),
    cancel: no => req('/api/bookings/' + encodeURIComponent(no) + '/cancel', { method:'PATCH' }),
    adminBookings: () => req('/api/admin/bookings'),
    listBookings: async () => (await req('/api/admin/bookings')).bookings || [],
    patchBooking: (no, patch) => req('/api/admin/bookings/' + encodeURIComponent(no), { method:'PATCH', body: JSON.stringify(patch) }),
    updateBooking: (no, patch) => req('/api/admin/bookings/' + encodeURIComponent(no), { method:'PATCH', body: JSON.stringify(patch) }),
    events: () => req('/api/events'),
    listEvents: async () => (await req('/api/events')).events || [],
    createEvent: ev => req('/api/admin/events', { method:'POST', body: JSON.stringify(ev) }),
    saveEvent: ev => req('/api/admin/events', { method:'POST', body: JSON.stringify(ev) }),
    patchEvent: (id, ev) => req('/api/admin/events/' + encodeURIComponent(id), { method:'PATCH', body: JSON.stringify(ev) }),
    deleteEvent: id => req('/api/admin/events/' + encodeURIComponent(id), { method:'DELETE' }),
    listScripts: async () => (await req('/api/admin/scripts')).scripts || [],
    saveScript: sc => req('/api/admin/scripts', { method:'POST', body: JSON.stringify(sc) }),
    reviewScript: (id, patch) => req('/api/admin/scripts/' + encodeURIComponent(id), { method:'PATCH', body: JSON.stringify(patch) }),
    listAlliance: async () => (await req('/api/admin/alliance')).items || [],
    saveAlliance: obj => req('/api/admin/alliance', { method:'POST', body: JSON.stringify(obj) }),
    deleteAlliance: id => req('/api/admin/alliance/' + encodeURIComponent(id), { method:'DELETE' }),
    listOps: async dept => (await req('/api/admin/ops' + (dept ? '?dept=' + encodeURIComponent(dept) : ''))).items || [],
    saveOps: obj => req('/api/admin/ops', { method:'POST', body: JSON.stringify(obj) }),
    deleteOps: id => req('/api/admin/ops/' + encodeURIComponent(id), { method:'DELETE' }),
    listUsers: async () => (await req('/api/admin/users')).users || [],
    saveUser: obj => req('/api/admin/users', { method:'POST', body: JSON.stringify(obj) }),
    patchUser: (u, patch) => req('/api/admin/users/' + encodeURIComponent(u), { method:'PATCH', body: JSON.stringify(patch) })
  };
})();
