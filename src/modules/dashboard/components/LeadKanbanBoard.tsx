import { Calendar, Mail, Phone } from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { formatDateDDMMYYYY } from '@/lib/date-format'
import { getAvatarToneClass, getStatusStyle } from '@/lib/status-config'
import { cn } from '@/lib/utils'
import {
  PlatformBadge,
  StatusBadge,
} from '@/modules/leads/components/LeadBadges'
import { resolveSourceName } from '@/modules/leads/lib/lead-summary'
import type { ActiveSource, ActiveStatus, LeadRecord } from '@/types/lead'

interface LeadKanbanBoardProps {
  leads: LeadRecord[]
  sources: ActiveSource[]
  activeStatus: string
  statuses: ActiveStatus[]
}

export function LeadKanbanBoard({
  leads,
  sources,
  activeStatus,
  statuses,
}: LeadKanbanBoardProps) {
  const columns =
    activeStatus === 'All'
      ? statuses
      : statuses.filter((status) => String(status.id) === activeStatus)

  return (
    <div
      style={
        columns.length > 1
          ? { gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }
          : undefined
      }
      className={cn(
        'p-4',
        columns.length === 1
          ? 'grid grid-cols-1'
          : 'flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-4 xl:grid xl:overflow-visible xl:pb-4',
      )}
    >
      {columns.map((statusCol) => {
        const colLeads = leads.filter(
          (lead) => String(lead.status_id) === String(statusCol.id),
        )
        const style = getStatusStyle(statusCol.status_name)
        return (
          <div
            key={String(statusCol.id)}
            className={cn(
              'flex flex-col rounded-xl border border-border bg-muted/40',
              columns.length === 1
                ? 'w-full'
                : 'w-[285px] shrink-0 snap-start xl:min-w-0 xl:w-auto',
            )}
          >
            {/* Column Header */}
            <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <span className={cn('size-2 rounded-full', style.dot)} />
                <StatusBadge status={statusCol.status_name} />
              </div>
              <span className="rounded-full bg-card px-2 py-0.5 text-xs font-semibold text-muted-foreground ring-1 ring-border">
                {colLeads.length}
              </span>
            </div>

            {/* Column Cards */}
            <div
              className={cn(
                'flex-1 gap-2.5 p-2.5',
                columns.length === 1
                  ? 'grid sm:grid-cols-2 lg:grid-cols-3'
                  : 'flex flex-col',
              )}
            >
              {colLeads.length === 0 ? (
                <div className="flex min-h-24 items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">
                  No {statusCol.status_name.toLowerCase()} leads
                </div>
              ) : (
                colLeads.map((lead) => (
                  <div
                    key={String(lead.id)}
                    className="flex flex-col gap-2.5 rounded-xl border border-border bg-card p-3 shadow-2xs transition-shadow hover:shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <Avatar className="size-8 shrink-0">
                          <AvatarFallback
                            className={cn(
                              'text-xs font-semibold',
                              getAvatarToneClass(lead.full_name),
                            )}
                          >
                            {(lead.full_name || 'L').charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {lead.full_name}
                          </p>
                          <p className="truncate text-[11px] text-muted-foreground">
                            {lead.city || resolveSourceName(lead, sources)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1 text-xs text-muted-foreground">
                      <p className="flex items-center gap-1.5">
                        <Phone className="size-3 shrink-0" />
                        <span className="truncate text-foreground">
                          {lead.phone_number || '—'}
                        </span>
                      </p>
                      {lead.email ? (
                        <p className="flex items-center gap-1.5">
                          <Mail className="size-3 shrink-0" />
                          <span className="truncate">{lead.email}</span>
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-border pt-2">
                      <PlatformBadge platform={lead.platform} />
                      <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground tabular-nums">
                        <Calendar className="size-3" />
                        {formatDateDDMMYYYY(lead.lead_date)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="text-[11px] font-medium text-muted-foreground">
                        {resolveSourceName(lead, sources)}
                      </span>
                      <StatusBadge
                        status={lead.status_name ?? lead.status}
                        subStatus={lead.status_sub_name}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
