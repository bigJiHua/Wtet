import { createError, defineEventHandler, readBody } from 'h3'
import { requireFamily, useDatabase } from '../../utils/db'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const family = requireFamily(body?.familyCode)

  const dishId = Number(body?.dishId)
  const delta = Number(body?.delta) || 0
  const date = String(body?.date || new Date().toISOString().slice(0, 10))

  if (!Number.isInteger(dishId) || dishId <= 0) {
    throw createError({ statusCode: 400, statusMessage: '菜品 ID 不正确' })
  }

  const db = useDatabase()

  // 确认菜品存在且属于该家庭
  const dish = db.prepare(
    'SELECT id FROM dishes WHERE id = ? AND family_code = ?'
  ).get(dishId, family.code) as { id: number } | undefined

  if (!dish) {
    throw createError({ statusCode: 404, statusMessage: '菜品不存在' })
  }

  // 查找今日已有的记录
  const existing = db.prepare(
    'SELECT * FROM daily_menus WHERE family_code = ? AND dish_id = ? AND date = ?'
  ).get(family.code, dishId, date) as {
    id: number; dish_id: number; quantity: number
  } | undefined

  if (delta > 0) {
    // 增加数量
    if (existing) {
      db.prepare(
        'UPDATE daily_menus SET quantity = quantity + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
      ).run(delta, existing.id)
    } else {
      db.prepare(
        'INSERT INTO daily_menus (family_code, dish_id, quantity, date) VALUES (?, ?, ?, ?)'
      ).run(family.code, dishId, delta, date)
    }
  } else if (delta < 0) {
    // 减少数量
    if (!existing) {
      throw createError({ statusCode: 404, statusMessage: '菜品不在今日菜单中' })
    }

    const newQty = existing.quantity + delta
    if (newQty <= 0) {
      db.prepare('DELETE FROM daily_menus WHERE id = ?').run(existing.id)
    } else {
      db.prepare(
        'UPDATE daily_menus SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
      ).run(newQty, existing.id)
    }
  }

  // 返回更新后的记录（含菜品信息）
  const item = db.prepare(`
    SELECT dm.*, d.name, d.image, d.category, d.ingredients, d.method
    FROM daily_menus dm
    LEFT JOIN dishes d ON d.id = dm.dish_id
    WHERE dm.family_code = ? AND dm.dish_id = ? AND dm.date = ?
  `).get(family.code, dishId, date)

  return { item: item || null, removed: !item }
})
