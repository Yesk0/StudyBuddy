import { describe, expect, it } from 'vitest'

// Every source file of the interface, as text (tests excluded).
const sources = import.meta.glob(['/src/**/*.{ts,tsx}', '!/src/**/*.test.{ts,tsx}', '!/src/test/**'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const FORBIDDEN = [/\bdemo\b/i, /demo mode/i, /test user/i, /seed user/i, /virtual student/i, /\bis_bot\b/]

describe('interface wording', () => {
  it('reads the source files', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(50)
  })

  it.each(FORBIDDEN.map((pattern) => [pattern.source, pattern] as const))(
    'never mentions %s',
    (_, pattern) => {
      const offenders = Object.entries(sources)
        .filter(([, text]) => pattern.test(text))
        .map(([path]) => path)
      expect(offenders).toEqual([])
    },
  )
})
