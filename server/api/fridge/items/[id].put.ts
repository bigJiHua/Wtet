import { createError, defineEventHandler, readBody, getRouterParam } from 'h3'
import { requireAdminPin, useDatabase } from '../../../utils/db'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  requireAdminPin(body?.adminPin)

  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, statusMessage: '缺少物品 ID' })

  const db = useDatabase()
  const existing = db.prepare('SELECT * FROM fridge_items WHERE id = ?').get(id) as any
  if (!existing) throw createError({ statusCode: 404, statusMessage: '物品不存在' })

  // 增量调整：delta 正数入库，负数出库
  if (body?.delta !== undefined) {
    const delta = Number(body.delta)
    if (!Number.isFinite(delta) || delta === 0) throw createError({ statusCode: 400, statusMessage: '调整量无效' })
    const newQty = existing.quantity + delta
    if (newQty < 0) throw createError({ statusCode: 400, statusMessage: `库存不足，当前仅有 ${existing.quantity} 件` })
    db.prepare('UPDATE fridge_items SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(newQty, id)
  }

  // 直接设置数量
  if (body?.quantity !== undefined) {
    const newQty = Number(body.quantity)
    if (newQty < 0) throw createError({ statusCode: 400, statusMessage: '数量不能为负' })
    db.prepare('UPDATE fridge_items SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(newQty, id)
  }

  if (body?.name) {
    db.prepare('UPDATE fridge_items SET name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(body.name, id)
  }

  if (body?.unit) {
    db.prepare('UPDATE fridge_items SET unit = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(body.unit, id)
  }

  const item = db.prepare('SELECT * FROM fridge_items WHERE id = ?').get(id)
  return { item }
})