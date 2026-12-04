import { exec } from 'node:child_process'
import path from 'node:path'
import { promisify } from 'node:util'

const execAsync = promisify(exec)
const SAVE_TOOLS = new Set(['write', 'edit', 'patch'])
const HOOK_NAME = 'haunted-harvest-save-hook'

function toPosix(value) {
  return value.replace(/\\/g, '/')
}

function sourceFiles(root, input) {
  if (!input || typeof input !== 'object') return []

  const candidates = []
  for (const key of ['path', 'filePath', 'filename']) {
    const value = input[key]
    if (typeof value === 'string') candidates.push(value)
  }

  if (typeof input.patchText === 'string') {
    for (const line of input.patchText.split(/\r?\n/)) {
      const match = line.match(/^\*\*\* (?:Update|Add|Delete) File:\s*(.+)$/)
      if (match) candidates.push(match[1].trim())
      const moved = line.match(/^\*\*\* Move to:\s*(.+)$/)
      if (moved) candidates.push(moved[1].trim())
    }
  }

  const selected = new Set()
  for (const candidate of candidates) {
    const absolute = path.resolve(root, candidate)
    const relative = toPosix(path.relative(root, absolute))
    if (/^src\/.*\.tsx?$/.test(relative)) selected.add(relative)
  }
  return [...selected]
}

async function runScript(root, script) {
  try {
    const { stdout, stderr } = await execAsync(`npm run ${script}`, {
      cwd: root,
      timeout: 180_000,
      maxBuffer: 4 * 1024 * 1024,
      windowsHide: true,
      env: { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1' },
    })
    return { name: script, ok: true, output: [stdout, stderr].filter(Boolean).join('\n').trim() }
  } catch (error) {
    const output = [error.stdout, error.stderr, error.message].filter(Boolean).join('\n').trim()
    return { name: script, ok: false, output }
  }
}

function excerpt(output, limit = 5000) {
  const text = output.trim()
  return text.length > limit ? `…${text.slice(-limit)}` : text
}

function serialize(task) {
  const next = queue.then(task, task)
  queue = next.catch(() => {})
  return next
}

let queue = Promise.resolve()

export default {
  id: HOOK_NAME,
  async setup(ctx) {
    const root = ctx.location.directory

    const registration = await ctx.tool.hook('execute.after', async (event) => {
      if (event.status !== 'completed' || !SAVE_TOOLS.has(event.tool)) return

      const files = sourceFiles(root, event.input)
      if (!files.length) return

      await serialize(async () => {
        const results = await Promise.all([
          runScript(root, 'check:i18n'),
          runScript(root, 'test'),
        ])
        const failed = results.filter((result) => !result.ok)

        if (!failed.length) {
          console.log(`[${HOOK_NAME}] i18n + tests passed after saving ${files.join(', ')}`)
          return
        }

        const report = [
          `Save hook failed after editing ${files.join(', ')}:`,
          '',
          ...failed.flatMap((result) => [
            `FAIL: npm run ${result.name}`,
            excerpt(result.output),
            '',
          ]),
        ].join('\n')

        console.error(`[${HOOK_NAME}] ${report}`)
        try {
          await ctx.session.synthetic({ sessionID: event.sessionID, text: report })
        } catch (error) {
          console.error(`[${HOOK_NAME}] could not report to the session:`, error)
        }
      })
    })

    return async () => {
      await registration.dispose()
    }
  },
}
