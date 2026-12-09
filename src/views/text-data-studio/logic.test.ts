import { describe, expect, it } from 'vitest'
import { transform, type Options } from './logic'
const options: Options = {
  extract: false,
  separator: '|',
  start: 1,
  end: 2,
  trim: true,
  skipBlank: true,
  dedupe: true,
  insensitive: false,
  sort: 'none',
}
describe('Text Data Studio', () => {
  it('preserves first occurrence and handles CRLF', () => {
    expect(transform(' a\r\nb\r\na\r\n ', options)).toEqual({
      text: 'a\nb',
      inputCount: 4,
      outputCount: 2,
      duplicates: 1,
      skipped: 1,
    })
  })
  it('extracts selected fields, skips incomplete rows and sorts', () => {
    expect(
      transform('z|10|x\na|2|x\nbad\nz|10|q', { ...options, extract: true, sort: 'asc' }),
    ).toEqual({ text: 'a|2\nz|10', inputCount: 4, outputCount: 2, duplicates: 1, skipped: 1 })
  })
  it('handles case insensitive duplicate detection', () => {
    expect(transform('ABC\nabc\nAbc', { ...options, insensitive: true }).text).toBe('ABC')
  })
})
