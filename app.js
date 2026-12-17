(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const loginMsg = $('loginMsg'), appMsg = $('appMsg');
  // Always block the browser's native form navigation immediately.
  // This keeps entered credentials in place even if Supabase or config fails to load.
  const earlyForm = $('loginForm');
  if (earlyForm) {
    earlyForm.addEventListener('submit', event => { event.preventDefault(); }, true);
  }
  const statuses = [['new','Новая'],['in_progress','В работе'],['completed','Завершена'],['declined','Отклонена']];
  const showLogin = text => { if (loginMsg) loginMsg.textContent = text || ''; $('login').hidden = false; $('app').hidden = true; };
  try {
    const cfg = window.VERAN_CONFIG || {};
    if (!window.supabase?.createClient) throw new Error('Не загрузилась библиотека Supabase. Обнови страницу.');
    if (!cfg.supabaseUrl || !cfg.supabasePublishableKey) throw new Error('Не найдены настройки Supabase в config.js.');
    const sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabasePublishableKey, {auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
    let busy = false, cachedLeads = [], cachedProjects = [];

    async function api(method='GET', body) {
      const {data,error} = await sb.auth.getSession();
      if (error) throw error;
      if (!data.session) throw new Error('Сессия не найдена. Войди заново.');
      let res;
      try {
        res = await fetch('/api/admin-data', {method,headers:{'Content-Type':'application/json','Authorization':'Bearer '+data.session.access_token},body:body ? JSON.stringify(body) : undefined,cache:'no-store'});
      } catch (e) { throw new Error('Не удалось связаться с Vercel. Проверь интернет и публикацию.'); }
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || `Ошибка сервера (${res.status}).`);
      return payload;
    }

    async function load() {
      appMsg.textContent = 'Загружаем данные…';
      try {
        const d = await api();
        cachedLeads = Array.isArray(d.leads) ? d.leads : [];
        cachedProjects = Array.isArray(d.projects) ? d.projects : [];
        render();
        $('login').hidden = true; $('app').hidden = false;
        $('updatedAt').textContent = 'Обновлено: ' + new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
        appMsg.textContent = '';
      } catch (err) { showLogin(err.message); throw err; }
    }

    const form = $('loginForm');
    if (!form) throw new Error('Не найдена форма входа loginForm в index.html.');
    form.addEventListener('submit', async e => {
      e.preventDefault(); e.stopPropagation();
      if (busy) return;
      busy = true;
      const button = form.querySelector('button');
      if (button) button.disabled = true;
      const email = $('email')?.value.trim() || '';
      const password = $('password')?.value || '';
      if (!email || !password) {
        loginMsg.textContent = 'Введи почту и пароль.';
        busy = false;
        if (button) button.disabled = false;
        return;
      }
      loginMsg.textContent = 'Проверяем почту и пароль…';
      try {
        const {data,error} = await sb.auth.signInWithPassword({email,password});
        if (error) throw error;
        if (!data.session) throw new Error('Supabase не вернул сессию. Попробуй войти ещё раз.');
        loginMsg.textContent = 'Вход выполнен. Загружаем панель…';
        await load();
      } catch (err) {
        const m = String(err?.message || 'Не удалось войти');
        if (/invalid login credentials/i.test(m)) showLogin('Неверная почта или пароль. Проверь аккаунт Supabase.');
        else if (/email not confirmed/i.test(m)) showLogin('Подтверди почту администратора в Supabase Auth.');
        else showLogin(m);
      } finally { busy = false; if (button) button.disabled = false; }
    });

    $('logout').addEventListener('click', async () => { await sb.auth.signOut(); $('password').value=''; showLogin('Сеанс завершён.'); });
    $('refresh').addEventListener('click', () => load().catch(err => { appMsg.textContent = err.message; }));

    function esc(v) { return String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
    function date(v) { if(!v) return '—'; const d=new Date(v); return Number.isNaN(d.getTime())?'—':d.toLocaleString('ru-RU'); }
    function statusName(v) { return (statuses.find(x=>x[0]===v)||statuses[0])[1]; }
    function render() {
      const leads=cachedLeads, count=s=>leads.filter(x=>x.status===s).length;
      $('leadCount').textContent=leads.length; $('newCount').textContent=count('new'); $('workCount').textContent=count('in_progress'); $('doneCount').textContent=count('completed');
      renderWeek(leads); renderServices(leads);
      $('leads').innerHTML=leads.map(x=>`<article class="item"><div class="itemtop"><div><b>${esc(x.name||'Без имени')}</b><span class="tag">${esc(date(x.created_at))}</span></div><span class="status-pill ${esc(x.status||'new')}">${esc(statusName(x.status))}</span></div><p><b>Контакт:</b> ${esc(x.contact||'—')} · ${esc(x.contact_method||'способ не указан')}</p><p><b>Запрос:</b> ${esc(x.service||'Не указана услуга')}</p><p>${esc(x.message||'Без комментария')}</p><div class="controls"><select data-lead="${esc(x.id)}">${statuses.map(([v,t])=>`<option value="${v}" ${x.status===v?'selected':''}>${t}</option>`).join('')}</select><button type="button" data-save-lead="${esc(x.id)}">Сохранить статус</button></div></article>`).join('') || '<p class="empty">Заявок пока нет. Новые обращения появятся здесь автоматически.</p>';
      $('projects').innerHTML=cachedProjects.map(x=>{const p=Math.max(0,Math.min(100,Number(x.progress)||0));return `<article class="item project-item"><div><b>${esc(x.title||'Проект без названия')}</b><p>${esc(x.client_name||'Клиент')} · ${esc(x.current_stage||'Этап не задан')}</p></div><div class="progress-line"><span style="width:${p}%"></span></div><small>${p}% · Срок: ${esc(x.deadline||'не задан')}</small></article>`;}).join('') || '<p class="empty">Проектов пока нет.</p>';
    }
    function renderWeek(leads) {
      const days=[]; for(let i=6;i>=0;i--){const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-i);days.push({label:d.toLocaleDateString('ru-RU',{weekday:'short'}),value:leads.filter(x=>{const t=new Date(x.created_at);return !Number.isNaN(t.getTime())&&t.toDateString()===d.toDateString();}).length});}
      const max=Math.max(1,...days.map(x=>x.value)); $('weekTotal').textContent=days.reduce((a,x)=>a+x.value,0); $('weekChart').innerHTML=days.map(x=>`<div class="bar-wrap"><b>${x.value}</b><div class="bar" style="height:${Math.max(5,x.value/max*100)}%"></div><small>${x.label}</small></div>`).join('');
    }
    function renderServices(leads) {
      const map={}; leads.forEach(x=>{const k=String(x.service||'Другое').trim()||'Другое';map[k]=(map[k]||0)+1;}); const arr=Object.entries(map).sort((a,b)=>b[1]-a[1]).slice(0,5); const max=Math.max(1,...arr.map(x=>x[1]));
      $('serviceChart').innerHTML=arr.length?arr.map(([name,n])=>`<div class="service-row"><div><span>${esc(name)}</span><b>${n}</b></div><div class="track"><i style="width:${n/max*100}%"></i></div></div>`).join(''):'<p class="empty">Статистика появится после первых заявок.</p>';
    }
    $('app').addEventListener('click', async e => {
      const btn=e.target.closest('[data-save-lead]'); if(!btn)return; const id=btn.dataset.saveLead; const select=$('app').querySelector(`[data-lead="${CSS.escape(id)}"]`); if(!select)return; btn.disabled=true;
      try { await api('PATCH',{kind:'lead',id,status:select.value}); await load(); } catch(err) { appMsg.textContent=err.message; } finally { btn.disabled=false; }
    });
    sb.auth.getSession().then(({data,error})=>{if(error)throw error;if(data.session)return load();}).catch(err=>showLogin(err.message));
  } catch(err) { showLogin(err.message || 'Не удалось запустить панель.'); }
})();
