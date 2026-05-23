import { defineEventHandler, getQuery } from 'h3'
import { requireFamily, useDatabase } from '../../../utils/db'

export default defineEventHandler((event) => {
  const query = getQuery(event)
  const family = requireFamily(query.familyCode)
  const db = useDatabase()

  let items: any[]
  if (query.zoneId) {
    items = db
      .prepare('SELECT * FROM fridge_items WHERE fridge_zone_id = ? ORDER BY name')
      .all(Number(query.zoneId))
  } else if (query.fridge_id) {
    items = db
      .prepare(`
        SELECT i.*, z.name as zone_name, z.side, z.fridge_id
        FROM fridge_items i
        JOIN fridge_zones z ON z.id = i.fridge_zone_id
        WHERE z.fridge_id = ?
        ORDER BY z.side, z.sort_order, i.name
      `)
      .all(Number(query.fridge_id))
  } else {
    items = db
      .prepare(`
        SELECT i.*, z.name as zone_name, z.side, z.fridge_id
        FROM fridge_items i
        JOIN fridge_zones z ON z.id = i.fridge_zone_id
        WHERE z.family_code = ?
        ORDER BY z.side, z.sort_order, i.name
      `)
      .all(family.code)
  }

  return { items }
})