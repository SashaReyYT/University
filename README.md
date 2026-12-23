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
логотип веде додому. Кнопка «Як працює підбір» відкриває пояснення.
Перевірте переходи клавішею Tab, відкриття через Enter і закриття через
Escape на ширинах 390 та 1366 px. Майбутні розділи вимкнено.
GET /api/health повертає {"ok":true} без
звернення до БД. Локально та на Vercel працює один обробник у api/.
Збірка не застосовує міграції. RLS увімкнено без публічних політик.
Перед роботою з профілями окремо перевірте права серверної ролі
і фільтрацію за ідентифікатором із підтвердженої сесії.

[Відповідність полів старої моделі](prisma/mapping.md)

## Імпорт каталогу

Встановіть також devDependencies. Укажіть папку поза Git з трьома CSV
(UTF-8, кома, заголовок, десяткова крапка). Спершу перегляньте звіт.

```sh
npm run import -- ../imports
npm run import -- ../imports --apply
```

Кожен файл містить status (DRAFT, CONFLICT або VERIFIED), sourceUrl
(офіційне HTTP(S) посилання), verifiedAt (дата перевірки YYYY-MM-DD).
Оператор звіряє джерело й умови вручну до встановлення VERIFIED.
Імпортер перевіряє формат, не завантажує сторінки. Додаткові колонки:

| Файл | Обов’язкові | Необов’язкові |
|---|---|---|
| universities.csv | id, name, countryCode, country, city, website | nativeName, dormCostEurPerMonth, avgLivingCostEurPerMonth |
| programs.csv | id, universityId, title, officialProgrammeUrl, fieldOfStudy, fieldName, languageCode, language | titleUk, nativeTitle, degreeLevel, studyMode, durationMonths |
| requirements.csv | programId, academicYear, applicantCategory | tuitionPerYear, currency, feeConditions, applicationOpens, applicationDeadline, minLanguageLevel, admissionsExamType, minGpaRequired, gradingScale, minNmtScore, notes |

Стабільні ключі — id або трійка programId, academicYear, applicantCategory.
Коди й ключі містять латинські літери, цифри, крапку, дефіс або підкреслення.
Рік — початок набору. Для суми, включно з 0, потрібен код валюти ISO 4217,
для бала — шкала. Відсутні необов’язкові поля очищаються до NULL.
Назви довідників задаються під час створення коду. Повторний імпорт
оновлює джерело цього рядка, залишаючи інші джерела без змін.
Помилкові рядки пропускаються з причиною. Решта записуються разом
лише з --apply. Помилка БД відкочує всю транзакцію.

Для перевірки на порожній тестовій БД порівняйте кількість записів після
перегляду й двох імпортів одного пакета. Другий імпорт має показати
added=0 і changed=0. Перевірте NULL, нуль і відхилення невідомого universityId.

## Гостьовий каталог

Відкрийте /catalog або «Відкрити каталог» на головній.
GET /api/programmes?page=1 повертає items, total і hasMore, до 6 програм
за сторінку в порядку title та id. Опублікованими вважаються програми
зі статусом VERIFIED, перевіреним університетом і перевіреними джерелами
обох записів. Тариф береться з найновішого перевіреного набору від
поточного року. За кількох категорій цього набору тариф треба уточнити.

Перевірка на тестовій БД — створіть через імпорт сім опублікованих
програм і чернетку. «Показати ще» має доповнити шість карток сьомою.
Перевірте порожню БД, а після недоступності API — повторну спробу.
