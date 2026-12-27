const categoryColors = ['blue', 'green', 'orange', 'yellow', 'teal']

export function getCategoryColor(id) {
  const numericId = Number(id)
  if (!Number.isSafeInteger(numericId)) return categoryColors[0]
  return categoryColors[Math.abs(numericId) % categoryColors.length]
}
