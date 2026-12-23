import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<main>ChooseUniversity</main>} />
      <Route path="*" element={<main>Сторінку не знайдено</main>} />
    </Routes>
  </BrowserRouter>,
)
