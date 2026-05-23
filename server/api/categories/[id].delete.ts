import { createError, defineEventHandler, getQuery, getRouterParam } from 'h3'
import { requireAdminPin, requireFamily, useDatabase } from '../../utils/db'

export default defineEventHandler((event) => {
  const id = Number(getRouterParam(event, 'id'))
  const query = getQuery(event)
  requireAdminPin(query.adminPin)
  const family = requireFamily(query.familyCode)

  const db = useDatabase()
  const result = db.prepare('DELETE FROM categories WHERE id = ? AND family_code = ?').run(id, family.code)
  if (!result.changes) {
    throw createError({ statusCode: 404, statusMessage: '分类不存在' })
  }

  return { success: true }
})
