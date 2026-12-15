export function findUnknownDeps(edges) {
  const unknown = []
  for (const [id, deps] of edges) {
    // `?? []` matches findCycles' tolerance: a shard missing its depends_on key
    // still reaches the graph, and a linter must report that, not crash on it.
    for (const dep of deps ?? []) {
      if (!edges.has(dep)) unknown.push({ id, dep })
    }
  }
  return unknown
}

// Acyclicity detector, not an elementary-cycle enumerator: returns [] iff the graph
// is acyclic, otherwise at least one and at most one representative cycle per node
// set reached. Back-edge DFS finds a cycle per strongly-connected region, not every
// simple cycle within it, sufficient, because the finding is blocking, so one
// reported cycle fails the gate and the next run surfaces the next one.
//
// Iterative with an explicit stack. Recursion would be fine at expected sizes,
// but the same function runs over the task graph, which can reach several hundred nodes.
export function findCycles(edges) {
  const WHITE = 0
  const GREY = 1
  const BLACK = 2
  const colour = new Map([...edges.keys()].map((k) => [k, WHITE]))
  const cycles = []
  const seen = new Set()

  for (const root of edges.keys()) {
    if (colour.get(root) !== WHITE) continue
    const stack = [{ node: root, path: [root], iter: 0 }]
    while (stack.length > 0) {
      const frame = stack[stack.length - 1]
      colour.set(frame.node, GREY)
      const deps = edges.get(frame.node) ?? []
      if (frame.iter >= deps.length) {
        colour.set(frame.node, BLACK)
        stack.pop()
        continue
      }
      const dep = deps[frame.iter++]
      if (!edges.has(dep)) continue
      if (colour.get(dep) === GREY) {
        const start = frame.path.indexOf(dep)
        const cycle = [...frame.path.slice(start), dep]
        const key = [...cycle.slice(0, -1)].sort().join('|')
        if (!seen.has(key)) {
          seen.add(key)
          cycles.push(cycle)
        }
        continue
      }
      if (colour.get(dep) === WHITE) {
        stack.push({ node: dep, path: [...frame.path, dep], iter: 0 })
      }
    }
  }
  return cycles
}
