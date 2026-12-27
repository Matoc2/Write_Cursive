const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const read = file => fs.readFileSync(path.join(__dirname, '../docs', file), 'utf8')
const html = read('index.html')
const app = read('app.js')
const glyphs = read('alphabet.js')
new vm.Script(glyphs + '\n' + app)
const letters = vm.runInNewContext(glyphs + '\nletters')
const keys = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
assert.equal(Object.keys(letters).sort().join(''), keys)
let strokes = 0
for (const key of keys) {
  const [width, ...paths] = letters[key]
  assert(width > 0 && paths.length)
  for (const d of paths) {
    assert.match(d, /^M/)
    assert.match(d, /^[MLCQHv\d .-]+$/)
    for (const segment of d.match(/[A-Za-z][^A-Za-z]*/g)) {
      const args = segment.slice(1).trim().split(/\s+/).map(Number)
      assert(args.every(Number.isFinite))
      assert.equal(args.length, {M:2,L:2,C:6,Q:4,H:1,v:1}[segment[0]], key + segment)
    }
    strokes++
  }
}
const order = vm.runInNewContext(glyphs + '\n' + app.match(/function strokeOrder[^]*?\n}/)[0] + '\nstrokeOrder')
const sequence = word => order(word).map(s => s.c + s.j).join(' ')
assert.equal(sequence('to'), 't0 o0 t1')
assert.equal(sequence('title'), 't0 i0 t0 l0 e0 t1 i1 t1')
assert.equal(sequence('join'), 'j0 o0 i0 n0 j1 i1')
assert.equal(sequence('itTo'), 'i0 t0 i1 t1 T0 T1 o0')
assert.equal(order('to')[1].x, letters.t[0])
assert.equal(order('to')[2].x, 0)
const valid = vm.runInNewContext(app.match(/function isWord[^]*?\n}/)[0] + '\nisWord')
for (const s of ['a','Z','Hello','iPhone',keys]) assert(valid(s))
for (const s of ['','abc1','Hello World','a-b','Ａ','字','!']) assert(!valid(s))
const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1])
assert.equal(new Set(ids).size, ids.length)
for (const [,id] of app.matchAll(/\$\('([^']+)'\)/g)) {
  assert(ids.includes(id) || app.includes('id="'+id+'"'), id)
}
for (const [,url] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
  assert(url.startsWith('./') && read(url).length)
}
assert(read('style.css').includes('#pad'))
console.log('OK:', keys.length, 'letters,', strokes, 'strokes, 12 input cases, DOM IDs and local assets')
