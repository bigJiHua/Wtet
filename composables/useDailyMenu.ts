export type MenuItem = {
  id: number
  dish_id: number
  family_code: string
  quantity: number
  date: string
  name: string
  image: string
  category: string
  ingredients: string
  method: string
  created_at: string
  updated_at: string
}

export function useDailyMenu() {
  const today = computed(() => new Date().toISOString().slice(0, 10))
  const items = ref<MenuItem[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  const { family } = useFamilySession()

  // 计算已选数量映射 dish_id -> quantity
  const cartMap = computed(() => {
    const map: Record<number, number> = {}
    for (const item of items.value) {
      map[item.dish_id] = (map[item.dish_id] || 0) + item.quantity
    }
    return map
  })

  // 选中菜品总数
  const totalCount = computed(() => {
    return items.value.reduce((sum, item) => sum + item.quantity, 0)
  })

  // 选中菜品种类数
  const totalKinds = computed(() => items.value.length)

  // 按分类分组
  const groupedItems = computed(() => {
    const groups: Record<string, MenuItem[]> = {}
    for (const item of items.value) {
      const cat = item.category || '未分类'
      if (!groups[cat]) groups[cat] = []
      groups[cat].push(item)
    }
    return groups
  })

  // 获取今日菜单列表
  async function fetch() {
    if (!family.value) return
    loading.value = true
    error.value = null
    try {
      const result = await $fetch<{ items: MenuItem[] }>('/api/daily-menus', {
        query: {
          familyCode: family.value.code,
          date: today.value
        }
      })
      items.value = result.items || []
    } catch (e: any) {
      error.value = e?.statusMessage || '获取今日菜单失败'
      console.error('获取今日菜单失败:', e)
    } finally {
      loading.value = false
    }
  }

  // 添加菜品到今日菜单（增加数量）
  async function add(dishId: number, qty = 1) {
    if (!family.value) return null
    try {
      const { item } = await $fetch<{ item: MenuItem | null; removed?: boolean }>('/api/daily-menus', {
        method: 'POST',
        body: {
          familyCode: family.value.code,
          dishId,
          date: today.value,
          delta: qty
        }
      })
      if (item) {
        const idx = items.value.findIndex(m => m.dish_id === dishId)
        if (idx >= 0) {
          items.value[idx] = item
        } else {
          items.value.push(item)
        }
      }
      return item
    } catch (e) {
      console.error('添加菜品失败:', e)
      return null
    }
  }

  // 减少菜品数量
  async function remove(dishId: number, qty = 1) {
    if (!family.value) return
    try {
      const res = await $fetch<{ item: MenuItem | null; removed: boolean }>('/api/daily-menus', {
        method: 'POST',
        body: {
          familyCode: family.value.code,
          dishId,
          date: today.value,
          delta: -qty
        }
      })

      if (res.removed) {
        items.value = items.value.filter(m => m.dish_id !== dishId)
      } else if (res.item) {
        const idx = items.value.findIndex(m => m.dish_id === dishId)
        if (idx >= 0) {
          items.value[idx] = res.item
        } else {
          items.value.push(res.item)
        }
      }
    } catch (e) {
      console.error('减少菜品失败:', e)
    }
  }

  // 删除整个菜品项
  async function removeItem(itemId: number) {
    if (!family.value) return
    try {
      await $fetch(`/api/daily-menus/${itemId}`, {
        method: 'DELETE',
        query: { familyCode: family.value.code }
      })
      items.value = items.value.filter(m => m.id !== itemId)
    } catch (e) {
      console.error('删除菜品失败:', e)
    }
  }

  // 清空今日菜单
  async function clearAll() {
    if (!family.value) return
    const ids = items.value.map(i => i.id)
    await Promise.all(ids.map(id =>
      $fetch(`/api/daily-menus/${id}`, {
        method: 'DELETE',
        query: { familyCode: family.value.code }
      }).catch(() => {})
    ))
    items.value = []
  }

  // 更新数量（直接设置）
  async function setQuantity(dishId: number, qty: number) {
    if (!family.value) return null
    const current = cartMap.value[dishId] || 0
    const delta = qty - current
    if (delta > 0) return add(dishId, delta)
    if (delta < 0) return remove(dishId, -delta)
    return null
  }

  // 提交确认今日菜单
  const confirmed = ref(false)

  async function confirm() {
    if (!family.value || !items.value.length) return
    try {
      const { ok } = await $fetch<{ ok: boolean }>('/api/daily-menus/confirm', {
        method: 'POST',
        body: { familyCode: family.value.code, date: today.value }
      })
      if (ok) confirmed.value = true
    } catch (e) {
      console.error('提交今日菜单失败:', e)
    }
  }

  // 检查今日是否已经提交过
  async function checkConfirmed() {
    if (!family.value) return
    try {
      const { items: confirmedItems } = await $fetch<{ items: MenuItem[] }>('/api/daily-menus', {
        query: { familyCode: family.value.code, date: today.value, confirmed: '1' }
      })
      confirmed.value = confirmedItems.length > 0
    } catch {
      confirmed.value = false
    }
  }

  return {
    items,
    loading,
    error,
    cartMap,
    totalCount,
    totalKinds,
    groupedItems,
    confirmed,
    fetch,
    add,
    remove,
    removeItem,
    clearAll,
    setQuantity,
    confirm,
    checkConfirmed
  }
}
