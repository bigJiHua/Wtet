import { defineEventHandler, getQuery } from 'h3'
import { Dish, requireFamily, useDatabase } from '../../utils/db'

export default defineEventHandler((event) => {
  const query = getQuery(event)
  const family = requireFamily(query.familyCode)

  const dishes = useDatabase()
    .prepare('SELECT * FROM dishes WHERE family_code = ? ORDER BY created_at DESC')
    .all(family.code) as Dish[]

  return { dishes }
})
