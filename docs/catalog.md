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

Довідник /catalog/ukraine завантажує src/ukraine.json окремо від підбору.
Джерело — [ЄДЕБО](https://registry.edbo.gov.ua/opendata/universities), 26.12.2026.
Взято заклади вищої освіти та їхні підрозділи з фактичним місцем в Україні
без дати блокування. Спеціальності додано за кодом закладу з
[даних про зарахування](https://registry.edbo.gov.ua/opendata/entrant)
за 2025 рік на бакалаврат після школи. Приклади цін мають окремі джерела.
Вони не впливають на оцінку бюджету. Щоб перевірити пошук, введіть «КПІ»,
відкрийте перелік спеціальностей і перейдіть за посиланням на ціну.

## Європа та результати вступу

Сторінка /catalog/europe завантажує один файл із public/europe за кодом країни.
Зріз від 26.12.2026. Для Польщі використано чинні публічні, недержавні та
церковні виші [RAD-on](https://radon.nauka.gov.pl/opendata/polon/institutions?statusCode=1).
Для інших країн використано [DEQAR](https://www.eqar.eu/qa-results/download-data-sets/)
без записів із датою закриття, зокрема факультети та інститути.
Додано [International University of Monaco](https://www.monaco.edu/).
Це довідник, він не підтверджує відкритого набору або визнання диплома.
Лічильники на головній стосуються лише програм для підбору.

В українських картках наведено результати вступу після школи зі
[зведення STUDINFO за 2026 рік](https://studinfo.org/analityka/prokhidni-baly-zminy).
Зіставлення за повною назвою без розділових знаків. У переліку спеціальностей
медіани за 2026 рік стосуються всієї України, а не окремого закладу. Нуль замість
відсутнього бала не показується. Окремо наведено мінімуми денного бакалаврату
[СумДУ](https://vstup.sumdu.edu.ua/vstup-u-tsyfrakh/). Результати попередніх
кампаній не використовуються для відсіву вступників.
