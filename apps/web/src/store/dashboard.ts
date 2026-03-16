import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { format, subDays } from 'date-fns'

interface DateRange {
  from: string
  to: string
}

interface DashboardState {
  selectedClientId: string | null
  dateRange: DateRange
  setSelectedClientId: (id: string) => void
  setDateRange: (range: DateRange) => void
}

export const useDashboardStore = create<DashboardState>()(
  persist(
    (set) => ({
      selectedClientId: null,
      dateRange: {
        from: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
        to: format(new Date(), 'yyyy-MM-dd'),
      },

      setSelectedClientId: (id) => set({ selectedClientId: id }),
      setDateRange: (range) => set({ dateRange: range }),
    }),
    {
      name: 'nexus-dashboard',
    },
  ),
)
