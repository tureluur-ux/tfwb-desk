import JSZip from 'jszip'
import { PDFDocument } from 'pdf-lib'
import { describe, expect, it } from 'vitest'
import {
  MAX_FILES,
  MAX_IMAGE_BYTES,
  MAX_IMAGE_TOTAL_BYTES,
  MAX_PDF_BYTES,
  mergePdfs,
  packageConvertedFiles,
  splitPdf,
  validateFileCount,
  validateImageFiles,
  validatePdfFiles,
} from '../src/converter'

async function createPdf(name: string, pageCount: number): Promise<File> {
  const pdf = await PDFDocument.create()
  for (let page = 0; page < pageCount; page += 1) pdf.addPage()
  const bytes = await pdf.save()
  const buffer = new ArrayBuffer(bytes.byteLength)
  new Uint8Array(buffer).set(bytes)
  return new File([buffer], name, { type: 'application/pdf' })
}

describe('converter workflows', () => {
  it('merges local PDF files into one document', async () => {
    const result = await mergePdfs([await createPdf('first.pdf', 1), await createPdf('second.pdf', 2)])
    const pdf = await PDFDocument.load(await result.arrayBuffer())
    expect(result.type).toBe('application/pdf')
    expect(pdf.getPageCount()).toBe(3)
  })

  it('splits a PDF into a downloadable ZIP of individual pages', async () => {
    const archive = await splitPdf(await createPdf('report.pdf', 3))
    const zip = await JSZip.loadAsync(archive)
    expect(Object.keys(zip.files).sort()).toEqual([
      'report-page-001.pdf',
      'report-page-002.pdf',
      'report-page-003.pdf',
    ])
    const page = await PDFDocument.load(await zip.file('report-page-001.pdf')!.async('uint8array'))
    expect(page.getPageCount()).toBe(1)
  })

  it('rejects invalid PDFs, unsupported images and oversized batches', async () => {
    const badPdf = new File(['not a PDF'], 'bad.pdf', { type: 'application/pdf' })
    await expect(mergePdfs([badPdf, await createPdf('good.pdf', 1)])).rejects.toThrow(
      'bad.pdf does not contain a valid PDF document.',
    )
    expect(() => validatePdfFiles([new File(['x'], 'image.png', { type: 'image/png' })])).toThrow(
      'image.png is not a PDF file.',
    )
    expect(() => validateImageFiles([new File(['x'], 'document.pdf', { type: 'application/pdf' })])).toThrow(
      'document.pdf is not a supported JPG, PNG or WebP image.',
    )
    expect(() => validateFileCount(Array.from({ length: MAX_FILES + 1 }, () => new File([''], 'x.png')))).toThrow(
      `You can convert up to ${MAX_FILES} files at a time.`,
    )
  })

  it('rejects PDF and image inputs over the stated size limits', async () => {
    const oversizedPdf = new File(['x'], 'big.pdf', { type: 'application/pdf' })
    Object.defineProperty(oversizedPdf, 'size', { value: MAX_PDF_BYTES + 1 })
    expect(() => validatePdfFiles([oversizedPdf])).toThrow('PDF input must be smaller than 100 MB total.')

    const oversizedImage = new File(['x'], 'big.png', { type: 'image/png' })
    Object.defineProperty(oversizedImage, 'size', { value: MAX_IMAGE_BYTES + 1 })
    expect(() => validateImageFiles([oversizedImage])).toThrow(
      'big.png is larger than the 50 MB per-image limit.',
    )

    const images = Array.from({ length: 5 }, (_, index) => {
      const file = new File(['x'], `image-${index}.png`, { type: 'image/png' })
      Object.defineProperty(file, 'size', { value: MAX_IMAGE_TOTAL_BYTES / 5 + 1 })
      return file
    })
    expect(() => validateImageFiles(images)).toThrow('Image input must be smaller than 200 MB total.')
  })

  it('packages same-named image results in a ZIP without overwriting either file', async () => {
    const archive = await packageConvertedFiles([
      { name: 'photo.jpg', blob: new Blob(['first']), originalSize: 5 },
      { name: 'photo.jpg', blob: new Blob(['second']), originalSize: 6 },
    ])
    const zip = await JSZip.loadAsync(archive.blob)
    expect(archive.name).toBe('tfwb-converter-images.zip')
    expect(Object.keys(zip.files).sort()).toEqual(['photo-2.jpg', 'photo.jpg'])
    expect(await zip.file('photo.jpg')!.async('string')).toBe('first')
    expect(await zip.file('photo-2.jpg')!.async('string')).toBe('second')
  })
})
