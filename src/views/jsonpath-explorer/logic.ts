export type JsonValue =
  | null
  | boolean
  | number
  | string
  | JsonValue[]
  | { [key: string]: JsonValue }
export type Segment = string | number
export interface NodeRow {
  key: string
  path: Segment[]
  value: JsonValue
  depth: number
  expandable: boolean
}
export function jsonPath(path: Segment[]): string {
  return (
    '$' +
    path
      .map((k) =>
        typeof k === 'number'
          ? '[' + k + ']'
          : /^[A-Za-z_$][\w$]*$/.test(k)
            ? '.' + k
            : '[' + JSON.stringify(k) + ']',
      )
      .join('')
  )
}
export function pointer(path: Segment[]): string {
  return path.map((k) => '/' + String(k).replace(/~/g, '~0').replace(/\//g, '~1')).join('')
}
export function flatten(root: JsonValue, limit = 20000): NodeRow[] {
  const rows: NodeRow[] = []
  const stack: NodeRow[] = [
    {
      key: '$',
      path: [],
      value: root,
      depth: 0,
      expandable: root !== null && typeof root === 'object',
    },
  ]
  while (stack.length && rows.length < limit) {
    const node = stack.pop()
    if (!node) break
    rows.push(node)
    if (node.value === null || typeof node.value !== 'object') continue
    const entries: [Segment, JsonValue][] = Array.isArray(node.value)
      ? node.value.map((v, i) => [i, v])
      : Object.entries(node.value)
    for (let i = entries.length - 1; i >= 0; i--) {
      const entry = entries[i]
      if (!entry) continue
      const [key, value] = entry
      stack.push({
        key: String(key),
        path: [...node.path, key],
        value,
        depth: node.depth + 1,
        expandable: value !== null && typeof value === 'object',
      })
    }
  }
  return rows
}
