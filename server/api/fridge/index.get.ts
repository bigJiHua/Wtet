import { defineEventHandler, getQuery } from 'h3'
import { requireFamily, useDatabase } from '../../utils/db'

export default defineEventHandler((event) => {
  const query = getQuery(event)
  const family = requireFamily(query.familyCode)
  const db = useDatabase()

  const fridges = db
    .prepare('SELECT * FROM fridges WHERE family_code = ? ORDER BY created_at')
    .all(family.code) as any[]

  const result = fridges.map(fridge => {
    const zones = db
      .prepare(`
        SELECT z.*, COUNT(i.id) as item_count
        FROM fridge_zones z
        LEFT JOIN fridge_items i ON i.fridge_zone_id = z.id
        WHERE z.fridge_id = ?
        GROUP BY z.id
        ORDER BY z.side, z.sort_order
      `)
      .all(fridge.id) as any[]

    const itemCount = zones.reduce((sum: number, z: any) => sum + (z.item_count || 0), 0)

    return { ...fridge, zones, itemCount }
  })

  return { fridges: result }
})