'use client'

import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/api'
import { useAuth } from '@/contexts/auth-context'
import { useDashboardStore } from '@/store/dashboard'

export function ClientSelector() {
  const { user } = useAuth()
  const { selectedClientId, setSelectedClientId } = useDashboardStore()

  const { data } = useQuery({
    queryKey: ['clients', user?.agency_id],
    queryFn: () =>
      apiClient
        .get(`/agencies/${user?.agency_id}/clients`)
        .then((r) => r.data.data),
    enabled: !!user?.agency_id,
  })

  const clients = data ?? []

  if (clients.length === 0) return null

  return (
    <select
      className="rounded-md border bg-background px-3 py-1.5 text-sm font-medium"
      value={selectedClientId ?? ''}
      onChange={(e) => setSelectedClientId(e.target.value)}
    >
      <option value="">Selecionar cliente...</option>
      {clients.map((c: any) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
    </select>
  )
}
