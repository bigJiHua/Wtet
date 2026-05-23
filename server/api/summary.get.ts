import { defineEventHandler, getQuery } from 'h3'
import { Dish, Price, requireFamily, useDatabase } from '../utils/db'

export default defineEventHandler((event) => {
  const query = getQuery(event)
  const family = requireFamily(query.familyCode)
  const db = useDatabase()
  const today = new Date().toISOString().slice(0, 10)

  const dishes = db
    .prepare('SELECT * FROM dishes WHERE family_code = ? ORDER BY created_at DESC')
    .all(family.code) as Dish[]

  const prices = db
    .prepare('SELECT * FROM prices WHERE family_code = ? ORDER BY date DESC, created_at DESC LIMIT 12')
    .all(family.code) as Price[]

  const todayMenu = db
    .prepare(`
      SELECT dm.*, d.name, d.image, d.category, d.ingredients, d.method
      FROM daily_menus dm
      LEFT JOIN dishes d ON d.id = dm.dish_id
      WHERE dm.family_code = ? AND dm.date = ? AND dm.confirmed = 1
      ORDER BY dm.created_at
    `).all(family.code, today)

  return {
    family,
    dishCount: dishes.length,
    priceCount: prices.length,
    randomDish: dishes.length ? dishes[Math.floor(Math.random() * dishes.length)] : null,
    recentDishes: dishes.slice(0, 4),
    recentPrices: prices,
    todayMenu
  }
})
