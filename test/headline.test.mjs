import assert from 'node:assert/strict'
import test from 'node:test'
import {
  DEFAULT_PROMPT,
  TaglineError,
  createTaglineService,
  readPrompt,
  sanitizeHeadline,
} from '../lib/headline.js'

function scriptedStream(replies, options = {}) {
  const calls = []
  const stream = (request) => {
    calls.push(request)
    const reply = typeof replies === 'function' ? replies(request, calls.length) : replies
    return (async function* () {
      if (reply.hang) {
        // Deliberately ignores the abort signal: the service must still stop
        // waiting through its own race against the signal.
        await new Promise(() => {})
      }
      for (const chunk of reply.chunks ?? []) yield chunk
      if (reply.finish !== null) {
        yield { type: 'finish', reason: reply.finish ?? { kind: 'stop' } }
      }
    })()
  }
  return { calls, stream, options }
}

function textReply(text, finish = { kind: 'stop' }) {
  return {
    chunks: [
      { type: 'block-start', index: 0, blockType: 'text' },
      { type: 'text-delta', index: 0, text },
      { type: 'block-end', index: 0, block: { type: 'text', text } },
    ],
    finish,
  }
}

test('readPrompt unwraps volatile, plain, blank, and non-string configs', () => {
  assert.equal(readPrompt({ prompt: { get: () => '自定义提示词' } }), '自定义提示词')
  assert.equal(readPrompt({ prompt: '  plain prompt  ' }), 'plain prompt')
  assert.equal(readPrompt({ prompt: { get: () => '   ' } }), DEFAULT_PROMPT)
  assert.equal(readPrompt({ prompt: 42 }), DEFAULT_PROMPT)
  assert.equal(readPrompt(undefined), DEFAULT_PROMPT)
  assert.equal(readPrompt({ prompt: { get: () => { throw new Error('gone') } } }), DEFAULT_PROMPT)
})

test('sanitizeHeadline keeps one clean line and strips presentation wrappers', () => {
  assert.equal(sanitizeHeadline('“探索未至之境，让好奇心带路。”'), '探索未至之境，让好奇心带路。')
  assert.equal(sanitizeHeadline('标语：**去有风的地方**'), '去有风的地方')
  assert.equal(sanitizeHeadline('```text\nSlogan: 「慢慢走，也是在向前。」\n```'), '慢慢走，也是在向前。')
  assert.equal(sanitizeHeadline('好的，这是为你写的标语：\n\n- 今天，也向未知迈一步。\n\n这句充满希望。'), '今天，也向未知迈一步。')
  assert.equal(sanitizeHeadline('  first   line \n second line '), 'first line')
  assert.equal(sanitizeHeadline(''), '')
  assert.equal(sanitizeHeadline(undefined), '')
})

test('sanitizeHeadline bounds long output by code points', () => {
  const result = sanitizeHeadline('星'.repeat(200))
  assert.equal(Array.from(result).length, 72)
  assert.equal(result.endsWith('…'), true)
  const emoji = sanitizeHeadline('🌱'.repeat(80))
  assert.equal(Array.from(emoji).length, 72)
})

test('getHeadline sends the prompt verbatim and collects only text deltas', async () => {
  const mock = scriptedStream({
    chunks: [
      { type: 'reasoning-delta', index: 0, text: 'internal reasoning that must not leak' },
      { type: 'text-delta', index: 1, text: '“把今天，' },
      { type: 'text-delta', index: 1, text: '写成新的起点。”' },
      { type: 'usage', usage: { inputTokens: 12, outputTokens: 8 } },
    ],
  })
  const service = createTaglineService({
    stream: mock.stream,
    currentSelection: () => ({ provider: 'deepseek-account', model: 'deepseek-flash', reasoningEffort: 'high' }),
    getPrompt: () => '请写一句关于星光的标语',
  })
  const result = await service.getHeadline()
  assert.equal(result.headline, '把今天，写成新的起点。')
  assert.equal(mock.calls.length, 1)
  assert.equal(mock.calls[0].provider, 'deepseek-account')
  assert.equal(mock.calls[0].model, 'deepseek-flash')
  assert.equal(mock.calls[0].reasoningEffort, 'high')
  assert.deepEqual(mock.calls[0].messages, [
    { role: 'user', content: [{ type: 'text', text: '请写一句关于星光的标语' }] },
  ])
  assert.equal(mock.calls[0].messages[0].content[0].text, '请写一句关于星光的标语')
  assert.ok(mock.calls[0].signal instanceof AbortSignal)
})

test('getHeadline keeps only the latest prompt result and expires it after the TTL', async () => {
  let clock = 0
  let prompt = 'prompt A'
  const mock = scriptedStream((request, call) => textReply(`第${call}次的句子`))
  const service = createTaglineService({
    stream: mock.stream,
    currentSelection: () => ({ provider: 'p', model: 'm' }),
    getPrompt: () => prompt,
    now: () => clock,
    ttlMs: 1000,
  })

  assert.equal((await service.getHeadline()).headline, '第1次的句子')
  clock = 999
  assert.equal((await service.getHeadline()).headline, '第1次的句子')
  assert.equal(mock.calls.length, 1)

  clock = 1000
  assert.equal((await service.getHeadline()).headline, '第2次的句子')
  assert.equal(mock.calls.length, 2)

  prompt = 'prompt B'
  assert.equal((await service.getHeadline()).headline, '第3次的句子')
  assert.equal(mock.calls.length, 3)
  assert.equal(mock.calls[2].messages[0].content[0].text, 'prompt B')
})

test('concurrent requests for one prompt share one generation', async () => {
  let release
  const gate = new Promise(resolve => { release = resolve })
  const calls = []
  const service = createTaglineService({
    stream: (request) => {
      calls.push(request)
      return (async function* () {
        await gate
        yield { type: 'text-delta', index: 0, text: '一起出发吧。' }
        yield { type: 'finish', reason: { kind: 'stop' } }
      })()
    },
    currentSelection: () => ({ provider: 'p', model: 'm' }),
    getPrompt: () => 'same prompt',
  })
  const first = service.getHeadline()
  const second = service.getHeadline()
  release()
  const [a, b] = await Promise.all([first, second])
  assert.equal(a.headline, '一起出发吧。')
  assert.equal(b.headline, '一起出发吧。')
  assert.equal(calls.length, 1)
})

test('changing the prompt aborts the superseded generation', async () => {
  let prompt = 'first prompt'
  const abortedSignals = []
  const mock = scriptedStream((request) => {
    if (request.messages[0].content[0].text === 'first prompt') {
      request.signal.addEventListener('abort', () => { abortedSignals.push(true) }, { once: true })
      return { hang: true }
    }
    return textReply('新的句子')
  })
  const service = createTaglineService({
    stream: mock.stream,
    currentSelection: () => ({ provider: 'p', model: 'm' }),
    getPrompt: () => prompt,
  })
  const first = service.getHeadline()
  prompt = 'second prompt'
  const second = service.getHeadline()
  const firstResult = await first.then(() => 'resolved', error => error)
  assert.equal(firstResult instanceof TaglineError, true)
  assert.equal(firstResult.code, 'ABORTED')
  assert.equal((await second).headline, '新的句子')
  assert.equal(abortedSignals.length, 1)
  assert.equal(mock.calls.length, 2)
})

test('model finish errors and empty replies become stable failures', async () => {
  const errorService = createTaglineService({
    stream: scriptedStream({
      chunks: [{ type: 'text-delta', index: 0, text: 'partial' }],
      finish: { kind: 'error', failure: { message: 'quota exhausted', code: 'QUOTA' } },
    }).stream,
    currentSelection: () => ({ provider: 'p', model: 'm' }),
    getPrompt: () => 'prompt',
  })
  await assert.rejects(errorService.getHeadline(), error => error.code === 'GENERATION_FAILED' && /quota/.test(error.message))

  const emptyService = createTaglineService({
    stream: scriptedStream(textReply('   \n  ')).stream,
    currentSelection: () => ({ provider: 'p', model: 'm' }),
    getPrompt: () => 'prompt',
  })
  await assert.rejects(emptyService.getHeadline(), error => error.code === 'EMPTY_RESPONSE')
})

test('missing default model is rejected without calling the provider', async () => {
  const mock = scriptedStream(textReply('unused'))
  const service = createTaglineService({
    stream: mock.stream,
    currentSelection: () => ({ provider: '', model: '' }),
    getPrompt: () => 'prompt',
  })
  await assert.rejects(service.getHeadline(), error => error.code === 'NO_MODEL')
  assert.equal(mock.calls.length, 0)
})

test('a hung stream times out even when the provider ignores abort', async () => {
  const mock = scriptedStream(() => ({ hang: true }))
  const service = createTaglineService({
    stream: mock.stream,
    currentSelection: () => ({ provider: 'p', model: 'm' }),
    getPrompt: () => 'prompt',
    timeoutMs: 25,
  })
  const started = Date.now()
  await assert.rejects(service.getHeadline(), error => error.code === 'TIMEOUT')
  assert.ok(Date.now() - started < 1000)
})

test('dispose aborts an active generation and rejects later calls', async () => {
  const mock = scriptedStream(() => ({ hang: true }))
  const service = createTaglineService({
    stream: mock.stream,
    currentSelection: () => ({ provider: 'p', model: 'm' }),
    getPrompt: () => 'prompt',
  })
  const pending = service.getHeadline()
  service.dispose()
  await assert.rejects(pending, error => error.code === 'ABORTED')
  await assert.rejects(service.getHeadline(), error => error.code === 'ABORTED')
  assert.equal(mock.calls.length, 1)
})
