# Каталог і джерела даних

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
| programs.csv | id, universityId, title, officialProgrammeUrl, fieldOfStudy, fieldName, languageCode, language | titleUk, nativeTitle, degreeLevel, studyMode, durationMonths, subField |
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

## Виші України

У каталозі є окремий режим для України. За [реєстром ЄДЕБО](https://registry.edbo.gov.ua/opendata/universities)
на 27.12.2026 у ньому 442 заклади й підрозділи без дати блокування.
Дев’ять заблокованих записів із програмами показує лише архів.

[Зарахування за 2025 рік](https://registry.edbo.gov.ua/opendata/entrant) дають назви програм для 361 закладу.
Програма визначається кодом закладу, ступенем, кодом спеціальності й назвою.
Кілька основ вступу об’єднано. Об’єднані конкурсні пропозиції без окремих назв
можуть бути відсутні. Наявність програми у 2025 році не підтверджує набір 2027 року.

Для оновлення збережіть у локальну папку ua27.json з /api/opendata/universities/?ut=1&exp=json
і файли entry-Q-E.json з /api/opendata/university-entrant/?y=2025&qf=Q&eb=E&st=1&exp=json
на registry.edbo.gov.ua. Пари Q-E наведені в scripts/ua-programs.py.
Звірте список незаблокованих закладів із src/ukraine.json і запустіть
`python -X utf8 scripts/ua-programs.py ПАПКА`. Для анкети використано основу вступу 40.
Коди A–K задають галузі. Старі цифрові коди збережено й згруповано за тематикою.
Предмети для анкети підбираються за темою, вони не є вступними вимогами.

## Європа та результати вступу

Сторінка /catalog/europe завантажує один файл із public/europe за кодом країни.
Зріз від 26.12.2026. Для Польщі використано чинні публічні, недержавні та
церковні виші [RAD-on](https://radon.nauka.gov.pl/opendata/polon/institutions?statusCode=1).
Для інших країн використано [DEQAR](https://www.eqar.eu/qa-results/download-data-sets/)
без записів із датою закриття, зокрема факультети та інститути.
Додано [International University of Monaco](https://www.monaco.edu/).
Це довідник, він не підтверджує відкритого набору або визнання диплома.
На головній статистику України за 2025 рік показано окремо від відкритих наборів.

В українських картках наведено результати вступу після школи зі
[зведення STUDINFO за 2026 рік](https://studinfo.org/analityka/prokhidni-baly-zminy).
Зіставлення за повною назвою без розділових знаків. У переліку спеціальностей
медіани за 2026 рік стосуються всієї України, а не окремого закладу. Нуль замість
відсутнього бала не показується. Окремо наведено мінімуми денного бакалаврату
[СумДУ](https://vstup.sumdu.edu.ua/vstup-u-tsyfrakh/). Результати попередніх
кампаній не використовуються для відсіву вступників.
