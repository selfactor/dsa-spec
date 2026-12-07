import { sampleLanguages } from './sample-languages.mjs'

const getLanguage = node => {
  if (node.tagName !== 'pre') return undefined
  const lang = node.properties?.dataLanguage ??
    node.children.find(child => child.tagName === 'code')?.properties?.className
      ?.find(name => name.startsWith('language-'))?.slice('language-'.length)
  return sampleLanguages.find(language => language.id === lang)
}

const text = value => ({ type: 'text', value })
const element = (tagName, properties, children) => ({ type: 'element', tagName, properties, children })

export default function rehypeSamples() {
  const [first, ...rest] = sampleLanguages
  const languages = rest.filter(language => language.id !== 'json')
  return tree => {
    function walk(parent) {
      if (!parent.children || parent.properties?.className?.includes('fv')) return
      for (let index = 0; index < parent.children.length; index++) {
        const node = parent.children[index]
        if (getLanguage(node) !== first) {
          walk(node)
          continue
        }

        const matches = [node]
        let next = index + 1
        for (const language of [...languages, sampleLanguages.at(-1)]) {
          while (parent.children[next]?.type === 'text' && !parent.children[next].value.trim()) next++
          if (getLanguage(parent.children[next] ?? {}) !== language) break
          matches.push(parent.children[next++])
        }
        if (matches.length < languages.length + 1) continue
        const panels = matches.map((pre, i) => element('div', {
          dataSamplePanel: sampleLanguages[i].id,
        }, [element('p', { className: ['sample-label'] }, [text(sampleLanguages[i].label)]), pre]))
        const buttons = matches.map((_, i) => element('button', {
          type: 'button', dataSampleLanguage: sampleLanguages[i].id,
          ariaPressed: String(i === 0),
        }, [text(sampleLanguages[i].label)]))
        const controls = element('div', {
          className: ['sample-tabs'], role: 'group', ariaLabel: 'Code language',
        }, buttons)
        parent.children.splice(index, next - index, element('div', { dataSampleGroup: '' }, [controls, ...panels]))
      }
    }
    walk(tree)
  }
}
