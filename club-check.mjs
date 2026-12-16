import assert from 'node:assert/strict'
import {modes, register} from './mods/index.mjs'
import {challenge} from './mods/shuttle.mjs'
const registry = register(modes, {})
assert(registry.has('club-shuttle'))
assert.throws(() => register([...modes, modes[0]], {}))
assert.throws(() => register([{id:'quest'}], {}))
const step = challenge()
step(-1, 7)
assert.equal(step(0, 0).score, 0)
assert.equal(step(1, 4).returning, true)
assert.equal(step(2, 1.3).score, 0)
assert.equal(step(3, 1.25).score, 500)
assert.equal(step(4, 0).score, 500)
step(29, 8)
assert.equal(step(30, 0).score, 500)
assert.equal(step(31, 0).result, '完成 1 次折返')
console.log('PASS club modes, cooldown, score, finish')
