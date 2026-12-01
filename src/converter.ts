import type { PDFDocument } from 'pdf-lib'

export type ImageFormat = 'image/jpeg' | 'image/png' | 'image/webp'

export interface ConverterProgress {
  completed: number
  total: number
  name: string
}

export interface ConvertedFile {
  name: string
  blob: Blob
  originalSize: number
}

export const MAX_FILES = 50
export const MAX_IMAGE_BYTES = 50 * 1024 * 1024
export const MAX_IMAGE_TOTAL_BYTES = 200 * 1024 * 1024
export const MAX_PDF_BYTES = 100 * 1024 * 1024
export const MAX_PDF_PAGES = 500
export const MAX_MERGED_PAGES = 1500
export const supportedImageFormats: ImageFormat[] = ['image/jpeg', 'image/png', 'image/webp']

export function validateFileCount(files: readonly File[]): void {
  if (files.length === 0) throw new Error('Select at least one file.')
  if (files.length > MAX_FILES) {
    throw new Error(`You can convert up to ${MAX_FILES} files at a time.`)
  }
}

export function validateImageFiles(files: readonly File[]): void {
  validateFileCount(files)
  let totalSize = 0
  for (const file of files) {
    if (file.size > MAX_IMAGE_BYTES) {
      throw new Error(`${file.name} is larger than the 50 MB per-image limit.`)
    }
    totalSize += file.size
    if (!isSupportedImage(file)) {
      throw new Error(`${file.name} is not a supported JPG, PNG or WebP image.`)
    }
  }
  if (totalSize > MAX_IMAGE_TOTAL_BYTES) {
    throw new Error('Image input must be smaller than 200 MB total.')
  }
}

export function validatePdfFiles(files: readonly File[]): void {
  validateFileCount(files)
  let totalSize = 0
  for (const file of files) {
    if (!/\.pdf$/i.test(file.name) || file.type && file.type !== 'application/pdf') {
      throw new Error(`${file.name} is not a PDF file.`)
    }
    totalSize += file.size
  }
  if (totalSize > MAX_PDF_BYTES) {
    throw new Error('PDF input must be smaller than 100 MB total.')
  }
}

export async function convertImage(
  file: File,
  format: ImageFormat,
  quality: number,
  maxDimension: number,
): Promise<ConvertedFile> {
  validateImageFiles([file])
  if (!supportedImageFormats.includes(format)) throw new Error('Choose JPG, PNG or WebP as the output format.')
  if (!Number.isFinite(quality) || quality < 0.1 || quality > 1) {
    throw new Error('Image quality must be between 10% and 100%.')
  }
  if (!Number.isInteger(maxDimension) || maxDimension < 128 || maxDimension > 8192) {
    throw new Error('Maximum image dimension must be between 128 and 8192 pixels.')
  }
  if (typeof createImageBitmap !== 'function') {
    throw new Error('This browser does not support local image conversion.')
  }

  const image = await createImageBitmap(file)
  try {
    const scale = Math.min(1, maxDimension / Math.max(image.width, image.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Could not prepare an image in this browser.')
    if (format === 'image/jpeg') {
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
    }
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const blob = await canvasToBlob(canvas, format, format === 'image/png' ? undefined : quality)
    const extension = extensionForImageFormat(format)
    return {
      name: `${baseName(file.name)}.${extension}`,
      blob,
      originalSize: file.size,
    }
  } finally {
    image.close()
  }
}

export async function convertImages(
  files: readonly File[],
  format: ImageFormat,
  quality: number,
  maxDimension: number,
  onProgress?: (progress: ConverterProgress) => void,
): Promise<ConvertedFile[]> {
  validateImageFiles(files)
  const results: ConvertedFile[] = []
  for (const [index, file] of files.entries()) {
    results.push(await convertImage(file, format, quality, maxDimension))
    onProgress?.({ completed: index + 1, total: files.length, name: file.name })
    await yieldToBrowser()
  }
  return results
}

export async function imagesToPdf(files: readonly File[]): Promise<Blob> {
  const { PDFDocument } = await import('pdf-lib')
  validateImageFiles(files)
  const pdf = await PDFDocument.create()
  for (const file of files) {
    const converted = await convertImage(file, 'image/png', 1, 2400)
    const bytes = new Uint8Array(await converted.blob.arrayBuffer())
    const image = await pdf.embedPng(bytes)
    const scale = Math.min(1, 1440 / Math.max(image.width, image.height))
    const page = pdf.addPage([image.width * scale, image.height * scale])
    page.drawImage(image, { x: 0, y: 0, width: image.width * scale, height: image.height * scale })
    await yieldToBrowser()
  }
  return new Blob([toArrayBuffer(await pdf.save())], { type: 'application/pdf' })
}

export async function mergePdfs(files: readonly File[]): Promise<Blob> {
  const { PDFDocument } = await import('pdf-lib')
  validatePdfFiles(files)
  if (files.length < 2) throw new Error('Select at least two PDF files to merge.')
  const merged = await PDFDocument.create()
  let totalPages = 0
  for (const file of files) {
    const source = await loadPdf(file)
    totalPages += source.getPageCount()
    if (totalPages > MAX_MERGED_PAGES) {
      throw new Error(`Merging is limited to ${MAX_MERGED_PAGES} pages in total.`)
    }
    const pages = await merged.copyPages(source, source.getPageIndices())
    for (const page of pages) merged.addPage(page)
    await yieldToBrowser()
  }
  return new Blob([toArrayBuffer(await merged.save())], { type: 'application/pdf' })
}

export async function splitPdf(
  file: File,
  onProgress?: (progress: ConverterProgress) => void,
): Promise<Blob> {
  const [{ PDFDocument }, { default: JSZip }] = await Promise.all([
    import('pdf-lib'),
    import('jszip'),
  ])
  validatePdfFiles([file])
  const source = await loadPdf(file)
  const pageIndices = source.getPageIndices()
  if (pageIndices.length > MAX_PDF_PAGES) {
    throw new Error(`Splitting is limited to ${MAX_PDF_PAGES} pages per PDF.`)
  }

  const zip = new JSZip()
  const stem = baseName(file.name)
  for (const [index, pageIndex] of pageIndices.entries()) {
    const pagePdf = await PDFDocument.create()
    const [page] = await pagePdf.copyPages(source, [pageIndex])
    pagePdf.addPage(page)
    const pageName = `${stem}-page-${String(index + 1).padStart(3, '0')}.pdf`
    zip.file(pageName, await pagePdf.save())
    onProgress?.({ completed: index + 1, total: pageIndices.length, name: pageName })
    await yieldToBrowser()
  }

  return zip.generateAsync({ type: 'blob', mimeType: 'application/zip' })
}

export async function downloadFiles(files: readonly ConvertedFile[]): Promise<void> {
  const result = await packageConvertedFiles(files)
  downloadBlob(result.blob, result.name)
}

export async function packageConvertedFiles(
  files: readonly ConvertedFile[],
): Promise<{ blob: Blob; name: string; many: boolean }> {
  if (files.length === 0) throw new Error('There are no converted files to download.')
  if (files.length === 1) return { blob: files[0].blob, name: files[0].name, many: false }
  const { default: JSZip } = await import('jszip')
  const zip = new JSZip()
  const names = new Set<string>()
  for (const file of files) zip.file(uniqueName(file.name, names), file.blob)
  const blob = await zip.generateAsync({ type: 'blob', mimeType: 'application/zip' })
  return { blob, name: 'tfwb-converter-images.zip', many: true }
}

export function downloadBlob(blob: Blob, name: string): void {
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

function isSupportedImage(file: File): boolean {
  const extension = file.name.match(/\.([^.]+)$/)?.[1]?.toLowerCase()
  return (
    supportedImageFormats.includes(file.type as ImageFormat) ||
    (file.type === '' && ['jpg', 'jpeg', 'png', 'webp'].includes(extension ?? ''))
  )
}

function extensionForImageFormat(format: ImageFormat): string {
  return format === 'image/jpeg' ? 'jpg' : format === 'image/png' ? 'png' : 'webp'
}

function baseName(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, '').replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_') || 'converted'
}

function uniqueName(fileName: string, names: Set<string>): string {
  const name = fileName.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_')
  const dot = name.lastIndexOf('.')
  const stem = dot > 0 ? name.slice(0, dot) : name
  const extension = dot > 0 ? name.slice(dot) : ''
  let candidate = name
  let suffix = 2
  while (names.has(candidate.toLowerCase())) {
    candidate = `${stem}-${suffix}${extension}`
    suffix += 1
  }
  names.add(candidate.toLowerCase())
  return candidate
}

async function loadPdf(file: File): Promise<PDFDocument> {
  const { PDFDocument } = await import('pdf-lib')
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (bytes.length < 5 || new TextDecoder().decode(bytes.subarray(0, 5)) !== '%PDF-') {
    throw new Error(`${file.name} does not contain a valid PDF document.`)
  }
  try {
    return await PDFDocument.load(bytes)
  } catch {
    throw new Error(`${file.name} could not be opened. It may be damaged or password-protected.`)
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, type: ImageFormat, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('The image could not be converted. Try another format.'))
          return
        }
        if (blob.type !== type) {
          reject(new Error(`This browser cannot create ${type.replace('image/', '').toUpperCase()} images.`))
          return
        }
        resolve(blob)
      },
      type,
      quality,
    )
  })
}

function yieldToBrowser(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0))
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength)
  new Uint8Array(buffer).set(bytes)
  return buffer
}
