import { createReadStream } from 'node:fs'
import { mkdtemp, open, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { basename, join, relative, sep } from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import { PDFDocument } from 'pdf-lib'
import type { DuplicateGroup, SelectedFile, SelectedFolder } from '../shared/api'

const MAX_PDF_BYTES = 100 * 1024 * 1024
const MAX_SCAN_FILES = 20_000
const MAX_SELECTED_PDFS = 50

export class LocalWorkflows {
  private readonly pdfFiles = new Map<string, string>()
  private readonly folders = new Map<string, string>()

  async rememberPdfs(paths: string[]): Promise<SelectedFile[]> {
    if (paths.length > MAX_SELECTED_PDFS) {
      throw new Error(`Choose no more than ${MAX_SELECTED_PDFS} PDF files at a time.`)
    }
    return Promise.all(
      paths.map(async (filePath) => {
        const info = await stat(filePath)
        if (!info.isFile() || !/\.pdf$/i.test(filePath)) {
          throw new Error('Only regular PDF files can be selected.')
        }
        const file = await open(filePath, 'r')
        try {
          const header = Buffer.alloc(5)
          const { bytesRead } = await file.read(header, 0, header.length, 0)
          if (bytesRead !== header.length || header.toString('ascii') !== '%PDF-') {
            throw new Error(`${basename(filePath)} is not a valid PDF file.`)
          }
        } finally {
          await file.close()
        }
        const id = randomUUID()
        this.pdfFiles.set(id, filePath)
        return { id, name: basename(filePath), size: info.size }
      }),
    )
  }

  rememberFolder(path: string): SelectedFolder {
    const id = randomUUID()
    this.folders.set(id, path)
    return { id, name: basename(path) || path }
  }

  async mergePdfs(fileIds: string[], outputPath: string): Promise<void> {
    if (fileIds.length < 2) throw new Error('Choose at least two PDF files to merge.')
    const paths = fileIds.map((id) => this.getPdfPath(id))
    const sizes = await Promise.all(paths.map(async (path) => (await stat(path)).size))
    if (sizes.some((size) => size > MAX_PDF_BYTES) || sizes.reduce((sum, size) => sum + size, 0) > MAX_PDF_BYTES) {
      throw new Error('The combined PDF input must be smaller than 100 MB.')
    }

    const output = await PDFDocument.create()
    for (const path of paths) {
      const source = await PDFDocument.load(await readFile(path))
      const pages = await output.copyPages(source, source.getPageIndices())
      for (const page of pages) output.addPage(page)
    }
    await writeFile(outputPath, await output.save())
  }

  async splitPdf(
    fileId: string,
    outputDirectory: string,
  ): Promise<{ pageCount: number; outputDirectory: string }> {
    const path = this.getPdfPath(fileId)
    if ((await stat(path)).size > MAX_PDF_BYTES) throw new Error('PDF files must be smaller than 100 MB.')
    const source = await PDFDocument.load(await readFile(path))
    const pages = source.getPageIndices()
    if (pages.length > 500) throw new Error('Splitting is limited to 500 pages per document.')
    const stem = basename(path).replace(/\.pdf$/i, '')
    const destinationDirectory = await mkdtemp(join(outputDirectory, `${stem}-pages-`))
    try {
      for (const pageIndex of pages) {
        const pageDocument = await PDFDocument.create()
        const [page] = await pageDocument.copyPages(source, [pageIndex])
        pageDocument.addPage(page)
        const fileName = `${stem}-page-${String(pageIndex + 1).padStart(3, '0')}.pdf`
        await writeFile(join(destinationDirectory, fileName), await pageDocument.save(), { flag: 'wx' })
      }
    } catch (error) {
      try {
        await rm(destinationDirectory, { recursive: true, force: true })
      } catch (cleanupError) {
        throw new AggregateError([error, cleanupError], 'Could not split the PDF or clean up its partial output.')
      }
      throw error
    }
    return { pageCount: pages.length, outputDirectory: basename(destinationDirectory) }
  }

  async scanDuplicates(folderId: string): Promise<DuplicateGroup[]> {
    const root = this.getFolderPath(folderId)
    const candidates = new Map<number, string[]>()
    let fileCount = 0
    const visit = async (directory: string): Promise<void> => {
      const entries = await readdir(directory, { withFileTypes: true })
      for (const entry of entries) {
        if (entry.isSymbolicLink()) continue
        const fullPath = join(directory, entry.name)
        if (entry.isDirectory()) {
          await visit(fullPath)
        } else if (entry.isFile()) {
          fileCount += 1
          if (fileCount > MAX_SCAN_FILES) {
            throw new Error(`This scan is limited to ${MAX_SCAN_FILES.toLocaleString()} files.`)
          }
          const size = (await stat(fullPath)).size
          const sameSize = candidates.get(size) ?? []
          sameSize.push(fullPath)
          candidates.set(size, sameSize)
        }
      }
    }
    await visit(root)

    const byHash = new Map<string, string[]>()
    for (const [size, paths] of candidates) {
      if (paths.length < 2) continue
      for (const path of paths) {
        const hash = await hashFile(path)
        const key = `${size}:${hash}`
        const matching = byHash.get(key) ?? []
        matching.push(relative(root, path).split(sep).join('/'))
        byHash.set(key, matching)
      }
    }

    return [...byHash.entries()]
      .filter(([, matches]) => matches.length > 1)
      .map(([key, matches]) => ({
        size: Number(key.slice(0, key.indexOf(':'))),
        files: matches.sort((a, b) => a.localeCompare(b)),
      }))
      .sort((a, b) => b.size - a.size)
  }

  private getPdfPath(id: string): string {
    const path = this.pdfFiles.get(id)
    if (!path) throw new Error('That PDF selection has expired. Select the file again.')
    return path
  }

  private getFolderPath(id: string): string {
    const path = this.folders.get(id)
    if (!path) throw new Error('That folder selection has expired. Select the folder again.')
    return path
  }
}

function hashFile(path: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha256')
    const stream = createReadStream(path)
    stream.on('data', (chunk: string | Buffer) => hash.update(chunk))
    stream.once('error', reject)
    stream.once('end', () => resolve(hash.digest('hex')))
  })
}
