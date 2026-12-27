import assert from 'node:assert/strict'
import { matchProgramme, type Criteria } from '../server/matching.ts'
import type { Preferences } from '../src/preferences'

const student: Preferences = {
  field: 'art', country: 'PL', educationStage: 'grade_11', schoolGpa: 10, nmtScore: null,
  subjectGrades: { portfolio_art: 10, art_history: 9 },
  language: 'en', level: 'B1', maxTuitionEur: 2000, monthlyLivingBudgetEur: 500,
}
const programme: Criteria = {
  field: 'art', country: 'PL', language: 'en', level: 'B2', tuitionEur: 2000, monthlyLivingEur: 500,
  minGpa: 10, scale: 'ua_12', requiresNmt: false, minNmt: null, exam: 'school_grades_only',
}
const fit = (changes: Partial<Criteria>, answers: Partial<Preferences> = {}) =>
  matchProgramme({ ...student, ...answers }, { ...programme, ...changes })!

assert.equal(fit({}).score, 76)
assert.equal(fit({}).subjects, 24)
assert.equal(fit({}).gpa, 17)
assert.equal(fit({}, { schoolGpa: 12 }).gpa, 20)
assert.equal(fit({}, { subjectGrades: { math: 12 } }).subjects, 30)
assert.ok(fit({ tuitionEur: 1800 }).strengths.some(s => s.includes('200 €')))
assert.ok(fit({ tuitionEur: 2400 }).warnings.some(w => w.message.includes('400 €')))
assert.ok(fit({ level: null }).warnings.some(w => w.message.includes('B1')))
assert.equal(fit({ language: 'fr', level: null }).warnings[0].kind, 'unmet')
assert.equal(fit({ country: 'FI' }, { targetCountries: ['PL', 'FI'] }).breakdown.country, 5)
assert.equal(fit({ language: 'pl' }, { languages: { en: 'B1', pl: 'C1' } }).breakdown.language, 30)
assert.equal(fit({}).unassessed, 0)
assert.ok(fit({ level: null }, { level: 'A2' }).score < fit({ level: null }, { level: 'B2' }).score)
assert.equal(fit({ monthlyLivingEur: null }).unassessed, 5)
assert.equal(fit({ minGpa: null, exam: 'sat_act_accepted', level: null, monthlyLivingEur: null }).unassessed, 5)
assert.equal(fit({ minGpa: 11, exam: 'sat_act_accepted' }).unassessed, 0)
assert.deepEqual(fit({}).breakdown, { academics: 41, tuition: 10, living: 5, language: 15, country: 5 })
assert.equal(fit({}).warnings[0].kind, 'unmet')
assert.equal(fit({ field: 'law' }), null)
assert.equal(fit({ scale: 'kz_5' }).breakdown.academics, 41)
assert.equal(fit({ minGpa: 11 }).breakdown.academics, 0)
const nmt = { requiresNmt: true, minNmt: 150, exam: 'nmt_required' }
assert.equal(fit(nmt).breakdown.academics, 41)
assert.equal(fit(nmt).warnings[0].kind, 'unknown')
assert.equal(fit(nmt, { nmtScore: 149 }).breakdown.academics, 41)
assert.equal(fit(nmt, { nmtScore: 150 }).score, 76)
assert.equal(fit({ tuitionEur: null, monthlyLivingEur: 501 }).score, 68)
assert.equal(fit({ tuitionEur: 0 }, { maxTuitionEur: 0 }).score, 76)
assert.equal(fit({ level: 'C1' }).breakdown.language, 0)
assert.equal(fit({ language: 'de' }).breakdown.language, 0)
assert.equal(fit({ country: 'CZ' }).breakdown.country, 0)
assert.equal(fit({ country: 'CZ' }, { country: null, level: 'B2', schoolGpa: 12, subjectGrades: { portfolio_art: 12, art_history: 12 } }).score, 100)
assert.ok(fit({}, { subjectGrades: { portfolio_art: 6, art_history: 7 } }).score < fit({}).score)
assert.ok(fit({}, { level: 'B2' }).score > fit({}).score)
assert.equal(fit({ tuitionEur: null, monthlyLivingEur: null }, { schoolGpa: 12, subjectGrades: { a: 12 }, level: 'B2' }).score, 100)
assert.equal(fit({}, { nmtScore: 100 }).score, fit({}, { nmtScore: 200 }).score)
console.log('Matching checks passed')
