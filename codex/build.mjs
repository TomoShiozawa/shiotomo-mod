import { cpSync, mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const output = join(root, 'dist/shiotomo')
const marketplace = join(output, '.agents/plugins')
mkdirSync(marketplace, { recursive: true })
for (const file of ['codex/.codex-plugin', 'codex/skills', 'codex/cli.mjs', 'codex/router.mjs',
  'hooks/animation.ts', 'hooks/systemone.ts', 'hooks/questions.ts']) {
  const dest = 'plugin/' + file.replace('codex/.codex-plugin', '.codex-plugin')
  cpSync(join(root, file), join(output, dest), { recursive: true })
}
writeFileSync(join(marketplace, 'marketplace.json'), JSON.stringify({
  name: 'shiotomo',
  plugins: [{
    name: 'shiotomo-mod', source: { source: 'local', path: './plugin' },
    policy: { installation: 'AVAILABLE', authentication: 'ON_INSTALL' },
    category: 'Developer Tools',
  }],
}, null, 2))
console.log(output)

