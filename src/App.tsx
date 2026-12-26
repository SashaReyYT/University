import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import { Header } from './Header'
import { ComparisonProvider } from './Comparison'
import { CompareView } from './CompareView'
import { SessionProvider } from './Account'
import { Profile } from './Profile'
import { FavouritesProvider } from './Favourites'
import { SavedProgrammes } from './SavedProgrammes'
import { Home } from './Home'
import { Catalog } from './Catalog'
import { AuthView, Confirmation } from './AuthView'
import { Recovery } from './Recovery'
import { Questionnaire } from './Questionnaire'

const Europe = lazy(() => import('./Europe'))
const Ukraine = lazy(() => import('./Ukraine'))

export function App() {
  return (
    <SessionProvider>
      <FavouritesProvider>
        <ComparisonProvider>
          <Header />
          <Suspense fallback={<main className="container">Завантажуємо…</main>}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/catalog" element={<Catalog />} />
              <Route path="/catalog/europe" element={<Europe />} />
              <Route path="/catalog/ukraine" element={<Ukraine />} />
              <Route path="/compare" element={<CompareView />} />
              <Route path="/favourites" element={<SavedProgrammes />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/questionnaire" element={<Questionnaire />} />
              <Route path="/register" element={<AuthView key="register" register />} />
              <Route path="/login" element={<AuthView key="login" />} />
              <Route path="/auth/confirm" element={<Confirmation />} />
              <Route path="/forgot" element={<Recovery key="request" />} />
              <Route path="/auth/recovery" element={<Recovery key="reset" reset />} />
              <Route path="*" element={<main className="container">Сторінку не знайдено</main>} />
            </Routes>
          </Suspense>
        </ComparisonProvider>
      </FavouritesProvider>
    </SessionProvider>
  )
}
