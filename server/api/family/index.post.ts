import { defineEventHandler, readBody } from 'h3'
import { cleanText, createFamilyCode, useDatabase } from '../../utils/db'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const name = cleanText(body?.name, 40) || '我的小家'
  const db = useDatabase()

  let code = createFamilyCode()
  while (db.prepare('SELECT code FROM families WHERE code = ?').get(code)) {
    code = createFamilyCode()
  }

  db.prepare('INSERT INTO families (code, name) VALUES (?, ?)').run(code, name)

  return {
    code,
    name
  }
})
