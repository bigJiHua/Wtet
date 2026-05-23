import { createError, defineEventHandler, readBody, getRouterParam } from 'h3'
import { cleanText, requireAdminPin, useDatabase } from '../../../utils/db'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  requireAdminPin(body?.adminPin)

  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, statusMessage: '缺少分区 ID' })

  const db = useDatabase()
  const existing = db.prepare('SELECT * FROM fridge_zones WHERE id = ?').get(id) as any
  if (!existing) throw createError({ statusCode: 404, statusMessage: '分区不存在' })

  const name = cleanText(body?.name, 40)
  if (name) {
    db.prepare('UPDATE fridge_zones SET name = ? WHERE id = ?').run(name, id)
  }

  if (body?.side === 'left' || body?.side === 'right') {
    db.prepare('UPDATE fridge_zones SET side = ? WHERE id = ?').run(body.side, id)
  }

  if (body?.sort_order !== undefined) {
    db.prepare('UPDATE fridge_zones SET sort_order = ? WHERE id = ?').run(Number(body.sort_order), id)
  }

  const zone = db.prepare('SELECT * FROM fridge_zones WHERE id = ?').get(id)
  return { zone }
})