import { createError, defineEventHandler, getQuery, getRouterParam } from 'h3'
import { requireFamily, useDatabase } from '../../utils/db'

export default defineEventHandler((event) => {
  const id = Number(getRouterParam(event, 'id'))
  const query = getQuery(event)
  const family = requireFamily(query.familyCode)

  if (!Number.isInteger(id) || id <= 0) {
    throw createError({ statusCode: 400, statusMessage: '记录 ID 不正确' })
  }

  const result = useDatabase()
    .prepare('DELETE FROM daily_menus WHERE id = ? AND family_code = ?')
    .run(id, family.code as string)

  if (!result.changes) {
    throw createError({ statusCode: 404, statusMessage: '记录不存在' })
  }

  return { ok: true }
})
