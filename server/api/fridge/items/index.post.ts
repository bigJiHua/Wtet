import { createError, defineEventHandler, readBody } from 'h3'
import { cleanPrice, cleanText, requireAdminPin, requireFamily, useDatabase } from '../../../utils/db'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  requireAdminPin(body?.adminPin)
  const family = requireFamily(body?.familyCode)

  const zoneId = Number(body?.fridgeZoneId)
  if (!zoneId) throw createError({ statusCode: 400, statusMessage: '请选择分区' })

  const db = useDatabase()
  const zone = db.prepare('SELECT * FROM fridge_zones WHERE id = ? AND family_code = ?').get(zoneId, family.code) as any
  if (!zone) throw createError({ statusCode: 404, statusMessage: '分区不存在' })

  const name = cleanText(body?.name, 80)
  if (!name) throw createError({ statusCode: 400, statusMessage: '请输入食材名称' })

  const quantity = body?.quantity !== undefined ? Number(body?.quantity) : 1
  const unit = cleanText(body?.unit, 20) || '个'

  // Check if item already exists in this zone
  const existing = db
    .prepare('SELECT * FROM fridge_items WHERE fridge_zone_id = ? AND name = ?')
    .get(zoneId, name) as any

  if (existing) {
    db.prepare('UPDATE fridge_items SET quantity = quantity + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(quantity, existing.id)
    const item = db.prepare('SELECT * FROM fridge_items WHERE id = ?').get(existing.id)
    return { item, updated: true }
  }

  const result = db
    .prepare('INSERT INTO fridge_items (fridge_zone_id, name, quantity, unit) VALUES (?, ?, ?, ?)')
    .run(zoneId, name, quantity, unit)

  const item = db.prepare('SELECT * FROM fridge_items WHERE id = ?').get(result.lastInsertRowid)
  return { item, updated: false }
})