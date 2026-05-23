import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import { cleanPrice, cleanText, requireAdminPin, requireFamily, useDatabase } from '../../utils/db'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  requireAdminPin(body?.adminPin)
  const family = requireFamily(body?.familyCode)
  const id = Number(getRouterParam(event, 'id'))

  if (!Number.isInteger(id)) {
    throw createError({ statusCode: 400, statusMessage: '价格 ID 不正确' })
  }

  const ingredientName = cleanText(body?.ingredientName, 80)
  if (!ingredientName) {
    throw createError({ statusCode: 400, statusMessage: '请输入食材名称' })
  }

  const result = useDatabase().prepare(`
    UPDATE prices
    SET ingredient_name = ?, category = ?, price = ?, unit = ?, market = ?, date = ?
    WHERE id = ? AND family_code = ?
  `).run(
    ingredientName,
    cleanText(body?.category, 40),
    cleanPrice(body?.price),
    cleanText(body?.unit, 20) || '元/斤',
    cleanText(body?.market, 60) || '本地市场',
    cleanText(body?.date, 10) || new Date().toISOString().slice(0, 10),
    id,
    family.code
  )

  if (!result.changes) {
    throw createError({ statusCode: 404, statusMessage: '价格记录不存在' })
  }

  return { ok: true }
})
