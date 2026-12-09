export interface Options {
  extract: boolean
  separator: string
  start: number
  end: number
  trim: boolean
  skipBlank: boolean
  dedupe: boolean
  insensitive: boolean
  sort: 'none' | 'asc' | 'desc'
}
export function transform(input: string, options: Options) {
  const lines = input === '' ? [] : input.split(/\r\n|\n|\r/)
  let skipped = 0
  let duplicates = 0
  const seen = new Set<string>()
  const result: string[] = []
  for (let line of lines) {
    if (options.trim) line = line.trim()
    if (options.extract) {
      const parts = line.split(options.separator)
      if (parts.length < options.end) {
        skipped++
        continue
      }
      line = parts.slice(options.start - 1, options.end).join(options.separator)
      if (options.trim) line = line.trim()
    }
    if (options.skipBlank && !line.trim()) {
      skipped++
      continue
    }
    const key = options.insensitive ? line.toLocaleLowerCase('vi') : line
    if (options.dedupe && seen.has(key)) {
      duplicates++
      continue
    }
    seen.add(key)
    result.push(line)
  }
  if (options.sort !== 'none')
    result.sort(
      (a, b) => a.localeCompare(b, 'vi', { numeric: true }) * (options.sort === 'asc' ? 1 : -1),
    )
  return {
    text: result.join('\n'),
    inputCount: lines.length,
    outputCount: result.length,
    duplicates,
    skipped,
  }
}
