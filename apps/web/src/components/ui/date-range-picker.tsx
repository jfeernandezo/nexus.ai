'use client'

import { useState } from 'react'
import { CalendarIcon } from 'lucide-react'
import { format, subDays } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Button } from '@/components/ui/button'
import { useDashboardStore } from '@/store/dashboard'

const presets = [
  { label: 'Últimos 7 dias', days: 7 },
  { label: 'Últimos 30 dias', days: 30 },
  { label: 'Últimos 90 dias', days: 90 },
]

export function DateRangePicker() {
  const { dateRange, setDateRange } = useDashboardStore()
  const [open, setOpen] = useState(false)

  const label = `${format(new Date(dateRange.from), 'dd/MM/yy')} — ${format(new Date(dateRange.to), 'dd/MM/yy')}`

  return (
    <div className="relative">
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(!open)}
        className="gap-2"
      >
        <CalendarIcon className="h-3.5 w-3.5" />
        {label}
      </Button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-1 rounded-lg border bg-card shadow-lg p-2 min-w-40">
          {presets.map(({ label: presetLabel, days }) => (
            <button
              key={days}
              className="block w-full rounded px-3 py-2 text-left text-sm hover:bg-muted transition-colors"
              onClick={() => {
                const to = format(new Date(), 'yyyy-MM-dd')
                const from = format(subDays(new Date(), days), 'yyyy-MM-dd')
                setDateRange({ from, to })
                setOpen(false)
              }}
            >
              {presetLabel}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
