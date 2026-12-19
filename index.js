/**
 * @local/dsh-welcome-tagline - Host half.
 *
 * Owns the prompt Config and one authenticated JSON route used by the browser
 * half to obtain the model-generated welcome line. The browser half owns the
 * hero replacement and the Settings page.
 */

import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import {
  DEFAULT_PROMPT,
  MAX_PROMPT_CHARS,
  TaglineError,
  createTaglineService,
  readPrompt,
} from './lib/headline.js'

const requireFromHere = createRequire(import.meta.url)

/**
 * Locate the schemastery copy shipped with the running DSH Desktop install.
 * A locally linked bundle lives outside the profile's node_modules, so a bare
 * package import does not walk into the packaged app's dependency tree.
 */
function findSchemastery() {
  try {
    return requireFromHere.resolve('@deepseek-ai/schemastery')
  } catch {
    /* fall through to the running installation */
  }

  const candidates = []
  const installDir = process.env.DSH_INSTALL_DIR
  if (typeof installDir === 'string' && installDir !== '') {
    try {
      // Resolve from DSH's own package location so nested installs, npm
      // installations, and source checkouts all use their matching copy.
      return createRequire(path.join(installDir, 'package.json')).resolve('@deepseek-ai/schemastery')
    } catch {
      /* fall through to the packaged-app candidates */
    }
    candidates.push(path.join(installDir, '..', 'schemastery', 'lib', 'index.cjs'))
    let dir = path.resolve(installDir)
    for (let depth = 0; depth < 8; depth += 1) {
      candidates.push(path.join(dir, 'node_modules', '@deepseek-ai', 'schemastery', 'lib', 'index.cjs'))
      const parent = path.dirname(dir)
      if (parent === dir) break
      dir = parent
    }
  }
  const resourceRoots = []
  if (typeof process.resourcesPath === 'string' && process.resourcesPath !== '') {
    resourceRoots.push(process.resourcesPath)
  }
  resourceRoots.push(path.join(path.dirname(process.execPath), 'resources'))
  for (const root of resourceRoots) {
    candidates.push(path.join(root, 'app.asar', 'dsh', 'node_modules', '@deepseek-ai', 'schemastery', 'lib', 'index.cjs'))
    candidates.push(path.join(root, 'app', 'dsh', 'node_modules', '@deepseek-ai', 'schemastery', 'lib', 'index.cjs'))
  }
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) return candidate
    } catch {
      /* try the next candidate */
    }
  }
  return undefined
}

const schemasteryPath = findSchemastery()
if (schemasteryPath === undefined) {
  throw new Error('dsh-welcome-tagline: cannot locate @deepseek-ai/schemastery in the running DSH installation')
}
const z = requireFromHere(schemasteryPath)

export const name = 'welcome-tagline'
export const inject = ['webServer', 'llm', 'agentDefaultModel']

/** One live field: exactly what the Settings page can edit. */
export const Config = z.object({
  prompt: z.string().min(1).max(MAX_PROMPT_CHARS).default(DEFAULT_PROMPT).volatile(),
})

const ROUTE_PREFIX = '/welcome-tagline'
const HEADLINE_ROUTE = '/headline'

function sendJson(res, status, payload) {
  if (res.writableEnded) return
  const body = JSON.stringify(payload)
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.end(body)
}

function sendError(res, error) {
  const taglineError = error instanceof TaglineError
    ? error
    : new TaglineError('GENERATION_FAILED', error instanceof Error ? error.message : String(error), { cause: error })
  const status = taglineError.code === 'TIMEOUT'
    ? 504
    : taglineError.code === 'NO_MODEL' || taglineError.code === 'ABORTED'
      ? 503
      : 502
  sendJson(res, status, {
    ok: false,
    error: { code: taglineError.code, message: taglineError.message },
  })
}

/**
 * Mount the generation service and its route.
 * @param ctx - Cordis context providing webServer, llm, and agentDefaultModel.
 * @param config - Loader config whose prompt field is a live volatile reference.
 */
export function apply(ctx, config) {
  const service = createTaglineService({
    stream: options => ctx.llm.stream(options),
    currentSelection: () => ctx.agentDefaultModel.currentSelection(),
    getPrompt: () => readPrompt(config),
  })

  ctx.effect(() => () => {
    service.dispose()
  }, 'welcome-tagline: generation lifecycle')

  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: ROUTE_PREFIX,
    auth: 'required',
    handler: async (req, res) => {
      try {
        const url = new URL(req.url ?? '/', 'http://localhost')
        const route = url.pathname.slice(ROUTE_PREFIX.length) || '/'
        if (route !== HEADLINE_ROUTE) {
          sendJson(res, 404, { ok: false, error: { code: 'NOT_FOUND', message: 'Unknown welcome-tagline route.' } })
          return
        }
        if (req.method !== 'GET') {
          res.setHeader('Allow', 'GET')
          sendJson(res, 405, { ok: false, error: { code: 'METHOD_NOT_ALLOWED', message: 'Use GET.' } })
          return
        }
        const value = await service.getHeadline()
        sendJson(res, 200, { ok: true, value })
      } catch (error) {
        const code = error instanceof TaglineError ? error.code : 'GENERATION_FAILED'
        if (code !== 'ABORTED') {
          console.warn('[welcome-tagline] generation failed:', error instanceof Error ? error.message : String(error))
        }
        sendError(res, error)
      }
    },
  }), 'welcome-tagline: headline route')
}
