const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const read = file => fs.readFileSync(path.join(__dirname, '../docs', file), 'utf8')
const html = read('index.html')
const app = read('app.js')
const glyphs = read('alphabet.js')
const scripts = Array.from(html.matchAll(/<script src="\.\/([^"]+)"/g), match => match[1])
assert.deepEqual(scripts, ['alphabet.js', 'icons.js', 'pen.js', 'app.js'])
new vm.Script(scripts.map(read).join('\n'))
const icons = read('icons.js')
const pen = read('pen.js')
const iconPaths = vm.runInNewContext(icons + '\nicons', {
  document: { querySelectorAll: () => [] }
})
for (const [,name] of html.matchAll(/data-icon="([^"]+)"/g)) {
  assert(iconPaths[name], name)
}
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
assert.equal(sequence('exit'), 'e0 x0 i0 t0 x1 i1 t1')
// 同じ文字が複数あっても、横棒は元の文字の位置に戻って書く。
assert.equal(order('tt').map(s => s.x).join(','), '0,26,0,26')
for (const first of keys) {
  for (const second of keys) {
    const plan = order(first + second)
    for (const [i, c] of [first, second].entries()) {
      const paths = plan.filter(s => s.index === i + 1)
      assert.equal(paths.length, letters[c].length - 1)
      paths.forEach((s, j) => {
        assert.equal(s.d, letters[c][j + 1])
        assert.equal(s.x, i === 0 ? 0 : letters[first][0])
      })
    }
  }
}
assert.equal(sequence('itTo'), 'i0 t0 i1 t1 T0 T1 o0')
assert.equal(order('to')[1].x, letters.t[0])
assert.equal(order('to')[2].x, 0)
const valid = vm.runInNewContext(app.match(/function isWord[^]*?\n}/)[0] + '\nisWord')
const accepted = ['a','Z','Hello','iPhone',keys.slice(0,30)]
const rejected = ['','abc1','Hello World','a-b','Ａ','字','!',keys.slice(0,31),keys]
for (const s of accepted) assert(valid(s))
for (const s of rejected) assert(!valid(s))
const input = html.match(/<input id="word"[^>]*>/)[0]
assert(input.includes('maxlength="30"') && input.includes('pattern="[A-Za-z]{1,30}"'))
const policy = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1]
for (const directive of ["default-src 'none'", "script-src 'self'", "style-src 'self'", "connect-src 'none'", "form-action 'none'", "base-uri 'none'"]) {
  assert(policy.split('; ').includes(directive), directive)
}
assert(!policy.includes('unsafe-'))
const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1])
assert.equal(new Set(ids).size, ids.length)
for (const [,id] of app.matchAll(/document\.getElementById\('([^']+)'\)/g)) {
  assert(ids.includes(id) || pen.includes('id="'+id+'"'), id)
}
for (const [,url] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
  assert(url.startsWith('./') && read(url).length)
}
assert(read('style.css').includes('#pad'))
console.log('OK:', keys.length, 'letters,', strokes, 'strokes,', accepted.length + rejected.length, 'input cases, CSP, DOM IDs and local assets')
