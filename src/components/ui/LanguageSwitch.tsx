import { useTranslation } from 'react-i18next'

export function LanguageSwitch() {
  const { t, i18n } = useTranslation()
  return (
    <div role="group" aria-label={t('language')} className="flex gap-4">
      {(['ta', 'en'] as const).map(code => (
        <button key={code} lang={code} aria-pressed={i18n.language === code}
          className="min-h-11 min-w-11 cursor-pointer border-b-2 border-transparent aria-pressed:border-sunset"
          onClick={() => void i18n.changeLanguage(code)}>
          {code === 'ta' ? 'தமிழ்' : 'EN'}
        </button>
      ))}
    </div>
  )
}
