import type { LedgerData, Settings } from './types'
import type { TranslationKey, TranslationVars } from './lib/i18n'

export type Notify = (key: TranslationKey, vars?: TranslationVars) => void

export interface ScreenProps {
  data: LedgerData
  settings: Settings
  refresh: () => Promise<void>
  notify: Notify
}
