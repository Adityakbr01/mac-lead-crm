import { useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react'
import {
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  History,
  Info,
  Layers,
  List,
  Loader2,
  Mail,
  MapPin,
  Monitor,
  Pencil,
  Phone,
  Rocket,
  Save,
  Trash2,
  Upload,
  UploadCloud,
  User,
  Users,
  X,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { formatDateDDMMYYYY } from '@/lib/date-format'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { ExcelIcon } from '@/components/shared/ExcelIcon'
import { PageHeader } from '@/components/shared/PageHeader'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button, buttonVariants } from '@/components/ui/button'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { CUSTOM_EXCEL_FORMAT_URL } from '@/config/base-url'
import { getAvatarToneClass } from '@/lib/status-config'
import { cn } from '@/lib/utils'
import { StatusBadge } from '@/modules/leads/components/LeadBadges'
import { LeadDetailDialog } from '@/modules/leads/components/LeadDetailDialog'
import {
  useActiveSourcesQuery,
  useCreateLeadMutation,
  useDeleteLeadMutation,
  useImportAutoExcelMutation,
  useImportCustomExcelMutation,
  useLeadsQuery,
} from '@/modules/leads/hooks/useLeads'

const BULK_HISTORY_KEY = 'mac_lead_bulk_uploads'

interface BulkUploadHistoryItem {
  id: string
  fileName: string
  uploadedOn: string
  importType: 'Custom Import' | 'Auto Lead'
  sourceName: string
  status: 'Completed' | 'Failed'
  message?: string
}

function readBulkHistory(): BulkUploadHistoryItem[] {
  try {
    const raw = localStorage.getItem(BULK_HISTORY_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function todayIso() {
  return new Date().toISOString().slice(0, 10)
}

export function AddLeadsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') === 'bulk' ? 'bulk' : 'manual'

  const { data: sources = [] } = useActiveSourcesQuery()
  const sourceOptions = sources.map((s) => ({
    value: String(s.id),
    label: s.source_name ?? s.name ?? s.title ?? `Source ${s.id}`,
  }))
  const { data: leadsData } = useLeadsQuery({ page: 1 })
  const leads = leadsData?.items ?? []

  const createLeadMutation = useCreateLeadMutation()
  const deleteMutation = useDeleteLeadMutation()
  const importCustomMutation = useImportCustomExcelMutation()
  const importAutoMutation = useImportAutoExcelMutation()

  const [sourceId, setSourceId] = useState('')
  const [leadDate, setLeadDate] = useState(todayIso)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [city, setCity] = useState('')
  const [address, setAddress] = useState('')
  const [platform, setPlatform] = useState('')
  const [startYourProject, setStartYourProject] = useState('')
  const [remarks, setRemarks] = useState('')

  const [importType, setImportType] = useState<'custom' | 'auto'>('custom')
  const [bulkSourceId, setBulkSourceId] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [bulkHistory, setBulkHistory] =
    useState<BulkUploadHistoryItem[]>(readBulkHistory)

  const [editLeadId, setEditLeadId] = useState<string | number | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string | number
    name: string
  } | null>(null)

  const recentLeads = leads.slice(0, 5)

  const saveHistoryItem = (item: BulkUploadHistoryItem) => {
    setBulkHistory((prev) => {
      const next = [item, ...prev].slice(0, 10)
      try {
        localStorage.setItem(BULK_HISTORY_KEY, JSON.stringify(next))
      } catch {
        // ignore storage errors
      }
      return next
    })
  }

  const resetManualForm = () => {
    setSourceId('')
    setLeadDate(todayIso())
    setFullName('')
    setEmail('')
    setPhoneNumber('')
    setCity('')
    setAddress('')
    setPlatform('')
    setStartYourProject('')
    setRemarks('')
  }

  const handleManualSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!sourceId || !leadDate || !fullName.trim() || !phoneNumber.trim()) {
      toast.error('Please fill Source, Lead Date, Full Name, and Phone Number.')
      return
    }

    try {
      await createLeadMutation.mutateAsync({
        source_id: sourceId,
        lead_date: leadDate,
        full_name: fullName.trim(),
        email: email.trim() || undefined,
        phone_number: phoneNumber.trim(),
        city: city.trim() || undefined,
        address: address.trim() || undefined,
        platform: platform.trim() || undefined,
        start_your_project: startYourProject || undefined,
        remarks: remarks.trim() || undefined,
      })
      toast.success('Lead created successfully!')
      resetManualForm()
    } catch {
      toast.error('Failed to create lead. Please check your inputs.')
    }
  }

  const acceptPickedFile = (file: File | null) => {
    if (!file) return
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File exceeds the 10 MB size limit.')
      return
    }
    setSelectedFile(file)
  }

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    acceptPickedFile(e.target.files?.[0] ?? null)
  }

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault()
    setIsDragging(false)
    acceptPickedFile(e.dataTransfer.files?.[0] ?? null)
  }

  const isUploading =
    importCustomMutation.isPending || importAutoMutation.isPending

  const handleBulkUpload = async (e: FormEvent) => {
    e.preventDefault()
    if (!bulkSourceId) {
      toast.error('Please select a Lead Source.')
      return
    }
    if (!selectedFile) {
      toast.error('Please choose an Excel or CSV file to upload.')
      return
    }

    const matchedSource = sources.find(
      (s) => String(s.id) === String(bulkSourceId),
    )
    const sourceLabel =
      matchedSource?.source_name ??
      matchedSource?.name ??
      matchedSource?.title ??
      String(bulkSourceId)
    const typeLabel =
      importType === 'custom' ? 'Custom Import' : 'Auto Lead'
    const timestamp = new Date().toLocaleString()

    try {
      const res =
        importType === 'custom'
          ? await importCustomMutation.mutateAsync({
              sourceId: bulkSourceId,
              file: selectedFile,
            })
          : await importAutoMutation.mutateAsync({
              sourceId: bulkSourceId,
              file: selectedFile,
            })

      saveHistoryItem({
        id: `${Date.now()}`,
        fileName: selectedFile.name,
        uploadedOn: timestamp,
        importType: typeLabel,
        sourceName: sourceLabel,
        status: 'Completed',
        message: res?.message,
      })
      toast.success(`${typeLabel} leads imported successfully!`)
      setSelectedFile(null)
    } catch {
      saveHistoryItem({
        id: `${Date.now()}`,
        fileName: selectedFile.name,
        uploadedOn: timestamp,
        importType: typeLabel,
        sourceName: sourceLabel,
        status: 'Failed',
      })
      toast.error(
        'Bulk import failed. Please verify the file format and try again.',
      )
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteMutation.mutateAsync(deleteTarget.id)
      toast.success('Lead deleted.')
      setDeleteTarget(null)
    } catch {
      toast.error('Failed to delete lead.')
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={
          activeTab === 'bulk'
            ? 'Bulk Upload Leads'
            : 'Add Lead (Manual Entry)'
        }
        subtitle={
          activeTab === 'bulk'
            ? 'Add multiple leads at once using an Excel or CSV file.'
            : 'Create a new lead by filling in the details below.'
        }
      />

      <Tabs
        value={activeTab}
        onValueChange={(value) =>
          setSearchParams(value === 'bulk' ? { tab: 'bulk' } : {})
        }
      >
        <TabsList className="bg-muted">
          <TabsTrigger value="manual">Manual Entry</TabsTrigger>
          <TabsTrigger value="bulk">Bulk Upload (Excel)</TabsTrigger>
        </TabsList>

        {/* Manual Entry */}
        <TabsContent value="manual" className="mt-4">
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Left: Lead Details Form */}
            <Card className="min-w-0 gap-0 py-0 shadow-xs lg:col-span-7">
              <CardHeader className="flex flex-row items-center gap-3 px-5 pt-5 pb-3">
                <div className="bg-brand-gradient flex size-10 shrink-0 items-center justify-center rounded-xl text-white shadow-xs">
                  <Users className="size-5" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold">
                    Lead Details
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    Enter the lead information to create a new record.
                  </p>
                </div>
              </CardHeader>

              <CardContent className="px-5 pb-5">
                <form onSubmit={handleManualSubmit} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label className="inline-flex items-center gap-1.5 text-xs font-semibold">
                        <Layers className="size-3.5 text-primary" />
                        <span>Lead Source</span>
                        <span className="text-destructive">*</span>
                      </Label>
                      <SearchableSelect
                        items={sourceOptions}
                        value={sourceId}
                        onValueChange={(val) => setSourceId(val ?? '')}
                        placeholder="Select Source"
                        searchPlaceholder="Search sources..."
                        icon={<Layers className="size-4 shrink-0 text-primary" />}
                        triggerClassName="h-10!"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label
                        htmlFor="lead_date"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold"
                      >
                        <span>Lead Date</span>
                        <span className="text-destructive">*</span>
                      </Label>
                      <div className="relative">
                        <Calendar className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="lead_date"
                          type="date"
                          value={leadDate}
                          onChange={(e) => setLeadDate(e.target.value)}
                          className="h-10 bg-card pl-9"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label
                        htmlFor="full_name"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold"
                      >
                        <User className="size-3.5 text-primary" />
                        <span>Full Name</span>
                        <span className="text-destructive">*</span>
                      </Label>
                      <div className="relative">
                        <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="full_name"
                          placeholder="Enter full name"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          className="h-10 bg-card pl-9"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label
                        htmlFor="email"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold"
                      >
                        <span>Email</span>
                      </Label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="email"
                          type="email"
                          placeholder="Enter email address"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="h-10 bg-card pl-9"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label
                        htmlFor="phone_number"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold"
                      >
                        <Phone className="size-3.5 text-primary" />
                        <span>Phone Number</span>
                        <span className="text-destructive">*</span>
                      </Label>
                      <div className="relative">
                        <Phone className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="phone_number"
                          placeholder="Enter phone number"
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          className="h-10 bg-card pl-9"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label
                        htmlFor="city"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold"
                      >
                        <span>City</span>
                      </Label>
                      <div className="relative">
                        <MapPin className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="city"
                          placeholder="Enter city"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="h-10 bg-card pl-9"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="address"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold"
                    >
                      <MapPin className="size-3.5 text-primary" />
                      <span>Address</span>
                    </Label>
                    <div className="relative">
                      <MapPin className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" />
                      <Textarea
                        id="address"
                        rows={2}
                        placeholder="Enter complete address"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="min-h-[68px] bg-card pl-9"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="platform"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold"
                      >
                        <Monitor className="size-3.5 text-primary" />
                        <span>Platform</span>
                      </Label>
                      <div className="relative">
                        <Monitor className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="platform"
                          placeholder="Enter platform (e.g., Website, Google, etc.)"
                          value={platform}
                          onChange={(e) => setPlatform(e.target.value)}
                          className="h-10 bg-card pl-9"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="inline-flex items-center gap-1.5 text-xs font-semibold">
                        <Rocket className="size-3.5 text-primary" />
                        <span>Start Your Project</span>
                      </Label>
                      <div className="relative">
                        <Rocket className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-primary" />
                        <Input
                          id="start-your-project"
                          placeholder="e.g. within_1_month"
                          value={startYourProject}
                          onChange={(e) => setStartYourProject(e.target.value)}
                          className="h-10 bg-card pl-9"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="remarks"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold"
                    >
                      <FileText className="size-3.5 text-primary" />
                      <span>Remarks</span>
                    </Label>
                    <div className="relative">
                      <FileText className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" />
                      <Textarea
                        id="remarks"
                        rows={2}
                        placeholder="Enter remarks (optional)"
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        className="min-h-[68px] bg-card pl-9"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 pt-1 sm:flex-row">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resetManualForm}
                      className="h-11 min-h-11 w-full shrink-0 gap-2 border-brand-border text-primary hover:bg-brand-soft sm:h-10 sm:min-h-10 sm:w-40"
                    >
                      <X className="size-4" />
                      Clear
                    </Button>
                    <Button
                      type="submit"
                      disabled={createLeadMutation.isPending}
                      className="bg-brand-gradient h-11 min-h-11 w-full shrink-0 gap-2 text-white shadow-sm hover:opacity-95 sm:h-10 sm:min-h-10 sm:flex-1"
                    >
                      {createLeadMutation.isPending ? (
                        <>
                          <Loader2 className="size-4 animate-spin" />
                          Saving Lead...
                        </>
                      ) : (
                        <>
                          <Save className="size-4" />
                          Save Lead
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Right: Recent Leads */}
            <Card className="min-w-0 gap-0 overflow-hidden py-0 shadow-xs lg:col-span-5">
              <CardHeader className="flex flex-row items-center justify-between gap-3 px-4 pt-4 pb-3 sm:px-5 sm:pt-5">
                <CardTitle className="flex items-center gap-2 text-base font-bold">
                  <List className="size-4 text-primary" />
                  <span>Recent Leads</span>
                </CardTitle>
                <Link
                  to="/leads"
                  className={cn(
                    buttonVariants({ variant: 'outline', size: 'sm' }),
                    'h-8 rounded-lg border-brand-border text-xs font-semibold text-primary hover:bg-brand-soft',
                  )}
                >
                  View All →
                </Link>
              </CardHeader>

              <CardContent className="space-y-3 px-4 pb-4 sm:px-5 sm:pb-5">
                {recentLeads.length === 0 ? (
                  <p className="py-10 text-center text-sm text-muted-foreground">
                    No leads added yet.
                  </p>
                ) : (
                  recentLeads.map((lead) => (
                    <div
                      key={String(lead.id)}
                      className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 transition-shadow hover:shadow-xs sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar className="size-10 shrink-0">
                          <AvatarFallback
                            className={cn(
                              'text-sm font-bold',
                              getAvatarToneClass(lead.full_name),
                            )}
                          >
                            {(lead.full_name || 'L').charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 space-y-0.5">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {lead.full_name}
                          </p>
                          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Phone className="size-3 shrink-0" />
                            <span className="truncate">
                              {lead.phone_number}
                            </span>
                          </p>
                          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground tabular-nums">
                            <Calendar className="size-3 shrink-0" />
                            <span>{formatDateDDMMYYYY(lead.lead_date)}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex w-full min-w-0 items-center justify-between gap-2 border-t border-border/70 pt-2.5 sm:w-auto sm:shrink-0 sm:justify-end sm:border-t-0 sm:pt-0">
                        <StatusBadge
                          status={lead.status_name ?? lead.status}
                          className="min-w-0 max-w-[calc(100%-5.5rem)]"
                        />
                        <div className="flex shrink-0 items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => setEditLeadId(lead.id)}
                            className="size-9 rounded-lg border-border bg-muted/60 text-foreground hover:border-brand-border hover:bg-brand-soft hover:text-primary sm:size-8"
                            aria-label="Edit lead"
                            title="Edit lead"
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() =>
                              setDeleteTarget({
                                id: lead.id,
                                name: lead.full_name,
                              })
                            }
                            className="size-9 rounded-lg border-transparent bg-status-canceled-bg text-status-canceled hover:opacity-90 sm:size-8"
                            aria-label="Delete lead"
                            title="Delete lead"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Bulk Upload (Excel) */}
        <TabsContent value="bulk" className="mt-4 space-y-5">
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Left: 3-step Stepper & Drag-Drop Upload */}
            <Card className="min-w-0 gap-0 py-0 shadow-xs lg:col-span-7">
              <CardHeader className="px-5 pt-5 pb-3">
                <div className="flex items-center justify-between gap-2 text-center">
                  <div className="flex flex-1 flex-col items-center gap-1.5">
                    <div className="bg-brand-gradient flex size-11 items-center justify-center rounded-full text-white shadow-xs">
                      <Upload className="size-5" />
                    </div>
                    <p className="text-xs font-bold text-foreground">
                      1. Download Template
                    </p>
                    <p className="hidden text-[11px] text-muted-foreground sm:block">
                      Get the Excel format
                    </p>
                  </div>

                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />

                  <div className="flex flex-1 flex-col items-center gap-1.5">
                    <div className="flex size-11 items-center justify-center rounded-full bg-brand-soft text-primary">
                      <FileSpreadsheet className="size-5" />
                    </div>
                    <p className="text-xs font-bold text-foreground">
                      2. Add Lead Details
                    </p>
                    <p className="hidden text-[11px] text-muted-foreground sm:block">
                      Fill the data in the template
                    </p>
                  </div>

                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />

                  <div className="flex flex-1 flex-col items-center gap-1.5">
                    <div className="flex size-11 items-center justify-center rounded-full bg-brand-soft text-primary">
                      <CheckCircle2 className="size-5" />
                    </div>
                    <p className="text-xs font-bold text-foreground">
                      3. Upload File
                    </p>
                    <p className="hidden text-[11px] text-muted-foreground sm:block">
                      Upload &amp; import leads
                    </p>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="px-5 pb-5">
                <form onSubmit={handleBulkUpload} className="space-y-4">
                  {/* Import Type + Source */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setImportType('custom')}
                      className={cn(
                        'rounded-xl border p-3.5 text-left transition-all',
                        importType === 'custom'
                          ? 'border-primary bg-brand-soft ring-2 ring-primary/20'
                          : 'border-border bg-card hover:bg-muted/60',
                      )}
                    >
                      <p className="text-sm font-semibold text-foreground">
                        Custom Import
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Standard Mac Lead Excel template.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setImportType('auto')}
                      className={cn(
                        'rounded-xl border p-3.5 text-left transition-all',
                        importType === 'auto'
                          ? 'border-primary bg-brand-soft ring-2 ring-primary/20'
                          : 'border-border bg-card hover:bg-muted/60',
                      )}
                    >
                      <p className="text-sm font-semibold text-foreground">
                        Auto Lead
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Auto-map columns from your export sheet.
                      </p>
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="inline-flex items-center gap-1.5 text-xs font-semibold">
                      <Layers className="size-3.5 text-primary" />
                      <span>Lead Source</span>
                      <span className="text-destructive">*</span>
                    </Label>
                    <SearchableSelect
                      items={sourceOptions}
                      value={bulkSourceId}
                      onValueChange={(val) => setBulkSourceId(val ?? '')}
                      placeholder="Select Source"
                      searchPlaceholder="Search sources..."
                      icon={<Layers className="size-4 shrink-0 text-primary" />}
                      triggerClassName="h-10!"
                    />
                  </div>

                  {/* Drag & Drop Dropzone */}
                  <label
                    htmlFor="excel-file-input"
                    onDragOver={(e) => {
                      e.preventDefault()
                      setIsDragging(true)
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={cn(
                      'flex w-full min-w-0 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-9 text-center transition-colors sm:px-6',
                      isDragging
                        ? 'border-primary bg-brand-soft'
                        : 'border-brand-border bg-brand-soft/35 hover:bg-brand-soft/60',
                    )}
                  >
                    <UploadCloud className="size-11 shrink-0 text-primary" />
                    <p className="mt-3 max-w-full break-all text-base font-bold text-foreground">
                      {selectedFile
                        ? selectedFile.name
                        : 'Drag & Drop Your File Here'}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      or click to browse from your computer
                    </p>
                    <span className="mt-4 inline-flex items-center gap-2 rounded-lg border border-brand-border bg-card px-5 py-2 text-xs font-semibold text-primary shadow-2xs">
                      <FolderOpen className="size-4" />
                      Choose File
                    </span>
                    <p className="mt-3 text-[11px] text-muted-foreground">
                      Supported formats: .xlsx, .xls, .csv &nbsp;|&nbsp; Max
                      file size: 10 MB
                    </p>
                    <input
                      id="excel-file-input"
                      type="file"
                      accept=".xlsx,.xls,.csv"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>

                  <Button
                    type="submit"
                    disabled={isUploading}
                    className="bg-brand-gradient h-10 w-full gap-2 text-white shadow-sm hover:opacity-95"
                  >
                    {isUploading ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        Uploading &amp; Importing...
                      </>
                    ) : (
                      <>
                        <FileSpreadsheet className="size-4" />
                        Upload{' '}
                        {importType === 'custom'
                          ? 'Custom Import'
                          : 'Auto Lead'}
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Right Column: Download Lead Template + Guidelines */}
            <div className="min-w-0 space-y-4 lg:col-span-5">
              {importType === 'custom' ? (
                <Card className="gap-0 py-0 shadow-xs">
                  <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      <ExcelIcon className="size-10" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-foreground">
                          Download Lead Template
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Use our standard Excel template to add leads in bulk.
                        </p>
                      </div>
                    </div>
                    <a
                      href={CUSTOM_EXCEL_FORMAT_URL}
                      target="_blank"
                      rel="noreferrer"
                      download
                      className={cn(
                        buttonVariants({ size: 'sm' }),
                        'bg-brand-gradient h-9 shrink-0 gap-1.5 text-white shadow-xs hover:opacity-95',
                      )}
                    >
                      <Download className="size-3.5" />
                      Download Template
                    </a>
                  </CardContent>
                </Card>
              ) : null}

              <Card className="gap-0 py-0 shadow-xs">
                <CardHeader className="px-5 pt-5 pb-3">
                  <CardTitle className="flex items-center gap-2 text-base font-bold">
                    <ClipboardList className="size-4 text-primary" />
                    <span>Template Guidelines</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 px-5 pb-5 text-xs text-muted-foreground">
                  {[
                    'Use the provided template only (XLSX/XLS/CSV).',
                    'Mandatory fields: Full Name, Phone Number.',
                    'Recommended fields: Email, City, Platform, Start Your Project.',
                    'Do not change column names or order.',
                    'Remove sample data before uploading.',
                  ].map((line) => (
                    <div key={line} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 size-4 shrink-0 text-status-approved" />
                      <span className="text-foreground/90">{line}</span>
                    </div>
                  ))}

                  <div className="mt-2 flex items-start gap-3 rounded-xl bg-brand-soft p-3.5">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-full border border-brand-border bg-card text-primary">
                      <Info className="size-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-foreground">
                        Need help?
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        Download the template and check the sample data for the
                        correct format.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Bottom: Recent Bulk Uploads (Real Upload History Only) */}
          <Card className="min-w-0 gap-0 overflow-hidden py-0 shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between border-b border-border px-5 py-3.5">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <History className="size-4 text-primary" />
                <span>Recent Bulk Uploads</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {bulkHistory.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  No bulk uploads yet in this browser. Upload an Excel or CSV
                  file above to track your imports.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/70">
                        <TableHead>#</TableHead>
                        <TableHead>File Name</TableHead>
                        <TableHead>Import Type</TableHead>
                        <TableHead>Source</TableHead>
                        <TableHead>Uploaded On</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {bulkHistory.map((item, idx) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium text-muted-foreground">
                            {idx + 1}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2 font-medium">
                              <ExcelIcon className="size-5" />
                              <span className="max-w-[220px] truncate">
                                {item.fileName}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-xs">
                            {item.importType}
                          </TableCell>
                          <TableCell className="text-xs font-medium">
                            {item.sourceName}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {item.uploadedOn}
                          </TableCell>
                          <TableCell>
                            <StatusBadge
                              status={
                                item.status === 'Completed'
                                  ? 'Completed'
                                  : 'Cancel'
                              }
                            />
                          </TableCell>
                          <TableCell className="text-right">
                            <Link
                              to="/leads"
                              className={cn(
                                buttonVariants({
                                  variant: 'outline',
                                  size: 'sm',
                                }),
                                'h-7 gap-1.5 border-brand-border text-xs text-primary hover:bg-brand-soft',
                              )}
                            >
                              <Eye className="size-3.5" />
                              View Leads
                            </Link>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <LeadDetailDialog
        leadId={editLeadId}
        initialMode="edit"
        onClose={() => setEditLeadId(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Lead"
        description={`Are you sure you want to delete "${deleteTarget?.name ?? 'this lead'}"? This action cannot be undone.`}
        confirmLabel="Delete Lead"
        isLoading={deleteMutation.isPending}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
