import { createError, defineEventHandler, readBody } from 'h3'
import { cleanText, requireAdminPin, requireFamily, useDatabase } from '../../../utils/db'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  requireAdminPin(body?.adminPin)
  const family = requireFamily(body?.familyCode)

  const name = cleanText(body?.name, 40)
  if (!name) throw createError({ statusCode: 400, statusMessage: '请输入分区名称' })
  const side = body?.side === 'right' ? 'right' : 'left'
  const fridge_id = body?.fridge_id ? Number(body.fridge_id) : 0

  const db = useDatabase()
  if (fridge_id > 0) {
    const fridge = db.prepare('SELECT id FROM fridges WHERE id = ? AND family_code = ?').get(fridge_id, family.code)
    if (!fridge) throw createError({ statusCode: 400, statusMessage: '冰箱不存在' })
  }

  const maxOrder = db
    .prepare('SELECT COALESCE(MAX(sort_order), -1) + 1 AS next FROM fridge_zones WHERE fridge_id = ? AND side = ?')
    .get(fridge_id, side) as any

  const result = db
    .prepare('INSERT INTO fridge_zones (fridge_id, family_code, name, side, sort_order) VALUES (?, ?, ?, ?, ?)')
    .run(fridge_id, family.code, name, side, maxOrder.next)

  const zone = db.prepare('SELECT * FROM fridge_zones WHERE id = ?').get(result.lastInsertRowid)
  return { zone }
})