import test from 'node:test'
import assert from 'node:assert/strict'
import {nodes, edges, places} from './public/relay/survey-data.mjs'
import {features} from './public/relay/campus.mjs'
import {inside, edgeDistance} from './public/relay/field-session.mjs'

const point = new Map(nodes.map(p => [p.id, p]))
const feet = new Map(features.filter(([type]) => type === 'foot').map(([, id, line]) => [id, line]))
const equal = (id, [x, y]) => point.get(id).lon === x && point.get(id).lat === y
const metres = (a, b) => Math.hypot((point.get(a).lon - point.get(b).lon)*106800,
                                   (point.get(a).lat - point.get(b).lat)*111200)

test('Every candidate is an existing campus footway vertex, with distinct, source-backed landmarks', () => {
  assert.equal(point.size, nodes.length)
  for (const p of nodes) {
    assert.ok(inside(p) && edgeDistance(p) > 2)
    assert.ok([...feet.values()].some(line => line.some(v => equal(p.id, v))))
  }
  for (const k of ['node', 'way']) assert.equal(new Set(places.map(p => p[k])).size, places.length)
  for (const p of places) {
    assert.ok(point.has(p.node) && p.en && p.th)
    assert.ok(features.some(([kind, id]) => ['building', 'pitch'].includes(kind) && id === p.way))
  }
  assert.equal(places.find(p => p.way === 490343932).node, 4825244317)
})

test('Edges preserve every intervening OSM vertex and exclude ambiguous grade connections', () => {
  assert.equal(edges.length, 6)
  const held = [490343936, 927712314, 931155663, 1108020670]
  assert.equal(new Set(edges.map(({a,b}) => [a,b].sort().join('/'))).size, edges.length)
  for (const {a, b, way} of edges) {
    assert.ok([490343927, 68312921].includes(way))
    const indices = [a,b].map(id => feet.get(way).findIndex(v => equal(id,v)))
    assert.ok(indices.every(i => i >= 0) && Math.abs(indices[0] - indices[1]) === 1)
    for (const id of held) assert.ok(!feet.get(id)?.some(v => equal(a,v) || equal(b,v)))
  }
})

test('Only A2, playground and basketball are connected. Path length follows bends', () => {
  const route = new Map([[4825244317, 0]])
  for (const [at, m] of route) {
    for (const {a, b} of edges) {
      if (a !== at && b !== at) continue
      const to = a === at ? b : a
      if (!route.has(to)) route.set(to, m + metres(at,to))
    }
  }
  assert.equal(route.size, 7)
  assert.deepEqual(places.filter(p => route.has(p.node)).map(p => p.way).sort(),
    [490343932,927712311,143518273].sort())
  assert.ok(route.get(13071024953) > 109 && route.get(13071024953) < 113)
  assert.ok(route.get(8606823660) > 198 && route.get(8606823660) < 203)
  assert.ok(route.get(8606823660) > 3 * metres(4825244317,8606823660))
  assert.ok(!route.has(822478686) && !route.has(8606823620))
})
