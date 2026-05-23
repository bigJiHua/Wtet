import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import { cleanText, requireAdminPin, requireFamily, useDatabase } from '../../utils/db'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  requireAdminPin(body?.adminPin)
  const family = requireFamily(body?.familyCode)
  const id = Number(getRouterParam(event, 'id'))

  if (!Number.isInteger(id)) {
    throw createError({ statusCode: 400, statusMessage: '菜品 ID 不正确' })
  }

  const name = cleanText(body?.name, 80)
  if (!name) {
    throw createError({ statusCode: 400, statusMessage: '请输入菜品名称' })
  }

  const result = useDatabase().prepare(`
    UPDATE dishes
    SET name = ?, image = ?, category = ?, ingredients = ?, method = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ? AND family_code = ?
  `).run(
    name,
    cleanText(body?.image, 500),
    cleanText(body?.category, 40),
    cleanText(body?.ingredients, 1200),
    cleanText(body?.method, 2400),
    id,
    family.code
  )

  if (!result.changes) {
    throw createError({ statusCode: 404, statusMessage: '菜品不存在' })
  }

  return { ok: true }
})
