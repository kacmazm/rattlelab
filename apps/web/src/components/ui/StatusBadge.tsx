import type { ReactNode } from 'react'

export type StatusTone = 'available' | 'pending' | 'neutral' | 'historical' | 'not-evaluated'

interface StatusBadgeProps {
  children: ReactNode
  tone: StatusTone
  dot?: boolean
}

export function StatusBadge({ children, tone, dot = true }: StatusBadgeProps) {
  return (
    <span className={`status-badge status-badge--${tone}`}>
      {dot && <span className="status-badge__dot" aria-hidden="true" />}
      <span>{children}</span>
    </span>
  )
}
