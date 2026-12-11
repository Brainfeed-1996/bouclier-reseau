import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './resources/en.json'
import fr from './resources/fr.json'

// Le code utilise à la fois le namespace par défaut ('translation', arbre complet)
// et des namespaces explicites (useTranslation('network'), ('components'), ('common'), ...).
// On enregistre donc chaque section de premier niveau comme namespace, en plus
// de l'arbre complet sous 'translation', pour que les deux styles fonctionnent.
function buildResources(bundle: Record<string, unknown>) {
  const res: Record<string, unknown> = { translation: bundle }
  for (const [key, value] of Object.entries(bundle)) {
    res[key] = value
  }
  return res
}

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: buildResources(en as unknown as Record<string, unknown>),
      fr: buildResources(fr as unknown as Record<string, unknown>),
    } as never,
    lng: localStorage.getItem('language') || 'fr',
    fallbackLng: 'fr',
    defaultNS: 'translation',
    load: 'languageOnly',
    cleanCode: true,
    returnNull: false,
    returnEmptyString: false,
    interpolation: {
      escapeValue: false,
    },
  })

export default i18n
