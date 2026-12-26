import assert from 'node:assert/strict'
import { readDraft } from '../src/preferences.ts'

const restore = (answers: object) => readDraft({ step: 6, answers })
const student = { educationStage: 'grade_11', field: 'computer_science', schoolGpa: 9 }
const answers = { ...student, languages: { en: 'B2' }, maxTuitionEur: 0, monthlyLivingBudgetEur: 0 }

assert.equal(readDraft(null).step, 0)
assert.equal(restore({}).step, 0)
assert.equal(restore(student).step, 2)
assert.equal(restore({ ...answers, languages: { en: 'invalid' } }).step, 0)
assert.equal(restore({ ...answers, targetCountries: 'FI' }).step, 0)
assert.equal(restore({ ...answers, schoolGpa: null }).step, 4)
assert.deepEqual(restore(answers), { step: 6, answers })
console.log('Draft checks passed')
