import data from './uaPrograms.json'
import { specialtyId, titleKey } from './uaFields'

const archived = new Set(data.archived.map(s => s.id))
const titles = new Map<string, Map<string, string>>()
for (const [id, courses] of Object.entries(data.programs)) {
  if (archived.has(Number(id))) continue
  for (const [, raw, title, bases] of courses) {
    if (typeof raw !== 'string' || typeof title !== 'string' || !Array.isArray(bases) || !bases.includes('40')) continue
    const code = specialtyId(raw)
    if (!titles.has(code)) titles.set(code, new Map())
    titles.get(code)!.set(titleKey(title), title)
  }
}

export default function UaProgram({ code, value, onChange }: { code: string, value: string, onChange: (title: string) => void }) {
  const names = [...(titles.get(code)?.values() ?? [])].sort((a, b) => a.localeCompare(b, 'uk'))
  if (names.length < 2) return null
  return <label>Освітня програма<select className="field" name="program" value={value} onChange={e => onChange(e.target.value)}>
    <option value="">Усі програми спеціальності</option>
    {names.map(name => <option key={name}>{name}</option>)}
  </select></label>
}
