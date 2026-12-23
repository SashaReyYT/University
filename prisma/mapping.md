# Перенесення моделі

Джерело — [Chooseuniversity, da37c46](https://github.com/SashaReyYT/Chooseuniversity/tree/da37c46605e37316cbfbcb3537e501da63b572c0),
src/types.ts і prisma/schema.prisma. Це опис відповідності без імпорту записів.
Порожні рядки та непідтверджені значення стають NULL. Ідентифікатори
університетів і програм є стабільними текстовими ключами.

## Каталог

| Старі поля | Нове зберігання |
|---|---|
| University.id, name, nativeName, city, type, website, foundedYear, description, rankingWorld, rankingNational, dormitoryAvailable, dormCostEurPerMonth, avgLivingCostEurPerMonth, internationalOfficeSupport, erasmusExchange, image | Однойменні поля University. Рік рейтингу зберігає rankingYear, переклад — descriptionUk |
| University.countryCode, country, flagEmoji | University.countryCode → Country.code, name, flagEmoji |
| University.availableLanguages | Зв’язок із Language за кодом, назва в Language.name |
| Programme.id, universityId, title, titleUk, nativeTitle, degreeLevel, subField, durationMonths, studyMode, officialProgrammeUrl, grade11Advice, grade11AdviceUk | Однойменні поля Program |
| Programme.highlights, highlightsUk, careerOutcomes, careerOutcomesUk | Однойменні масиви рядків JSON у Program |
| Programme.fieldOfStudy, language | Program.fieldOfStudy → Field.code, Program.languageCode → Language.code |
| Programme.tuitionFeeEurPerYear | Requirement.tuitionPerYear з currency EUR лише за підтвердженої валюти |
| Programme.minLanguageLevel, applicationDeadline, admissionsExamType, minGpaRequired, minNmtScore, acceptsSat, minSatScore, admissionDifficultyTier, freeIfStudiedInLocalLanguage | Однойменні поля Requirement. Дата без часу, шкала у gradingScale, обов’язкова мова через languageCode |

Один Requirement визначають programId, рік початку набору academicYear та
applicantCategory. Пільги уточнює feeConditions. Кожне DataSource посилається
рівно на один університет, програму або вимогу. evidenceFor описує предмет
перевірки. Для кількох підтверджень створюються окремі записи. Початковий
статус DRAFT. Перевірку доказів перед публікацією має виконати імпорт.

## Скорочена схема Prisma

- University.dormitories → dormitoryAvailable. Числові id та universityId
  звіряються з ключами каталогу через таблицю відповідності під час перенесення.
- Program.name → title, degree → degreeLevel, durationYears × 12 → durationMonths.
  tuitionFee → Requirement.tuitionPerYear після уточнення періоду й валюти.
  isFreeZeroEuro обчислюється з підтвердженої нульової плати.
- Program.dataSourceId і DataSource.programs → DataSource.programId з окремим
  записом для кожної пов’язаної програми. University.programs,
  Program.university, requirements та Requirement.program зберігають зв’язки.
- Requirement.id, programId стають текстовими ключами. minGPA → minGpaRequired,
  requiresNMT, minNmtScore, notes зберігають назви. Старі автоматичні нулі
  та false без доказів не переносяться.
- DataSource.id стає текстовим, name, sourceUrl, lastSyncAt зберігають назви.
  Старий status ACTIVE не підтверджує факт перевірки. verifiedAt фіксується окремо.

## Приватні дані

UserProfile → StudentProfile з ownerId із Supabase Auth. Однойменні колонки
зберігають name, countryOfOrigin, gradingScale, profileScore, educationStage,
degreeLevel, fieldOfStudy, schoolGpa, nmtStatus, nmtScore, satStatus, satScore,
universityTypePreference, maxTuitionEur, monthlyLivingBudgetEur.
subjectGrades зберігає оцінки за предметами, subInterests і targetCountries —
масиви кодів. languages містить масив LanguageSkill з language, level,
hasCertificate. priorities містить lowTuition, highEmployment, dormAvailability,
englishInstruction, noExamRequired, freeInLocalLanguage. Ці п’ять структур
зберігаються як JSON під оригінальними назвами.

SavedApplication → Favourite з унікальною парою ownerId і programId.
programmeId → programId. id, savedAt, status, userNotes, notes,
targetSubmissionDate зберігають назви. Власник визначається сервером.

## Тимчасові та вилучені дані

- AppTab визначається маршрутом. Типи значень зі старих об’єднань
  зберігаються рядковими кодами або ключами довідників.
- ProgrammeMatchResult.programme та university беруться зі зв’язків каталогу.
  breakdown (academicFit, languageFit, budgetFit, locationFit), matchScore,
  category, matchReasons, cautionNotes, admissionRequirementsNotes,
  grade11ActionItems формуються під час підбору з анкети та вимог.
  supportFit та satBoost не входять у нову формулу і не зберігаються.
- TestCompletionRecord (id, timestamp, name, countryOfOrigin, educationStage,
  degreeLevel, fieldOfStudy, subInterests, schoolGpa, profileScore, nmtScore,
  targetCountries, maxTuitionEur, monthlyLivingBudgetEur, languages) і
  AdminStats (totalCompletions, todayCompletions, weekCompletions,
  monthCompletions, averageGpa, byFieldOfStudy, byCountryOfOrigin,
  byEducationStage, byDegreeLevel, topTargetCountries, timeline з date,
  label, count, recentCompletions) виключено разом зі статистикою проходжень.
