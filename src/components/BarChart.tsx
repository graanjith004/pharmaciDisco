import { memo } from 'react'
import { Card } from './ui'

/** One series of daily totals. Hover, focus or tap a bar to read its value. */
export const BarChart = memo(function BarChart({ title, data, format }: {
  title: string; data: { label: string; value: number }[]; format: (n: number) => string
}) {
  const max = Math.max(...data.map((d) => d.value), 1)
  return (
    <Card className="flex flex-col p-5">
      <h2 className="text-lg">{title}</h2>
      <ul className="mt-9 flex h-44 shrink-0 grow items-stretch gap-2">
        {data.map((d, i) => {
          const peak = d.value === max
          return (
            <li key={i} tabIndex={0} aria-label={`${d.label}: ${format(d.value)}`} className="group flex flex-1 flex-col rounded-md">
              <div className="relative flex flex-1 items-end justify-center border-b border-line">
                <div className="relative w-full max-w-6 rounded-t bg-primary transition-[height,opacity] duration-500 ease-enter group-hover:opacity-75"
                  style={{ height: `${(d.value / max) * 100}%` }}>
                  {/* The peak is labelled; other values appear on demand. */}
                  <span aria-hidden className={`absolute bottom-full left-1/2 z-10 mb-1.5 -translate-x-1/2 rounded-md px-1.5 py-0.5 text-xs font-semibold whitespace-nowrap ${
                    peak ? 'text-ink' : 'bg-ink text-surface opacity-0 transition-opacity group-hover:opacity-100 group-focus:opacity-100'}`}>
                    {format(d.value)}
                  </span>
                </div>
              </div>
              <span aria-hidden className="pt-2 text-center text-xs text-muted">{d.label}</span>
            </li>
          )
        })}
      </ul>
    </Card>
  )
})
