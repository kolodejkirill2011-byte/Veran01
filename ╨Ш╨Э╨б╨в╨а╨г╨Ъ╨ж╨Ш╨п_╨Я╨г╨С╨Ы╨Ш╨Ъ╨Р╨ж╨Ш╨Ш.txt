VERAN — ОСНОВНОЙ САЙТ ДЛЯ VERCEL

В архиве сохранены страницы, стили, изображения и существующая логика сайта. Форма заказа отправляет заявку на /api/create-lead; серверная функция находится в api/create-lead.js.

ПУБЛИКАЦИЯ
1. Создайте отдельный GitHub-репозиторий для основного сайта VERAN.
2. Загрузите в корень репозитория всё содержимое этого архива.
3. Импортируйте репозиторий в Vercel как отдельный проект.
4. Framework Preset: Other. Root Directory: ./. Build Command и Output Directory оставьте пустыми.
5. В Vercel → Settings → Environment Variables добавьте для Production: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY. Для Telegram-уведомлений дополнительно TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID.
6. Используйте тот же Supabase-проект, где находится public.leads. Секретный service_role ключ не помещайте в config.js или GitHub.
7. После добавления переменных выполните Redeploy.

ПРОВЕРКА
Откройте https://ВАШ-ДОМЕН/api/create-lead обычным GET-запросом. Ожидаемый результат — JSON {"error":"Method not allowed"} и статус 405. Затем отправьте тестовую заявку и проверьте public.leads в Supabase.

Основной сайт и VERAN Manager — два отдельных проекта Vercel. Если Telegram-переменные не заданы, заявка всё равно сохраняется в Supabase.
