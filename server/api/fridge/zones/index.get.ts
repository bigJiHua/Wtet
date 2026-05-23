import { defineEventHandler, getQuery } from 'h3'
import { requireFamily, useDatabase } from '../../../utils/db'

export default defineEventHandler((event) => {
  const query = getQuery(event)
  const family = requireFamily(query.familyCode)

  const db = useDatabase()
  let sql = `
    SELECT z.*, COUNT(i.id) as item_count
    FROM fridge_zones z
    LEFT JOIN fridge_items i ON i.fridge_zone_id = z.id
    WHERE z.family_code = ?
  `
  const params: any[] = [family.code]

  if (query.fridge_id) {
    sql += ' AND z.fridge_id = ?'
    params.push(Number(query.fridge_id))
  }

  sql += ' GROUP BY z.id ORDER BY z.side, z.sort_order'

  const zones = db.prepare(sql).all(...params)

  return { zones }
})