const { createClient } = require('@supabase/supabase-js');

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  if (!['GET', 'PATCH'].includes(req.method)) {
    return res.status(405).json({ error: 'Метод не поддерживается' });
  }

  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_USER_ID } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !ADMIN_USER_ID) {
    console.error('Missing Vercel environment variables');
    return res.status(500).json({ error: 'Сервер не настроен. Проверь переменные окружения Vercel.' });
  }

  try {
    const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
    if (!token) return res.status(401).json({ error: 'Требуется вход' });

    const db = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false }
    });

    const { data, error: authError } = await db.auth.getUser(token);
    if (authError || !data.user) return res.status(401).json({ error: 'Сессия недействительна. Войди заново.' });
    if (data.user.id !== ADMIN_USER_ID) return res.status(403).json({ error: 'У этого аккаунта нет доступа к панели.' });

    if (req.method === 'GET') {
      const [leads, projects] = await Promise.all([
        db.from('leads').select('*').order('created_at', { ascending: false }).limit(1000),
        db.from('projects').select('*').order('created_at', { ascending: false }).limit(1000)
      ]);
      if (leads.error) throw leads.error;
      if (projects.error) throw projects.error;
      return res.status(200).json({ leads: leads.data || [], projects: projects.data || [] });
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    if (!body.id) return res.status(400).json({ error: 'Не указан ID записи' });

    if (body.kind === 'lead') {
      const allowed = ['new', 'in_progress', 'completed', 'declined'];
      if (!allowed.includes(body.status)) return res.status(400).json({ error: 'Некорректный статус' });
      const { error } = await db.from('leads').update({ status: body.status }).eq('id', body.id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    if (body.kind === 'project') {
      const progress = Math.max(0, Math.min(100, Number(body.progress) || 0));
      const { error } = await db.from('projects').update({
        progress,
        current_stage: String(body.current_stage || '').slice(0, 100),
        status: String(body.status || 'in_progress')
      }).eq('id', body.id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ error: 'Неизвестный тип записи' });
  } catch (error) {
    console.error('VERAN admin-data:', error);
    return res.status(500).json({ error: 'Ошибка сервера. Подробности смотри в Vercel Function Logs.' });
  }
};
