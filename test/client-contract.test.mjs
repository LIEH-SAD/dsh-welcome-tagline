import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

test('client module registers the scoped hero seat and the Settings page', () => {
  const source = fs.readFileSync(new URL('../client.js', import.meta.url), 'utf8')
  let definition
  const sandbox = {
    window: {
      __ModuleLoader__: {
        load(value) {
          definition = value
        },
      },
    },
    console,
  }
  vm.runInNewContext(source, sandbox, { filename: 'client.js' })
  assert.equal(definition.id, '@local/dsh-welcome-tagline')

  // Loading the module and applying it must not need React rendering or make
  // any request; only a mounted main hero asks the host for a headline.
  let renderCalls = 0
  const react = {
    Fragment: Symbol('Fragment'),
    createElement() {
      renderCalls += 1
      return null
    },
    useSyncExternalStore() { throw new Error('not rendered in this contract test') },
    useEffect() {},
    useLayoutEffect() {},
    useState() { return [undefined, () => {}] },
    useRef() { return { current: null } },
    useCallback(fn) { return fn },
  }
  const client = definition.factory((id) => {
    assert.equal(id, 'react')
    return react
  })
  assert.deepEqual(Array.from(client.inject), ['slots', 'configForms', 'locale'])

  const registrations = []
  const cleanups = []
  let formSnapshot = { status: 'ready', value: { prompt: '测试提示词' }, writable: true }
  let subscribed = 0
  let unsubscribed = 0
  let localeDictionaries
  const form = {
    getSnapshot() {
      return formSnapshot
    },
    subscribe() {
      subscribed += 1
      return () => { unsubscribed += 1 }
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
      register(ns, dictionaries) {
        localeDictionaries = { ns, dictionaries }
        return () => {}
      },
      bind(ns) {
        assert.equal(ns, 'welcomeTagline')
        return (key) => key
      },
    },
    configForms: {
      get(id) {
        assert.equal(id, 'welcome-tagline')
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
  assert.equal(renderCalls, 0)
  assert.equal(localeDictionaries.ns, 'welcomeTagline')
  assert.ok(localeDictionaries.dictionaries.zh.settingsTitle)
  assert.ok(localeDictionaries.dictionaries.en.settingsTitle)

  const hero = registrations.find(entry => entry.options.name === 'conversation.hero.brand.mark')
  assert.ok(hero)
  assert.equal(hero.options.priority, -100)
  assert.equal(hero.options.locale, 'welcomeTagline')
  assert.equal(typeof hero.component, 'function')

  const settings = registrations.find(entry => entry.options.name === 'settings.section')
  assert.ok(settings)
  assert.equal(settings.options.id, 'welcome-tagline')
  assert.equal(settings.options.order, 40)
  assert.equal(settings.options.locale, 'welcomeTagline')
  assert.equal(settings.options.label(), 'settingsTitle')
  assert.equal(typeof settings.component, 'function')

  assert.equal(subscribed, 1)
  for (const cleanup of cleanups) cleanup()
  assert.equal(unsubscribed, 1)
  assert.equal(formSnapshot.status, 'ready')

})
