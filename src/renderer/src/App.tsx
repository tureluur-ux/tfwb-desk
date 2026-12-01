import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  AudioLines,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Command,
  FileArchive,
  FileImage,
  FileSearch,
  FileText,
  Film,
  FolderOpen,
  Gauge,
  HardDrive,
  Languages,
  LayoutDashboard,
  LockKeyhole,
  Moon,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Sun,
  Upload,
  WandSparkles,
  type LucideIcon,
} from 'lucide-react'
import type {
  ActivityEntry,
  AppSettings,
  DuplicateGroup,
  SelectedFile,
  SelectedFolder,
  UpdateStatus,
} from '../../shared/api'
import { translations, type TranslationKey, type Translations } from './translations'

type Page = 'home' | 'pdf' | 'files' | 'catalog' | 'settings' | 'planned'

interface ToolModule {
  id: string
  title: TranslationKey
  features: TranslationKey
  icon: LucideIcon
  ready: boolean
  route?: Page
}

const modules: ToolModule[] = [
  { id: 'pdf', title: 'pdfModule', features: 'pdfFeatures', icon: FileText, ready: true, route: 'pdf' },
  { id: 'image', title: 'imageModule', features: 'imageFeatures', icon: FileImage, ready: false },
  { id: 'video', title: 'videoModule', features: 'videoFeatures', icon: Film, ready: false },
  { id: 'audio', title: 'audioModule', features: 'audioFeatures', icon: AudioLines, ready: false },
  { id: 'files', title: 'filesModule', features: 'filesFeatures', icon: FileArchive, ready: true, route: 'files' },
  { id: 'pc', title: 'pcModule', features: 'pcFeatures', icon: HardDrive, ready: false },
  { id: 'ai', title: 'aiModule', features: 'aiFeatures', icon: Sparkles, ready: false },
  { id: 'security', title: 'securityModule', features: 'securityFeatures', icon: ShieldCheck, ready: false },
]

const initialSettings: AppSettings = { language: 'en', theme: 'dark', automaticUpdates: false }

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(initialSettings)
  const [ready, setReady] = useState(false)
  const [page, setPage] = useState<Page>('home')
  const [search, setSearch] = useState('')
  const [activity, setActivity] = useState<ActivityEntry[]>([])
  const [notice, setNotice] = useState<{ message: string; error?: boolean } | null>(null)
  const [updateStatus, setUpdateStatus] = useState<UpdateStatus | null>(null)
  const [busy, setBusy] = useState(false)
  const searchInput = useRef<HTMLInputElement>(null)
  const t = translations[settings.language]

  useEffect(() => {
    document.documentElement.lang = settings.language
  }, [settings.language])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchInput.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    let active = true
    void Promise.all([
      window.omnidesk.getSettings(),
      window.omnidesk.getRecentActivity(),
      window.omnidesk.getUpdateStatus(),
    ])
      .then(([savedSettings, recentActivity, savedUpdateStatus]) => {
        if (!active) return
        setSettings(savedSettings)
        setActivity(recentActivity)
        setUpdateStatus(savedUpdateStatus)
        setReady(true)
      })
      .catch((error: unknown) => {
        if (!active) return
        setReady(true)
        setNotice({ message: errorMessage(error), error: true })
      })
    const unsubscribe = window.omnidesk.onUpdateStatus(setUpdateStatus)
    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  const filteredModules = useMemo(() => {
    const query = search.trim().toLocaleLowerCase(settings.language)
    if (!query) return modules
    return modules.filter((module) => {
      const title = t[module.title].toLocaleLowerCase(settings.language)
      const features = t[module.features].toLocaleLowerCase(settings.language)
      return title.includes(query) || features.includes(query)
    })
  }, [search, settings.language, t])

  async function refreshActivity(): Promise<void> {
    setActivity(await window.omnidesk.getRecentActivity())
  }

  async function changeSettings(next: AppSettings): Promise<void> {
    try {
      const saved = await window.omnidesk.setSettings(next)
      setSettings(saved)
      setNotice(null)
    } catch (error) {
      setNotice({ message: errorMessage(error), error: true })
    }
  }

  async function checkForUpdates(): Promise<void> {
    setBusy(true)
    try {
      setUpdateStatus(await window.omnidesk.checkForUpdates())
    } catch (error) {
      setUpdateStatus({ state: 'error', message: errorMessage(error) })
    } finally {
      setBusy(false)
    }
  }

  async function downloadUpdate(): Promise<void> {
    setBusy(true)
    try {
      await window.omnidesk.downloadUpdate()
    } catch (error) {
      setUpdateStatus({ state: 'error', message: errorMessage(error) })
    } finally {
      setBusy(false)
    }
  }

  async function installUpdate(): Promise<void> {
    try {
      await window.omnidesk.installUpdate()
    } catch (error) {
      setUpdateStatus({ state: 'error', message: errorMessage(error) })
    }
  }

  const pageTitle: Record<Page, string> = {
    home: t.home,
    pdf: t.pdfTools,
    files: t.fileTools,
    catalog: t.allTools,
    settings: t.settings,
    planned: t.titlePlanned,
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-textSecondary">
        <div className="flex items-center gap-3">
          <div className="h-2 w-2 animate-pulse rounded-full bg-accent" />
          <span className="text-sm">{t.readyTitle}…</span>
        </div>
      </div>
    )
  }

  return (
    <div
      className={`min-h-screen bg-canvas text-textPrimary ${
        settings.theme === 'light' ? 'theme-light' : settings.theme === 'system' ? 'theme-system' : ''
      }`}
    >
      <div className="flex min-h-screen">
        <Sidebar currentPage={page} onNavigate={setPage} t={t} />
        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-10 flex h-[76px] items-center justify-between border-b border-line bg-canvas/90 px-9 backdrop-blur-xl">
            <div className="flex items-center gap-3">
              <span className="text-sm text-textSecondary">{t.navigation}</span>
              <span className="text-textSecondary/40">/</span>
              <span className="text-sm font-medium">{pageTitle[page]}</span>
            </div>
            <div className="flex items-center gap-3">
              <label className="flex h-10 w-[250px] items-center gap-2.5 rounded-xl border border-line bg-panel px-3 text-textSecondary transition focus-within:border-accent/70">
                <Search size={16} aria-hidden="true" />
                <input
                  ref={searchInput}
                  aria-label={t.searchPlaceholder}
                  className="min-w-0 flex-1 bg-transparent text-sm text-textPrimary outline-none placeholder:text-muted"
                  placeholder={t.searchPlaceholder}
                  value={search}
                  onFocus={() => setPage('catalog')}
                  onChange={(event) => {
                    setSearch(event.target.value)
                    setPage('catalog')
                  }}
                />
                <span className="rounded border border-line px-1.5 py-0.5 text-[10px] text-muted">
                  {t.searchShortcut}
                </span>
              </label>
              <div className="flex h-10 items-center gap-2 rounded-xl border border-line bg-panel px-3 text-xs text-textSecondary">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {t.localBadge}
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1320px] px-9 pb-14 pt-9">
            {notice && (
              <div
                role="status"
                className={`mb-6 flex items-start justify-between gap-4 rounded-xl border px-4 py-3 text-sm ${
                  notice.error
                    ? 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                    : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                }`}
              >
                <span>{notice.message}</span>
                <button className="text-xs opacity-70 hover:opacity-100" onClick={() => setNotice(null)}>
                  ×
                </button>
              </div>
            )}

            {page === 'home' && (
              <HomePage
                t={t}
                activity={activity}
                language={settings.language}
                onNavigate={setPage}
              />
            )}
            {page === 'catalog' && (
              <CatalogPage
                t={t}
                modules={filteredModules}
                query={search}
                onOpen={(module) => {
                  setPage(module.route ?? 'planned')
                  if (!module.route) setSearch('')
                }}
              />
            )}
            {page === 'pdf' && (
              <PdfPage
                t={t}
                setNotice={setNotice}
                onComplete={refreshActivity}
              />
            )}
            {page === 'files' && (
              <FilesPage
                t={t}
                setNotice={setNotice}
                onComplete={refreshActivity}
              />
            )}
            {page === 'planned' && <PlannedPage t={t} onBack={() => setPage('catalog')} />}
            {page === 'settings' && (
              <SettingsPage
                t={t}
                settings={settings}
                onSettingsChange={changeSettings}
                updateStatus={updateStatus}
                busy={busy}
                onCheckUpdates={checkForUpdates}
                onDownloadUpdate={downloadUpdate}
                onInstallUpdate={installUpdate}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  )
}

interface SidebarProps {
  currentPage: Page
  onNavigate: (page: Page) => void
  t: Translations
}

function Sidebar({ currentPage, onNavigate, t }: SidebarProps) {
  const navigation: { page: Page; label: string; icon: LucideIcon }[] = [
    { page: 'home', label: t.home, icon: LayoutDashboard },
    { page: 'pdf', label: t.pdfTools, icon: FileText },
    { page: 'files', label: t.fileTools, icon: FolderOpen },
    { page: 'catalog', label: t.allTools, icon: Command },
  ]
  return (
    <aside className="sticky top-0 flex h-screen w-[254px] shrink-0 flex-col border-r border-line bg-panel px-4 pb-4 pt-5">
      <div className="mb-9 flex items-center gap-3 px-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-gradient-to-br from-indigo-400 via-blue-500 to-violet-500 shadow-glow">
          <WandSparkles size={21} strokeWidth={2.2} className="text-white" />
        </div>
        <div>
          <div className="text-[16px] font-semibold tracking-tight">{t.productName}</div>
          <div className="mt-0.5 text-[11px] text-muted">{t.productCaption}</div>
        </div>
      </div>

      <div className="mb-2 px-3 text-[10px] font-semibold tracking-[0.13em] text-muted">
        {t.workspaceLabel}
      </div>
      <nav className="space-y-1">
        {navigation.map(({ page, label, icon: Icon }) => {
          const active = page === currentPage
          return (
            <button
              key={page}
              onClick={() => onNavigate(page)}
              className={`group flex h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-[13px] transition ${
                active
                  ? 'bg-accent/10 font-medium text-accent'
                  : 'text-textSecondary hover:bg-elevated hover:text-textPrimary'
              }`}
            >
              <Icon size={17} strokeWidth={1.8} />
              <span className="flex-1">{label}</span>
              {page === 'pdf' && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />}
              {page === 'files' && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />}
            </button>
          )
        })}
      </nav>

      <div className="mt-9 px-3 text-[10px] font-semibold tracking-[0.13em] text-muted">
        {t.versionLabel}
      </div>
      <div className="mt-3 rounded-xl border border-line bg-elevated/60 p-3.5">
        <div className="flex items-center gap-2 text-xs font-medium">
          <ShieldCheck size={15} className="text-emerald-400" />
          <span>{t.onlineBadge}</span>
        </div>
        <p className="mb-0 mt-2 text-[11px] leading-relaxed text-textSecondary">{t.offlineDescription}</p>
      </div>

      <div className="mt-auto">
        <button
          onClick={() => onNavigate('settings')}
          className={`flex h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-[13px] transition ${
            currentPage === 'settings'
              ? 'bg-accent/10 font-medium text-accent'
              : 'text-textSecondary hover:bg-elevated hover:text-textPrimary'
          }`}
        >
          <Settings2 size={17} strokeWidth={1.8} />
          <span>{t.settings}</span>
        </button>
        <div className="mt-3 flex items-center justify-between border-t border-line px-2 pt-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-violet-400 to-blue-500 text-xs font-semibold text-white">
              O
            </div>
            <div>
              <div className="text-xs font-medium">OmniDesk</div>
              <div className="text-[10px] text-muted">{t.versionLabel}</div>
            </div>
          </div>
          <ChevronDown size={15} className="text-muted" />
        </div>
      </div>
    </aside>
  )
}

function HomePage({
  t,
  activity,
  language,
  onNavigate,
}: {
  t: Translations
  activity: ActivityEntry[]
  language: AppSettings['language']
  onNavigate: (page: Page) => void
}) {
  const availableCount = modules.filter((module) => module.ready).length
  const plannedCount = modules.length - availableCount
  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-[24px] border border-line bg-panel px-8 py-8 shadow-glow">
        <div className="pointer-events-none absolute -right-20 -top-32 h-[370px] w-[470px] rounded-full bg-indigo-500/10 blur-[100px]" />
        <div className="pointer-events-none absolute right-40 top-16 h-28 w-28 rounded-full bg-sky-400/10 blur-3xl" />
        <div className="relative max-w-[650px]">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/[0.07] px-3 py-1.5 text-[11px] font-medium text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            {t.localBadge}
          </div>
          <h1 className="max-w-[620px] text-[36px] font-semibold leading-[1.13] tracking-[-0.04em]">
            {t.titleHome}
          </h1>
          <p className="mt-4 max-w-[560px] text-[14px] leading-6 text-textSecondary">{t.homeSubtitle}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <button className="primary-button" onClick={() => onNavigate('pdf')}>
              <FileText size={16} />
              {t.pdfTools}
              <ArrowRight size={15} />
            </button>
            <button className="quiet-button" onClick={() => onNavigate('catalog')}>
              {t.exploreTools}
            </button>
          </div>
        </div>
        <div className="relative mt-9 grid max-w-[580px] grid-cols-2 gap-3">
          <StatChip label={t.availableNow} value={String(availableCount).padStart(2, '0')} icon={Check} />
          <StatChip label={t.planned} value={String(plannedCount).padStart(2, '0')} icon={Sparkles} />
        </div>
      </section>

      <section>
        <SectionHeading title={t.quickAccess} action={t.exploreTools} onAction={() => onNavigate('catalog')} />
        <div className="grid grid-cols-3 gap-4">
          <QuickCard
            icon={FileText}
            eyebrow={t.availableNow}
            title={t.pdfCardTitle}
            description={t.pdfCardDescription}
            tint="blue"
            action={t.openWorkspace}
            onClick={() => onNavigate('pdf')}
          />
          <QuickCard
            icon={FileSearch}
            eyebrow={t.availableNow}
            title={t.fileCardTitle}
            description={t.fileCardDescription}
            tint="green"
            action={t.openWorkspace}
            onClick={() => onNavigate('files')}
          />
          <QuickCard
            icon={FileImage}
            eyebrow={t.comingSoon}
            title={t.imageCardTitle}
            description={t.imageCardDescription}
            tint="violet"
            action={t.comingSoon}
            onClick={() => onNavigate('planned')}
          />
        </div>
      </section>

      <section>
        <SectionHeading title={t.recentlyUsed} action={undefined} />
        <ActivityPanel activity={activity} language={language} t={t} />
      </section>
    </div>
  )
}

function StatChip({ label, value, icon: Icon }: { label: string; value: string; icon: LucideIcon }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-elevated/70 px-4 py-3">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10 text-accent">
        <Icon size={16} />
      </div>
      <div>
        <div className="text-[10px] uppercase tracking-[0.11em] text-muted">{label}</div>
        <div className="mt-0.5 text-sm font-semibold">{value}</div>
      </div>
    </div>
  )
}

function SectionHeading({
  title,
  action,
  onAction,
}: {
  title: string
  action: string | undefined
  onAction?: () => void
}) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-[15px] font-semibold">{title}</h2>
      {action && onAction && (
        <button onClick={onAction} className="inline-flex items-center gap-1.5 text-xs text-accent hover:underline">
          {action}
          <ArrowRight size={13} />
        </button>
      )}
    </div>
  )
}

function QuickCard({
  icon: Icon,
  eyebrow,
  title,
  description,
  tint,
  action,
  onClick,
}: {
  icon: LucideIcon
  eyebrow: string
  title: string
  description: string
  tint: 'blue' | 'green' | 'violet'
  action: string
  onClick: () => void
}) {
  const tintClass = {
    blue: 'bg-blue-400/10 text-blue-300',
    green: 'bg-emerald-400/10 text-emerald-300',
    violet: 'bg-violet-400/10 text-violet-300',
  }[tint]
  return (
    <button
      onClick={onClick}
      className="surface-card group flex min-h-[205px] flex-col p-5 text-left transition hover:-translate-y-0.5 hover:border-accent/40"
    >
      <div className="flex w-full items-start justify-between">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${tintClass}`}>
          <Icon size={19} />
        </div>
        <span className="rounded-full border border-line px-2.5 py-1 text-[10px] text-textSecondary">{eyebrow}</span>
      </div>
      <div className="mt-5 text-sm font-semibold">{title}</div>
      <p className="mb-4 mt-2 min-h-[40px] text-xs leading-[1.6] text-textSecondary">{description}</p>
      <div className="mt-auto flex items-center gap-1.5 text-xs font-medium text-accent">
        {action}
        <ArrowRight size={13} className="transition group-hover:translate-x-0.5" />
      </div>
    </button>
  )
}

function CatalogPage({
  t,
  modules: visibleModules,
  query,
  onOpen,
}: {
  t: Translations
  modules: ToolModule[]
  query: string
  onOpen: (module: ToolModule) => void
}) {
  return (
    <PageIntro title={t.titleCatalog} subtitle={t.catalogSubtitle}>
      <div className="mb-5 flex items-center justify-between">
        <div className="text-xs text-textSecondary">
          {t.availableNow}: <span className="font-medium text-textPrimary">2</span>
          <span className="mx-2 text-muted">·</span>
          {t.planned}: <span className="font-medium text-textPrimary">6</span>
        </div>
        {query && (
          <span className="rounded-full border border-line bg-elevated px-3 py-1 text-xs text-textSecondary">
            {visibleModules.length} {t.filesLabel}
          </span>
        )}
      </div>
      {visibleModules.length === 0 ? (
        <EmptyState icon={Search} title={t.noResults} />
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {visibleModules.map((module) => {
            const Icon = module.icon
            return (
              <button
                key={module.id}
                onClick={() => onOpen(module)}
                className="surface-card group flex items-start gap-4 p-5 text-left transition hover:border-accent/40"
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                    module.ready ? 'bg-accent/10 text-accent' : 'bg-elevated text-textSecondary'
                  }`}
                >
                  <Icon size={20} strokeWidth={1.8} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-semibold">{t[module.title]}</h3>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] ${
                        module.ready
                          ? 'border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-300'
                          : 'border-line bg-elevated text-textSecondary'
                      }`}
                    >
                      {module.ready ? t.availableNow : t.comingSoon}
                    </span>
                  </div>
                  <p className="mb-0 mt-2 text-xs leading-5 text-textSecondary">{t[module.features]}</p>
                  <div className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-medium text-accent">
                    {module.ready ? t.openWorkspace : t.comingSoon}
                    {module.ready && <ArrowRight size={12} />}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </PageIntro>
  )
}

function PdfPage({
  t,
  setNotice,
  onComplete,
}: {
  t: Translations
  setNotice: (notice: { message: string; error?: boolean } | null) => void
  onComplete: () => Promise<void>
}) {
  const [files, setFiles] = useState<SelectedFile[]>([])
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)

  async function chooseFiles(): Promise<void> {
    setNotice(null)
    try {
      const selected = await window.omnidesk.selectPdfFiles()
      if (selected.length > 0) setFiles(selected)
    } catch (error) {
      setNotice({ message: errorMessage(error), error: true })
    }
  }

  async function addDroppedFiles(fileList: FileList): Promise<void> {
    setDragging(false)
    setNotice(null)
    const dropped = Array.from(fileList)
    if (dropped.length === 0) return
    try {
      const selected = await window.omnidesk.selectDroppedPdfFiles(dropped)
      setFiles((current) => [...current, ...selected])
    } catch (error) {
      setNotice({ message: errorMessage(error), error: true })
    }
  }

  async function mergeFiles(): Promise<void> {
    setBusy(true)
    setNotice(null)
    try {
      const output = await window.omnidesk.mergePdfs(files.map((file) => file.id))
      if (output) {
        setNotice({ message: `${t.mergeSuccess} ${output}` })
        await onComplete()
        setFiles([])
      }
    } catch (error) {
      setNotice({ message: errorMessage(error), error: true })
    } finally {
      setBusy(false)
    }
  }

  async function splitFirst(): Promise<void> {
    if (!files[0]) return
    setBusy(true)
    setNotice(null)
    try {
      const result = await window.omnidesk.splitPdf(files[0].id)
      if (result) {
        setNotice({ message: `${t.splitSuccess} ${result}` })
        await onComplete()
      }
    } catch (error) {
      setNotice({ message: errorMessage(error), error: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <PageIntro title={t.titlePdf} subtitle={t.pdfSubtitle}>
      <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)] gap-5">
        <section
          className={`surface-card p-6 transition-colors ${dragging ? 'border-accent/70 bg-accent/[0.04]' : ''}`}
          onDragOver={(event) => {
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false)
          }}
          onDrop={(event) => {
            event.preventDefault()
            void addDroppedFiles(event.dataTransfer.files)
          }}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 text-accent">
                <FileText size={19} />
              </div>
              <div>
                <h2 className="text-sm font-semibold">{t.selectedFiles}</h2>
                <p className="mb-0 mt-1 text-xs text-textSecondary">{files.length} {t.filesLabel}</p>
              </div>
            </div>
            <button className="quiet-button" onClick={chooseFiles} disabled={busy}>
              <Upload size={15} />
              {t.choosePdfs}
            </button>
          </div>

          {files.length === 0 ? (
            <div className="mt-6 flex min-h-[215px] flex-col items-center justify-center rounded-xl border border-dashed border-line bg-elevated/35 px-8 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-panel text-muted">
                <FileText size={20} />
              </div>
              <p className="mb-0 mt-4 max-w-[320px] text-xs leading-5 text-textSecondary">
                {dragging ? t.dropPdfs : t.noPdfs}
              </p>
            </div>
          ) : (
            <ul className="mt-6 max-h-[360px] space-y-2 overflow-auto">
              {files.map((file, index) => (
                <li
                  key={file.id}
                  className="flex items-center gap-3 rounded-xl border border-line bg-elevated/55 px-3.5 py-3"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-400/10 text-red-300">
                    <FileText size={16} />
                  </div>
                  <span className="min-w-0 flex-1 truncate text-xs font-medium">{file.name}</span>
                  <span className="text-[11px] text-muted">{formatBytes(file.size)}</span>
                  <span className="w-5 text-right text-[10px] text-muted">{String(index + 1).padStart(2, '0')}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-5 flex flex-wrap gap-2.5">
            <button className="primary-button" onClick={mergeFiles} disabled={busy || files.length < 2}>
              <FileArchive size={15} />
              {t.mergePdfs}
            </button>
            <button className="quiet-button" onClick={splitFirst} disabled={busy || files.length === 0}>
              <ArrowDownToLine size={15} />
              {t.splitFirstPdf}
            </button>
          </div>
        </section>

        <aside className="space-y-4">
          <InfoCard icon={ShieldCheck} title={t.localBadge} body={t.scanPrivacy} />
          <InfoCard icon={CircleHelp} title={t.readyTitle} body={t.pdfLimit} />
          <div className="rounded-xl border border-accent/20 bg-accent/[0.06] p-4">
            <div className="text-xs font-semibold text-accent">{t.pdfTools}</div>
            <p className="mb-0 mt-2 text-xs leading-5 text-textSecondary">{t.pdfFeatures}</p>
          </div>
          <InfoCard icon={WandSparkles} title={t.comingSoon} body={t.pdfRoadmap} />
        </aside>
      </div>
    </PageIntro>
  )
}

function FilesPage({
  t,
  setNotice,
  onComplete,
}: {
  t: Translations
  setNotice: (notice: { message: string; error?: boolean } | null) => void
  onComplete: () => Promise<void>
}) {
  const [folder, setFolder] = useState<SelectedFolder | null>(null)
  const [groups, setGroups] = useState<DuplicateGroup[] | null>(null)
  const [busy, setBusy] = useState(false)

  async function chooseFolder(): Promise<void> {
    setNotice(null)
    try {
      const selected = await window.omnidesk.selectFolder()
      if (selected) {
        setFolder(selected)
        setGroups(null)
      }
    } catch (error) {
      setNotice({ message: errorMessage(error), error: true })
    }
  }

  async function scan(): Promise<void> {
    if (!folder) return
    setBusy(true)
    setNotice(null)
    try {
      const results = await window.omnidesk.scanDuplicates(folder.id)
      setGroups(results)
      await onComplete()
      setNotice({ message: t.scanComplete })
    } catch (error) {
      setNotice({ message: errorMessage(error), error: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <PageIntro title={t.titleFiles} subtitle={t.filesSubtitle}>
      <div className="grid grid-cols-[minmax(0,1fr)_320px] gap-5">
        <section className="surface-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300">
                <FileSearch size={19} />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold">{t.duplicateGroups}</h2>
                <p className="mb-0 mt-1 truncate text-xs text-textSecondary">
                  {folder?.name ?? t.noFolder}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button className="quiet-button" onClick={chooseFolder} disabled={busy}>
                <FolderOpen size={15} />
                {t.chooseFolder}
              </button>
              <button className="primary-button" onClick={scan} disabled={busy || !folder}>
                <Search size={15} />
                {busy ? `${t.scanDuplicates}…` : t.scanDuplicates}
              </button>
            </div>
          </div>

          {groups === null ? (
            <div className="mt-6 flex min-h-[270px] flex-col items-center justify-center rounded-xl border border-dashed border-line bg-elevated/35 px-8 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-panel text-muted">
                <FileSearch size={20} />
              </div>
              <p className="mb-0 mt-4 max-w-[350px] text-xs leading-5 text-textSecondary">
                {folder ? t.readyDescription : t.noFolder}
              </p>
            </div>
          ) : groups.length === 0 ? (
            <div className="mt-6">
              <EmptyState icon={Check} title={t.noDuplicates} />
            </div>
          ) : (
            <div className="mt-6 space-y-3">
              {groups.map((group) => (
                <div key={`${group.size}-${group.files.join('|')}`} className="rounded-xl border border-line bg-elevated/45 p-4">
                  <div className="mb-3 flex items-center justify-between text-xs">
                    <span className="font-medium">{formatBytes(group.size)} each</span>
                    <span className="text-textSecondary">{group.files.length} {t.duplicateFiles}</span>
                  </div>
                  <ul className="space-y-2">
                    {group.files.map((file) => (
                      <li key={file} className="flex min-w-0 items-center gap-2 text-xs text-textSecondary">
                        <FileText size={14} className="shrink-0 text-muted" />
                        <span className="truncate" title={file}>{file}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>
        <aside className="space-y-4">
          <InfoCard icon={ShieldCheck} title={t.localBadge} body={t.scanPrivacy} />
          <InfoCard icon={Gauge} title={t.readyTitle} body={t.scanMethod} />
          <div className="rounded-xl border border-line bg-elevated/50 p-4">
            <div className="text-xs font-semibold">{t.filesModule}</div>
            <p className="mb-0 mt-2 text-xs leading-5 text-textSecondary">{t.filesFeatures}</p>
          </div>
        </aside>
      </div>
    </PageIntro>
  )
}

function SettingsPage({
  t,
  settings,
  onSettingsChange,
  updateStatus,
  busy,
  onCheckUpdates,
  onDownloadUpdate,
  onInstallUpdate,
}: {
  t: Translations
  settings: AppSettings
  onSettingsChange: (settings: AppSettings) => Promise<void>
  updateStatus: UpdateStatus | null
  busy: boolean
  onCheckUpdates: () => Promise<void>
  onDownloadUpdate: () => Promise<void>
  onInstallUpdate: () => Promise<void>
}) {
  return (
    <PageIntro title={t.titleSettings} subtitle={t.settingsSubtitle}>
      <div className="max-w-[850px] space-y-4">
        <SettingsCard icon={Languages} title={t.language} description={t.productCaption}>
          <select
            value={settings.language}
            onChange={(event) =>
              void onSettingsChange({ ...settings, language: event.target.value as AppSettings['language'] })
            }
            className="w-[170px] rounded-xl border border-line bg-elevated px-3 py-2.5 text-xs text-textPrimary"
          >
            <option value="en">{t.english}</option>
            <option value="nl">{t.dutch}</option>
          </select>
        </SettingsCard>
        <SettingsCard icon={settings.theme === 'light' ? Sun : Moon} title={t.appearance} description={t.settingsSubtitle}>
          <select
            value={settings.theme}
            onChange={(event) =>
              void onSettingsChange({ ...settings, theme: event.target.value as AppSettings['theme'] })
            }
            className="w-[170px] rounded-xl border border-line bg-elevated px-3 py-2.5 text-xs text-textPrimary"
          >
            <option value="dark">{t.dark}</option>
            <option value="light">{t.light}</option>
            <option value="system">{t.system}</option>
          </select>
        </SettingsCard>
        <SettingsCard icon={ShieldCheck} title={t.offlineTitle} description={t.offlineDescription}>
          <span className="rounded-full border border-emerald-400/20 bg-emerald-400/[0.07] px-3 py-1.5 text-[11px] text-emerald-300">
            {t.onlineBadge}
          </span>
        </SettingsCard>
        <SettingsCard icon={ArrowDownToLine} title={t.updatesTitle} description={t.updatesDescription}>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <label className="flex items-center gap-2 rounded-xl border border-line bg-elevated px-3 py-2.5 text-xs">
              <input
                type="checkbox"
                checked={settings.automaticUpdates}
                onChange={(event) =>
                  void onSettingsChange({ ...settings, automaticUpdates: event.target.checked })
                }
                className="accent-indigo-500"
              />
              {t.automaticUpdates}
            </label>
            <button className="quiet-button" onClick={() => void onCheckUpdates()} disabled={busy}>
              {t.checkUpdates}
            </button>
            {updateStatus?.state === 'available' && (
              <button className="primary-button" onClick={() => void onDownloadUpdate()} disabled={busy}>
                {t.downloadUpdate}
              </button>
            )}
            {updateStatus?.state === 'downloaded' && (
              <button className="primary-button" onClick={() => void onInstallUpdate()}>
                {t.installUpdate}
              </button>
            )}
          </div>
          <div className="basis-full text-right text-[11px] text-textSecondary">
            {t.automaticUpdatesDescription}
          </div>
          <div className="basis-full text-right text-[11px] text-textSecondary">
            {updateStatus?.message ?? t.updateNotChecked}
          </div>
        </SettingsCard>
        <SettingsCard icon={LockKeyhole} title={t.licenseTitle} description={t.licenseDescription}>
          <span className="rounded-full border border-amber-400/20 bg-amber-400/[0.07] px-3 py-1.5 text-[11px] text-amber-300">
            {t.comingSoon}
          </span>
        </SettingsCard>
        <SettingsCard icon={WandSparkles} title={t.pluginsTitle} description={t.pluginsDescription}>
          <span className="rounded-full border border-line bg-elevated px-3 py-1.5 text-[11px] text-textSecondary">
            {t.comingSoon}
          </span>
        </SettingsCard>
      </div>
    </PageIntro>
  )
}

function SettingsCard({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section className="surface-card flex flex-wrap items-center justify-between gap-4 p-5">
      <div className="flex min-w-[260px] flex-1 items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-elevated text-textSecondary">
          <Icon size={17} />
        </div>
        <div>
          <h2 className="text-sm font-semibold">{title}</h2>
          <p className="mb-0 mt-1 max-w-[440px] text-xs leading-5 text-textSecondary">{description}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">{children}</div>
    </section>
  )
}

function PlannedPage({ t, onBack }: { t: Translations; onBack: () => void }) {
  return (
    <div className="mx-auto flex min-h-[540px] max-w-[680px] flex-col items-center justify-center text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-panel text-accent">
        <WandSparkles size={24} />
      </div>
      <div className="mt-5 rounded-full border border-line bg-panel px-3 py-1 text-[10px] uppercase tracking-[0.12em] text-textSecondary">
        {t.comingSoon}
      </div>
      <h1 className="mt-5 text-2xl font-semibold tracking-tight">{t.titlePlanned}</h1>
      <p className="mb-0 mt-3 max-w-[500px] text-sm leading-6 text-textSecondary">{t.plannedSubtitle}</p>
      <div className="mt-6 max-w-[480px] rounded-xl border border-line bg-panel px-5 py-4 text-xs leading-5 text-textSecondary">
        {t.plannedNote}
      </div>
      <button className="quiet-button mt-7" onClick={onBack}>
        <ArrowLeft size={15} />
        {t.back}
      </button>
    </div>
  )
}

function PageIntro({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-7">
        <h1 className="text-[27px] font-semibold tracking-[-0.03em]">{title}</h1>
        <p className="mb-0 mt-2 text-sm text-textSecondary">{subtitle}</p>
      </div>
      {children}
    </div>
  )
}

function InfoCard({ icon: Icon, title, body }: { icon: LucideIcon; title: string; body: string }) {
  return (
    <div className="surface-card p-4">
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-elevated text-textSecondary">
          <Icon size={16} />
        </div>
        <h3 className="text-xs font-semibold">{title}</h3>
      </div>
      <p className="mb-0 mt-3 text-xs leading-5 text-textSecondary">{body}</p>
    </div>
  )
}

function ActivityPanel({
  activity,
  language,
  t,
}: {
  activity: ActivityEntry[]
  language: AppSettings['language']
  t: Translations
}) {
  return (
    <div className="surface-card overflow-hidden">
      {activity.length === 0 ? (
        <div className="flex min-h-[112px] items-center justify-center px-6 text-xs text-textSecondary">
          <Clock3 size={15} className="mr-2 text-muted" />
          {t.noActivity}
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {activity.slice(0, 6).map((entry) => (
            <li key={entry.id} className="flex items-center gap-3 px-5 py-3.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-elevated text-textSecondary">
                {entry.action === 'pdf.merge' ? <FileText size={15} /> : <FileSearch size={15} />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-medium">{activityTitle(entry.action, t)}</div>
                <div className="mt-1 truncate text-[11px] text-textSecondary">{entry.detail}</div>
              </div>
              <time className="shrink-0 text-[10px] text-muted">
                {new Date(entry.createdAt).toLocaleString(language === 'nl' ? 'nl-NL' : 'en-US', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </time>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function EmptyState({ icon: Icon, title }: { icon: LucideIcon; title: string }) {
  return (
    <div className="flex min-h-[140px] flex-col items-center justify-center rounded-xl border border-dashed border-line px-8 text-center">
      <Icon size={20} className="text-emerald-400" />
      <p className="mb-0 mt-3 text-xs text-textSecondary">{title}</p>
    </div>
  )
}

function activityTitle(action: string, t: Translations): string {
  if (action === 'pdf.merge') return t.mergePdfs
  if (action === 'pdf.split') return t.splitFirstPdf
  return t.scanDuplicates
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let value = bytes / 1024
  let unitIndex = 0
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024
    unitIndex += 1
  }
  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[unitIndex]}`
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unexpected error.'
}
