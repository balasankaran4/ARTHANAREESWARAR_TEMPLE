import { Outlet } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import { useTranslation } from 'react-i18next'
import { useEffect } from 'react'

export function Layout() {
  const { i18n, t } = useTranslation()
  useEffect(() => {
    document.documentElement.lang = i18n.language
    document.title = t('title') + ' · E-Guide'
  }, [i18n.language, t])
  return (
    <MotionConfig reducedMotion="user">
      <Outlet />
    </MotionConfig>
  )
}
