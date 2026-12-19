/**
 * Welcome-tagline generation core.
 *
 * Kept free of DSH imports so the request shaping, output cleanup, caching,
 * timeout, and cancellation behavior can be tested with plain Node.
 */

/** Prompt used until the user saves their own in Settings. */
export const DEFAULT_PROMPT =
  '请为 DeepSeek Harness 的欢迎页写一句温暖、轻快、有想象力的中文标语，鼓励人开始一次新的探索。只输出这一句，不要解释、引号、Markdown 或额外文字，控制在 30 个字以内。'

/** Matches the Config schema's maximum prompt length. */
export const MAX_PROMPT_CHARS = 2000

/** Longest generated headline kept for the hero line. */
export const MAX_HEADLINE_CHARS = 72

/** How long a successful result is reused for an unchanged prompt. */
export const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000

/** Deadline for one model generation, including stream setup. */
export const DEFAULT_TIMEOUT_MS = 45 * 1000

/** Error carrying a stable code for the HTTP route and tests. */
export class TaglineError extends Error {
  constructor(code, message, options) {
    super(message, options)
    this.name = 'TaglineError'
    this.code = code
  }
}

/**
 * Read the live prompt from a Loader config (volatile reference or plain value).
 * A missing/blank value falls back to the default prompt.
 */
export function readPrompt(config) {
  const raw = config !== null && typeof config === 'object' ? config.prompt : undefined
  let value = raw
  if (raw !== null && typeof raw === 'object' && typeof raw.get === 'function') {
    try {
      value = raw.get()
    } catch {
      value = undefined
    }
  }
  if (typeof value !== 'string') return DEFAULT_PROMPT
  const trimmed = value.trim()
  if (trimmed === '') return DEFAULT_PROMPT
  return trimmed.slice(0, MAX_PROMPT_CHARS)
}

const QUOTE_PAIRS = [
  ['"', '"'],
  ["'", "'"],
  ['“', '”'],
  ['‘', '’'],
  ['「', '」'],
  ['『', '』'],
  ['《', '》'],
]

const LABEL_PATTERN =
  /^(?:欢迎标语|欢迎语|标语|文案|标题|headline|tagline|slogan|welcome\s+(?:message|tagline|headline))\s*[:：]\s*/iu

const PREAMBLE_PATTERN =
  /^(?:好的?|当然(?:可以)?|没问题|以下是|这是|这里|给你|为您|为你|这句|一句)[^。！？!?\n]{0,36}[:：]\s*$/u

/** Strip presentation wrappers and a leading "headline:" style label. */
function stripWrappers(input) {
  let text = input.trim()
  for (let pass = 0; pass < 4; pass += 1) {
    const before = text
    text = text.replace(/^```[a-zA-Z0-9_-]*\s*/u, '').replace(/\s*```$/u, '').trim()
    text = text.replace(/^#{1,6}\s+/u, '').trim()
    text = text.replace(/^[-*•·]\s+/u, '').trim()
    if (text.startsWith('**') && text.endsWith('**') && text.length > 4) {
      text = text.slice(2, -2).trim()
    } else if (text.startsWith('__') && text.endsWith('__') && text.length > 4) {
      text = text.slice(2, -2).trim()
    } else if (text.startsWith('`') && text.endsWith('`') && text.length > 2) {
      text = text.slice(1, -1).trim()
    } else if (text.startsWith('*') && text.endsWith('*') && text.length > 2
      && !text.slice(1, -1).includes('*')) {
      text = text.slice(1, -1).trim()
    }
    text = text.replace(LABEL_PATTERN, '').trim()
    if (text.length >= 2) {
      const first = text[0]
      const last = text[text.length - 1]
      if (QUOTE_PAIRS.some(([open, close]) => first === open && last === close)) {
        text = text.slice(1, -1).trim()
      }
    }
    if (text === before) break
  }
  return text
}

/**
 * Turn one raw model reply into a single display line.
 * Picks the first usable non-empty line, strips common Markdown/label/quotes,
 * collapses whitespace, and bounds the result by code points.
 */
export function sanitizeHeadline(raw) {
  if (typeof raw !== 'string') return ''
  const lines = raw
    .replace(/^\uFEFF/u, '')
    .replace(/\r\n?/gu, '\n')
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
  while (lines.length > 0 && /^```/u.test(lines[0])) lines.shift()
  while (lines.length > 0 && /^```/u.test(lines[lines.length - 1])) lines.pop()

  let picked = ''
  for (const line of lines) {
    const candidate = stripWrappers(line)
    if (candidate === '' || PREAMBLE_PATTERN.test(candidate)) continue
    picked = candidate
    break
  }
  if (picked === '') return ''

  const cleaned = picked.replace(/\s+/gu, ' ').trim()
  const chars = Array.from(cleaned)
  if (chars.length <= MAX_HEADLINE_CHARS) return cleaned
  return `${chars.slice(0, MAX_HEADLINE_CHARS - 1).join('').trimEnd()}…`
}

/** Resolve one next() call or the abort signal, whichever settles first. */
function nextChunk(iterator, signal) {
  if (signal.aborted) return Promise.resolve({ aborted: true })
  return new Promise((resolve, reject) => {
    const onAbort = () => { resolve({ aborted: true }) }
    signal.addEventListener('abort', onAbort, { once: true })
    iterator.next().then(
      value => {
        signal.removeEventListener('abort', onAbort)
        resolve({ value })
      },
      error => {
        signal.removeEventListener('abort', onAbort)
        reject(error)
      },
    )
  })
}

/**
 * Create the per-host tagline service.
 *
 * Dependencies are injected so tests can exercise caching, concurrency,
 * timeouts, and error mapping without a live provider.
 */
export function createTaglineService(dependencies) {
  const {
    stream,
    currentSelection,
    getPrompt,
    now = Date.now,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    ttlMs = DEFAULT_CACHE_TTL_MS,
  } = dependencies
  let cache
  let active
  let disposed = false

  function timeoutError() {
    return new TaglineError(
      'TIMEOUT',
      `The model did not answer within ${Math.max(1, Math.round(timeoutMs / 1000))} seconds.`,
    )
  }

  async function generate(prompt, controller) {
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, timeoutMs)
    if (typeof timer.unref === 'function') timer.unref()

    try {
      if (disposed || controller.signal.aborted) {
        throw new TaglineError('ABORTED', 'The tagline request was cancelled.')
      }

      let selection
      try {
        selection = currentSelection()
      } catch (error) {
        throw new TaglineError('NO_MODEL', 'No default model is available.', { cause: error })
      }
      if (selection === null || typeof selection !== 'object'
        || typeof selection.provider !== 'string' || selection.provider === ''
        || typeof selection.model !== 'string' || selection.model === '') {
        throw new TaglineError('NO_MODEL', 'No default model is available.')
      }

      const options = {
        provider: selection.provider,
        model: selection.model,
        messages: [{ role: 'user', content: [{ type: 'text', text: prompt }] }],
        signal: controller.signal,
      }
      if (typeof selection.reasoningEffort === 'string' && selection.reasoningEffort !== '') {
        options.reasoningEffort = selection.reasoningEffort
      }

      let text = ''
      let finish
      const iterator = stream(options)[Symbol.asyncIterator]()
      for (;;) {
        const step = await nextChunk(iterator, controller.signal)
        if (step.aborted) {
          try {
            const closing = iterator.return?.()
            if (closing && typeof closing.catch === 'function') closing.catch(() => {})
          } catch {
            /* cancellation must not mask the timeout/abort result */
          }
          break
        }
        if (step.value.done) break
        const chunk = step.value.value
        if (chunk === null || typeof chunk !== 'object') continue
        if (chunk.type === 'text-delta' && typeof chunk.text === 'string') text += chunk.text
        else if (chunk.type === 'finish') finish = chunk.reason
      }

      if (timedOut) throw timeoutError()
      if (controller.signal.aborted) {
        throw new TaglineError('ABORTED', 'The tagline request was cancelled.')
      }
      if (finish && finish.kind === 'error') {
        const message = finish.failure && typeof finish.failure.message === 'string'
          ? finish.failure.message
          : 'The model returned an error.'
        throw new TaglineError('GENERATION_FAILED', message)
      }
      if (finish && finish.kind === 'aborted') {
        const message = finish.failure && typeof finish.failure.message === 'string'
          ? finish.failure.message
          : 'The model request was aborted.'
        throw new TaglineError('GENERATION_FAILED', message)
      }

      const headline = sanitizeHeadline(text)
      if (headline === '') {
        throw new TaglineError('EMPTY_RESPONSE', 'The model returned an empty tagline.')
      }
      return { headline, generatedAt: new Date(now()).toISOString() }
    } catch (error) {
      if (timedOut) throw timeoutError()
      if (error instanceof TaglineError) {
        if (error.code === 'ABORTED' && !disposed) {
          // A caller-triggered abort (for example a superseded prompt) keeps its identity.
          throw error
        }
        throw error
      }
      if (controller.signal.aborted) {
        throw new TaglineError('ABORTED', 'The tagline request was cancelled.')
      }
      const message = error instanceof Error && error.message ? error.message : String(error)
      throw new TaglineError('GENERATION_FAILED', message, { cause: error })
    } finally {
      clearTimeout(timer)
    }
  }

  async function getHeadline() {
    if (disposed) throw new TaglineError('ABORTED', 'The welcome tagline service has been disposed.')
    const prompt = getPrompt()
    if (cache && cache.prompt === prompt && now() - cache.generatedAtMs < ttlMs) {
      return { headline: cache.headline, generatedAt: cache.generatedAt }
    }
    if (active && active.prompt === prompt) return active.promise
    if (active) {
      active.controller.abort()
      active = undefined
    }

    const controller = new AbortController()
    const promise = (async () => {
      try {
        const result = await generate(prompt, controller)
        if (!disposed && !controller.signal.aborted) {
          cache = {
            prompt,
            headline: result.headline,
            generatedAt: result.generatedAt,
            generatedAtMs: now(),
          }
        }
        return result
      } finally {
        if (active && active.promise === promise) active = undefined
      }
    })()
    active = { prompt, controller, promise }
    // Concurrent callers share this promise; this only prevents a rejected
    // generation from becoming an unhandled rejection before it is awaited.
    promise.catch(() => {})
    return promise
  }

  return {
    getHeadline,
    dispose() {
      disposed = true
      if (active) {
        active.controller.abort()
        active = undefined
      }
    },
  }
}
