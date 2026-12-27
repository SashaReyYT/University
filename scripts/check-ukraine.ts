import assert from 'node:assert/strict'
import { universityFit } from '../src/uaFit.ts'
import type { Preferences } from '../src/preferences.ts'
import schools from '../src/ukraine.json' with { type: 'json' }
import data from '../src/uaPrograms.json' with { type: 'json' }
import stats from '../src/uaStats.json' with { type: 'json' }
import { codes, groups, programCounts, specialties, specialtyId, uaChoice, uaCode } from '../src/uaFields.ts'
import topics from '../src/interests.json' with { type: 'json' }

const active = new Set(schools.map(s => s.id))
const archive = new Set(data.archived.map(s => s.id))
assert.equal(active.size, stats.schools)
assert.equal(archive.size, stats.archive)
const counts = new Map<string, number>()
let total = 0, archived = 0, covered = 0
for (const [id, rows] of Object.entries(data.programs)) {
  const current = active.has(Number(id))
  assert.notEqual(current, archive.has(Number(id)))
  if (current) covered++
  const keys = new Set()
  for (const [degree, code, title, bases] of rows) {
    assert.ok(typeof code === 'string' && specialties[code])
    assert.ok(title && Array.isArray(bases) && bases.length)
    keys.add(JSON.stringify([degree, code, title]))
    if (current && bases.includes('40')) counts.set(code, (counts.get(code) ?? 0) + 1)
  }
  assert.equal(keys.size, rows.length)
  if (current) total += rows.length
  else archived += rows.length
}
assert.equal(total, stats.programs)
assert.equal(archived, stats.archivedPrograms)
assert.equal(covered, stats.withPrograms)
assert.equal(new Set(codes.map(code => specialties[code].name)).size, codes.length)
assert.equal(Object.values(programCounts).reduce((a, b) => a + b), [...counts.values()].reduce((a, b) => a + b))
for (const code of Object.keys(specialties)) {
  assert.equal(specialties[code].count, counts.get(code) ?? 0, code)
  assert.ok(groups[specialties[code].group])
}
for (const code of [...Object.keys(groups), ...counts.keys()]) {
  const choice = uaChoice(code)
  assert.ok(Object.hasOwn(topics, choice.field), code)
  assert.equal(uaCode(choice.subInterests), specialtyId(code))
}
console.log({ total, archived, covered, specialties: counts.size })

const student: Preferences = {
  educationStage: 'grade_11', field: 'computer_science', country: 'UA', subInterests: ['ua.F3'],
  schoolGpa: 12, subjectGrades: { math: 12, english: 12, informatics: 12 }, nmtScore: null,
  language: 'en', level: 'C2', maxTuitionEur: 0, monthlyLivingBudgetEur: 500,
}
const course = { code: 'F3', degree: '1', title: 'Інформатика', entry: ['40'], funded: true }
const courses = Array(5).fill(course)
assert.equal(universityFit(student, {}, courses), undefined)
assert.equal(universityFit({ ...student, nmtScore: 180 }, {}, courses), undefined)
const school = { scores: { budget: 180, contract: 150 }, price: 'Інформатика · 50 400 грн/рік · 2026' }
const fit = (nmtScore: number, maxTuitionEur: number, changes: Partial<Preferences> = {}) =>
  universityFit({ ...student, nmtScore, maxTuitionEur, ...changes }, school, courses)!.score
assert.equal(universityFit(student, school, courses), undefined)
const applicant = { ...student, nmtScore: 150 }
assert.equal(universityFit({ ...applicant, subInterests: ['ua.C4'] }, school, courses), undefined)
assert.equal(universityFit({ ...applicant, subInterests: ['ua.F3', 'uaTitle:Інша'] }, school, courses), undefined)
assert.equal(universityFit(applicant, { ...school, archived: true }, courses), undefined)
assert.equal(universityFit(applicant, school, [{ ...course, entry: ['620'] }]), undefined)
assert.ok(universityFit(applicant, school, [{ ...course, funded: false }])!.score < fit(150, 0))
assert.equal(fit(150, 0), fit(150, 0, { schoolGpa: null, subjectGrades: {}, level: 'A1' }))
assert.equal(fit(150, 0), fit(150, 0, { schoolGpa: 3, subjectGrades: { math: 2 } }))
assert.equal(fit(140, 0), 46)
assert.equal(fit(180, 0), 82)
assert.ok(fit(190, 0) > fit(180, 0))
assert.equal(fit(200, 0), 100)
assert.equal(fit(140, 0), fit(140, 0, { schoolGpa: 1, level: 'A1', subjectGrades: {} }))
assert.ok(fit(120, 0) < fit(180, 0))
assert.ok(fit(150, 500) < fit(150, 1200))
