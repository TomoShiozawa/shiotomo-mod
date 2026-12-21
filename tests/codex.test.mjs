import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { route, models } from '../codex/router.mjs'

test('fixed modes, short follow-ups and long conversation downshifts', async () => {
  const heavy = await route('complex')
  assert.deepEqual(await route('off'), {})
  assert.equal(await route('auto', '続けて', heavy, 1), heavy)
  const next = tier => route('auto', 'another task', heavy, 5, () => ({ tier }))
  assert.equal((await next('standard')).model, models.complex)
  assert.equal((await next('simple')).model, models.simple)
})

test('CLI classifies separately, resumes by ID and persists mode', () => {
  const home = mkdtempSync(join(tmpdir(), 'shiotomo-test-'))
  const mock = join(home, 'mock.mjs')
  // The child runs Node in place of Codex. Intercept before Node loads "exec".
  writeFileSync(mock, `
    if (process.argv[1]?.endsWith('exec')) {
      let prompt = ''
      for await (const chunk of process.stdin) prompt += chunk
      const text = process.argv.includes('--ephemeral')
        ? (prompt.includes('architecture design') ? 'complex higher' : 'simple default')
        : process.argv.slice(2).join(' ') + '|' + prompt
      console.log(JSON.stringify({type:'thread.started',thread_id:'id-123'}))
      console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text}}))
      process.exit(0)
    }
  `)
  const run = input => {
    const result = spawnSync(process.execPath, ['codex/cli.mjs'], {
      input, encoding: 'utf8', env: { ...process.env, CODEX_HOME: home, SHIOTOMO_BIN: process.execPath,
        SHIOTOMO_BACKEND: 'off', NODE_OPTIONS: '--import=' + pathToFileURL(mock) },
    })
    assert.equal(result.status, 0, result.stderr)
    return result.stdout
  }
  const output = run('fix typo\narchitecture design\n続けて\n/router off\n')
  assert.ok(output.includes('--model ' + models.simple + ' -|fix typo'))
  assert.ok(output.includes('resume --json --model ' + models.complex + ' -c model_reasoning_effort="medium" id-123 -|architecture design'))
  assert.ok(output.includes('id-123 -|続けて'))
  assert.equal(run('new task\n').trim(), '--json -|new task')
})
