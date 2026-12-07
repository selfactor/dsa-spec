import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import opentype from 'opentype.js'
import satori from 'satori'
import sharp from 'sharp'
import { suiteAsset } from './suite-assets.mjs'
import type { ShareImage, TitleRun } from './share-images'

// Renders a page's share image at build time. Satori lays out the image and
// draws its text as outlines, and sharp rasterizes the result to PNG. The fonts
// come from the @fontsource packages, so the result does not depend on the
// fonts of the build machine.

export const WIDTH = 1200
export const HEIGHT = 630

const PADDING = 80
const TITLE_WIDTH = WIDTH - PADDING * 2
const TITLE_LINE_HEIGHT = 1.12
const TITLE_MAX_SIZE = 92
const TITLE_MIN_SIZE = 32
const TITLE_MAX_LINES = 3
// The space that the brand row, the gap under it, and the section label take.
const TITLE_MAX_HEIGHT = HEIGHT - PADDING * 2 - 56 - 48 - 60

// The canonical suite's dark tokens for the fixed image canvas.
const BACKGROUND = '#0c1117'
const TITLE = '#e5edf3'
const ACCENT = '#5bd5e6'
const BRAND = '#c2ccd6'
const QUIET = '#99aaba'
const WATERMARK_SIZE = HEIGHT - PADDING * 2

function fontFile(pkg: string, file: string): Buffer {
  return readFileSync(join(process.cwd(), 'node_modules', '@fontsource', pkg, 'files', file))
}

let fonts: { satori: Parameters<typeof satori>[1]['fonts']; title: opentype.Font } | undefined

function loadFonts() {
  if (fonts) return fonts
  const inter = fontFile('inter', 'inter-latin-400-normal.woff')
  fonts = {
    satori: [
      { name: 'Inter', data: inter, weight: 400, style: 'normal' },
      { name: 'Inter', data: fontFile('inter', 'inter-latin-500-normal.woff'), weight: 500, style: 'normal' },
      { name: 'JetBrains Mono', data: fontFile('jetbrains-mono', 'jetbrains-mono-latin-400-normal.woff'), weight: 400, style: 'normal' },
    ],
    title: opentype.parse(new Uint8Array(inter).buffer),
  }
  return fonts
}

interface Word {
  text: string
  accent: boolean
}

type Line = Word[]

function words(runs: TitleRun[]): Word[] {
  const result: Word[] = []
  for (const run of runs) {
    for (const text of run.text.split(/\s+/)) {
      if (text) result.push({ text, accent: Boolean(run.accent) })
    }
  }
  return result
}

function lineText(line: Line): string {
  return line.map((word) => word.text).join(' ')
}

// Greedy word wrap. A word wider than the line stays on a line of its own, and
// the caller rejects that size.
function wrap(list: Word[], measure: (text: string) => number, width: number): Line[] {
  const lines: Line[] = []
  let line: Line = []
  for (const word of list) {
    const next = [...line, word]
    if (line.length && measure(lineText(next)) > width) {
      lines.push(line)
      line = [word]
    } else {
      line = next
    }
  }
  if (line.length) lines.push(line)
  return lines
}

export interface TitleLayout {
  size: number
  lines: Line[]
}

// Picks the largest size at which the title fits in at most three lines, then
// balances the lines as the site's headings do (text-wrap: balance).
export function layoutTitle(runs: TitleRun[]): TitleLayout {
  const font = loadFonts().title
  const list = words(runs)
  // A small margin covers differences between this measure and Satori's.
  const limit = TITLE_WIDTH - 8
  for (let size = TITLE_MAX_SIZE; size >= TITLE_MIN_SIZE; size -= 2) {
    const measure = (text: string) => [...text].reduce(
      (width, char) => width + (font.charToGlyph(char).advanceWidth ?? 0), 0,
    ) * size / font.unitsPerEm
    const lines = wrap(list, measure, limit)
    const fits =
      lines.length <= TITLE_MAX_LINES &&
      lines.length * size * TITLE_LINE_HEIGHT <= TITLE_MAX_HEIGHT &&
      lines.every((line) => measure(lineText(line)) <= limit)
    if (!fits) continue
    let low = 0
    let high = limit
    while (high - low > 4) {
      const mid = (low + high) / 2
      const trial = wrap(list, measure, mid)
      if (trial.length <= lines.length && trial.every((line) => measure(lineText(line)) <= mid)) high = mid
      else low = mid
    }
    return { size, lines: wrap(list, measure, high) }
  }
  throw new Error(`The share image title does not fit: ${runs.map((run) => run.text).join('')}`)
}

type Node = { type: string; props: Record<string, unknown> }

function el(type: string, style: Record<string, unknown>, children?: unknown, extra: Record<string, unknown> = {}): Node {
  return { type, props: { style, children, ...extra } }
}

function titleLine(line: Line, size: number): Node {
  const children: Node[] = []
  line.forEach((word, index) => {
    const text = index < line.length - 1 ? `${word.text} ` : word.text
    children.push(el('span', { color: word.accent ? ACCENT : TITLE }, text))
  })
  return el('div', { display: 'flex', whiteSpace: 'nowrap', fontSize: size, lineHeight: TITLE_LINE_HEIGHT }, children)
}

export async function renderShareImage(image: ShareImage): Promise<Buffer> {
  const mark = 'data:image/svg+xml;base64,' + Buffer.from(await suiteAsset('mark.svg')).toString('base64')
  const { satori: satoriFonts } = loadFonts()
  const { size, lines } = layoutTitle(image.title)

  const brand = el('div', { display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 56 }, [
    el('div', { display: 'flex', alignItems: 'center' }, [
      el('img', { width: 56, height: 56 }, undefined, { src: mark, width: 56, height: 56 }),
      el('div', { marginLeft: 22, fontFamily: 'Inter', fontWeight: 500, fontSize: 28, color: BRAND }, 'Selfactor Specifications'),
    ]),
    image.version
      ? el('div', { fontFamily: 'JetBrains Mono', fontSize: 24, color: QUIET }, `Version ${image.version}`)
      : el('div', {}, ''),
  ])

  const section = el(
    'div',
    { display: 'flex', fontFamily: 'JetBrains Mono', fontSize: 30, color: ACCENT, height: 60, alignItems: 'flex-start' },
    image.section.join('  /  '),
  )

  const title = el(
    'div',
    { display: 'flex', flexDirection: 'column', fontFamily: 'Inter', fontWeight: 400, letterSpacing: '0.005em', color: TITLE },
    lines.map((line) => titleLine(line, size)),
  )

  const root = el(
    'div',
    {
      position: 'relative',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      overflow: 'hidden',
      boxSizing: 'border-box',
      width: WIDTH,
      height: HEIGHT,
      padding: PADDING,
      backgroundColor: BACKGROUND,
    },
    [
      el(
        'img',
        { position: 'absolute', top: PADDING, right: PADDING, opacity: 0.05, width: WATERMARK_SIZE, height: WATERMARK_SIZE },
        undefined,
        { src: mark, width: WATERMARK_SIZE, height: WATERMARK_SIZE },
      ),
      brand,
      el('div', { display: 'flex', flexDirection: 'column' }, [section, title]),
    ],
  )

  const svg = await satori(root as Parameters<typeof satori>[0], { width: WIDTH, height: HEIGHT, fonts: satoriFonts })
  return sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer()
}
