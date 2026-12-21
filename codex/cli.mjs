import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { homedir } from 'node:os'
import { isAbsolute, join } from 'node:path'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { animationOf, FRAME_MS, lane, pick } from '../hooks/animation.ts'
import { backend, classify, models, modes, route, runDecide } from './router.mjs'

const home = process.env.CODEX_HOME || join(homedir(), '.codex')
const file = join(home, 'shiotomo-mode')
let mode = 'auto'
try {
  const saved = readFileSync(file, 'utf8').trim()
  if (modes.includes(saved)) mode = saved
} catch (error) {
  if (error.code !== 'ENOENT') throw error
}

function launch(args) {
  let bin = process.env.SHIOTOMO_BIN || 'codex'
  if (process.platform === 'win32' && !process.env.SHIOTOMO_BIN) {
    for (const dir of process.env.PATH.split(';').filter(isAbsolute)) {
      const entry = join(dir, 'node_modules/@openai/codex/bin/codex.js')
      if (existsSync(join(dir, 'codex.cmd')) && existsSync(entry)) {
        bin = process.execPath
        args.unshift(entry)
        break
      }
    }
  }
  return spawn(bin, args, { stdio: ['pipe', 'pipe', 'inherit'] })
}

async function execute(prompt, selection, thread, classifier = false) {
  const args = ['exec']
  if (thread) args.push('resume')
  args.push('--json')
  if (classifier) args.push('--ephemeral', '--sandbox', 'read-only', '--ignore-user-config', '--skip-git-repo-check')
  if (selection.model) args.push('--model', selection.model)
  if (selection.effort) args.push('-c', 'model_reasoning_effort="' + selection.effort + '"')
  if (thread) args.push(thread)
  args.push('-')
  const child = launch(args)
  let answer = '', failure
  const done = new Promise(resolve => {
    child.on('error', error => { failure = error.message; resolve(-1) })
    child.on('close', resolve)
  })
  child.stdin.on('error', error => { failure = error.message })
  child.stdin.end(prompt)
  for await (const line of createInterface({ input: child.stdout })) {
    let event
    try { event = JSON.parse(line) } catch { continue }
    if (event.type === 'thread.started') thread = event.thread_id
    if (event.type === 'turn.failed') failure = event.error?.message || 'Turn failed'
    if (event.type === 'item.completed' && event.item.type === 'agent_message') answer = event.item.text
  }
  const code = await done
  if (code || failure || (!classifier && !thread)) throw Error(failure || 'codex exec failed (' + code + ')')
  return { thread, answer }
}

let previous, thread, turns = 0
async function handle(text) {
  if (/^\/router(?:\s|$)/.test(text)) {
    const next = text.slice(7).trim()
    if (next) {
      if (!modes.includes(next)) throw Error(modes.join(' | '))
      mkdirSync(home, { recursive: true })
      writeFileSync(file, next)
      mode = next
    }
    console.log(JSON.stringify({ mode, models, backend, previous }, null, 2))
    return
  }
  if (/^\/decide(?:\s|$)/.test(text)) {
    console.log(JSON.stringify(await runDecide(text.slice(7)), null, 2))
    return
  }
  const selection = await route(mode, text, previous, turns, task => classify(task, execute))
  const status = ['router:', selection.model || 'Codex default', selection.tier, mode, selection.effort].filter(Boolean).join(' ')
  console.error(status)
  const animation = animationOf(process.env.SHIOTOMO_ANIMATION)
  const playing = animation === 'random' ? pick(Math.random) : animation
  const timer = playing !== 'off' && process.stderr.isTTY
    ? setInterval(() => process.stderr.write('\r' + lane(playing, Date.now())), FRAME_MS) : null
  try {
    const result = await execute(text, selection, thread)
    thread = result.thread
    previous = selection
    turns++
    console.log(result.answer)
  } finally {
    if (timer) { clearInterval(timer); process.stderr.write('\r\x1b[K') }
  }
}

if (process.argv.length > 2) {
  try { await handle(process.argv.slice(2).join(' ')) }
  catch (error) { console.error(error.message); process.exitCode = 1 }
} else {
  const input = createInterface({ input: process.stdin, prompt: 'shiotomo> ' })
  if (process.stdin.isTTY) input.prompt()
  for await (const line of input) {
    if (line.trim() === '/exit') break
    try { if (line.trim()) await handle(line.trim()) }
    catch (error) { console.error(error.message); if (!process.stdin.isTTY) process.exitCode = 1 }
    if (process.stdin.isTTY) input.prompt()
  }
}
