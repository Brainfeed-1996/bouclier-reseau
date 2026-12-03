import { useCallback } from 'react'
import { clsx } from 'clsx'
import { useTranslation } from '@/hooks/useTranslation'
import { Tooltip } from './Tooltip'

const LANGS = [
  { code: 'en', labelKey: 'en', flag: '🇬🇧' },
  { code: 'fr', labelKey: 'fr', flag: '🇫🇷' },
] as const

type LangCode = (typeof LANGS)[number]['code']

export interface LanguageSwitcherProps {
  className?: string
  showLabel?: boolean
}

export function LanguageSwitcher({ className, showLabel = true }: LanguageSwitcherProps) {
  const { t, i18n } = useTranslation()
  const current = i18n.language as LangCode

  const handleChange = useCallback(
    (code: LangCode) => {
      localStorage.setItem('language', code)
      void i18n.changeLanguage(code)
    },
    [i18n]
  )

  return (
    <Tooltip title="Changer la langue de l'application" description="Sélectionnez la langue d'affichage de l'interface.">
      <div className={clsx('glass rounded-xl p-3', className)}>
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-gray-300">{t('components.sidebar.language')}</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {LANGS.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => handleChange(lang.code)}
              className={clsx(
                'flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm transition-all duration-200',
                current === lang.code
                  ? 'bg-shield-blue-500/20 text-shield-blue-400 border border-shield-blue-500/30'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              )}
              aria-pressed={current === lang.code}
              aria-label={t(`components.sidebar.languages.${lang.labelKey}`)}
            >
              <span className="text-[16px]">{lang.flag}</span>
              {showLabel && <span className="text-xs capitalize">{t(`components.sidebar.languages.${lang.labelKey}`)}</span>}
            </button>
          ))}
        </div>
      </div>
    </Tooltip>
  )
}
