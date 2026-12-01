import { useMemo, useRef, useState } from 'react'
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronDown,
  CircleHelp,
  FileImage,
  FileStack,
  FileText,
  Globe2,
  Image,
  LockKeyhole,
  Plus,
  Shield,
  Sparkles,
  Upload,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import houseAds from './ads.json'
import type { ConverterProgress, ImageFormat } from './converter'

type Language = 'nl' | 'en'
type Mode = 'image' | 'pdf'
interface LocalFile { id: string; file: File }

const words = {
  nl: {
    tagline: 'BESTANDSCONVERTER',
    free: 'Altijd gratis',
    privacy: '100% privé',
    heroTitle: 'Bestanden omzetten.',
    heroAccent: 'Zonder gedoe.',
    subtitle: 'Snelle, gratis converters voor je afbeeldingen en PDF’s. Bestanden blijven gewoon op je apparaat.',
    noAccount: 'Geen account nodig',
    noUpload: 'Niets wordt geüpload',
    alwaysFree: 'Altijd gratis',
    adNote: 'Deze gratis website wordt mogelijk gemaakt door advertenties van de maker.',
    imageTools: 'Afbeeldingen',
    pdfTools: 'PDF-tools',
    dropTitle: 'Sleep je bestanden hierheen',
    or: 'of',
    chooseFiles: 'Kies bestanden',
    imageTypes: 'JPG, PNG of WebP',
    pdfTypes: 'PDF-documenten',
    upTo: 'tot',
    files: 'bestanden',
    selected: 'geselecteerd',
    outputFormat: 'UITVOERFORMAAT',
    quality: 'KWALITEIT',
    dimensions: 'MAXIMALE AFMETING',
    originalSize: 'Origineel',
    noResize: 'Origineel formaat',
    prepare: 'Instellingen',
    convertImages: 'Afbeeldingen omzetten',
    imagesToPdf: 'Maak één PDF van afbeeldingen',
    mergePdfs: 'PDF-bestanden samenvoegen',
    splitPdf: 'PDF-pagina’s los opslaan',
    splitHint: 'Het eerste geselecteerde PDF-bestand wordt opgesplitst in een ZIP.',
    mergeHint: 'Voeg minstens twee PDF-documenten samen tot één nieuw bestand.',
    splitHintMany: 'Kies één PDF om de pagina’s op te splitsen in een ZIP-bestand.',
    working: 'Even bezig…',
    download: 'Download',
    remove: 'Verwijderen',
    readyTitle: 'Klaar om te beginnen',
    readyBody: 'Kies een formaat, sleep je bestanden erin en klaar.',
    localTitle: 'Alles blijft lokaal',
    localBody: 'Bestanden worden alleen in jouw browser verwerkt. We bewaren of uploaden niets.',
    howTitle: 'Zo eenvoudig is het',
    howOne: 'Bestanden kiezen',
    howTwo: 'Formaat kiezen',
    howThree: 'Direct downloaden',
    limitTitle: 'Handige limieten',
    imageLimit: '50 afbeeldingen · 200 MB totaal · 50 MB per afbeelding',
    pdfLimit: '50 PDF’s · 100 MB totaal · splitsen 500 · samenvoegen 1.500 pagina’s',
    adBadge: 'ADVERTENTIE',
    adFallback: 'Jouw advertentie komt hier',
    adConfigure: 'Eigen advertenties instellen',
    smallAdTitle: 'Gemaakt voor gratis gebruik.',
    smallAdBody: 'De maker ondersteunt deze tool. Jouw eigen advertentie kan hier staan.',
    footerPrivacy: 'Je bestanden worden niet naar onze servers gestuurd.',
    footerMade: 'Gratis gemaakt voor iedereen.',
    errors: 'Let op',
    done: 'Helemaal klaar!',
    imageDone: 'Afbeeldingen zijn omgezet en klaar om te downloaden.',
    pdfDone: 'Je PDF-bestand is klaar.',
    changed: 'Wijziging opgeslagen',
    progress: 'Van',
    startOver: 'Opnieuw beginnen',
    manageAds: 'Eigen advertenties beheren',
  },
  en: {
    tagline: 'FILE CONVERTER',
    free: 'Free forever',
    privacy: '100% private',
    heroTitle: 'Convert files.',
    heroAccent: 'Skip the hassle.',
    subtitle: 'Fast, free converters for images and PDFs. Your files stay right on your device.',
    noAccount: 'No account needed',
    noUpload: 'Nothing gets uploaded',
    alwaysFree: 'Free forever',
    adNote: 'This free website may be supported by the creator’s ads.',
    imageTools: 'Images',
    pdfTools: 'PDF tools',
    dropTitle: 'Drop your files here',
    or: 'or',
    chooseFiles: 'Choose files',
    imageTypes: 'JPG, PNG or WebP',
    pdfTypes: 'PDF documents',
    upTo: 'up to',
    files: 'files',
    selected: 'selected',
    outputFormat: 'OUTPUT FORMAT',
    quality: 'QUALITY',
    dimensions: 'MAXIMUM DIMENSION',
    originalSize: 'Original size',
    noResize: 'Original dimensions',
    prepare: 'Options',
    convertImages: 'Convert images',
    imagesToPdf: 'Combine images into one PDF',
    mergePdfs: 'Merge PDF files',
    splitPdf: 'Split PDF into pages',
    splitHint: 'The first selected PDF will be split into a ZIP archive.',
    mergeHint: 'Combine at least two PDF documents into one new file.',
    splitHintMany: 'Choose one PDF to split its pages into a ZIP archive.',
    working: 'Working on it…',
    download: 'Download',
    remove: 'Remove',
    readyTitle: 'Ready when you are',
    readyBody: 'Choose a format, drop in your files, and you’re done.',
    localTitle: 'Files stay on your device',
    localBody: 'Files are processed in your browser. We never save or upload them.',
    howTitle: 'Three steps. That’s it.',
    howOne: 'Choose files',
    howTwo: 'Pick a format',
    howThree: 'Download instantly',
    limitTitle: 'Generous file limits',
    imageLimit: '50 images · 200 MB total · 50 MB each',
    pdfLimit: '50 PDFs · 100 MB total · split 500 · merge 1,500 pages',
    adBadge: 'ADVERTISEMENT',
    adFallback: 'Your ad goes here',
    adConfigure: 'Set up your own ads',
    smallAdTitle: 'Made for free use.',
    smallAdBody: 'The creator supports this tool. Add your own promotion here.',
    footerPrivacy: 'Your files are never sent to our servers.',
    footerMade: 'Made free for everyone.',
    errors: 'Heads up',
    done: 'All done!',
    imageDone: 'Your images are converted and ready to download.',
    pdfDone: 'Your PDF file is ready.',
    changed: 'Saved',
    progress: 'of',
    startOver: 'Start over',
    manageAds: 'Manage your ads',
  },
} as const

type Messages = Record<keyof typeof words.nl, string>
const formats: { value: ImageFormat; label: string }[] = [
  { value: 'image/jpeg', label: 'JPG' },
  { value: 'image/png', label: 'PNG' },
  { value: 'image/webp', label: 'WebP' },
]

export default function App() {
  const [language, setLanguage] = useState<Language>('nl')
  const [mode, setMode] = useState<Mode>('image')
  const [files, setFiles] = useState<LocalFile[]>([])
  const [format, setFormat] = useState<ImageFormat>('image/webp')
  const [quality, setQuality] = useState(82)
  const [maxDimension, setMaxDimension] = useState(2400)
  const [isDragging, setIsDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<ConverterProgress | null>(null)
  const [result, setResult] = useState<{ blob: Blob; name: string; many: boolean } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [finished, setFinished] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const t: Messages = words[language]
  const totalSize = useMemo(() => files.reduce((total, file) => total + file.file.size, 0), [files])
  const firstAd = houseAds[0]
  const secondAd = houseAds[1]

  function resetResult(): void {
    setResult(null)
    setFinished(false)
    setError(null)
    setProgress(null)
  }

  async function addFiles(incoming: FileList | File[]): Promise<void> {
    const newFiles = Array.from(incoming)
    if (newFiles.length === 0) return
    resetResult()
    setError(null)
    try {
      const { validateImageFiles, validatePdfFiles } = await import('./converter')
      if (mode === 'image') validateImageFiles(newFiles)
      else validatePdfFiles(newFiles)
      const current = files.map(({ file }) => file)
      const combined = [...current, ...newFiles]
      if (mode === 'image') validateImageFiles(combined)
      else validatePdfFiles(combined)
      setFiles((existing) => [
        ...existing,
        ...newFiles.map((file) => ({ id: crypto.randomUUID(), file })),
      ])
    } catch (reason) {
      setError(messageOf(reason))
    }
  }

  function switchMode(nextMode: Mode): void {
    if (nextMode === mode) return
    setMode(nextMode)
    setFiles([])
    resetResult()
  }

  function removeFile(id: string): void {
    setFiles((current) => current.filter((entry) => entry.id !== id))
    resetResult()
  }

  async function runImageConversion(toPdf = false): Promise<void> {
    if (files.length === 0 || busy) return
    setBusy(true)
    setError(null)
    setFinished(false)
    setProgress(null)
    try {
      const selected = files.map(({ file }) => file)
      if (toPdf) {
        const { imagesToPdf } = await import('./converter')
        const blob = await imagesToPdf(selected)
        setResult({ blob, name: 'tfwb-converter-afbeeldingen.pdf', many: false })
      } else {
        const { convertImages, packageConvertedFiles } = await import('./converter')
        const converted = await convertImages(
          selected,
          format,
          quality / 100,
          maxDimension,
          setProgress,
        )
        setResult(await packageConvertedFiles(converted))
      }
      setFinished(true)
    } catch (reason) {
      setError(messageOf(reason))
    } finally {
      setBusy(false)
      setProgress(null)
    }
  }

  async function runPdfAction(action: 'merge' | 'split'): Promise<void> {
    if (files.length === 0 || busy) return
    if (action === 'merge' && files.length < 2) {
      setError(language === 'nl' ? 'Kies minstens twee PDF-bestanden om samen te voegen.' : 'Select at least two PDFs to merge.')
      return
    }
    setBusy(true)
    setError(null)
    setFinished(false)
    setProgress(null)
    try {
      const selected = files.map(({ file }) => file)
      if (action === 'merge') {
        const { mergePdfs } = await import('./converter')
        const blob = await mergePdfs(selected)
        setResult({ blob, name: 'tfwb-converter-samengevoegd.pdf', many: false })
      } else {
        const { splitPdf } = await import('./converter')
        const blob = await splitPdf(selected[0], setProgress)
        setResult({ blob, name: `${safeBase(selected[0].name)}-pagina's.zip`, many: false })
      }
      setFinished(true)
    } catch (reason) {
      setError(messageOf(reason))
    } finally {
      setBusy(false)
      setProgress(null)
    }
  }

  function downloadResult(): void {
    if (!result) return
    downloadBlob(result.blob, result.name)
  }

  const inputAccept = mode === 'image' ? 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp' : 'application/pdf,.pdf'

  return (
    <div className="app">
      <header className="topbar">
        <a className="brand" href="#" aria-label="TFWB Converter home" onClick={(event) => event.preventDefault()}>
          <span className="brand-mark"><ArrowLeftRight size={19} strokeWidth={2.6} /></span>
          <span className="brand-word">TFWB<span> Converter</span></span>
          <span className="brand-free">{t.free}</span>
        </a>
        <nav className="topnav" aria-label="Main navigation">
          <a href="#converter">{language === 'nl' ? 'Converter' : 'Converter'}</a>
          <a href="#how-it-works">{language === 'nl' ? 'Hoe werkt het' : 'How it works'}</a>
        </nav>
        <button
          className="language-toggle"
          onClick={() => setLanguage((current) => current === 'nl' ? 'en' : 'nl')}
          aria-label="Change language"
        >
          <Globe2 size={16} /><span>{language === 'nl' ? 'NL' : 'EN'}</span><ChevronDown size={13} />
        </button>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot" />{t.tagline}<span className="eyebrow-line" /></div>
            <h1>{t.heroTitle}<br /><span>{t.heroAccent}</span></h1>
            <p className="hero-subtitle">{t.subtitle}</p>
            <div className="hero-trust">
              <span><LockKeyhole size={15} />{t.noAccount}</span>
              <i />
              <span><Shield size={15} />{t.noUpload}</span>
              <i />
              <span><Sparkles size={15} />{t.alwaysFree}</span>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="art-glow" />
            <div className="art-card art-card-back"><span>JPG</span><Image size={34} /></div>
            <div className="art-card art-card-front"><span>WEBP</span><div className="art-landscape"><span /><i /><b /></div></div>
            <div className="art-spark art-spark-one">✳</div>
            <div className="art-spark art-spark-two">✦</div>
            <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
          </div>
        </section>

        <div className="ad-banner"><AdLabel text={firstAd.label[language]} /><span>{t.adNote}</span><a href={firstAd.href} target="_blank" rel="noopener noreferrer">{firstAd.action[language]}<ArrowRight size={14} /></a></div>

        <section id="converter" className="converter-layout">
          <div className="converter-main">
            <div className="mode-tabs" role="tablist" aria-label={language === 'nl' ? 'Convertertype' : 'Converter type'}>
              <button
                className={`mode-tab ${mode === 'image' ? 'active' : ''}`}
                role="tab"
                aria-selected={mode === 'image'}
                onClick={() => switchMode('image')}
              ><FileImage size={17} />{t.imageTools}</button>
              <button
                className={`mode-tab ${mode === 'pdf' ? 'active' : ''}`}
                role="tab"
                aria-selected={mode === 'pdf'}
                onClick={() => switchMode('pdf')}
              ><FileStack size={17} />{t.pdfTools}</button>
              <span className="free-chip"><Check size={12} />{t.alwaysFree}</span>
            </div>

            <div
              className={`drop-zone ${isDragging ? 'dragging' : ''} ${files.length ? 'has-files' : ''}`}
              onDragOver={(event) => { event.preventDefault(); setIsDragging(true) }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDragging(false)
              }}
              onDrop={(event) => {
                event.preventDefault()
                setIsDragging(false)
                addFiles(event.dataTransfer.files)
              }}
              onClick={() => !busy && inputRef.current?.click()}
              onKeyDown={(event) => {
                if ((event.key === 'Enter' || event.key === ' ') && !busy) {
                  event.preventDefault()
                  inputRef.current?.click()
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={t.chooseFiles}
            >
              <input
                ref={inputRef}
                className="visually-hidden"
                type="file"
                multiple
                accept={inputAccept}
                onClick={(event) => event.stopPropagation()}
                onChange={(event) => {
                  if (event.currentTarget.files) addFiles(event.currentTarget.files)
                  event.currentTarget.value = ''
                }}
              />
              <div className={`upload-icon ${isDragging ? 'upload-icon-active' : ''}`}><Upload size={23} strokeWidth={1.8} /></div>
              <h2>{isDragging ? (language === 'nl' ? 'Laat maar los!' : 'Drop them here!') : t.dropTitle}</h2>
              <div className="drop-or"><span />{t.or}<span /></div>
              <span className="choose-button">{t.chooseFiles}<ArrowRight size={15} /></span>
              <p>{mode === 'image' ? t.imageTypes : t.pdfTypes} <span>·</span> {t.upTo} 50 {t.files}</p>
            </div>

            {error && <div className="message message-error" role="alert"><CircleHelp size={17} /><div><b>{t.errors}</b><span>{error}</span></div><button onClick={() => setError(null)} aria-label="Close"><X size={15} /></button></div>}

            {files.length > 0 && (
              <section className="file-panel" aria-label={t.selected}>
                <div className="file-panel-heading">
                  <div><h3>{language === 'nl' ? 'Jouw bestanden' : 'Your files'}</h3><span>{files.length} {t.selected} · {formatBytes(totalSize)}</span></div>
                  <button className="add-more" onClick={() => inputRef.current?.click()} disabled={busy}><Plus size={15} />{language === 'nl' ? 'Meer toevoegen' : 'Add more'}</button>
                </div>
                <ul className="file-list">
                  {files.map(({ id, file }) => (
                    <li key={id} className="file-row">
                      <span className="file-type-icon">{mode === 'image' ? <Image size={16} /> : <FileText size={16} />}</span>
                      <span className="file-name">{file.name}</span>
                      <span className="file-size">{formatBytes(file.size)}</span>
                      <button className="remove-file" onClick={() => removeFile(id)} disabled={busy} aria-label={`${t.remove} ${file.name}`}><X size={15} /></button>
                    </li>
                  ))}
                </ul>

                {mode === 'image' ? (
                  <div className="options">
                    <div className="option-field">
                      <label htmlFor="format">{t.outputFormat}</label>
                      <select id="format" value={format} onChange={(event) => setFormat(event.target.value as ImageFormat)} disabled={busy}>
                        {formats.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}
                      </select>
                    </div>
                    {format !== 'image/png' && (
                      <div className="option-field quality-field">
                        <div className="quality-label"><label htmlFor="quality">{t.quality}</label><span>{quality}%</span></div>
                        <input id="quality" type="range" min="10" max="100" step="1" value={quality} onChange={(event) => setQuality(Number(event.target.value))} disabled={busy} />
                      </div>
                    )}
                    <div className="option-field">
                      <label htmlFor="dimensions">{t.dimensions}</label>
                      <select id="dimensions" value={maxDimension} onChange={(event) => setMaxDimension(Number(event.target.value))} disabled={busy}>
                        <option value={8192}>{t.noResize}</option>
                        <option value={3840}>3840 px · 4K</option>
                        <option value={2400}>2400 px</option>
                        <option value={1600}>1600 px</option>
                        <option value={1200}>1200 px</option>
                        <option value={800}>800 px</option>
                      </select>
                    </div>
                  </div>
                ) : (
                  <div className="pdf-action-note"><FileText size={16} /><span>{files.length < 2 ? t.splitHint : t.mergeHint}</span></div>
                )}

                {busy && progress && (
                  <div className="progress-wrap">
                    <div className="progress-text"><span>{t.working}</span><span>{progress.completed} {t.progress} {progress.total}</span></div>
                    <div className="progress-track"><div style={{ width: `${(progress.completed / progress.total) * 100}%` }} /></div>
                  </div>
                )}

                <div className="actions">
                  {mode === 'image' ? (
                    <>
                      <button className="convert-button" onClick={() => void runImageConversion()} disabled={busy}>
                        {busy ? <span className="spinner" /> : <Zap size={17} fill="currentColor" />}
                        {busy ? t.working : t.convertImages}
                        {!busy && <ArrowRight size={16} />}
                      </button>
                      <button className="secondary-button" onClick={() => void runImageConversion(true)} disabled={busy}>
                        <FileText size={16} />{t.imagesToPdf}
                      </button>
                    </>
                  ) : (
                    <>
                      <button className="convert-button" onClick={() => void runPdfAction('merge')} disabled={busy || files.length < 2}>
                        {busy ? <span className="spinner" /> : <FileStack size={17} />}
                        {busy ? t.working : t.mergePdfs}
                        {!busy && <ArrowRight size={16} />}
                      </button>
                      <button className="secondary-button" onClick={() => void runPdfAction('split')} disabled={busy}>
                        <FileText size={16} />{t.splitPdf}
                      </button>
                    </>
                  )}
                </div>
                {mode === 'pdf' && files.length > 1 && <p className="hint-text">{t.splitHintMany}</p>}
              </section>
            )}

            {finished && result && (
              <div className="message message-success" role="status">
                <span className="success-icon"><Check size={16} /></span>
                <div><b>{t.done}</b><span>{mode === 'image' ? t.imageDone : t.pdfDone}</span></div>
                <button className="download-button" onClick={downloadResult}><ArrowDownToLine size={15} />{t.download}</button>
              </div>
            )}
          </div>

          <aside className="side-column">
            <div className="side-trust">
              <div className="side-trust-icon"><Shield size={18} /></div>
              <div><h3>{t.localTitle}</h3><p>{t.localBody}</p></div>
              <BadgeCheck className="side-check" size={17} />
            </div>
            <AdCard ad={secondAd} t={t} language={language} />
            <div className="limits-card">
              <h3>{t.limitTitle}</h3>
              <div><FileImage size={15} /><span>{t.imageLimit}</span></div>
              <div><FileText size={15} /><span>{t.pdfLimit}</span></div>
            </div>
          </aside>
        </section>

        <section id="how-it-works" className="how-section">
          <div className="section-eyebrow">{language === 'nl' ? 'ZO WERKT HET' : 'HOW IT WORKS'}</div>
          <h2>{t.howTitle}</h2>
          <div className="steps">
            <Step number="01" icon={Upload} label={t.howOne} />
            <span className="step-dash" />
            <Step number="02" icon={ArrowLeftRight} label={t.howTwo} />
            <span className="step-dash" />
            <Step number="03" icon={ArrowDownToLine} label={t.howThree} />
          </div>
          <p className="how-privacy"><LockKeyhole size={14} />{t.footerPrivacy}</p>
        </section>
      </main>

      <footer className="footer">
        <a className="brand footer-brand" href="#converter">
          <span className="brand-mark"><ArrowLeftRight size={17} strokeWidth={2.6} /></span>
          <span className="brand-word">TFWB<span> Converter</span></span>
        </a>
        <span>{t.footerMade}</span>
        <a
          className="footer-admin"
          href="https://github.com/tureluur-ux/tfwb-desk/edit/main/src/ads.json"
          target="_blank"
          rel="noopener noreferrer"
        >
          <LockKeyhole size={13} />{t.manageAds}
        </a>
        <span className="footer-free"><Check size={13} />{t.free}</span>
      </footer>
    </div>
  )
}

function AdLabel({ text }: { text: string }) {
  return <span className="ad-label"><span />{text}</span>
}

function AdCard({ ad, t, language }: { ad: typeof houseAds[number]; t: Messages; language: Language }) {
  return (
    <a className="ad-card" href={ad.href} target="_blank" rel="noopener noreferrer">
      <div className="ad-card-top"><AdLabel text={`${t.adBadge} · ${ad.label[language]}`} /><span className="ad-sparkle"><Sparkles size={15} /></span></div>
      <h3>{ad.title[language] || t.smallAdTitle}</h3>
      <p>{ad.description[language] || t.smallAdBody}</p>
      <span className="ad-card-action">{ad.action[language] || t.adConfigure}<ArrowRight size={14} /></span>
    </a>
  )
}

function Step({ number, icon: Icon, label }: { number: string; icon: LucideIcon; label: string }) {
  return (
    <div className="step">
      <span className="step-number">{number}</span>
      <span className="step-icon"><Icon size={18} /></span>
      <span className="step-label">{label}</span>
    </div>
  )
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let value = bytes / 1024
  let unitIndex = 0
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024
    unitIndex += 1
  }
  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[unitIndex]}`
}

function safeBase(name: string): string {
  return name.replace(/\.pdf$/i, '').replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_') || 'document'
}

function messageOf(reason: unknown): string {
  return reason instanceof Error ? reason.message : 'Something unexpected went wrong.'
}

function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.style.display = 'none'
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
