import { translate, type TranslationKey } from '../lib/i18n'
import type { CandleLevel, Language } from '../types'

interface Props {
  lit: CandleLevel
  language: Language
}

const levelLabels: Record<CandleLevel, TranslationKey> = {
  0: 'dashboard.candle0',
  1: 'dashboard.candle1',
  2: 'dashboard.candle2',
  3: 'dashboard.candle3',
}

export default function CandleRow({ lit, language }: Props) {
  return (
    <section className="card" aria-labelledby="candles-title">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 id="candles-title" className="section-title">
            {translate(language, 'dashboard.profitCandles')}
          </h2>
          <p className="text-sm text-muted">{translate(language, levelLabels[lit])}</p>
        </div>
        <div className="flex items-end gap-2" role="img" aria-label={translate(language, 'dashboard.candleLevel', { count: lit })}>
          {[0, 1, 2].map((index) => {
            const isLit = index < lit
            return (
              <div key={index} className="flex h-16 w-7 flex-col items-center justify-end">
                <div
                  aria-hidden="true"
                  className={`h-5 w-3 rounded-[50%_50%_45%_45%] ${
                    isLit
                      ? 'bg-flame shadow-candle animate-flicker'
                      : 'bg-wand/25'
                  }`}
                />
                <div
                  aria-hidden="true"
                  className={`h-9 w-4 rounded-sm border ${
                    isLit ? 'border-ember/60 bg-fog/90' : 'border-muted/20 bg-muted/15'
                  }`}
                />
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
