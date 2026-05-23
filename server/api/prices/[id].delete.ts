import { createError, defineEventHandler, getQuery, getRouterParam } from 'h3'
import { requireAdminPin, requireFamily, useDatabase } from '../../utils/db'

export default defineEventHandler((event) => {
  const query = getQuery(event)
  requireAdminPin(query.adminPin)
  const family = requireFamily(query.familyCode)
  const id = Number(getRouterParam(event, 'id'))

  if (!Number.isInteger(id)) {
    throw createError({ statusCode: 400, statusMessage: '价格 ID 不正确' })
  }

  const result = useDatabase()
    .prepare('DELETE FROM prices WHERE id = ? AND family_code = ?')
    .run(id, family.code)

  if (!result.changes) {
    throw createError({ statusCode: 404, statusMessage: '价格记录不存在' })
  }

  return { ok: true }
})
