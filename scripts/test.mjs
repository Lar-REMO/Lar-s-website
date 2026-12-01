import { readdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const root = fileURLToPath(new URL('../', import.meta.url))
async function findTests(directory) {
  const entries = await readdir(new URL(directory, new URL('../', import.meta.url)), { withFileTypes: true })
  const files = await Promise.all(entries.filter(entry => !['vendor','node_modules'].includes(entry.name)).map(entry => {
    const path = `${directory}/${entry.name}`
    return entry.isDirectory() ? findTests(path) : /\.test\.(?:mjs|js)$/.test(entry.name) ? [path] : []
  }))
  return files.flat()
}
const tests = (await Promise.all(['src','scripts'].map(findTests))).flat().sort()
const cache = await mkdtemp(join(tmpdir(),'genesis-test-cache-'))
const result = spawnSync(process.execPath, ['--experimental-vm-modules', '--test', ...process.argv.slice(2), ...tests], {
  cwd: root, stdio: 'inherit', env: { ...process.env, GENESIS_TEST_CACHE_DIR: cache },
})
await rm(cache,{recursive:true,force:true})
if (result.error) throw result.error
process.exitCode = result.status ?? 1
