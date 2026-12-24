import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Layout } from './components/layout/Layout'
import { Home } from './pages/Home'

const ModelTest = import.meta.env.DEV ? lazy(() => import('./pages/ModelTest')) : null
const History = lazy(() => import('./pages/History').then(module => ({ default: module.History })))

export function App() {
  const { t } = useTranslation()
  return (
    <BrowserRouter>
      <Routes>
        {ModelTest && <Route path="/model-test" element={<Suspense><ModelTest /></Suspense>} />}
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="history" element={<Suspense fallback={<div className="min-h-screen bg-midnight" />}><History /></Suspense>} />
          <Route
            path="*"
            element={
              <main className="m-auto text-center">
                <h1>{t('missing')}</h1>
                <Link className="text-sunset underline" to="/">
                  {t('back')}
                </Link>
              </main>
            }
          />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
