import { defineEventHandler, readBody } from 'h3'
import { requireFamily, useDatabase } from '../../utils/db'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const family = requireFamily(body?.familyCode)
  const date = String(body?.date || new Date().toISOString().slice(0, 10))

  const db = useDatabase()

  // 确认该日期所有菜单项
  const result = db.prepare(`
    UPDATE daily_menus SET confirmed = 1, updated_at = CURRENT_TIMESTAMP
    WHERE family_code = ? AND date = ?
  `).run(family.code, date)

  // 获取已确认的菜单列表
  const items = db.prepare(`
    SELECT dm.*, d.name, d.image, d.category, d.ingredients
    FROM daily_menus dm
    LEFT JOIN dishes d ON d.id = dm.dish_id
    WHERE dm.family_code = ? AND dm.date = ? AND dm.confirmed = 1
    ORDER BY dm.created_at
  `).all(family.code, date)

  return { ok: true, count: result.changes, items }
})
