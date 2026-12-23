import { Link, NavLink } from 'react-router'
import { Account } from './Account'
import { useComparison } from './Comparison'

export function Header() {
  const { ids } = useComparison()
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
          <NavLink to="/questionnaire">Підбір</NavLink>
          <NavLink to="/catalog">Каталог</NavLink>
          <NavLink to="/compare">Порівняння ({ids.length})</NavLink>
          <NavLink to="/favourites">Обране</NavLink>
        </nav>
        <Account />
      </div>
    </header>
  )
}
