import { createError, defineEventHandler, readBody, getRouterParam } from 'h3'
import { cleanText, requireAdminPin, useDatabase } from '../../utils/db'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  requireAdminPin(body?.adminPin)
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, statusMessage: '缺少冰箱 ID' })

  const db = useDatabase()
  const existing = db.prepare('SELECT * FROM fridges WHERE id = ?').get(id) as any
  if (!existing) throw createError({ statusCode: 404, statusMessage: '冰箱不存在' })

  if (body?.name) db.prepare('UPDATE fridges SET name = ? WHERE id = ?').run(cleanText(body.name, 40), id)
  if (body?.type && ['freezer_chest', 'single_door', 'double_door'].includes(body.type)) {
    db.prepare('UPDATE fridges SET type = ? WHERE id = ?').run(body.type, id)
  }

  const fridge = db.prepare('SELECT * FROM fridges WHERE id = ?').get(id)
  return { fridge }
})