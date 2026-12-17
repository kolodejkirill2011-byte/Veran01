VERAN MANAGER — ОТДЕЛЬНЫЙ ЗАКРЫТЫЙ ПРОЕКТ (VERCEL)

Этот архив предназначен для отдельного GitHub-репозитория и отдельного проекта Vercel. Не объединяйте его с репозиторием публичного сайта.

1. Распакуйте архив. Загрузите ВСЁ содержимое папки в корень приватного GitHub-репозитория (не загружайте ZIP как один файл).
2. В Vercel подключите этот репозиторий как отдельный проект. Root Directory: ./ ; Framework Preset: Other. Build Command и Output Directory оставьте пустыми.
3. В Vercel → Settings → Environment Variables добавьте три переменные для Production (и Preview, если нужно):
   SUPABASE_URL = URL проекта Supabase
   SUPABASE_SERVICE_ROLE_KEY = секретный серверный ключ Supabase
   ADMIN_USER_ID = UUID пользователя-администратора из Supabase Auth
4. Сохраните переменные и сделайте Redeploy. Не помещайте service role key в GitHub или config.js.
5. Откройте URL проекта Vercel. Войдите почтой и паролем уже созданного пользователя Supabase Auth. Публичную регистрацию не включайте.
6. На iPhone: откройте адрес менеджера в Safari → Поделиться → На экран Домой.

API-функция находится в api/admin-data.js и вызывается по адресу /api/admin-data. Она проверяет токен Supabase и сверяет UUID пользователя с ADMIN_USER_ID.

Ссылка «На сайт» в index.html пока ведёт на прежний адрес-заглушку. При необходимости замените её на актуальный URL основного сайта.

config.js содержит только публичный Supabase publishable key. SUPABASE_SERVICE_ROLE_KEY должен храниться ТОЛЬКО в Environment Variables проекта Vercel.

Проверка: откройте https://ВАШ-ДОМЕН/api/admin-data без входа. Ожидаемый ответ — JSON с сообщением «Требуется вход» и статус 401. Это означает, что API-маршрут опубликован. Затем откройте главную страницу и проверьте вход. Если возникнет ошибка, смотрите Vercel → Deployments → Functions → api/admin-data → Logs.


ИСПРАВЛЕНИЕ ФОРМЫ ВХОДА (v4)
- Форма входа сразу блокирует стандартную отправку браузером. Если Supabase или config.js не загрузились, страница не перезагрузится и введённые значения не исчезнут.
- В index.html и Service Worker обновлены версии app.js/app.css и имя кэша, чтобы браузер загрузил новую сборку.
- Запросы к /api/ не кэшируются.
- Серверная функция находится в api/admin-data.js.

После загрузки файлов в GitHub дождись Deploy Ready в Vercel. Проверь, что в Vercel сохранены переменные SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY и ADMIN_USER_ID. Не добавляй service role key в файлы репозитория.
