import { Link, NavLink } from 'react-router'

export function Header() {
  return (
    <header>
      <div className="container bar">
        <Link className="brand" to="/" aria-label="ChooseUniversity — головна">
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <path fill="#a899ff" d="M1 11 20 2l19 9-19 9z" />
            <path fill="#7563ff" d="M2 16l16 7v14L2 29z" />
            <path fill="#9687ff" d="m38 16-16 7v14l16-8z" />
          </svg>
          ChooseUniversity
        </Link>
        <nav aria-label="Основна навігація">
          <button disabled>Підбір</button>
          <NavLink to="/catalog">Каталог</NavLink>
          <button disabled>Порівняння</button>
          <button disabled>Обране</button>
        </nav>
        <Link to="/register" className="button login">
          <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <circle cx="10" cy="7" r="3.5" />
            <path d="M3 18v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2" />
          </svg>
          Реєстрація
        </Link>
      </div>
    </header>
  )
}
