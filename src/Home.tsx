import { useRef } from 'react'
import { Link } from 'react-router'
import { useOptions } from './useOptions'
import campus from './campus.png'

export function Home() {
  const { options } = useOptions()
  return (
    <>
      <main className="container hero">
        <div>
          <h1>Знайди свій<br />університет</h1>
          <p>Підбери програму навчання за своїми оцінками, знанням мов і бюджетом.</p>
          <div className="actions">
            <Link className="button primary" to="/questionnaire">Підібрати програму</Link>
            <Link className="button" to="/catalog">Відкрити каталог</Link>
          </div>
          {options && <dl className="stats">
            <div><dt>Виші з набором</dt><dd>{options.universities.length}</dd></div>
            <div><dt>Країни</dt><dd>{options.countries.length}</dd></div>
            <div><dt>Програми</dt><dd>{options.total}</dd></div>
            <div><dt>Анкети</dt><dd>{options.questionnaires}</dd></div>
          </dl>}

        </div>
        <img src={campus} alt="" width="1536" height="1024" fetchPriority="high" />
      </main>
      <HelpFooter />
    </>
  )
}

export function HelpFooter() {
  const help = useRef<HTMLDialogElement>(null)
  return (
    <>
      <footer className="container">
        <span>ChooseUniversity</span>
        <button className="help" aria-haspopup="dialog" onClick={() => help.current?.showModal()}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true">
            <circle cx="8" cy="8" r="6.5" />
            <path d="M8 7v5M8 4v1.5" strokeWidth="1.5" />
          </svg>
          Як працює підбір
        </button>
      </footer>
      <dialog ref={help} aria-labelledby="help-title">
        <h2 id="help-title">Як працює підбір</h2>
        <p>Анкета для учнів 9–11 класів в Україні підбирає бакалаврські програми за обраним напрямом і спеціальністю.</p>
        <p>Для програм за кордоном розподіл балів такий.</p>
        <ul>
          <li>Профільні предмети — до 30 балів, середній бал — до 20.</li>
          <li>Знання мови — до 30 балів.</li>
          <li>Навчання — до 10 балів, проживання та країна — по 5.</li>
        </ul>
        <p>Відсоток збігу не прогнозує ймовірність вступу. Непідтверджені вимоги потрібно уточнити.</p>
        <form method="dialog">
          <button className="button primary">Зрозуміло</button>
        </form>
      </dialog>
    </>
  )
}
