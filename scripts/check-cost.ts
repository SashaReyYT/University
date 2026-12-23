import assert from 'node:assert/strict'
import { annualCost } from '../src/annualCost.ts'

const fee = { currency: 'EUR', tuitionPerYear: 2400 }
assert.equal(annualCost(fee, 540), 8880)
assert.equal(annualCost(fee, null), null)
assert.equal(annualCost({ ...fee, tuitionPerYear: null }, 540), null)
assert.equal(annualCost({ ...fee, currency: 'CZK' }, 540), null)
assert.equal(annualCost({ ...fee, tuitionPerYear: 0, feeConditions: 'Стипендія' }, 540), null)
assert.equal(annualCost({ ...fee, tuitionPerYear: 0 }, 540), 6480)
assert.equal(annualCost({ ...fee, tuitionPerYear: 0.1 }, 0.2), 2.5)
console.log('Annual cost checks passed')
