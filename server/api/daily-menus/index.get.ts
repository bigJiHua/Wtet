import { defineEventHandler, getQuery } from 'h3'
import { requireFamily, useDatabase } from '../../utils/db'

export default defineEventHandler((event) => {
  const query = getQuery(event)
  const family = requireFamily(query.familyCode)
  const date = String(query.date || new Date().toISOString().slice(0, 10))
  const confirmed = query.confirmed

  let sql = `
    SELECT dm.*, d.name, d.image, d.category, d.ingredients, d.method
    FROM daily_menus dm
    LEFT JOIN dishes d ON d.id = dm.dish_id
    WHERE dm.family_code = ? AND dm.date = ?
  `
  const params: any[] = [family.code, date]

  if (confirmed === '1') {
    sql += ' AND dm.confirmed = 1'
  } else if (confirmed === '0') {
    sql += ' AND dm.confirmed = 0'
  }

  sql += ' ORDER BY dm.created_at'

  const items = useDatabase().prepare(sql).all(...params)

  return { items }
})