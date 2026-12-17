import data from '../data/coursework.json'

export type SchoolKey = 'uiuc' | 'umsl' | 'umc' | 'tsu'

export interface Course {
  code: string
  title: string
  credits: number
  term: string
  school: SchoolKey
  subject: string
  note?: string
}

/** One line in a course list: a single course, or a research or seminar course repeated over several terms */
export interface CourseRow {
  key: string
  code: string
  title: string
  school: SchoolKey
  subject: string
  credits: number
  terms: string[]
  note?: string
}

export const courses = data.courses as Course[]
export const schoolNames = data.schools as Record<SchoolKey, string>

/** Newest first, matching the education entries */
export const schoolOrder: SchoolKey[] = ['uiuc', 'umsl', 'umc', 'tsu']

export const schoolShort: Record<SchoolKey, string> = {
  uiuc: 'Illinois',
  umsl: 'UMSL',
  umc: 'Mizzou',
  tsu: 'Truman State',
}

const season: Record<string, number> = { Spring: 1, Summer: 2, Fall: 3 }

/** "Fall 2017" -> sortable number */
export function termKey(term: string): number {
  const [s, y] = term.split(' ')
  return Number(y) * 10 + (season[s] ?? 0)
}

const repeats = new Set(['Research', 'Seminar'])

/** Merge research and seminar courses that recur term after term; list everything else as is */
export function groupCourses(list: Course[]): CourseRow[] {
  const rows = new Map<string, CourseRow>()
  for (const c of list) {
    const key = repeats.has(c.subject)
      ? `${c.school}|${c.code}|${c.title}`
      : `${c.school}|${c.code}|${c.title}|${c.term}`
    const row = rows.get(key)
    if (row) {
      row.credits += c.credits
      row.terms.push(c.term)
    } else {
      rows.set(key, { key, code: c.code, title: c.title, school: c.school, subject: c.subject, credits: c.credits, terms: [c.term], note: c.note })
    }
  }
  const out = [...rows.values()]
  for (const r of out) r.terms.sort((a, b) => termKey(a) - termKey(b))
  // newest first, by the last term a course ran
  return out.sort((a, b) => termKey(b.terms[b.terms.length - 1]) - termKey(a.terms[a.terms.length - 1]) || a.code.localeCompare(b.code))
}

/** "Fall 2017", or "Fall 2017 – Summer 2021 · 7 terms" */
export function termLabel(terms: string[]): string {
  if (terms.length === 1) return terms[0]
  return `${terms[0]} – ${terms[terms.length - 1]} · ${terms.length} terms`
}

export interface SubjectTotal {
  subject: string
  credits: number
  count: number
}

/** Credits per subject, largest first, with "Other" last */
export function subjectTotals(list: Course[] = courses): SubjectTotal[] {
  const m = new Map<string, SubjectTotal>()
  for (const c of list) {
    const t = m.get(c.subject) ?? { subject: c.subject, credits: 0, count: 0 }
    t.credits += c.credits
    m.set(c.subject, t)
  }
  // count lines as the list shows them, with repeated research and seminar courses merged
  for (const t of m.values()) t.count = groupCourses(list.filter(c => c.subject === t.subject)).length
  return [...m.values()].sort((a, b) => {
    if (a.subject === 'Other') return 1
    if (b.subject === 'Other') return -1
    return b.credits - a.credits
  })
}

export const fmtCredits = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1))
