import { z } from 'zod'

const key = z.string().regex(/^[\w.-]{1,100}$/)
const text = z.string().min(1)
const link = z.url({ protocol: /^https?$/, hostname: z.regexes.domain })
  .pipe(z.string().refine(value => !new URL(value).username && !new URL(value).password))
const date = z.iso.date().transform(value => new Date(value))
const optional = <T extends z.ZodType>(type: T) =>
  z.preprocess(value => value === '' || value === undefined ? null : value, type.nullable())
const money = optional(z.string().regex(/^\d{1,10}(\.\d{1,2})?$/).transform(Number))
const currencies = new Set(Intl.supportedValuesOf('currency'))

const evidence = {
  status: z.enum(['VERIFIED', 'DRAFT', 'CONFLICT']),
  sourceUrl: link,
  verifiedAt: date.refine(value => value.getTime() <= Date.now(), 'Майбутня дата перевірки'),
}

export const universities = z.strictObject({
  ...evidence,
  id: key,
  name: text,
  nativeName: optional(text),
  countryCode: z.string().regex(/^[A-Z]{2}$/),
  country: text,
  city: text,
  website: link,
  dormCostEurPerMonth: money,
  avgLivingCostEurPerMonth: money,
})

export const programs = z.strictObject({
  ...evidence,
  id: key,
  universityId: key,
  title: text,
  titleUk: optional(text),
  nativeTitle: optional(text),
  officialProgrammeUrl: link,
  degreeLevel: optional(key),
  fieldOfStudy: key,
  subField: optional(key),
  fieldName: text,
  languageCode: key,
  language: text,
  studyMode: optional(text),
  durationMonths: optional(z.string().regex(/^[1-9]\d{0,2}$/).transform(Number)),
})

export const requirements = z.strictObject({
  ...evidence,
  programId: key,
  academicYear: z.string().regex(/^20\d{2}$/).transform(Number),
  applicantCategory: key,
  tuitionPerYear: money,
  currency: optional(z.string().refine(code => currencies.has(code), 'Невідома валюта')),
  feeConditions: optional(text),
  applicationOpens: optional(date),
  applicationDeadline: optional(date),
  minLanguageLevel: optional(z.string().regex(/^[ABC][12]$/)),
  admissionsExamType: optional(key),
  minGpaRequired: optional(z.string().regex(/^\d+(\.\d+)?$/).transform(Number).pipe(z.number().max(200))),
  gradingScale: optional(key),
  minNmtScore: optional(z.string().regex(/^(1\d\d|200)$/).transform(Number)),
  notes: optional(text),
}).refine(row => row.tuitionPerYear === null || row.currency, 'Для тарифу потрібна валюта')
  .refine(row => row.minGpaRequired === null || row.gradingScale, 'Потрібна шкала оцінювання')
  .refine(row => !row.applicationOpens || !row.applicationDeadline ||
    row.applicationOpens <= row.applicationDeadline, 'Неправильний порядок дат')
