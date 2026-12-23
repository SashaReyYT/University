# ChooseUniversity

Потрібні Node.js 24.11.1, npm 11.6.2 та порожня тестова PostgreSQL
(перевірено на 17). Скопіюйте .env.example у .env у корені app.
DATABASE_URL задає підключення Prisma, DIRECT_URL — пряме підключення
для міграцій. Локально обидві змінні можуть містити однаковий URL.
Для перевірки використовуйте власника тестових таблиць.
Публічні VITE_SUPABASE_URL та VITE_SUPABASE_ANON_KEY потрібні лише
для авторизації. Приватні ключі в браузер не передавайте.

```sh
npm ci
npx prisma validate
npx prisma generate
npm run check
npm run build
npx prisma migrate deploy
npm run dev
```

Відкрийте адресу Vite (типово http://localhost:5173/). На сторінці
видно ChooseUniversity. GET /api/health повертає {"ok":true} без
звернення до БД. Локально та на Vercel працює один обробник у api/.
Збірка не застосовує міграції. RLS увімкнено без публічних політик.
Перед роботою з профілями окремо перевірте права серверної ролі
і фільтрацію за ідентифікатором із підтвердженої сесії.

[Відповідність полів старої моделі](prisma/mapping.md)
