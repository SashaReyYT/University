import { Route, Routes } from 'react-router'
import { Header } from './Header'
import { Home } from './Home'

export function App() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="*" element={<main className="container">Сторінку не знайдено</main>} />
      </Routes>
    </>
  )
}
