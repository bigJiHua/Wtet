import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { createError } from 'h3'
import { useRuntimeConfig } from '#imports'

export type Family = {
  code: string
  name: string
  created_at: string
}

export type Dish = {
  id: number
  family_code: string
  name: string
  image: string
  category: string
  ingredients: string
  method: string
  created_at: string
  updated_at: string
}

export type Price = {
  id: number
  family_code: string
  ingredient_name: string
  category: string
  price: number
  unit: string
  market: string
  date: string
  created_at: string
}

export type Category = {
  id: number
  family_code: string
  type: 'dish' | 'prices'
  name: string
  sort_order: number
  created_at: string
}

export type DailyMenu = {
  id: number
  family_code: string
  dish_id: number
  quantity: number
  date: string
  confirmed: number
  created_at: string
  updated_at: string
}

const dbPath = join(process.cwd(), 'data', 'today-eat.sqlite')

let database: DatabaseSync | undefined

export function useDatabase() {
  if (database) return database

  mkdirSync(dirname(dbPath), { recursive: true })
  database = new DatabaseSync(dbPath)
  database.exec('PRAGMA journal_mode = WAL')
  database.exec('PRAGMA foreign_keys = ON')
  migrate(database)
  seed(database)
  return database
}

function migrate(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS families (
      code TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS dishes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      family_code TEXT NOT NULL,
      name TEXT NOT NULL,
      image TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT '',
      ingredients TEXT NOT NULL DEFAULT '',
      method TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (family_code) REFERENCES families(code) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS prices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      family_code TEXT NOT NULL,
      ingredient_name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT '',
      price REAL NOT NULL,
      unit TEXT NOT NULL DEFAULT '元/斤',
      market TEXT NOT NULL DEFAULT '本地市场',
      date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (family_code) REFERENCES families(code) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_dishes_family ON dishes(family_code, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_prices_family ON prices(family_code, date DESC, created_at DESC);

    CREATE TABLE IF NOT EXISTS daily_menus (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      family_code TEXT NOT NULL,
      dish_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      confirmed INTEGER NOT NULL DEFAULT 0,
      date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (family_code) REFERENCES families(code) ON DELETE CASCADE,
      FOREIGN KEY (dish_id) REFERENCES dishes(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_daily_menus_family_date ON daily_menus(family_code, date, created_at);

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      family_code TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('dish','prices')),
      name TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (family_code) REFERENCES families(code) ON DELETE CASCADE,
      UNIQUE(family_code, type, name)
    );

    CREATE INDEX IF NOT EXISTS idx_categories_family_type ON categories(family_code, type, sort_order);

    CREATE TABLE IF NOT EXISTS fridges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      family_code TEXT NOT NULL,
      name TEXT NOT NULL DEFAULT '冰箱',
      type TEXT NOT NULL DEFAULT 'double_door' CHECK(type IN ('freezer_chest','single_door','double_door')),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (family_code) REFERENCES families(code) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS fridge_zones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fridge_id INTEGER NOT NULL DEFAULT 0,
      family_code TEXT NOT NULL,
      name TEXT NOT NULL,
      side TEXT NOT NULL DEFAULT 'left' CHECK(side IN ('left','right','none')),
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (fridge_id) REFERENCES fridges(id) ON DELETE CASCADE,
      FOREIGN KEY (family_code) REFERENCES families(code) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS fridge_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fridge_zone_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      quantity REAL NOT NULL DEFAULT 0,
      unit TEXT NOT NULL DEFAULT '个',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (fridge_zone_id) REFERENCES fridge_zones(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_fridge_items_zone ON fridge_items(fridge_zone_id);
  `)

  try {
    db.exec('ALTER TABLE daily_menus ADD COLUMN confirmed INTEGER NOT NULL DEFAULT 0')
  } catch {
    // column already exists
  }
}

function seed(db: DatabaseSync) {
  const existing = db.prepare('SELECT code FROM families WHERE code = ?').get('HOME2026')
  if (existing) return

  db.prepare('INSERT INTO families (code, name) VALUES (?, ?)').run('HOME2026', '我的小家')

  // 插入默认分类
  const cat = db.prepare('INSERT INTO categories (family_code, type, name, sort_order) VALUES (?, ?, ?, ?)')
  const dishCats = ['荤菜', '素菜', '汤类', '主食', '小食']
  dishCats.forEach((name, i) => cat.run('HOME2026', 'dish', name, i))
  const priceCats = ['蔬菜', '肉类', '水产', '蛋奶', '调料', '水果']
  priceCats.forEach((name, i) => cat.run('HOME2026', 'prices', name, i))

  const dish = db.prepare(`
    INSERT INTO dishes (family_code, name, image, category, ingredients, method)
    VALUES (?, ?, ?, ?, ?, ?)
  `)
  dish.run(
    'HOME2026',
    '番茄鸡蛋面',
    'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=900&q=80',
    '主食',
    '番茄 2 个，鸡蛋 2 个，面条 200g，小葱 1 根，盐适量。',
    '番茄炒出汁，加入清水煮开；下面条煮至八分熟，淋入蛋液，最后用盐和葱花调味。'
  )
  dish.run(
    'HOME2026',
    '清炒西兰花',
    'https://images.unsplash.com/photo-1459411621453-7b03977f4bfc?auto=format&fit=crop&w=900&q=80',
    '素菜',
    '西兰花 1 颗，蒜 3 瓣，蚝油 1 勺，盐少许。',
    '西兰花焯水 40 秒；热锅下蒜末爆香，倒入西兰花快炒，加蚝油和盐调味。'
  )
  dish.run(
    'HOME2026',
    '土豆炖牛腩',
    'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=900&q=80',
    '荤菜',
    '牛腩 500g，土豆 2 个，胡萝卜 1 根，姜片 4 片，生抽 2 勺。',
    '牛腩焯水后煸香，加入调味和热水炖 50 分钟，再放土豆胡萝卜炖至软糯。'
  )

  const today = new Date().toISOString().slice(0, 10)
  const price = db.prepare(`
    INSERT INTO prices (family_code, ingredient_name, category, price, unit, market, date)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `)

  [
    ['西兰花', '蔬菜', 5.8, '元/斤', '社区菜场'],
    ['番茄', '蔬菜', 4.2, '元/斤', '社区菜场'],
    ['土豆', '蔬菜', 2.6, '元/斤', '社区菜场'],
    ['牛腩', '肉类', 42.0, '元/斤', '社区菜场'],
    ['鸡蛋', '蛋奶', 6.5, '元/斤', '社区菜场']
  ].forEach(([name, category, value, unit, market]) => {
    price.run('HOME2026', name, category, value, unit, market, today)
  })

  // 种子数据：冰箱
  let defaultFridge = db.prepare('SELECT id FROM fridges WHERE family_code = ?').get('HOME2026') as any
  if (!defaultFridge) {
    db.prepare('INSERT INTO fridges (family_code, name, type) VALUES (?, ?, ?)').run('HOME2026', '双门冰箱', 'double_door')
    defaultFridge = db.prepare('SELECT id FROM fridges WHERE family_code = ?').get('HOME2026') as any
  }

  const zone = db.prepare('INSERT INTO fridge_zones (fridge_id, family_code, name, side, sort_order) VALUES (?, ?, ?, ?, ?)')
  const existingZones = db.prepare('SELECT COUNT(*) as cnt FROM fridge_zones WHERE family_code = ?').get('HOME2026') as any
  if (!existingZones || existingZones.cnt === 0) {
    zone.run(defaultFridge.id, 'HOME2026', '保鲜区', 'left', 0)
    zone.run(defaultFridge.id, 'HOME2026', '冷藏区', 'left', 1)
    zone.run(defaultFridge.id, 'HOME2026', '冷冻区', 'right', 0)
    zone.run(defaultFridge.id, 'HOME2026', '果蔬室', 'right', 1)

    const item = db.prepare('INSERT INTO fridge_items (fridge_zone_id, name, quantity, unit) VALUES (?, ?, ?, ?)')
    const z1 = db.prepare('SELECT id FROM fridge_zones WHERE family_code = ? AND name = ?').get('HOME2026', '保鲜区') as any
    const z2 = db.prepare('SELECT id FROM fridge_zones WHERE family_code = ? AND name = ?').get('HOME2026', '冷藏区') as any
    const z3 = db.prepare('SELECT id FROM fridge_zones WHERE family_code = ? AND name = ?').get('HOME2026', '冷冻区') as any
    const z4 = db.prepare('SELECT id FROM fridge_zones WHERE family_code = ? AND name = ?').get('HOME2026', '果蔬室') as any

    if (z1 && z2 && z3 && z4) {
      item.run(z1.id, '鸡蛋', 12, '个')
      item.run(z1.id, '牛奶', 1, '盒')
      item.run(z1.id, '豆腐', 2, '块')
      item.run(z2.id, '番茄', 5, '个')
      item.run(z2.id, '西兰花', 1, '颗')
      item.run(z2.id, '土豆', 3, '个')
      item.run(z3.id, '鸡胸肉', 2, '块')
      item.run(z3.id, '水饺', 1, '袋')
      item.run(z4.id, '苹果', 6, '个')
      item.run(z4.id, '香蕉', 4, '根')
    }
  }

  // 为已有的旧数据追加 fridge_id
  db.prepare('UPDATE fridge_zones SET fridge_id = ? WHERE fridge_id = 0 AND family_code = ?')
    .run(defaultFridge.id, 'HOME2026')
}

export function createFamilyCode() {
  const suffix = Math.random().toString(36).slice(2, 7).toUpperCase()
  const stamp = Date.now().toString(36).slice(-5).toUpperCase()
  return `FAM-${stamp}-${suffix}`
}

export function requireFamily(code: unknown) {
  const familyCode = String(code || '').trim()
  if (!familyCode) {
    throw createError({ statusCode: 400, statusMessage: '缺少家庭码' })
  }

  const family = useDatabase()
    .prepare('SELECT code, name, created_at FROM families WHERE code = ?')
    .get(familyCode) as Family | undefined

  if (!family) {
    throw createError({ statusCode: 404, statusMessage: '家庭码不存在' })
  }

  return family
}

export function requireAdminPin(pin: unknown) {
  const config = useRuntimeConfig()
  if (String(pin || '') !== config.adminPin) {
    throw createError({ statusCode: 403, statusMessage: '管理员 PIN 不正确' })
  }
}

export function cleanText(value: unknown, maxLength = 500) {
  return String(value ?? '').trim().slice(0, maxLength)
}

export function cleanPrice(value: unknown) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw createError({ statusCode: 400, statusMessage: '价格必须大于 0' })
  }
  return Math.round(parsed * 100) / 100
}
