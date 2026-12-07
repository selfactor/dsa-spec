export const specCatalog = [
  {
    slug: 'dsa',
    title: 'Domain Specific Agent',
    description: 'Portable agent packages, thread behavior, and installer controls.',
  },
  {
    slug: 'role',
    title: 'Role',
    description: 'A specification for Selfactor roles is forthcoming.',
    status: 'planned',
  },
]

export function specPath(slug) {
  return `/${slug}/`
}
