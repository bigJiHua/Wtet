import { createError, defineEventHandler, readBody } from 'h3'
import { cleanText, requireAdminPin, requireFamily, useDatabase } from '../../utils/db'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  requireAdminPin(body?.adminPin)
  const family = requireFamily(body?.familyCode)

  const name = cleanText(body?.name, 40) || '冰箱'
  const type = ['freezer_chest', 'single_door', 'double_door'].includes(body?.type) ? body.type : 'double_door'

  const db = useDatabase()

  // 事务：要么全成功，要么全回滚
  const insertZone = db.prepare(
    'INSERT INTO fridge_zones (fridge_id, family_code, name, side, sort_order) VALUES (?, ?, ?, ?, ?)'
  )

  try {
    db.exec('BEGIN')
    const result = db.prepare('INSERT INTO fridges (family_code, name, type) VALUES (?, ?, ?)').run(family.code, name, type)
    const fridgeId = Number(result.lastInsertRowid)

    if (type === 'double_door') {
      insertZone.run(fridgeId, family.code, '保鲜区', 'left', 0)
      insertZone.run(fridgeId, family.code, '冷藏区', 'left', 1)
      insertZone.run(fridgeId, family.code, '冷冻区', 'right', 0)
      insertZone.run(fridgeId, family.code, '果蔬室', 'right', 1)
    } else {
      insertZone.run(fridgeId, family.code, '储物区', 'left', 0)
    }

    db.exec('COMMIT')

    const fridge = db.prepare('SELECT * FROM fridges WHERE id = ?').get(fridgeId)
    return { fridge }
  } catch (e: any) {
    try { db.exec('ROLLBACK') } catch { /* ignore */ }
    throw createError({ statusCode: 500, statusMessage: e?.message || '创建冰箱失败' })
  }
})
