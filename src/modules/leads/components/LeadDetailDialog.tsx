import { useEffect, useState, type FormEvent } from 'react'
import {
  Calendar,
  Clock,
  Globe,
  History,
  Layers,
  Loader2,
  Mail,
  MapPin,
  MessageSquareText,
  Phone,
  Rocket,
  Tag,
  User,
} from 'lucide-react'
import { toast } from 'sonner'
import { formatDateDDMMYYYY } from '@/lib/date-format'
import { getStatusStyle } from '@/lib/status-config'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { Textarea } from '@/components/ui/textarea'
import {
  useActiveSourcesQuery,
  useActiveStatusesQuery,
  useActiveSubStatusesQuery,
  useLeadDetailQuery,
  useUpdateLeadMutation,
} from '../hooks/useLeads'
import { getFollowUpEntries, resolveSourceName } from '../lib/lead-summary'
import { StatusBadge } from './LeadBadges'

interface LeadDetailDialogProps {
  leadId: string | number | null
  initialMode?: 'view' | 'edit'
  readOnly?: boolean
  onClose: () => void
}

export function LeadDetailDialog({
  leadId,
  initialMode = 'view',
  readOnly = false,
  onClose,
}: LeadDetailDialogProps) {
  const { data: lead, isLoading } = useLeadDetailQuery(leadId)
  const { data: sources = [] } = useActiveSourcesQuery()
  const { data: statuses = [] } = useActiveStatusesQuery()
  const updateMutation = useUpdateLeadMutation()

  const [isEditing, setIsEditing] = useState(initialMode === 'edit')
  const [statusId, setStatusId] = useState('')
  const [statusSubId, setStatusSubId] = useState('0')
  const [remarks, setRemarks] = useState('')
  const [followup, setFollowup] = useState('')
  const { data: subStatuses = [] } = useActiveSubStatusesQuery(statusId || null)

  const initialStatusId = String(
    lead?.status_id ??
      statuses.find((statusOption) => statusOption.status_name === lead?.status_name)?.id ??
      '',
  )
  const initialStatusSubId = String(lead?.status_sub_id ?? 0)
  const isDirty =
    Boolean(lead && statuses.length > 0) &&
    (statusId !== initialStatusId ||
      statusSubId !== initialStatusSubId ||
      remarks !== (lead?.remarks ?? '') ||
      followup.trim() !== '')
  const followUpEntries = getFollowUpEntries(lead?.followup, statuses, subStatuses)

  useEffect(() => {
    setIsEditing(initialMode === 'edit')
  }, [initialMode, leadId])

  useEffect(() => {
    if (lead) {
      const fallbackStatus = statuses.find(
        (statusOption) => statusOption.status_name === lead.status_name,
      )
      setStatusId(String(lead.status_id ?? fallbackStatus?.id ?? ''))
      setStatusSubId(String(lead.status_sub_id ?? 0))
      setRemarks(lead.remarks ?? '')
      setFollowup('')
    }
  }, [lead, statuses])

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!leadId) return

    try {
      await updateMutation.mutateAsync({
        id: leadId,
        payload: {
          status_id: statusId,
          status_sub_id: statusSubId && statusSubId !== '0' ? statusSubId : null,
          followup: followup.trim(),
          remarks,
        },
      })
      toast.success('Lead updated successfully.')
      onClose()
    } catch {
      toast.error('Failed to update lead.')
    }
  }

  return (
    <Dialog open={Boolean(leadId)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-lg flex-col gap-0 overflow-hidden p-0 sm:max-h-[calc(100dvh-2.5rem)] lg:max-w-4xl xl:max-w-5xl">
        <DialogHeader className="shrink-0 border-b border-border px-5 pt-5 pb-4">
          <DialogTitle className="flex flex-wrap items-center gap-2.5 pr-8 text-lg font-bold">
            <span>{lead?.full_name || 'Lead Details'}</span>
            {lead?.status ? (
              <StatusBadge
                status={lead.status_name ?? lead.status}
                subStatus={lead.status_sub_name}
              />
            ) : null}
          </DialogTitle>
          <DialogDescription className="text-xs tabular-nums">
            Lead #{leadId} • Created {formatDateDDMMYYYY(lead?.lead_date)}
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="size-6 animate-spin text-primary" />
          </div>
        ) : lead ? (
          <form
            onSubmit={
              isEditing && !readOnly
                ? handleSave
                : (event) => event.preventDefault()
            }
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
                {/* Left Column: Lead Details + Remarks / Edit Form */}
                <div className="space-y-4 lg:col-span-7">
                  <div className="grid min-w-0 grid-cols-1 gap-3.5 rounded-xl border border-border bg-muted/40 p-4 text-sm sm:grid-cols-2">
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-primary">
                        <Phone className="size-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-muted-foreground">
                          Phone Number
                        </p>
                        <p className="font-medium text-foreground">
                          {lead.phone_number || '—'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-primary">
                        <Mail className="size-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-muted-foreground">
                          Email Address
                        </p>
                        <p className="break-all font-medium text-foreground">
                          {lead.email || '—'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-primary">
                        <MapPin className="size-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-muted-foreground">
                          City
                        </p>
                        <p className="font-medium text-foreground">
                          {lead.city || '—'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-primary">
                        <Globe className="size-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-muted-foreground">
                          Platform
                        </p>
                        <p className="font-medium text-foreground">
                          {lead.platform || '—'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-primary">
                        <Layers className="size-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-muted-foreground">
                          Source
                        </p>
                        <p className="font-medium text-foreground">
                          {resolveSourceName(lead, sources)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-primary">
                        <Rocket className="size-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-muted-foreground">
                          Start Project
                        </p>
                        <p className="font-medium text-foreground">
                          {lead.start_your_project || '—'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-primary">
                        <Tag className="size-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-muted-foreground">
                          Sub-status
                        </p>
                        <p className="font-medium text-foreground">
                          {lead.status_sub_name || '—'}
                        </p>
                      </div>
                    </div>

                    {lead.address ? (
                      <div className="flex items-start gap-2.5 sm:col-span-2">
                        <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-primary">
                          <MapPin className="size-3.5" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium text-muted-foreground">
                            Address
                          </p>
                          <p className="font-medium text-foreground">
                            {lead.address}
                          </p>
                        </div>
                      </div>
                    ) : null}
                  </div>

                  {isEditing && !readOnly ? (
                    <div className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 space-y-3.5 rounded-xl border border-border bg-card p-4 duration-200">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold">Status</Label>
                          <SearchableSelect
                            items={statuses.map((statusOption) => ({
                              value: String(statusOption.id),
                              label: statusOption.status_name,
                            }))}
                            value={statusId}
                            onValueChange={(val) => {
                              setStatusId(val ?? '')
                              setStatusSubId('0')
                            }}
                            placeholder="Select status"
                            searchPlaceholder="Search status..."
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold">
                            Sub-status
                          </Label>
                          <SearchableSelect
                            items={[
                              { value: '0', label: 'No sub-status' },
                              ...subStatuses.map((subStatus) => ({
                                value: String(subStatus.id),
                                label: subStatus.status_sub_name,
                              })),
                            ]}
                            value={statusSubId}
                            onValueChange={(val) => setStatusSubId(val ?? '0')}
                            disabled={subStatuses.length === 0}
                            placeholder="No sub-status"
                            searchPlaceholder="Search sub-status..."
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label
                          htmlFor="lead-remarks"
                          className="text-xs font-semibold"
                        >
                          Remarks
                        </Label>
                        <Textarea
                          id="lead-remarks"
                          rows={3}
                          value={remarks}
                          onChange={(e) => setRemarks(e.target.value)}
                          placeholder="Add remarks or follow-up notes..."
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label
                          htmlFor="lead-followup"
                          className="text-xs font-semibold"
                        >
                          Follow-up note
                        </Label>
                        <Textarea
                          id="lead-followup"
                          rows={2}
                          value={followup}
                          onChange={(e) => setFollowup(e.target.value)}
                          placeholder="Optional note for this follow-up"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2 rounded-xl border border-border bg-muted/25 p-4 text-sm">
                      <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                        <MessageSquareText className="size-3.5 text-primary" />
                        <span>Remarks</span>
                      </div>
                      <p className="leading-relaxed text-foreground">
                        {lead.remarks || 'No remarks added yet.'}
                      </p>
                    </div>
                  )}
                </div>

                {/* Right Column: Activity & Follow-up Timeline (visible in both View & Edit) */}
                <div className="flex flex-col rounded-xl border border-border bg-muted/30 p-3.5 lg:col-span-5">
                  <div className="mb-2.5 flex items-center justify-between border-b border-border pb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="flex size-6 items-center justify-center rounded-md bg-brand-soft text-primary">
                        <History className="size-3.5" />
                      </span>
                      <h3 className="text-sm font-bold text-foreground">
                        Follow-up Timeline
                      </h3>
                    </div>
                    <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-primary">
                      {followUpEntries.length}{' '}
                      {followUpEntries.length === 1 ? 'update' : 'updates'}
                    </span>
                  </div>

                  <div className="px-0.5 py-0.5 lg:max-h-[420px] lg:overflow-y-auto lg:overscroll-contain xl:max-h-[460px]">
                    <div className="relative space-y-2.5 pl-6">
                      {/* Vertical timeline rail */}
                      <div
                        aria-hidden="true"
                        className="absolute top-2.5 bottom-2.5 left-[9px] w-0.5 rounded-full bg-border"
                      />

                      {followUpEntries.length === 0 ? (
                        <div className="relative motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-right-2 duration-300">
                          <span className="absolute top-2 -left-[19px] size-2.5 rounded-full border-2 border-card bg-muted-foreground/50 ring-2 ring-border" />
                          <div className="rounded-lg border border-dashed border-border bg-card/70 px-3 py-2.5 text-xs leading-snug text-muted-foreground">
                            No follow-ups recorded yet. Add a status update or follow-up note to log timeline activity.
                          </div>
                        </div>
                      ) : (
                        followUpEntries.map((entry, index) => {
                          const dotClass = getStatusStyle(entry.status).dot
                          const isLatest = index === 0
                          return (
                            <div
                              key={entry.id}
                              style={{ animationDelay: `${index * 60}ms` }}
                              className="relative motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-right-2 fill-mode-both duration-300"
                            >
                              <span
                                className={cn(
                                  'absolute top-2.5 -left-[19px] size-2.5 rounded-full border-2 border-card ring-2 ring-border transition-transform duration-200',
                                  dotClass,
                                )}
                              >
                                {isLatest ? (
                                  <span
                                    className={cn(
                                      'absolute inset-0 rounded-full opacity-50 motion-safe:animate-ping',
                                      dotClass,
                                    )}
                                  />
                                ) : null}
                              </span>

                              <div className="space-y-1.5 rounded-lg border border-border bg-card px-3 py-2 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm">
                                <div className="flex flex-wrap items-center justify-between gap-1.5">
                                  <StatusBadge
                                    status={entry.status}
                                    subStatus={entry.subStatus || undefined}
                                  />
                                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground tabular-nums">
                                    <Clock className="size-2.5 shrink-0" />
                                    {entry.dateTime}
                                  </span>
                                </div>

                                <div className="flex items-end justify-between gap-2">
                                  <p className="min-w-0 flex-1 text-xs leading-snug text-foreground">
                                    {entry.followup}
                                  </p>
                                  <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-muted-foreground">
                                    <User className="size-2.5 shrink-0 text-primary/70" />
                                    {entry.userName}
                                  </span>
                                </div>
                              </div>
                            </div>
                          )
                        })
                      )}

                      {/* Lead Created milestone */}
                      <div
                        style={{
                          animationDelay: `${followUpEntries.length * 60}ms`,
                        }}
                        className="relative motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-right-2 fill-mode-both duration-300"
                      >
                        <span className="bg-brand-gradient absolute top-2.5 -left-[19px] size-2.5 rounded-full border-2 border-card ring-2 ring-primary/30" />
                        <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card/85 px-3 py-2 text-xs transition-colors duration-200 hover:border-primary/30">
                          <p className="font-semibold text-foreground">
                            Lead Created
                          </p>
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground tabular-nums">
                            <Calendar className="size-2.5 shrink-0 text-primary/70" />
                            {formatDateDDMMYYYY(lead.lead_date)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter className="mx-0 mb-0 shrink-0 gap-3 border-t border-border bg-muted/25 px-6 py-4">
              {isEditing && !readOnly ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-9 w-full px-5 sm:w-auto"
                    onClick={() => {
                      if (initialMode === 'edit') {
                        onClose()
                      } else {
                        setIsEditing(false)
                      }
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={updateMutation.isPending || !isDirty}
                    className="bg-brand-gradient min-h-9 w-full px-5 text-white hover:opacity-95 sm:w-auto"
                  >
                    {updateMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 size-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      'Save Changes'
                    )}
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onClose}
                    className="min-h-9 px-5"
                  >
                    Close
                  </Button>
                  {!readOnly ? (
                    <Button
                      type="button"
                      onClick={(event) => {
                        event.preventDefault()
                        event.stopPropagation()
                        setIsEditing(true)
                      }}
                      className="bg-brand-gradient min-h-9 px-5 text-white hover:opacity-95"
                    >
                      Edit
                    </Button>
                  ) : null}
                </>
              )}
            </DialogFooter>
          </form>
        ) : (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Lead not found.
          </p>
        )}
      </DialogContent>
    </Dialog>
  )
}
