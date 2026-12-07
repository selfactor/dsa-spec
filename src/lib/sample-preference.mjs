import { sampleLanguages } from './sample-languages.mjs'

const storageKey = 'selfactor-dsa-sample-language'

export function bindSamplePreference(doc, browser) {
  const ids = sampleLanguages.map(language => language.id)
  let selected = ids[0]
  try {
    const stored = browser.localStorage.getItem(storageKey)
    if (ids.includes(stored)) selected = stored
  } catch {}

  function render() {
    doc.documentElement.dataset.sampleLanguage = selected
    doc.querySelectorAll('[data-sample-select]').forEach(control => { control.value = selected })
    doc.querySelectorAll('[data-sample-group]').forEach(group => {
      const panels = [...group.querySelectorAll('[data-sample-panel]')]
      const active = panels.find(panel => panel.dataset.samplePanel === selected) ?? panels[0]
      panels.forEach(panel => { panel.hidden = panel !== active })
      group.querySelectorAll('[data-sample-language]').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.sampleLanguage === active.dataset.samplePanel))
      })
    })
    doc.dispatchEvent(new browser.CustomEvent('dsa:sample-language', { detail: selected }))
  }

  function select(value) {
    if (!ids.includes(value)) return
    selected = value
    try { browser.localStorage.setItem(storageKey, selected) } catch {}
    render()
  }

  doc.addEventListener('change', event => {
    if (event.target.matches?.('[data-sample-select]')) select(event.target.value)
  })
  doc.addEventListener('click', event => {
    const button = event.target.closest?.('button[data-sample-language]')
    if (button) select(button.dataset.sampleLanguage)
  })
  doc.addEventListener('astro:before-swap', event => {
    event.newDocument.documentElement.dataset.sampleLanguage = selected
  })
  doc.addEventListener('astro:page-load', render)
  render()
}
