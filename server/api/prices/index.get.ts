import { defineEventHandler, getQuery } from 'h3'
import { Price, requireFamily, useDatabase } from '../../utils/db'

export default defineEventHandler((event) => {
  const query = getQuery(event)
  const family = requireFamily(query.familyCode)

  const prices = useDatabase()
    .prepare('SELECT * FROM prices WHERE family_code = ? ORDER BY date DESC, created_at DESC')
    .all(family.code) as Price[]

  return { prices }
})
