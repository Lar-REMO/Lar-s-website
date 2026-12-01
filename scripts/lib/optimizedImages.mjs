import { readFileSync, existsSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import path from 'node:path'

const virtualId = 'virtual:genesis-optimized-public-images'
const resolvedVirtualId = '\0' + virtualId

/** Redirect only verified same-resolution images. Originals remain in the repo;
 * Vite emits the derivative on demand, rather than importing a second art pool. */
export default function optimizedImages() {
  let root, outDir, manifest, replacements, publicEntries
  const verified = new Set()
  function verify(row) {
    if (verified.has(row.output)) return
    for (const [file, expected] of [[row.source, row.sourceSha256], [row.output, row.outputSha256]]) {
      const full = path.join(root, file)
      if (!existsSync(full) || createHash('sha256').update(readFileSync(full)).digest('hex') !== expected)
        throw new Error(`Stale optimized image: ${file}. Run npm run images:optimize with Pillow installed.`)
    }
    if (row.bytes >= row.originalBytes || !(row.kind === 'avatar' ? row.verification.alphaExact && row.verification.aspectRatioExact : row.verification.visiblePixelsExact))
      throw new Error(`Unverified image derivative: ${row.source}`)
    verified.add(row.output)
  }
  return {
    name: 'genesis-verified-images', enforce: 'pre',
    configResolved(config) {
      root = config.root; outDir = path.resolve(root, config.build.outDir)
      manifest = JSON.parse(readFileSync(path.join(root, 'generated/images/manifest.json'), 'utf8'))
      replacements = new Map(manifest.entries.filter(x => x.kind !== 'avatar' && x.adopt !== false).map(x => [path.join(root, x.source), x]))
      publicEntries = manifest.entries.filter(x => x.source.startsWith('public/') && x.kind === 'static')
    },
    buildStart() {
      verified.clear()
      manifest.entries.filter(x => x.kind === 'avatar').forEach(verify)
    },
    async resolveId(source, importer) {
      if (source === virtualId) return resolvedVirtualId
      if (!/\.png(?:\?|$)/i.test(source)) return null
      const resolved = await this.resolve(source, importer, { skipSelf: true })
      if (!resolved) return null
      const [file, query] = resolved.id.split('?')
      const row = replacements.get(file)
      if (!row) return null
      verify(row)
      return path.join(root, row.output) + (query ? '?' + query : '')
    },
    transform(code, id) {
      if (!/\.[cm]?[jt]sx?$/.test(id.split('?')[0]) || !code.includes('new URL')) return null
      // Literal new URL references bypass Vite's normal import resolver.
      return code.replace(/new URL\(\s*(['"])([^'"\n]+\.png)\1\s*,\s*import\.meta\.url\s*\)/gi, (expression, quote, source) => {
        const row = replacements.get(path.resolve(path.dirname(id), source))
        if (!row) return expression
        verify(row)
        let relative = path.relative(path.dirname(id), path.join(root, row.output)).split(path.sep).join('/')
        if (!relative.startsWith('.')) relative = './' + relative
        return `new URL(${JSON.stringify(relative)}, import.meta.url)`
      })
    },
    load(id) {
      if (id !== resolvedVirtualId) return null
      publicEntries.forEach(verify)
      return publicEntries.map((row, i) => `import image${i} from ${JSON.stringify('/' + row.output + '?url')};`).join('\n') +
        '\nexport default {' + publicEntries.map((row, i) => `${JSON.stringify('/' + row.source.slice(7))}:image${i}`).join(',') + '};'
    },
    async writeBundle() {
      // Vite copies public before writing assets. Only originals replaced by the
      // public URL adapter are omitted from deployment; source files stay intact.
      for (const row of publicEntries) {
        if (verified.has(row.output)) await rm(path.join(outDir, row.source.slice(7)), { force: true })
      }
    },
  }
}
