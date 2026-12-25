import { useEffect, useState } from 'react'
import { useOptions } from './useOptions'

type Props = { filters: URLSearchParams, onChange: (next: URLSearchParams) => void, fixedField?: string }

export function CatalogFilters({ filters, onChange, fixedField }: Props) {
  const { options, error, retry } = useOptions(fixedField ? 'bachelor' : '')
  const [open, setOpen] = useState(() => window.matchMedia('(min-width: 841px)').matches)

  useEffect(() => {
    const wide = window.matchMedia('(min-width: 841px)')
    const resize = () => setOpen(wide.matches)
    wide.addEventListener('change', resize)
    return () => wide.removeEventListener('change', resize)
  }, [])

  function update(key: string, value: string) {
    const next = new URLSearchParams(filters)
    if (value) next.set(key, value)
    else next.delete(key)
    onChange(next)
  }

  const fee = filters.get('maxFee') ?? ''
  return (
    <aside className="filters">
      <details open={open} onToggle={event => setOpen(event.currentTarget.open)}>
        <summary>Фільтри{filters.size > 0 && ` (${filters.size})`}</summary>
        <div className="filter-controls">
          {error && <button onClick={retry}>Завантажити фільтри ще раз</button>}
          {!options && !error && <span>Завантажуємо…</span>}
          {options && (
            <>
              <fieldset>
                <legend>Країна</legend>
                {options.countries.map(({ code, name }) => (
                  <label key={code}>
                    <input type="checkbox" checked={filters.has('country', code)} onChange={event => {
                      const next = new URLSearchParams(filters)
                      if (event.target.checked) next.append('country', code)
                      else next.delete('country', code)
                      onChange(next)
                    }} />
                    {name}
                  </label>
                ))}
              </fieldset>
              {(['field', 'language'] as const).map(key => (
                <label key={key}>
                  {key === 'field' ? 'Напрям' : 'Мова навчання'}
                  <select className="field" disabled={key === 'field' && !!fixedField}
                    value={key === 'field' && fixedField ? fixedField : filters.get(key) ?? ''}
                    onChange={event => update(key, event.target.value)}>
                    {!(key === 'field' && fixedField) && <option value="">Усі</option>}
                    {options[`${key}s`].map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
                  </select>
                </label>
              ))}
              <label>
                Плата за рік до, €
                <input className="field" type="text" inputMode="decimal" placeholder="Без обмежень"
                  value={fee} onChange={event => {
                    const value = event.target.value.replace(',', '.')
                    if (/^\d{0,10}$|^\d{1,10}\.\d{0,2}$/.test(value)) update('maxFee', value)
                  }} />
              </label>
              <label>
                <input type="checkbox" checked={fee !== '' && Number(fee) === 0}
                  onChange={event => update('maxFee', event.target.checked ? '0' : '')} />
                Безкоштовно
              </label>
            </>
          )}
          <button className="reset" disabled={!filters.size} onClick={() => onChange(new URLSearchParams())}>
            Скинути
          </button>
        </div>
      </details>
    </aside>
  )
}
