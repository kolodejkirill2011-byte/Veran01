const { createClient } = require('@supabase/supabase-js');

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = req.body && typeof req.body === 'object'
      ? req.body
      : JSON.parse(typeof req.body === 'string' ? req.body : '{}');
    const name = String(body.name || '').trim().slice(0, 120);
    const contact = String(body.contact || '').trim().slice(0, 160);

    if (!name || !contact || body.consent !== true) {
      return res.status(400).json({ error: 'Проверьте имя, контакт и согласие.' });
    }

    const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      console.error('create-lead: missing Supabase environment variables');
      return res.status(500).json({ error: 'Сервис заявок временно недоступен.' });
    }

    const db = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const row = {
      name,
      contact,
      contact_method: String(body.contact_method || '').slice(0, 30),
      service: String(body.service || '').slice(0, 120),
      budget: Number.isFinite(Number(body.budget)) && body.budget !== '' ? Number(body.budget) : null,
      message: String(body.message || '').slice(0, 4000),
      status: 'new'
    };

    const { error } = await db.from('leads').insert(row);
    if (error) throw error;

    if (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) {
      const telegramText = [
        'Новая заявка VERAN',
        `Имя: ${name}`,
        `Контакт: ${contact}`,
        `Способ связи: ${row.contact_method || 'не указан'}`,
        `Услуга: ${row.service || 'не указана'}`,
        `Бюджет: ${row.budget ?? 'не указан'}`,
        `Комментарий: ${row.message || 'нет'}`
      ].join('\n');
      try {
        const telegramResponse = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text: telegramText })
        });
        if (!telegramResponse.ok) console.error('Telegram notification failed:', telegramResponse.status);
      } catch (telegramError) {
        console.error('Telegram notification failed:', telegramError.message);
      }
    }
    return res.status(201).json({ ok: true });
  } catch (error) {
    console.error('create-lead failed:', error.message || error);
    return res.status(500).json({ error: 'Не удалось сохранить заявку. Попробуйте позже.' });
  }
};
