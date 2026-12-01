import { useTranslation as useI18nTranslation } from 'react-i18next'

export function useTranslation(ns?: string) {
  return useI18nTranslation(ns)
}
