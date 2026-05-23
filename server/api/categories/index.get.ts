import { defineEventHandler, getQuery } from 'h3'
import { Category, requireFamily, useDatabase } from '../../utils/db'

export default defineEventHandler((event) => {
  const query = getQuery(event)
  const family = requireFamily(query.familyCode)
  const type = String(query.type || 'dish')

  const categories = useDatabase()
    .prepare('SELECT id, name, sort_order FROM categories WHERE family_code = ? AND type = ? ORDER BY sort_order, id')
    .all(family.code, type) as Category[]

  return { categories }
})
