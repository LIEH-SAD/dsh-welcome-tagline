/**
 * @local/dsh-welcome-tagline - Client half.
 *
 * Occupies the main welcome hero's brand-mark seat with the model-generated
 * headline (the host's own headline and preview badge are hidden there), keeps
 * embedded subagent/review heroes on the stock DSH mark, and contributes the
 * prompt editor to Settings.
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-welcome-tagline',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'welcomeTagline'
    const ENTRY_ID = 'welcome-tagline'
    const ENDPOINT = 'welcome-tagline/headline'
    const MAX_PROMPT_CHARS = 2000

    /*
     * Resting silhouette used only inside non-main conversation occurrences
     * (subagent sidebar chat, Forge review chat), whose shared hero slot must
     * stay visually unchanged. Copied from @deepseek-ai/dsh-client-ui-primitives
     * (MIT); see THIRD_PARTY_NOTICES.md.
     */
    const FISH_LOGO_VIEWBOX = { width: 23.16, height: 17.04 }
    const FISH_LOGO_PATH = 'M22.9168 1.43018C22.6713 1.31018 22.5658 1.53918 22.4223 1.65519C22.3733 1.69269 22.3318 1.74169 22.2903 1.78669C21.9317 2.1697 21.5127 2.42121 20.9657 2.39121C20.1657 2.34621 19.4827 2.59771 18.8787 3.20973C18.7502 2.45521 18.3236 2.0047 17.6746 1.71569C17.3351 1.56568 16.9916 1.41518 16.7536 1.08867C16.5876 0.856163 16.5421 0.597155 16.4591 0.341647C16.4061 0.187643 16.3536 0.0301382 16.1761 0.00363739C15.9836 -0.0263635 15.9081 0.135141 15.8326 0.270145C15.5306 0.822162 15.4136 1.43018 15.4251 2.0462C15.4516 3.43174 16.0366 4.53527 17.1991 5.3203C17.3311 5.4103 17.3651 5.5003 17.3236 5.63181C17.2441 5.90231 17.1501 6.16482 17.0671 6.43533C17.0141 6.60784 16.9351 6.64584 16.7501 6.57033C16.1121 6.30383 15.5611 5.90931 15.074 5.4328C14.2475 4.63328 13.5 3.75075 12.568 3.05973C12.349 2.89822 12.13 2.74822 11.9034 2.60522C10.9524 1.68169 12.028 0.923165 12.277 0.833162C12.5375 0.739159 12.3675 0.41615 11.5259 0.42015C10.6844 0.42365 9.91439 0.705658 8.93286 1.08117C8.78935 1.13767 8.63835 1.17867 8.48384 1.21267C7.59332 1.04367 6.66829 1.00617 5.70226 1.11517C3.88321 1.31768 2.43016 2.1777 1.36213 3.64575C0.0790928 5.4103 -0.222916 7.41536 0.146595 9.50642C0.535106 11.7105 1.66014 13.535 3.38869 14.9616C5.18125 16.4406 7.24581 17.1657 9.60138 17.0266C11.0319 16.9441 12.6245 16.7526 14.421 15.2321C14.874 15.4576 15.3496 15.5476 16.1381 15.6151C16.7456 15.6716 17.3306 15.5851 17.7836 15.4911C18.4931 15.3411 18.4441 14.6841 18.1876 14.5636C16.1081 13.595 16.5646 13.9891 16.1496 13.67C17.2061 12.42 18.8202 10.1979 19.3182 7.17235C19.3672 6.83834 19.4297 6.36783 19.4222 6.09732C19.4182 5.93231 19.4562 5.86831 19.6447 5.84931C20.1657 5.78931 20.6712 5.64681 21.1357 5.3913C22.4833 4.65528 23.0268 3.44624 23.1548 1.9972C23.1738 1.77569 23.1508 1.54668 22.9168 1.43018ZM11.1749 14.4736C9.15936 12.889 8.18184 12.3675 7.77832 12.39C7.40081 12.4125 7.46881 12.8445 7.55182 13.126C7.63882 13.404 7.75182 13.5955 7.91033 13.8396C8.01983 14.0011 8.09533 14.2411 7.80083 14.4216C7.15181 14.8231 6.02327 14.2866 5.97027 14.2601C4.65673 13.4865 3.5587 12.4655 2.78467 11.069C2.03715 9.72493 1.60314 8.28289 1.53164 6.74384C1.51264 6.37233 1.62214 6.24082 1.99215 6.17332C2.47916 6.08332 2.98118 6.06432 3.46769 6.13582C5.52476 6.43633 7.27581 7.35586 8.74385 8.8129C9.58188 9.64243 10.2159 10.634 10.8689 11.6025C11.5634 12.631 12.3105 13.611 13.262 14.4146C13.598 14.6961 13.866 14.9101 14.1225 15.0681C13.349 15.1546 12.058 15.1731 11.1749 14.4746L11.1749 14.4736ZM12.141 8.25988C12.141 8.09488 12.273 7.96338 12.439 7.96338C12.4765 7.96338 12.5105 7.97088 12.541 7.98188C12.5825 7.99688 12.6205 8.01938 12.6505 8.05338C12.7035 8.10588 12.7335 8.18088 12.7335 8.25988C12.7335 8.42489 12.6015 8.55639 12.4355 8.55639C12.2695 8.55639 12.141 8.42489 12.141 8.25988ZM15.1415 9.79893C14.949 9.87793 14.7565 9.94544 14.5715 9.95294C14.2845 9.96794 13.9715 9.85143 13.8015 9.70893C13.5375 9.48742 13.3485 9.36342 13.2695 8.97691C13.2355 8.8119 13.2545 8.55639 13.2845 8.40989C13.3525 8.09438 13.277 7.89187 13.0545 7.70787C12.8735 7.55786 12.643 7.51636 12.39 7.51636C12.2955 7.51636 12.209 7.47486 12.1445 7.44136C12.039 7.38886 11.9519 7.25735 12.035 7.09585C12.0615 7.04335 12.19 6.91584 12.22 6.89334C12.5635 6.69784 12.9595 6.76184 13.326 6.90834C13.6655 7.04735 13.9225 7.30236 14.292 7.66287C14.6695 8.09838 14.7375 8.21838 14.9525 8.54539C15.1225 8.8009 15.277 9.06341 15.3831 9.36392C15.4471 9.55142 15.3641 9.70493 15.1415 9.79893Z'

    const zh = {
      settingsTitle: '欢迎页标语',
      settingsLead: '写什么由你决定：当前默认模型会按下面的提示词，生成欢迎页上的那一句标语。',
      settingsLoading: '正在读取设置……',
      settingsUnavailable: '当前配置中无法读取这项设置。',
      promptLabel: '生成提示词',
      promptHint: '这段文字会原样发送给模型；建议要求它只输出一句标语。',
      promptPlaceholder: '写下你希望模型生成的欢迎标语要求……',
      promptCount: '{count} / {max}',
      settingsSave: '保存',
      settingsSaving: '保存中……',
      settingsSaved: '已保存，欢迎页将使用新提示词。',
      settingsEmpty: '提示词不能为空。',
      settingsRejected: '设置服务未接受这段提示词，请检查长度后再试。',
      settingsFailed: '保存提示词失败，请检查连接后重试。',
      settingsReadOnly: '当前窗口中的设置为只读。',
      settingsNote: '欢迎页需要新标语时会调用当前默认模型；只缓存最新一条提示词的结果，缓存五分钟；模型请求可能由服务商计费。',
      heroLoading: '正在为你酝酿一句……',
      heroError: '标语走神了，点这里再试一次',
      heroRetryLabel: '重试生成欢迎页标语',
    }

    const en = {
      settingsTitle: 'Welcome tagline',
      settingsLead: 'Decide what the model writes for the welcome page. Your current default model turns this prompt into the line above the composer.',
      settingsLoading: 'Loading settings…',
      settingsUnavailable: 'This setting is not available in the current profile.',
      promptLabel: 'Generation prompt',
      promptHint: 'Sent to the model as-is. Ask it to reply with one line only.',
      promptPlaceholder: 'Write the prompt for your welcome tagline…',
      promptCount: '{count} / {max}',
      settingsSave: 'Save',
      settingsSaving: 'Saving…',
      settingsSaved: 'Saved. The welcome page will use the new prompt.',
      settingsEmpty: 'The prompt cannot be empty.',
      settingsRejected: 'The settings service rejected this prompt. Check its length and try again.',
      settingsFailed: 'Could not save the prompt. Check the connection and try again.',
      settingsReadOnly: 'Settings are read-only in this window.',
      settingsNote: 'The welcome page calls your default model when it needs a fresh line. Only the latest prompt result is cached, for five minutes; model requests may be billed by your provider.',
      heroLoading: 'Composing a line for you…',
      heroError: 'The tagline wandered off — click to try again',
      heroRetryLabel: 'Retry generating the welcome tagline',
    }

    /*
     * DSH 0.3.0-rc.4 renders the brand-mark occupant as the leading child of
     * the hero headline and gives the default title + preview badge their own
     * title group. The hiding rules are restricted to the main conversation
     * occurrence and to the presence of our occupant: embedded subagent and
     * review heroes never enter this branch, and disabling the plugin leaves
     * every occurrence untouched.
     */
    const HERO_CSS = `
[data-conversation-variant="main"] [class*="_headline"]:has(> [class*="_fishHitbox"] [data-welcome-tagline]) > [class*="_titleGroup"],
[data-conversation-variant="main"] [class*="_headline"]:has([data-welcome-tagline]) [class*="_previewBadge"] {
  display: none !important;
}
[data-conversation-variant="main"] [class*="_headline"] > [class*="_fishHitbox"]:has([data-welcome-tagline]) {
  flex: 0 1 auto;
  min-width: 0;
  max-width: 100%;
}
.wt-hero-scope {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  max-width: 100%;
  text-align: center;
}
.wt-hero-fish {
  display: block;
  overflow: visible;
  color: var(--dsw-alias-label-primary);
}
.wt-hero-scope > [data-welcome-tagline] {
  display: block;
  min-width: 0;
  max-width: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  letter-spacing: inherit;
  line-height: inherit;
  text-align: center;
  white-space: normal;
  overflow-wrap: anywhere;
}
button[data-welcome-tagline] {
  appearance: none;
  cursor: pointer;
}
button[data-welcome-tagline]:hover,
button[data-welcome-tagline]:focus-visible {
  color: var(--dsw-alias-brand-primary);
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 4px;
}
button[data-welcome-tagline]:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 4px;
  border-radius: 4px;
}
`

    const SETTINGS_CSS = `
.wt-settings {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  max-width: 760px;
  box-sizing: border-box;
  padding: 4px 2px 16px;
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
}
.wt-settings-title {
  margin: 0;
  color: var(--dsw-alias-label-primary);
  font-size: 16px;
  font-weight: 600;
  line-height: 1.4;
}
.wt-settings-lead {
  margin: 6px 0 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  line-height: 1.65;
}
.wt-settings-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.wt-settings-label {
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.5;
}
.wt-settings-hint {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 1.6;
}
.wt-settings-textarea {
  box-sizing: border-box;
  width: 100%;
  min-height: 132px;
  resize: vertical;
  padding: 10px 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  line-height: 1.65;
  outline: none;
}
.wt-settings-textarea::placeholder {
  color: var(--dsw-alias-label-secondary);
  opacity: 0.75;
}
.wt-settings-textarea:focus-visible {
  border-color: var(--dsw-alias-brand-primary);
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 1px;
}
.wt-settings-textarea:disabled {
  opacity: 0.6;
  cursor: default;
}
.wt-settings-meta {
  display: flex;
  justify-content: flex-end;
}
.wt-settings-counter {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 1.5;
  font-variant-numeric: tabular-nums;
}
.wt-settings-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  padding-top: 2px;
}
.wt-settings-save {
  appearance: none;
  min-height: 32px;
  padding: 6px 16px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  line-height: 1.5;
  cursor: pointer;
}
.wt-settings-save:hover:not(:disabled) {
  border-color: var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-brand-primary);
}
.wt-settings-save:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 2px;
}
.wt-settings-save:disabled {
  opacity: 0.4;
  cursor: default;
}
.wt-settings-saved {
  color: var(--dsw-alias-state-success-primary);
  font-size: 12px;
  line-height: 1.5;
}
.wt-settings-error {
  margin: 0;
  color: var(--dsw-alias-state-error-primary);
  font-size: 12px;
  line-height: 1.5;
}
.wt-settings-note {
  margin: 4px 0 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 1.65;
}
.wt-settings-notice {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  line-height: 1.6;
}
`

    /**
     * One shared headline source for every mounted hero. A mount always asks
     * the host for the current prompt's line (cheap while the host cache is
     * warm); an external prompt change invalidates it immediately.
     */
    function createHeadlineStore() {
      let snapshot = { status: 'idle', headline: '' }
      const listeners = new Set()
      let generation = 0
      let controller = null
      let mounted = 0
      let disposed = false

      function publish(next) {
        const merged = { ...snapshot, ...next }
        if (merged.status === snapshot.status && merged.headline === snapshot.headline) return
        snapshot = merged
        for (const listener of [...listeners]) {
          try {
            listener()
          } catch (error) {
            console.warn('[welcome-tagline] listener failed:', error)
          }
        }
      }

      async function start(clearHeadline) {
        if (disposed) return
        const current = ++generation
        if (controller !== null) controller.abort()
        controller = new AbortController()
        if (clearHeadline || snapshot.headline === '') {
          publish({ status: 'loading', headline: '' })
        } else {
          publish({ status: 'refreshing' })
        }
        try {
          const response = await fetch(new URL(ENDPOINT, document.baseURI).href, {
            method: 'GET',
            headers: { accept: 'application/json' },
            cache: 'no-store',
            credentials: 'same-origin',
            signal: controller.signal,
          })
          const payload = await response.json().catch(() => null)
          const headline = payload !== null && payload.ok === true
            && payload.value !== null && typeof payload.value === 'object'
            && typeof payload.value.headline === 'string'
            ? payload.value.headline.trim()
            : ''
          if (!response.ok || headline === '') {
            const detail = payload !== null && payload.error !== null
              && typeof payload.error === 'object' && typeof payload.error.message === 'string'
              ? payload.error.message
              : `HTTP ${response.status}`
            throw new Error(detail)
          }
          if (current !== generation || disposed) return
          publish({ status: 'ready', headline })
        } catch (error) {
          if (current !== generation || disposed) return
          if (error !== null && typeof error === 'object' && error.name === 'AbortError') return
          console.warn('[welcome-tagline] headline request failed:',
            error instanceof Error ? error.message : String(error))
          if (snapshot.headline !== '') {
            publish({ status: 'ready', headline: snapshot.headline })
          } else {
            publish({ status: 'error', headline: '' })
          }
        }
      }

      return {
        getSnapshot() {
          return snapshot
        },
        subscribe(listener) {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
        mount() {
          mounted += 1
          void start(false)
        },
        unmount() {
          mounted = Math.max(0, mounted - 1)
        },
        invalidate() {
          if (disposed) return
          generation += 1
          if (controller !== null) {
            controller.abort()
            controller = null
          }
          publish({ status: 'idle', headline: '' })
          if (mounted > 0) void start(true)
        },
        retry() {
          if (mounted > 0) void start(false)
        },
        dispose() {
          disposed = true
          generation += 1
          if (controller !== null) {
            controller.abort()
            controller = null
          }
          listeners.clear()
        },
      }
    }

    function WelcomeHero(props) {
      const t = props.t
      const snapshot = React.useSyncExternalStore(store.subscribe, store.getSnapshot)
      const [scope, setScope] = React.useState('unknown')
      const scopeNode = React.useRef(null)

      // The brand-mark slot is shared by main, subagent-sidebar, and Forge
      // review conversations. Only the main occurrence may change its hero;
      // the other occurrences keep the stock DSH fish silhouette below.
      React.useLayoutEffect(() => {
        const node = scopeNode.current
        if (node === null) return
        const root = node.closest('[data-conversation-content]')
        const isMain = root !== null && root.getAttribute('data-conversation-variant') === 'main'
        const next = isMain ? 'main' : 'other'
        setScope(current => current === next ? current : next)
      }, [])

      React.useEffect(() => {
        if (scope !== 'main') return undefined
        store.mount()
        return () => { store.unmount() }
      }, [scope])

      const isMain = scope === 'main'
      let body
      if (!isMain) {
        body = h('svg', {
          className: 'wt-hero-fish',
          width: 34,
          height: (34 * FISH_LOGO_VIEWBOX.height) / FISH_LOGO_VIEWBOX.width,
          viewBox: `0 0 ${FISH_LOGO_VIEWBOX.width} ${FISH_LOGO_VIEWBOX.height}`,
          fill: 'none',
          'aria-hidden': 'true',
        }, h('path', { d: FISH_LOGO_PATH, fill: 'currentColor' }))
      } else if (snapshot.headline !== '') {
        body = h('span', { 'data-welcome-tagline': 'title' }, snapshot.headline)
      } else if (snapshot.status === 'error') {
        body = h('button', {
          type: 'button',
          'data-welcome-tagline': 'retry',
          title: t('heroRetryLabel'),
          'aria-label': t('heroRetryLabel'),
          onClick: () => { store.retry() },
        }, t('heroError'))
      } else {
        body = h('span', {
          'data-welcome-tagline': 'loading',
          role: 'status',
          'aria-live': 'polite',
        }, t('heroLoading'))
      }
      return h('span', {
        ref: scopeNode,
        className: isMain ? 'wt-hero-scope' : 'wt-hero-scope wt-hero-fallback',
        'aria-hidden': isMain ? undefined : 'true',
      }, h('style', null, HERO_CSS), body)
    }

    function PromptSettings(props) {
      const t = props.t
      // Read through wrappers: ConfigForm's methods use `this`, so passing the
      // bare methods to useSyncExternalStore would lose their receiver.
      const subscribeForm = React.useCallback((listener) => form.subscribe(listener), [])
      const readForm = React.useCallback(() => form.getSnapshot(), [])
      const snapshot = React.useSyncExternalStore(subscribeForm, readForm)
      const [draft, setDraft] = React.useState(null)
      const [saving, setSaving] = React.useState(false)
      const [notice, setNotice] = React.useState(null)
      const alive = React.useRef(true)

      React.useEffect(() => {
        alive.current = true
        return () => { alive.current = false }
      }, [])

      const ready = snapshot.status === 'ready'
      const writable = ready && snapshot.writable === true
      const savedPrompt = ready && snapshot.value !== null && typeof snapshot.value === 'object'
        && typeof snapshot.value.prompt === 'string'
        ? snapshot.value.prompt
        : ''
      const value = draft === null ? savedPrompt : draft
      const trimmed = value.trim()
      const empty = trimmed === ''
      const dirty = trimmed !== savedPrompt
      const disabled = !writable || saving
      const showEmpty = draft !== null && empty

      const onChange = (event) => {
        setDraft(event.target.value)
        if (notice !== null) setNotice(null)
      }

      const onSave = async () => {
        if (saving || !writable) return
        if (empty) {
          setNotice({ kind: 'error', key: 'settingsEmpty' })
          return
        }
        setSaving(true)
        setNotice(null)
        try {
          const accepted = await form.set('prompt', trimmed)
          if (!alive.current) return
          if (accepted) {
            setDraft(null)
            setNotice({ kind: 'saved', key: 'settingsSaved' })
          } else {
            setNotice({ kind: 'error', key: 'settingsRejected' })
          }
        } catch (error) {
          console.warn('[welcome-tagline] saving prompt failed:',
            error instanceof Error ? error.message : String(error))
          if (alive.current) setNotice({ kind: 'error', key: 'settingsFailed' })
        } finally {
          if (alive.current) setSaving(false)
        }
      }

      const noticeNode = notice === null
        ? null
        : h('span', {
          className: notice.kind === 'saved' ? 'wt-settings-saved' : 'wt-settings-error',
          role: notice.kind === 'saved' ? 'status' : 'alert',
        }, t(notice.key))

      return h(React.Fragment, null,
        h('style', null, SETTINGS_CSS),
        h('section', { className: 'wt-settings', 'aria-labelledby': 'wt-settings-title' },
          h('div', null,
            h('h2', { id: 'wt-settings-title', className: 'wt-settings-title' }, t('settingsTitle')),
            h('p', { className: 'wt-settings-lead' }, t('settingsLead')),
          ),
          !ready
            ? h('p', { className: 'wt-settings-notice', role: 'status' },
              t(snapshot.status === 'unavailable' ? 'settingsUnavailable' : 'settingsLoading'))
            : h('div', { className: 'wt-settings-body' },
              h('label', { htmlFor: 'wt-settings-prompt', className: 'wt-settings-label' }, t('promptLabel')),
              h('p', { id: 'wt-settings-prompt-hint', className: 'wt-settings-hint' }, t('promptHint')),
              h('textarea', {
                id: 'wt-settings-prompt',
                className: 'wt-settings-textarea',
                value,
                rows: 6,
                maxLength: MAX_PROMPT_CHARS,
                disabled,
                spellCheck: false,
                placeholder: t('promptPlaceholder'),
                'aria-describedby': 'wt-settings-prompt-hint wt-settings-counter',
                'aria-invalid': showEmpty ? 'true' : undefined,
                onChange,
              }),
              h('div', { className: 'wt-settings-meta' },
                h('span', { id: 'wt-settings-counter', className: 'wt-settings-counter' },
                  t('promptCount', { count: value.length, max: MAX_PROMPT_CHARS })),
              ),
              showEmpty ? h('p', { className: 'wt-settings-error', role: 'alert' }, t('settingsEmpty')) : null,
              ready && snapshot.writable !== true
                ? h('p', { className: 'wt-settings-error', role: 'status' }, t('settingsReadOnly'))
                : null,
              h('div', { className: 'wt-settings-actions' },
                h('button', {
                  type: 'button',
                  className: 'wt-settings-save',
                  disabled: disabled || !dirty || empty,
                  onClick: () => { void onSave() },
                }, saving ? t('settingsSaving') : t('settingsSave')),
                noticeNode,
              ),
              h('p', { className: 'wt-settings-note' }, t('settingsNote')),
            ),
        ),
      )
    }

    let store
    let form

    function apply(ctx) {
      const t = ctx.locale.bind(NS)
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'welcome-tagline: dictionaries')

      store = createHeadlineStore()
      form = ctx.configForms.get(ENTRY_ID)

      let lastPrompt
      const syncPrompt = () => {
        const snapshot = form.getSnapshot()
        const prompt = snapshot.status === 'ready' && snapshot.value !== null
          && typeof snapshot.value === 'object' && typeof snapshot.value.prompt === 'string'
          ? snapshot.value.prompt
          : undefined
        if (prompt === undefined) return
        if (lastPrompt === undefined) {
          lastPrompt = prompt
          return
        }
        if (prompt !== lastPrompt) {
          lastPrompt = prompt
          store.invalidate()
        }
      }
      syncPrompt()
      ctx.effect(() => {
        const unsubscribe = form.subscribe(syncPrompt)
        return () => {
          unsubscribe()
          store.dispose()
        }
      }, 'welcome-tagline: prompt sync and cache lifecycle')

      ctx.slots.inject('conversation.hero.brand.mark', () => ctx.slots.register({
        name: 'conversation.hero.brand.mark',
        priority: -100,
        locale: NS,
      }, WelcomeHero))

      ctx.slots.inject('settings.section', () => ctx.slots.register({
        name: 'settings.section',
        id: ENTRY_ID,
        order: 40,
        label: () => t('settingsTitle'),
        locale: NS,
      }, PromptSettings))
    }

    return {
      inject: ['slots', 'configForms', 'locale'],
      apply,
    }
  },
})
