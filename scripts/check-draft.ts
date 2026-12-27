import assert from 'node:assert/strict'
import { readDraft } from '../src/preferences.ts'

const restore = (answers: object) => readDraft({ step: 6, answers })
const student = { educationStage: 'grade_11', field: 'computer_science', schoolGpa: 9 }
const answers = {
  ...student, languages: { en: 'B2' }, maxTuitionEur: 0, monthlyLivingBudgetEur: 0,
  subjectGrades: { math: 10, informatics: 11, english: 9 },
}

assert.equal(readDraft(null).step, 0)
assert.equal(restore({}).step, 0)
assert.equal(restore(student).step, 2)
assert.equal(restore({ ...answers, languages: { uk: 'C2' } }).step, 2)
assert.deepEqual(restore({ ...answers, languages: { uk: 'C2', en: 'B2' } }).answers, answers)
assert.equal(restore({ ...answers, languages: { en: 'invalid' } }).step, 0)
assert.equal(restore({ ...answers, targetCountries: 'FI' }).step, 0)
assert.equal(restore({ ...answers, schoolGpa: null }).step, 4)
const ua = { ...answers, targetCountries: ['UA'], subInterests: ['ua.F3'], schoolGpa: null, subjectGrades: {} }
assert.equal(restore(ua).step, 6)
assert.equal(restore({ ...ua, targetCountries: ['UA', 'FI'] }).step, 4)
for (const subjectGrades of [undefined, {}, { math: 9, english: 10 }, { ...answers.subjectGrades, math: 13 }]) {
  assert.equal(restore({ ...answers, subjectGrades }).step, 4)
}
assert.equal(restore({ ...answers, field: 'arts_design', subjectGrades: { portfolio_art: 1, art_history: 12 } }).step, 6)
assert.deepEqual(restore(answers), { step: 6, answers })
console.log('Draft checks passed')
