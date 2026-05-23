import { createError, defineEventHandler, readBody, getRouterParam } from 'h3'
import { requireAdminPin, useDatabase } from '../../../utils/db'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  requireAdminPin(body?.adminPin)

  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, statusMessage: '缺少分区 ID' })

  const db = useDatabase()
  const existing = db.prepare('SELECT * FROM fridge_zones WHERE id = ?').get(id) as any
  if (!existing) throw createError({ statusCode: 404, statusMessage: '分区不存在' })

  db.prepare('DELETE FROM fridge_zones WHERE id = ?').run(id)
  return { success: true }
})