import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  BarChart3,
  Bell,
  ChevronDown,
  Home,
  KeyRound,
  LogOut,
  Menu,
  PlusSquare,
  Search,
  Settings,
  Users,
  X,
} from 'lucide-react'
import { Blobatar } from '@blobatar/react'
import { useGaze } from '@blobatar/react/gaze'
import {
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { ThemeToggle } from '@/lib/theme'
import { cn } from '@/lib/utils'
import { ChangePasswordDialog, useAuth } from '@/modules/auth'

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/', icon: Home, end: true },
  { label: 'Leads', to: '/leads', icon: Users },
  { label: 'Add Leads', to: '/add-leads', icon: PlusSquare },
  { label: 'Reports', to: '/reports', icon: BarChart3 },
  { label: 'Settings', to: '/settings', icon: Settings },
]

export function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const [changePwdOpen, setChangePwdOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [globalSearch, setGlobalSearch] = useState(
    () => searchParams.get('q') ?? '',
  )
  const searchRef = useRef<HTMLInputElement>(null)
  const { ref: avatarGazeRef } = useGaze({ travel: 3, lookAt: 'pointer' })

  const displayName = user?.name || user?.username || 'Admin'

  useEffect(() => {
    if (location.pathname === '/leads') {
      setGlobalSearch(searchParams.get('q') ?? '')
    }
  }, [location.pathname, searchParams])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault()
    const q = globalSearch.trim()
    navigate(q ? `/leads?q=${encodeURIComponent(q)}` : '/leads')
  }

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const sidebarContent = (
    <div className="bg-sidebar-gradient relative flex h-full w-52 flex-col justify-between overflow-hidden border-r border-sidebar-border text-sidebar-foreground">
      {/* Subtle decorative glow at bottom like design */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 -left-16 size-48 rounded-full bg-sidebar-primary/25 blur-3xl"
      />
      <div className="relative z-10">
        {/* Brand Logo */}
        <div className="flex items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-sidebar-border bg-white/95 p-1 shadow-xs dark:bg-white/90">
              <img
                src="/logo.png"
                alt="Mac Lead CRM logo"
                className="size-full object-contain"
              />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-bold text-sidebar-foreground">
                Mac Lead
              </p>
              <p className="text-[10px] font-medium tracking-wider text-sidebar-muted uppercase">
                CRM
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-foreground lg:hidden"
            aria-label="Close navigation"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="mt-1 space-y-1 px-2.5" aria-label="Main navigation">
          {NAV_ITEMS.map(({ label, to, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-all',
                  isActive
                    ? 'bg-brand-gradient text-sidebar-primary-foreground shadow-md'
                    : 'text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                )
              }
            >
              <Icon className="size-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="relative z-10 border-t border-sidebar-border px-4 py-3.5 text-xs text-sidebar-muted">
        Mac Lead CRM v1.0
      </div>
    </div>
  )

  return (
    <div className="flex h-dvh overflow-hidden bg-background text-foreground">
      {/* Desktop Sidebar (fixed height, never scrolls) */}
      <aside className="hidden h-full shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full">{sidebarContent}</aside>
        </div>
      ) : null}

      {/* Main Content Shell (only main scrolls) */}
      <div className="flex h-full min-w-0 max-w-full flex-1 flex-col overflow-hidden">
        {/* Topbar */}
        <header className="flex h-16 w-full shrink-0 items-center justify-between gap-2 border-b border-border bg-card px-3 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setMobileMenuOpen(true)}
              className="size-9 shrink-0 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="size-4" />
            </Button>

            <form
              onSubmit={handleSearchSubmit}
              className="relative min-w-0 max-w-md flex-1"
            >
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                ref={searchRef}
                type="search"
                value={globalSearch}
                onChange={(e) => {
                  const val = e.target.value
                  setGlobalSearch(val)
                  if (!val.trim() && location.pathname === '/leads') {
                    navigate('/leads', { replace: true })
                  }
                }}
                placeholder="Search leads, customers, phone or email..."
                className="h-9 bg-muted pr-16 pl-9 text-sm"
              />
              <kbd className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded border border-border bg-card px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground sm:inline-block">
                Ctrl + K
              </kbd>
            </form>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />

            <Button
              variant="ghost"
              size="icon"
              className="relative size-9 text-muted-foreground hover:text-foreground"
              aria-label="Notifications"
            >
              <Bell className="size-4" />
              <span className="absolute top-2 right-2 size-2 rounded-full bg-status-canceled" />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    className="flex h-auto items-center gap-2.5 px-2 py-1 hover:bg-muted"
                  />
                }
              >
                <div className="size-8 shrink-0 [&>*]:block [&>*]:size-full">
                  <Blobatar
                    ref={avatarGazeRef}
                    name="alain00"
                    size={32}
                    animate="always"
                  />
                </div>
                <div className="hidden text-left leading-tight sm:block">
                  <p className="text-sm font-semibold text-foreground">
                    {displayName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {user?.email || 'Admin'}
                  </p>
                </div>
                <ChevronDown className="size-4 text-muted-foreground" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>My Account</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setChangePwdOpen(true)}>
                    <KeyRound className="mr-2 size-4" />
                    Change Password
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/settings')}>
                    <Settings className="mr-2 size-4" />
                    Settings
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-destructive"
                >
                  <LogOut className="mr-2 size-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page Body (scrolls independently) */}
        <main className="w-full min-w-0 flex-1 overflow-y-auto p-3 sm:p-6">
          <Outlet />
        </main>
      </div>

      <ChangePasswordDialog
        open={changePwdOpen}
        onOpenChange={setChangePwdOpen}
      />
    </div>
  )
}
