/** Host-side launcher and completion bridge for the detached local service. */
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

export const LOCAL_SERVICE_PORT = 17645
export const LOCAL_SERVICE_URL = `http://127.0.0.1:${LOCAL_SERVICE_PORT}`
const SERVICE_HEADER = 'x-dsh-better-task'
const SOURCE_KIND = 'better-task-long-result'

function resolveCliBin() {
  const candidates = []
  if (process.env.DSH_INSTALL_DIR) candidates.push(path.join(process.env.DSH_INSTALL_DIR, 'lib', 'bin.js'))
  if (process.resourcesPath) {
    candidates.push(path.join(process.resourcesPath, 'app.asar', 'dsh', 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js'))
  }
  const exeDir = path.dirname(process.env.DSH_NODE_EXECUTABLE || process.execPath)
  candidates.push(path.join(exeDir, 'resources', 'app.asar', 'dsh', 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js'))
  return candidates.find(candidate => existsSync(candidate)) || candidates[0] || ''
}

/** Call one loopback RPC with the service's required custom header. */
export async function localRpc(action, payload = {}, timeoutMs = 5000) {
  const response = await fetch(`${LOCAL_SERVICE_URL}/rpc`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', [SERVICE_HEADER]: '1' },
    body: JSON.stringify({ action, payload }),
    signal: AbortSignal.timeout(timeoutMs),
  })
  const value = await response.json()
  if (!value.ok) throw new Error(value.error || 'The local task service rejected the request.')
  return value.result
}

async function health() {
  try {
    const response = await fetch(`${LOCAL_SERVICE_URL}/health`, {
      headers: { [SERVICE_HEADER]: '1' }, signal: AbortSignal.timeout(900),
    })
    const value = await response.json()
    return value?.ok === true && value.service === 'dsh-better-task'
  } catch {
    return false
  }
}

async function credentialFor(ctx) {
  try {
    const resolved = await ctx.get('credentials')?.resolve('DEEPSEEK_API_KEY')
    if (typeof resolved?.value === 'string' && resolved.value !== '') return resolved.value
  } catch {
    // Missing credentials are reported by job submission, never printed.
  }
  return process.env.DEEPSEEK_API_KEY || ''
}

/**
 * Start the detached daemon if it is not already answering, then hand it the
 * current runtime paths and an in-memory model credential.
 */
export async function ensureLocalService(ctx) {
  const nodeExe = process.env.DSH_NODE_EXECUTABLE || process.execPath
  const cliBin = resolveCliBin()
  if (!(await health())) {
    const script = fileURLToPath(new URL('./local-service.js', import.meta.url))
    const child = spawn(nodeExe, [script], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
      env: {
        ...process.env,
        ELECTRON_RUN_AS_NODE: '1',
        DSH_BETTER_TASK_RUNTIME_EXE: nodeExe,
        DSH_BETTER_TASK_CLI_BIN: cliBin,
        DSH_BETTER_TASK_HEADLESS_PROFILE: 'headless',
      },
    })
    child.on('error', () => {})
    child.unref()
    for (let attempt = 0; attempt < 25; attempt += 1) {
      await new Promise(resolve => setTimeout(resolve, 120))
      if (await health()) break
    }
  }
  if (!(await health())) throw new Error('The local task service did not start.')
  const apiKey = await credentialFor(ctx)
  return localRpc('runtime.configure', {
    runtimeExe: nodeExe, cliBin, ...(apiKey ? { apiKey } : {}),
  })
}

function deliveryText(job) {
  const status = job.status === 'completed' ? '已完成' : '失败'
  let result = String(job.finalText ?? job.error ?? '').trim()
  if (result.length > 12_000) result = `${result.slice(0, 12_000)}\n…（结果较长，完整内容请在任务中心查看）`
  return `[后台长任务${status}] ${job.title}\n任务编号：${job.jobId}\n\n${result || '（没有返回文本）'}\n\n这条消息由 dsh-better-task 本地任务服务在后台任务结束后发送。`
}

/**
 * Deliver completed background results to live target Sessions. A result that
 * cannot be delivered yet stays pending for the next DSH launch.
 */
export async function deliverPendingResults(ctx) {
  const pending = await localRpc('deliver.pending')
  for (const job of pending) {
    const agent = ctx.get('agents')?.get(job.targetSessionId)
    if (agent === undefined) continue
    try {
      agent.followup(Object.freeze({
        id: randomUUID(), role: 'user',
        content: Object.freeze([Object.freeze({ type: 'text', text: deliveryText(job) })]),
        source: Object.freeze({ kind: SOURCE_KIND }),
      }))
      await localRpc('deliver.ack', { jobId: job.jobId })
    } catch (error) {
      ctx.logger?.warn?.('dsh-better-task: could not deliver background result: %s', error?.message ?? String(error))
    }
  }
}
