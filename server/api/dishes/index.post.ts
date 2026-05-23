import { createError, defineEventHandler, readBody } from 'h3'
import { cleanText, requireAdminPin, requireFamily, useDatabase } from '../../utils/db'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  requireAdminPin(body?.adminPin)
  const family = requireFamily(body?.familyCode)

  const name = cleanText(body?.name, 80)
  if (!name) {
    throw createError({ statusCode: 400, statusMessage: '请输入菜品名称' })
  }

  const db = useDatabase()
  const result = db.prepare(`
    INSERT INTO dishes (family_code, name, image, category, ingredients, method, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
  `).run(
    family.code,
    name,
    cleanText(body?.image, 500),
    cleanText(body?.category, 40),
    cleanText(body?.ingredients, 1200),
    cleanText(body?.method, 2400)
  )

  const dish = db.prepare('SELECT * FROM dishes WHERE id = ?').get(result.lastInsertRowid)
  return { dish }
})
