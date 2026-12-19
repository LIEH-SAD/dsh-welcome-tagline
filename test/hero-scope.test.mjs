import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { JSDOM } from 'jsdom'

const clientSource = fs.readFileSync(new URL('../client.js', import.meta.url), 'utf8')
const reactForClient = React

/**
 * Load a fresh client factory and real React root environment. Each scenario
 * gets its own module closure, settings form, headline store, and DOM.
 */
function setup(html) {
  const dom = new JSDOM(`<!doctype html><html><body>${html}</body></html>`, {
    url: 'http://127.0.0.1:55188/',
    pretendToBeVisual: true,
  })
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator'),
    fetch: globalThis.fetch,
    actEnvironment: globalThis.IS_REACT_ACT_ENVIRONMENT,
  }
  globalThis.window = dom.window
  globalThis.document = dom.window.document
  Object.defineProperty(globalThis, 'navigator', {
    value: dom.window.navigator,
    configurable: true,
  })
  globalThis.IS_REACT_ACT_ENVIRONMENT = true

  let definition
  dom.window.__ModuleLoader__ = {
    load(value) {
      definition = value
    },
  }
  vm.runInThisContext(clientSource, { filename: 'client.js' })
  const client = definition.factory((id) => {
    assert.equal(id, 'react')
    return reactForClient
  })

  const registrations = []
  const cleanups = []
  const form = {
    getSnapshot() {
      return { status: 'ready', value: { prompt: '测试提示词' }, writable: true }
    },
    subscribe() {
      return () => {}
    },
    set() {
      return Promise.resolve(false)
    },
    unset() {
      return Promise.resolve(false)
    },
  }
  const ctx = {
    effect(effect) {
      const cleanup = effect()
      if (typeof cleanup === 'function') cleanups.push(cleanup)
      return cleanup
    },
    locale: {
      register() {
        return () => {}
      },
      bind() {
        return (key) => `t:${key}`
      },
    },
    configForms: {
      get() {
        return form
      },
    },
    slots: {
      inject(name, callback) {
        return callback()
      },
      register(options, component) {
        registrations.push({ options, component })
        return () => {}
      },
    },
  }
  client.apply(ctx)
  const hero = registrations.find(entry => entry.options.name === 'conversation.hero.brand.mark')
  assert.ok(hero, 'the hero slot must be registered')

  const fetchCalls = []
  globalThis.fetch = async (url, init) => {
    fetchCalls.push({ url: String(url), init })
    return new Promise(() => {})
  }

  return {
    dom,
    heroComponent: hero.component,
    fetchCalls,
    restore() {
      for (const cleanup of cleanups.splice(0).reverse()) cleanup()
      globalThis.window = previous.window
      globalThis.document = previous.document
      if (previous.navigator === undefined) delete globalThis.navigator
      else Object.defineProperty(globalThis, 'navigator', previous.navigator)
      globalThis.fetch = previous.fetch
      globalThis.IS_REACT_ACT_ENVIRONMENT = previous.actEnvironment
      dom.window.close()
    },
  }
}

const heroMarkup = (hostId, title) => `
  <div class="WOwLGG_headline">
    <span class="WOwLGG_fishHitbox"><span id="${hostId}"></span></span>
    <span class="WOwLGG_titleGroup">
      <span>${title}</span>
      <span class="WOwLGG_previewBadge">预览版</span>
    </span>
  </div>
`

test('an embedded-only hero mounts the stock fish and never generates or marks a headline', async () => {
  const env = setup(`<div data-conversation-content data-conversation-variant="embedded">${heroMarkup('embedded-only-host', 'Forge 评审标题')}</div>`)
  const root = createRoot(env.dom.window.document.getElementById('embedded-only-host'))
  try {
    await act(async () => {
      root.render(React.createElement(env.heroComponent, { t: key => key }))
    })
    const host = env.dom.window.document.getElementById('embedded-only-host')
    assert.equal(env.fetchCalls.length, 0, 'embedded heroes must not trigger generation')
    assert.equal(host.querySelector('[data-welcome-tagline]'), null)
    assert.ok(host.querySelector('.wt-hero-fish'))
    assert.ok(host.querySelector('.wt-hero-fallback'))
    assert.equal(env.dom.window.document.querySelector('.WOwLGG_titleGroup').textContent.includes('Forge 评审标题'), true)
  } finally {
    await act(async () => { root.unmount() })
    env.restore()
  }
})

test('mounting main and embedded heroes together generates once, renders the main headline, and leaves the embedded hero alone', async () => {
  const env = setup(`
    <div data-conversation-content data-conversation-variant="main">${heroMarkup('main-host', '探索未至之境')}</div>
    <div data-conversation-content data-conversation-variant="embedded">${heroMarkup('embedded-host', 'Forge 评审标题')}</div>
  `)
  let resolveFetch
  globalThis.fetch = (url, init) => {
    env.fetchCalls.push({ url: String(url), init })
    return new Promise((resolve) => { resolveFetch = resolve })
  }

  const document = env.dom.window.document
  const mainRoot = createRoot(document.getElementById('main-host'))
  const embeddedRoot = createRoot(document.getElementById('embedded-host'))
  const t = (key) => `t:${key}`
  try {
    await act(async () => {
      mainRoot.render(React.createElement(env.heroComponent, { t }))
      embeddedRoot.render(React.createElement(env.heroComponent, { t }))
    })

    const mainHost = document.getElementById('main-host')
    const embeddedHost = document.getElementById('embedded-host')
    assert.equal(env.fetchCalls.length, 1, 'only the main hero may start a generation')
    assert.match(env.fetchCalls[0].url, /^http:\/\/127\.0\.0\.1:55188\/welcome-tagline\/headline$/)
    assert.ok(mainHost.querySelector('[data-welcome-tagline="loading"]'))
    assert.equal(embeddedHost.querySelector('[data-welcome-tagline]'), null)
    assert.ok(embeddedHost.querySelector('.wt-hero-fish'))
    assert.ok(embeddedHost.querySelector('.wt-hero-fallback'))

    await act(async () => {
      resolveFetch({
        ok: true,
        status: 200,
        json: async () => ({ ok: true, value: { headline: '把好奇装进口袋，出发。' } }),
      })
      await Promise.resolve()
      await new Promise(resolve => setTimeout(resolve, 0))
    })

    assert.equal(mainHost.querySelector('[data-welcome-tagline="title"]').textContent, '把好奇装进口袋，出发。')
    assert.equal(embeddedHost.querySelector('[data-welcome-tagline]'), null)
    assert.ok(embeddedHost.querySelector('.wt-hero-fish'))
    assert.equal(embeddedHost.querySelector('.wt-hero-fish').getAttribute('aria-hidden'), 'true')
    assert.equal(env.dom.window.document.querySelectorAll('.WOwLGG_titleGroup').length, 2)
    assert.equal(env.fetchCalls.length, 1)
  } finally {
    await act(async () => {
      mainRoot.unmount()
      embeddedRoot.unmount()
    })
    env.restore()
  }
})
