import { useEffect, useState, type FormEvent } from 'react'
import {
  Calendar,
  Download,
  FileBarChart2,
  FileSpreadsheet,
  Loader2,
  Mail,
  Phone,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import { ExcelIcon } from '@/components/shared/ExcelIcon'
import { PageHeader } from '@/components/shared/PageHeader'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SearchableSelect } from '@/components/ui/searchable-select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  formatProjectTimeline,
  getAvatarToneClass,
  getStatusStyle,
} from '@/lib/status-config'
import { cn } from '@/lib/utils'
import {
  PlatformBadge,
  StatusBadge,
} from '@/modules/leads/components/LeadBadges'
import {
  useActiveSourcesQuery,
  useActiveStatusesQuery,
  useLeadReportMutation,
} from '@/modules/leads/hooks/useLeads'
import {
  exportLeadsCsv,
  exportLeadsExcel,
  formatExportDate,
} from '@/modules/leads/lib/lead-export'
import {
  resolveSourceName,
  summarizeLeadStatuses,
} from '@/modules/leads/lib/lead-summary'
import type { LeadRecord } from '@/types/lead'

function formatLocalIsoDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getDefaultFromDate(): string {
  const d = new Date()
  d.setDate(1)
  return formatLocalIsoDate(d)
}

function getTodayIso(): string {
  return formatLocalIsoDate(new Date())
}

export function ReportsPage() {
  const [fromDate, setFromDate] = useState(getDefaultFromDate)
  const [toDate, setToDate] = useState(getTodayIso)
  const [status, setStatus] = useState<string>('all')
  const [reportRows, setReportRows] = useState<LeadRecord[]>([])
  const [isExportingExcel, setIsExportingExcel] = useState(false)

  const { data: sources = [] } = useActiveSourcesQuery()
  const { data: statuses = [] } = useActiveStatusesQuery()
  const reportMutation = useLeadReportMutation()

  const runReport = async (
    from: string,
    to: string,
    selectedStatus: string,
  ) => {
    if (!from || !to) {
      toast.error('From Date and To Date are required.')
      return
    }
    if (from > to) {
      toast.error('From Date cannot be after To Date.')
      return
    }
    try {
      const rows = await reportMutation.mutateAsync({
        from_date: from,
        to_date: to,
        status: selectedStatus === 'all' ? '' : selectedStatus,
      })
      setReportRows(rows)
    } catch {
      toast.error('Failed to generate lead report.')
    }
  }

  useEffect(() => {
    void runReport(fromDate, toDate, status)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    void runReport(fromDate, toDate, status)
  }

  const handleExportCsv = () => {
    if (reportRows.length === 0) return
    exportLeadsCsv({
      rows: reportRows,
      sources,
      filename: `lead-report-${fromDate}-to-${toDate}.csv`,
      title: 'Mac Lead CRM — Lead Report',
      fromDate,
      toDate,
      statusFilter: status === 'all' ? 'All Statuses' : selectedStatusName,
    })
    toast.success('Structured CSV report downloaded.')
  }

  const handleExportExcel = async () => {
    if (reportRows.length === 0 || isExportingExcel) return
    setIsExportingExcel(true)
    try {
      await exportLeadsExcel({
        rows: reportRows,
        sources,
        filename: `lead-report-${fromDate}-to-${toDate}.xlsx`,
        title: 'Mac Lead CRM — Lead Report',
        fromDate,
        toDate,
        statusFilter: status === 'all' ? 'All Statuses' : selectedStatusName,
      })
      toast.success('Formatted Excel report (.xlsx) downloaded.')
    } catch {
      toast.error('Failed to generate Excel workbook.')
    } finally {
      setIsExportingExcel(false)
    }
  }

  const summary = summarizeLeadStatuses(reportRows)
  const selectedStatusName =
    statuses.find((statusOption) => String(statusOption.id) === status)
      ?.status_name ?? ''
  const shareLabel = (count: number) =>
    reportRows.length > 0
      ? `${Math.round((count / reportRows.length) * 1000) / 10}%`
      : '0%'

  const kpiCards = [
    {
      label: 'Total Leads',
      value: summary.All,
      share: '100%',
      icon: Users,
      cardBg: 'bg-card border-border',
      iconBg: 'bg-brand-soft text-primary',
      valueColor: 'text-foreground',
    },
    ...statuses.map((statusOption) => {
      const style = getStatusStyle(statusOption.status_name)
      const value = summary[statusOption.status_name] ?? 0
      return {
        label: statusOption.status_name,
        value,
        share: shareLabel(value),
        icon: RefreshCw,
        cardBg: `${style.card} border-border`,
        iconBg: style.badge,
        valueColor: style.text,
      }
    }),
  ]

  return (
    <div className="min-w-0 space-y-4">
      <PageHeader
        title="Reports"
        subtitle="Filter and export formatted Excel & CSV lead reports with status breakdown."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={reportRows.length === 0}
              onClick={handleExportCsv}
              className="gap-2 bg-card"
            >
              <Download className="size-4 text-primary" />
              Export CSV
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={reportRows.length === 0 || isExportingExcel}
              onClick={() => void handleExportExcel()}
              className="gap-2 border-status-approved/30 bg-status-approved-bg/50 font-semibold text-status-approved hover:bg-status-approved-bg"
            >
              {isExportingExcel ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <ExcelIcon className="size-4" />
              )}
              Export Excel
            </Button>
          </div>
        }
      />

      {/* Colored Status Summary Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-6">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon
          return (
            <div
              key={kpi.label}
              className={cn(
                'flex min-w-0 items-center gap-2.5 rounded-xl border px-3 py-3 shadow-2xs sm:gap-3 sm:px-3.5',
                kpi.cardBg,
              )}
            >
              <div
                className={cn(
                  'flex size-10 shrink-0 items-center justify-center rounded-xl',
                  kpi.iconBg,
                )}
              >
                <Icon className="size-4.5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-baseline gap-1.5">
                  <p className={cn('text-lg font-bold tabular-nums', kpi.valueColor)}>
                    {kpi.value.toLocaleString()}
                  </p>
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {kpi.share}
                  </span>
                </div>
                <p className="truncate text-[11px] font-medium text-muted-foreground">
                  {kpi.label}
                </p>
              </div>
            </div>
          )
        })}
      </div>

      {/* Report Filter Form */}
      <Card className="min-w-0 gap-0 py-0 shadow-xs">
          <CardContent className="p-3 sm:p-4">
          <form
            onSubmit={handleSubmit}
            className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4 lg:items-end"
          >
            <div className="space-y-1.5">
              <Label htmlFor="report-from" className="text-xs font-semibold">
                From Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="report-from"
                type="date"
                required
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-9 bg-card"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="report-to" className="text-xs font-semibold">
                To Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="report-to"
                type="date"
                required
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-9 bg-card"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Status</Label>
              <SearchableSelect
                items={[
                  { value: 'all', label: 'All Statuses' },
                  ...statuses.map((statusOption) => ({
                    value: String(statusOption.id),
                    label: statusOption.status_name,
                  })),
                ]}
                value={status}
                onValueChange={(val) => {
                  const nextStatus = val ?? 'all'
                  setStatus(nextStatus)
                  if (fromDate && toDate && fromDate <= toDate) {
                    void runReport(fromDate, toDate, nextStatus)
                  }
                }}
                placeholder="All Statuses"
                searchPlaceholder="Search status..."
              />
            </div>

            <Button
              type="submit"
              disabled={reportMutation.isPending}
              className="bg-brand-gradient h-9 w-full gap-2 text-white shadow-sm hover:opacity-95"
            >
              {reportMutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Search className="size-4" />
                  Generate Report
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Report Results Table */}
      <Card className="min-w-0 gap-0 overflow-hidden py-0 shadow-xs">
        <CardHeader className="flex flex-col items-start gap-3 border-b border-border px-3.5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-4">
          <CardTitle className="flex items-center gap-2 text-base font-bold">
            <FileBarChart2 className="size-4 text-primary" />
            <span>Report Results ({reportRows.length})</span>
          </CardTitle>
          <div className="flex w-full min-w-0 flex-wrap items-center gap-2 text-xs sm:w-auto sm:justify-end">
            <span className="inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 font-medium text-primary">
              <Calendar className="size-3.5" />
              <span className="truncate tabular-nums">
                {formatExportDate(fromDate)} — {formatExportDate(toDate)}
              </span>
            </span>
            {status !== 'all' ? <StatusBadge status={selectedStatusName} /> : null}
            <span className="hidden items-center gap-1 text-muted-foreground sm:inline-flex">
              <FileSpreadsheet className="size-3.5 text-status-approved" />
              3 colorful sheets in Excel export
            </span>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {reportMutation.isPending ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="size-6 animate-spin text-primary" />
            </div>
          ) : reportRows.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No leads found for the selected date range and status.
            </div>
          ) : (
            <>
              <div className="divide-y divide-border lg:hidden">
              {reportRows.map((lead, idx) => (
                <article key={String(lead.id)} className="space-y-3 p-3.5 sm:p-4">
                  <div className="flex min-w-0 items-start gap-3">
                    <Avatar size="sm" className="size-9 shrink-0">
                      <AvatarFallback
                        className={cn(
                          'text-xs font-bold',
                          getAvatarToneClass(lead.full_name),
                        )}
                      >
                        {(lead.full_name || 'L').trim().charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {idx + 1}. {lead.full_name || '—'}
                          </p>
                          <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                            <Phone className="size-3 shrink-0" />
                            <span className="truncate">{lead.phone_number || '—'}</span>
                          </p>
                          {lead.email ? (
                            <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                              <Mail className="size-3 shrink-0" />
                              <span className="truncate">{lead.email}</span>
                            </p>
                          ) : null}
                        </div>
                        <StatusBadge
                          status={lead.status_name ?? lead.status}
                          className="max-w-[9rem] shrink-0"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border/70 pt-3 text-xs">
                    <div className="min-w-0">
                      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                        City
                      </p>
                      <p className="truncate font-medium">{lead.city || '—'}</p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                        Platform
                      </p>
                      <PlatformBadge platform={lead.platform} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                        Source
                      </p>
                      <p className="truncate font-medium">{resolveSourceName(lead, sources)}</p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                        Lead Date
                      </p>
                      <p className="truncate font-medium tabular-nums">
                        {formatExportDate(lead.lead_date)}
                      </p>
                    </div>
                    <div className="col-span-2 min-w-0">
                      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                        Start Project
                      </p>
                      <p className="truncate font-medium">
                        {formatProjectTimeline(lead.start_your_project)}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                        Sub-status
                      </p>
                      <p className="truncate font-medium">{lead.status_sub_name || '—'}</p>
                    </div>
                  </div>

                  {lead.remarks ? (
                    <p className="line-clamp-2 border-t border-border/70 pt-3 text-xs text-muted-foreground">
                      {lead.remarks}
                    </p>
                  ) : null}
                </article>
              ))}
              </div>

              <div className="hidden min-w-0 lg:block">
              <Table className="w-full table-fixed text-xs [&_td]:min-w-0 [&_td]:overflow-hidden [&_td]:px-3 [&_td]:py-3 [&_th]:px-3 [&_th]:py-3">
                <TableHeader>
                  <TableRow className="bg-muted/70">
                    <TableHead className="w-[4%] text-center">#</TableHead>
                    <TableHead className="w-[12%]">Full Name</TableHead>
                    <TableHead className="w-[10%]">Phone</TableHead>
                    <TableHead className="w-[13%]">Email</TableHead>
                    <TableHead className="w-[7%]">City</TableHead>
                    <TableHead className="w-[8%]">Platform</TableHead>
                    <TableHead className="w-[10%]">Source</TableHead>
                    <TableHead className="w-[9%]">Start Project</TableHead>
                    <TableHead className="w-[9%]">Lead Date</TableHead>
                    <TableHead className="w-[9%]">Status</TableHead>
                    <TableHead className="w-[9%]">Sub-status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reportRows.map((lead, idx) => (
                    <TableRow
                      key={String(lead.id)}
                      className={cn(idx % 2 === 1 && 'bg-muted/25')}
                    >
                      <TableCell className="text-center text-xs font-medium text-muted-foreground">
                        {idx + 1}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <Avatar size="sm" className="size-7 shrink-0">
                            <AvatarFallback
                              className={cn(
                                'text-[11px] font-bold',
                                getAvatarToneClass(lead.full_name),
                              )}
                            >
                              {(lead.full_name || 'L')
                                .trim()
                                .charAt(0)
                                .toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-foreground">
                              {lead.full_name || '—'}
                            </p>
                            {lead.remarks ? (
                              <p
                                title={lead.remarks}
                                className="max-w-full truncate text-[11px] text-muted-foreground"
                              >
                                {lead.remarks}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-foreground/90">
                          <Phone className="size-3 text-muted-foreground" />
                          {lead.phone_number || '—'}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        <span className="inline-flex max-w-[175px] items-center gap-1.5 truncate">
                          <Mail className="size-3 shrink-0 text-muted-foreground" />
                          <span className="truncate">{lead.email || '—'}</span>
                        </span>
                      </TableCell>
                      <TableCell>
                        {lead.city ? (
                          <span className="block max-w-full truncate rounded-md bg-status-ongoing-bg px-2 py-0.5 text-[11px] font-medium text-status-ongoing">
                            {lead.city}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <PlatformBadge platform={lead.platform} className="max-w-full" />
                      </TableCell>
                      <TableCell className="truncate text-xs font-medium text-foreground/90">
                        {resolveSourceName(lead, sources)}
                      </TableCell>
                      <TableCell className="truncate text-xs whitespace-nowrap text-muted-foreground">
                        {formatProjectTimeline(lead.start_your_project)}
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="size-3.5 text-muted-foreground" />
                          {formatExportDate(lead.lead_date)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          status={lead.status_name ?? lead.status}
                          className="max-w-full"
                        />
                      </TableCell>
                      <TableCell className="truncate text-xs text-muted-foreground">
                        {lead.status_sub_name || '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
