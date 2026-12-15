import { test } from 'node:test'
import assert from 'node:assert/strict'
import { findCycles, findUnknownDeps } from '../lib/graph.mjs'

test('acyclic graph yields no cycles', () => {
  const edges = new Map([
    ['a', ['b', 'c']],
    ['b', ['c']],
    ['c', []],
  ])
  assert.deepEqual(findCycles(edges), [])
})

test('detects a self-cycle', () => {
  const edges = new Map([['a', ['a']]])
  assert.deepEqual(findCycles(edges), [['a', 'a']])
})

test('detects a three-node cycle', () => {
  const edges = new Map([
    ['a', ['b']],
    ['b', ['c']],
    ['c', ['a']],
  ])
  const cycles = findCycles(edges)
  assert.equal(cycles.length, 1)
  assert.equal(cycles[0][0], cycles[0][cycles[0].length - 1])
  assert.equal(new Set(cycles[0]).size, 3)
})

test('reports each distinct cycle once', () => {
  const edges = new Map([
    ['a', ['b']],
    ['b', ['a']],
    ['c', ['d']],
    ['d', ['c']],
  ])
  assert.equal(findCycles(edges).length, 2)
})

test('detects deps pointing at unknown nodes', () => {
  const edges = new Map([
    ['a', ['b', 'ghost']],
    ['b', []],
  ])
  assert.deepEqual(findUnknownDeps(edges), [{ id: 'a', dep: 'ghost' }])
})

test('unknown deps are empty when every dep resolves', () => {
  const edges = new Map([
    ['a', ['b']],
    ['b', []],
  ])
  assert.deepEqual(findUnknownDeps(edges), [])
})

test('neither function throws on a missing dependency list', () => {
  // loadShards reports a missing depends_on key but still adds the shard,
  // so undefined reaches the graph as a real input.
  const edges = new Map([
    ['a', ['b']],
    ['b', undefined],
  ])
  assert.deepEqual(findCycles(edges), [])
  assert.deepEqual(findUnknownDeps(edges), [])
})

test('cyclic iff non-empty: the contract the linter relies on', () => {
  // A representative cycle per region, NOT every simple cycle. The
  // bidirectional triangle has five simple cycles; three representatives
  // is correct and sufficient, because one reported cycle fails the gate.
  const triangle = new Map([
    ['a', ['b', 'c']],
    ['b', ['c', 'a']],
    ['c', ['a', 'b']],
  ])
  assert.ok(findCycles(triangle).length >= 1)
  const dag = new Map([
    ['a', ['b', 'c']],
    ['b', ['c']],
    ['c', []],
  ])
  assert.deepEqual(findCycles(dag), [])
})
