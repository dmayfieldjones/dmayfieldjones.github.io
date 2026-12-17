import { useMemo, useState } from 'react'
import {
  courses,
  fmtCredits,
  groupCourses,
  schoolNames,
  schoolOrder,
  schoolShort,
  subjectTotals,
  termLabel,
  type SchoolKey,
} from '../../lib/coursework'

type Mode = 'subject' | 'school'

const totals = subjectTotals()
const maxCredits = Math.max(...totals.map(t => t.credits))

const schoolCounts = Object.fromEntries(
  schoolOrder.map(s => [s, courses.filter(c => c.school === s).length]),
) as Record<SchoolKey, number>

export default function CourseExplorer() {
  const [mode, setMode] = useState<Mode>('subject')
  const [subject, setSubject] = useState(totals[0].subject)
  const [school, setSchool] = useState<SchoolKey>('uiuc')

  const rows = useMemo(
    () =>
      groupCourses(
        courses.filter(c => (mode === 'subject' ? c.subject === subject : c.school === school)),
      ),
    [mode, subject, school],
  )

  const heading =
    mode === 'subject'
      ? `${subject}: ${rows.length} ${rows.length === 1 ? 'course' : 'courses'}`
      : `${schoolNames[school]}: ${rows.length} ${rows.length === 1 ? 'course' : 'courses'}`

  return (
    <div className="cx">
      <div className="cx-tabs" role="group" aria-label="Browse coursework">
        <button type="button" aria-pressed={mode === 'subject'} onClick={() => setMode('subject')}>
          By subject
        </button>
        <button type="button" aria-pressed={mode === 'school'} onClick={() => setMode('school')}>
          By school
        </button>
      </div>

      <div className="cx-body">
        {mode === 'subject' ? (
          <div className="cx-chart" role="group" aria-label="Credits by subject. Pick a subject to list its courses.">
            <p className="cx-axis" aria-hidden="true">Credits by subject</p>
            {totals.map(t => (
              <button
                key={t.subject}
                type="button"
                className="cx-bar"
                aria-pressed={t.subject === subject}
                aria-label={`${t.subject}: ${fmtCredits(t.credits)} credits, ${t.count} ${t.count === 1 ? 'course' : 'courses'}`}
                onClick={() => setSubject(t.subject)}
              >
                <span className="cx-bar-label">{t.subject}</span>
                <span className="cx-bar-track">
                  <span className="cx-bar-fill" style={{ width: `${(t.credits / maxCredits) * 100}%` }} />
                  <span className="cx-bar-value">{fmtCredits(t.credits)}</span>
                </span>
                <span className="cx-tip" aria-hidden="true">
                  <strong>{fmtCredits(t.credits)} credits</strong> {t.count} {t.count === 1 ? 'course' : 'courses'}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="cx-schools" role="group" aria-label="Pick a school to list its courses">
            {schoolOrder.map(s => (
              <button key={s} type="button" aria-pressed={s === school} onClick={() => setSchool(s)}>
                <span>{schoolNames[s]}</span>
                <span className="cx-count">{schoolCounts[s]} {schoolCounts[s] === 1 ? 'course' : 'courses'}</span>
              </button>
            ))}
          </div>
        )}

        <div className="cx-list" aria-live="polite">
          <h4>{heading}</h4>
          <ul>
            {rows.map(r => (
              <li key={r.key}>
                <span className="cx-title">{r.title}</span>
                <span className="cx-meta">
                  {r.code} · {mode === 'subject' ? schoolShort[r.school] : r.subject} · {termLabel(r.terms)}
                  {r.credits > 0 && ` · ${fmtCredits(r.credits)} cr`}
                </span>
                {r.note && <span className="cx-note">{r.note}</span>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
