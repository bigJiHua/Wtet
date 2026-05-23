import { createError, defineEventHandler, readBody } from 'h3'
import { cleanText, requireAdminPin, requireFamily, useDatabase } from '../../utils/db'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  requireAdminPin(body?.adminPin)
  const family = requireFamily(body?.familyCode)

  const name = cleanText(body?.name, 20)
  const type = String(body?.type || 'dish')

  if (!name) {
    throw createError({ statusCode: 400, statusMessage: '分类名不能为空' })
  }

  const db = useDatabase()

  // 检查重复
  const existing = db.prepare('SELECT id FROM categories WHERE family_code = ? AND type = ? AND name = ?').get(family.code, type, name)
  if (existing) {
    throw createError({ statusCode: 409, statusMessage: '分类已存在' })
  }

  // 获取最大 sort_order
  const max = db.prepare('SELECT MAX(sort_order) as m FROM categories WHERE family_code = ? AND type = ?').get(family.code, type) as { m: number | null }
  const sortOrder = (max?.m ?? -1) + 1

  const result = db.prepare('INSERT INTO categories (family_code, type, name, sort_order) VALUES (?, ?, ?, ?)').run(family.code, type, name, sortOrder)

  return { id: Number(result.lastInsertRowid), name, sort_order: sortOrder }
})
