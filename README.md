# ChooseUniversity

Сервіс для учнів 9–11 класів в Україні. Допомагає знайти бакалаврські програми за спеціальністю, оцінками, мовами й бюджетом та порівняти до чотирьох варіантів.

[Відкрити сайт](https://chooseuniversity.vercel.app/) · [Пройти анкету](https://chooseuniversity.vercel.app/questionnaire) · [Переглянути каталог](https://chooseuniversity.vercel.app/catalog)

## Як користуватися

Анкета, каталог і порівняння доступні без реєстрації. Після входу можна зберегти профіль та обрані програми. Відсоток збігу показує відповідність побажанням, а не ймовірність вступу.

У [довіднику України](https://chooseuniversity.vercel.app/catalog/ukraine) є історичні бали вступників. У [довіднику Європи](https://chooseuniversity.vercel.app/catalog/europe) можна шукати заклади за країною й містом. До автоматичного підбору потрапляють лише програми з перевіреними умовами та чинними строками подання.

## Локальний запуск

Потрібні Node.js 24.11.1, npm 11.6.2 та окрема тестова база PostgreSQL. Перевірено на PostgreSQL 17.

Скопіюйте [.env.example](.env.example) у `.env`. Вкажіть `DATABASE_URL` для Prisma та `DIRECT_URL` для міграцій. Локально можна використати одну адресу для обох. Для входу також потрібні `VITE_SUPABASE_URL` та `VITE_SUPABASE_ANON_KEY`.

```sh
npm ci
npx prisma generate
npx prisma migrate deploy
npm run dev
```

Відкрийте [localhost:5173](http://localhost:5173). Довідники працюють із файлами репозиторію. Для наповнення порожньої бази програмами скористайтеся [інструкцією з імпорту](docs/catalog.md).

## Перевірки

```sh
npm run check
node scripts/check-draft.ts
node scripts/check-matching.ts
node scripts/check-cost.ts
npm run build
```

## Документація

- [Каталог, формат CSV і джерела даних](docs/catalog.md)
- [Сценарії перевірки сайту та формула підбору](docs/testing.md)
- [Відповідність полів попередньої моделі](prisma/mapping.md)
