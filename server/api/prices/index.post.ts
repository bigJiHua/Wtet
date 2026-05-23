import { createError, defineEventHandler, readBody } from 'h3'
import { cleanPrice, cleanText, requireAdminPin, requireFamily, useDatabase } from '../../utils/db'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  requireAdminPin(body?.adminPin)
  const family = requireFamily(body?.familyCode)

  const ingredientName = cleanText(body?.ingredientName, 80)
  if (!ingredientName) {
    throw createError({ statusCode: 400, statusMessage: '请输入食材名称' })
  }

  const date = cleanText(body?.date, 10) || new Date().toISOString().slice(0, 10)
  const db = useDatabase()
  const result = db.prepare(`
    INSERT INTO prices (family_code, ingredient_name, category, price, unit, market, date)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    family.code,
    ingredientName,
    cleanText(body?.category, 40),
    cleanPrice(body?.price),
    cleanText(body?.unit, 20) || '元/斤',
    cleanText(body?.market, 60) || '本地市场',
    date
  )

  const price = db.prepare('SELECT * FROM prices WHERE id = ?').get(result.lastInsertRowid)
  return { price }
})
