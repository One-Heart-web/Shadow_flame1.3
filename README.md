# Shadow Flame

Новый проект сайта розыгрышей на Next.js 14 + Supabase.

## Возможности
- Регистрация участников по уникальному нику
- Публичный список участников и счётчик мест
- Админ-панель по адресу /admin
- Защищённый вход администратора
- Случайный выбор победителя и сохранение истории в таблицу draws

## 1. Supabase
Создайте проект Supabase. Откройте SQL Editor и выполните весь файл `supabase/schema.sql`.

## 2. Переменные окружения
Добавьте в Vercel:
- `SUPABASE_URL` — Project URL
- `SUPABASE_SERVICE_ROLE_KEY` — серверный Service Role key (или актуальный Secret key, если проект использует новые ключи; для него можно указать `SUPABASE_SECRET_KEY`)
- `ADMIN_USERNAME` — логин администратора
- `ADMIN_PASSWORD` — новый сильный пароль администратора
- `SESSION_SECRET` — длинная случайная строка не менее 32 символов
- `MAX_PARTICIPANTS` — лимит участников, например 100

Никогда не добавляйте секретные ключи в GitHub, клиентский код или публичные переменные с префиксом NEXT_PUBLIC_.

## 3. Vercel
Импортируйте репозиторий `One-Heart-web/Shadow_flame1.3`. Root Directory оставьте пустым (проект расположен в корне). Framework Preset: Next.js. Добавьте переменные окружения и нажмите Deploy.

## 4. Админ-панель
Откройте `/admin` и войдите с `ADMIN_USERNAME` и `ADMIN_PASSWORD`.

## Локальный запуск
```bash
npm install
npm run dev
```
