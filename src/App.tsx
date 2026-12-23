import { Route, Routes } from 'react-router'
import { Header } from './Header'
import { Home } from './Home'
import { Catalog } from './Catalog'
import { AuthView, Confirmation } from './AuthView'

export function App() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/catalog" element={<Catalog />} />
        <Route path="/register" element={<AuthView key="register" register />} />
        <Route path="/login" element={<AuthView key="login" />} />
        <Route path="/auth/confirm" element={<Confirmation />} />
        <Route path="*" element={<main className="container">Сторінку не знайдено</main>} />
      </Routes>
    </>
  )
}
