import api from './api.js'

function getCategory(data) {
  if (
    !data
    || data.success !== true
    || !data.category
    || !Number.isSafeInteger(data.category.id)
    || typeof data.category.name !== 'string'
  ) {
    throw new Error('The Notes API returned an unexpected category response.')
  }

  return data.category
}

function isCategory(category) {
  return Boolean(
    category
    && typeof category === 'object'
    && Number.isSafeInteger(category.id)
    && typeof category.name === 'string',
  )
}

export async function getCategories() {
  const { data } = await api.get('/categories')
  if (
    !data
    || data.success !== true
    || !Array.isArray(data.categories)
    || data.count !== data.categories.length
    || !data.categories.every(isCategory)
  ) {
    throw new Error('The Notes API returned an unexpected categories response.')
  }

  return data.categories
}

export async function createCategory(name) {
  const { data } = await api.post('/categories', { name })
  return getCategory(data)
}

export async function renameCategory(id, name) {
  const { data } = await api.put(`/categories/${encodeURIComponent(id)}`, { name })
  return getCategory(data)
}

export async function deleteCategory(id) {
  const { data } = await api.delete(`/categories/${encodeURIComponent(id)}`)
  if (!data || data.success !== true) {
    throw new Error('The Notes API returned an unexpected category deletion response.')
  }
}
