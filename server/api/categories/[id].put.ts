import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import { cleanText, requireAdminPin, requireFamily, useDatabase } from '../../utils/db'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  const body = await readBody(event)
  requireAdminPin(body?.adminPin)
  const family = requireFamily(body?.familyCode)

  const db = useDatabase()

  if (body.sort_order !== undefined) {
    const result = db.prepare('UPDATE categories SET sort_order = ? WHERE id = ? AND family_code = ?').run(body.sort_order, id, family.code)
    if (!result.changes) {
      throw createError({ statusCode: 404, statusMessage: '分类不存在' })
    }
    return { success: true }
  }

  const name = cleanText(body?.name, 20)
  if (!name) {
    throw createError({ statusCode: 400, statusMessage: '分类名不能为空' })
  }

  const duplicate = db.prepare('SELECT id FROM categories WHERE family_code = ? AND type = ? AND name = ? AND id != ?').get(family.code, body.type || 'dish', name, id)
  if (duplicate) {
    throw createError({ statusCode: 409, statusMessage: '分类名已存在' })
  }

  const result = db.prepare('UPDATE categories SET name = ? WHERE id = ? AND family_code = ?').run(name, id, family.code)
  if (!result.changes) {
    throw createError({ statusCode: 404, statusMessage: '分类不存在' })
  }

  return { success: true }
})
