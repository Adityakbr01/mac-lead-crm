import { useEffect, useState, type ReactNode } from 'react'
import { ShieldCheck, Sparkles, TrendingUp, Users, Zap } from 'lucide-react'
import { MeshGradient } from '@paper-design/shaders-react'
import { ThemeToggle } from '@/lib/theme'

interface AuthShellProps {
  title: string
  subtitle: ReactNode
  children: ReactNode
}

const FEATURES = [
  {
    icon: Users,
    title: 'Every lead in one place',
    description: 'Capture enquiries and follow them through every stage.',
  },
  {
    icon: Zap,
    title: 'Follow-ups that never slip',
    description: 'Keep momentum with a clear view of what needs attention.',
  },
  {
    icon: TrendingUp,
    title: 'Reports that drive action',
    description: 'Spot your best sources and turn insight into revenue.',
  },
] as const

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return

    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(query.matches)

    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  return reduced
}

function AuthShowcase() {
  const reduceMotion = usePrefersReducedMotion()

  return (
    <aside className="relative isolate flex h-[230px] shrink-0 flex-col overflow-hidden sm:h-[280px] lg:sticky lg:top-0 lg:h-screen">
      <div className="absolute inset-0 -z-20">
        <MeshGradient
          colors={['#09090b', '#1c1917', '#44403c', '#78716c', '#d6d3d1']}
          distortion={0.75}
          swirl={0.4}
          grainMixer={0.18}
          grainOverlay={0.08}
          speed={reduceMotion ? 0 : 0.16}
          className="size-full"
        />
      </div>
      <div className="auth-showcase-overlay pointer-events-none absolute inset-0 -z-10" />
      <div
        className="auth-showcase-grid pointer-events-none absolute inset-0 -z-10"
        aria-hidden
      />

      <div className="absolute top-4 right-4 z-20 lg:hidden">
        <ThemeToggle className="border-white/20 bg-white/10 text-white backdrop-blur-md hover:bg-white/20 [&_svg]:!text-white" />
      </div>

      <div className="relative flex h-full flex-col p-5 sm:p-7 lg:p-10 xl:p-12">
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white p-1.5 shadow-lg shadow-black/25">
            <img
              src="/logo.png"
              alt="Mac Lead CRM logo"
              className="size-full object-contain"
            />
          </span>
          <div>
            <p className="text-sm font-semibold tracking-tight text-white">
              Mac Lead CRM
            </p>
            <p className="text-[10px] font-medium tracking-[0.18em] text-white/50 uppercase">
              Sales, simplified
            </p>
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-end lg:justify-center">
          <span className="mb-4 hidden w-fit items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-white/80 backdrop-blur-md lg:inline-flex">
            <Sparkles className="size-3.5" />
            Built for modern sales teams
          </span>

          <h2 className="max-w-xl text-2xl leading-[1.15] font-semibold tracking-tight text-white sm:text-3xl lg:text-4xl xl:text-[2.7rem]">
            Every lead. Every follow-up.{' '}
            <span className="text-white/55">One place.</span>
          </h2>
          <p className="mt-3 hidden max-w-md text-sm leading-relaxed text-white/65 sm:block lg:mt-5 lg:text-[15px]">
            Capture enquiries, track conversations and close more deals from a
            single workspace built for fast-moving sales teams.
          </p>

          <div className="mt-8 hidden max-w-md rounded-2xl border border-white/10 bg-white/[0.06] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl lg:block">
            <ul className="space-y-3.5">
              {FEATURES.map(({ icon: Icon, title, description }) => (
                <li key={title} className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/10 text-white">
                    <Icon className="size-[18px]" strokeWidth={1.8} />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-white">{title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-white/50">
                      {description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-8 hidden items-center gap-2 text-[11px] font-medium text-white/45 lg:flex">
          <ShieldCheck className="size-4" />
          Secure, role-based access to your sales data
        </div>
      </div>
    </aside>
  )
}

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="min-h-screen bg-base-100 lg:grid lg:grid-cols-[1.06fr_1fr]">
      <AuthShowcase />

      <main className="relative flex min-h-[calc(100svh-230px)] items-center justify-center overflow-hidden px-4 py-10 sm:min-h-[calc(100svh-280px)] sm:px-8 lg:min-h-screen lg:px-10 xl:px-16">
        <div className="absolute top-4 right-4 z-10 hidden sm:top-6 sm:right-6 lg:block">
          <ThemeToggle className="[&_svg]:!text-base-content" />
        </div>

        <div className="relative z-10 w-full max-w-[27rem]">
          <div className="auth-rise rounded-3xl border border-base-300/80 bg-base-200 p-6 shadow-[0_30px_80px_-45px_rgba(12,10,9,0.35)] sm:p-8">
            <div className="mb-6">
              <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight text-base-content">
                {title}
              </h1>
              <div className="mt-2 text-sm leading-relaxed text-base-content/60">
                {subtitle}
              </div>
            </div>
            {children}
          </div>

          <p className="mt-5 text-center text-xs text-base-content/40">
            Mac Lead CRM · Lead management made simple
          </p>
        </div>
      </main>
    </div>
  )
}
