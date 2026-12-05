export const stages = ['idea', 'pre-launch', 'beta', 'mvp', 'live']
export const types = ['saas', 'ai', 'developer tool', 'mobile app', 'web app', 'open source', 'other']
export const objectives = ['feedback', 'beta testers', 'discovery', 'customer acquisition', 'editorial exposure']
const prices = {
  free: 'Free submission',
  free_queue: 'Free submission with a queue',
  freemium: 'Free route with paid upgrades',
  paid: 'Paid submission or access',
  editorial: 'Editorial application · fee unverified',
  community: 'Community participation',
  unknown: 'Submission terms unverified',
}
const labels = { saas: 'SaaS', ai: 'AI', mvp: 'MVP' }
const label = (value) => labels[value] ?? value[0].toUpperCase() + value.slice(1)

export function safeUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null
  } catch {
    return null
  }
}

export function recommend(records, filters = {}) {
  const { stage, type, budget, objective, category, q = '' } = filters
  const tokens = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const results = []
  for (const record of records) {
    if (stage && record.eligible_product_stages && !record.eligible_product_stages.includes(stage)) continue
    if (type && record.supported_product_types && !record.supported_product_types.includes(type)) continue
    if (budget === 'free' && record.free_submission !== true) continue
    if (budget === 'paid' && !['paid', 'freemium', 'free_queue'].includes(record.submission_model)) continue
    if (category && record.category !== category) continue
    if (objective && !record.objectives.includes(objective)) continue
    const searchable = [record.name, record.website, record.category, record.audience, record.description, ...record.objectives].join(' ').toLowerCase()
    if (!tokens.every((token) => searchable.includes(token))) continue
    const strong = record.verification_status === 'verified' && !record.eligibility_note && !record.supported_regions?.some(region => region !== 'global')
      && (!stage || Boolean(record.eligible_product_stages))
      && (!type || Boolean(record.supported_product_types))
    const reasons = [
      stage && record.eligible_product_stages && `stage fit: ${label(stage)}`,
      type && record.supported_product_types && `product fit: ${label(type)}`,
      objective && `use case: ${objective}`,
      budget === 'free' && 'documented free route',
    ].filter(Boolean)
    results.push({ record, strong, reason: reasons.join(' · ') || record.best_use_case })
  }
  return results.sort((a, b) => Number(b.strong) - Number(a.strong) || a.record.name.localeCompare(b.record.name, 'en'))
}

function element(tag, value, className) {
  const node = document.createElement(tag)
  if (value) node.textContent = value
  if (className) node.className = className
  return node
}

function addLink(container, title, value) {
  const href = safeUrl(value)
  if (!href) return
  const anchor = element('a', title)
  anchor.href = href
  container.append(anchor)
}

function card({ record, strong, reason }) {
  const article = element('article', null, strong ? 'card strong' : 'card')
  const cost = record.price_usd > 0 ? ` · USD ${record.price_usd}` : ''
  const eligibility = record.eligible_product_stages?.map(label).join(', ') ?? 'Check official eligibility'
  const regions = record.supported_regions?.join(', ')
  const links = element('div', null, 'links')
  addLink(links, 'Official site', record.website)
  addLink(links, 'Submission route', record.submission_url)
  record.evidence_urls.forEach((url, index) => addLink(links, index ? `Evidence ${index + 1}` : 'Evidence', url))
  article.append(
    element('p', strong ? 'Strong match' : 'Check terms', 'badge'),
    element('h3', record.name),
    element('p', record.category, 'support'),
    element('p', reason),
    element('p', prices[record.submission_model] + cost),
    element('p', record.pricing_notes, 'support'),
    element('p', `Eligibility · ${eligibility}${regions ? ` · ${regions}` : ''}`, 'support'),
    element('p', record.submission_requirements),
    element('p', record.limitations ?? 'Check the official route for restrictions.'),
    element('p', `Evidence checked ${record.last_checked}`, 'support'),
    links,
  )
  return article
}

async function start() {
  const form = document.querySelector('#filters')
  const output = document.querySelector('#channels')
  const status = document.querySelector('#status')
  try {
    const response = await fetch('data/platforms.json')
    if (!response.ok) throw new Error('Data unavailable')
    const records = await response.json()
    const categories = [...new Set(records.map((record) => record.category))].sort()
    for (const [key, values] of Object.entries({ stage: stages, type: types, objective: objectives, category: categories })) {
      for (const value of values) form.elements[key].add(new Option(label(value), value))
    }

    function readUrl() {
      const params = new URLSearchParams(location.search)
      for (const field of form.querySelectorAll('input, select')) {
        const value = params.get(field.name) ?? ''
        field.value = field.type === 'search' ? value.slice(0, 120) : value
        if (field.tagName === 'SELECT' && field.selectedIndex < 0) field.value = ''
      }
    }

    function render() {
      const filters = Object.fromEntries(new FormData(form))
      const results = recommend(records, filters)
      output.replaceChildren(...results.map(card))
      status.textContent = results.length
        ? `${results.length} channels · ${results.filter((result) => result.strong).length} strong matches`
        : 'No channels match these filters. Try clearing one filter or broadening your search.'
    }

    function update() {
      const params = new URLSearchParams()
      for (const [key, value] of new FormData(form)) if (value) params.set(key, value)
      history.replaceState(null, '', location.pathname + (params.size ? `?${params}` : '') + location.hash)
      render()
    }

    readUrl()
    render()
    form.addEventListener('input', update)
    form.addEventListener('submit', (event) => event.preventDefault())
    form.addEventListener('reset', () => setTimeout(update, 0))
    window.addEventListener('popstate', () => { readUrl(); render() })
  } catch {
    status.textContent = 'The directory could not load. Reload the page or try the dataset links above.'
  }
}

if (typeof document !== 'undefined') start()
