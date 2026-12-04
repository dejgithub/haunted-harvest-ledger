import type { Language } from '../types'
import { en } from '../locales/en'
import { am } from '../locales/am'

export type TranslationKey = keyof typeof en
export type TranslationVars = Record<string, string | number>

const dictionaries: Record<Language, Record<TranslationKey, string>> = { en, am }

export function translate(
  language: Language,
  key: TranslationKey,
  vars?: TranslationVars,
): string {
  const template = dictionaries[language]?.[key] ?? dictionaries.en[key]
  if (!template) {
    if (import.meta.env.DEV) console.warn(`Missing translation key: ${key}`)
    return String(key)
  }
  return template.replace(/\{(\w+)\}/g, (_, name: string) =>
    vars && name in vars ? String(vars[name]) : '',
  )
}
