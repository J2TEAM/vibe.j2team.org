import { describe, expect, it } from 'vitest'
import { flatten, jsonPath, pointer } from './logic'
describe('JSONPath Explorer', () => {
  it('distinguishes object keys and array indexes', () => {
    expect(jsonPath(['items', 0, 'a.b', '0'])).toBe('$.items[0]["a.b"]["0"]')
    expect(pointer(['a/b', '~x', 0])).toBe('/a~1b/~0x/0')
  })
  it('visits nested values and primitive roots', () => {
    expect(flatten({ a: [false, null] }).map((x) => jsonPath(x.path))).toEqual([
      '$',
      '$.a',
      '$.a[0]',
      '$.a[1]',
    ])
    expect(flatten(null)[0]?.value).toBeNull()
    expect(flatten([1, 2, 3], 2)).toHaveLength(2)
  })
})
