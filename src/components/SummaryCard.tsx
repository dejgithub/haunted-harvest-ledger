interface Props {
  label: string
  value: string
  detail?: string
  tone?: 'default' | 'good' | 'danger'
}

const toneClass = {
  default: 'text-fog',
  good: 'text-ember',
  danger: 'text-danger',
}

export default function SummaryCard({ label, value, detail, tone = 'default' }: Props) {
  return (
    <div className="soft-card">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
      <p className={`mt-1 text-xl font-bold tabular-nums ${toneClass[tone]}`}>{value}</p>
      {detail && <p className="mt-0.5 text-xs text-muted">{detail}</p>}
    </div>
  )
}
