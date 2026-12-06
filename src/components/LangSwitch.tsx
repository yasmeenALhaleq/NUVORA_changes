import { useI18n } from '../lib/i18n'

// Shows the language you can switch to ("العربية" while in English, "English" while in Arabic).
export function LangSwitch({ className = '' }: { className?: string }) {
  const { lang, setLang, t } = useI18n()
  const next = lang === 'ar' ? 'en' : 'ar'
  return (
    <button type="button" onClick={() => setLang(next)} lang={next} aria-label={`${t('Language')}: ${next === 'ar' ? 'العربية' : 'English'}`}
      className={`inline-flex h-9 items-center rounded-lg px-3 text-sm font-medium text-tx2 transition-colors hover:bg-elev hover:text-tx ${className}`}>
      {next === 'ar' ? 'العربية' : 'English'}
    </button>
  )
}
