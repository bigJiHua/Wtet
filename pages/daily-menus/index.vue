<template>
  <div class="page-shell daily-menus-page">
    <van-empty v-if="!family" image="search" description="请先输入家庭码">
      <van-button round type="primary" to="/join">去输入家庭码</van-button>
    </van-empty>

    <template v-else>
      <div class="date-bar surface">
        <van-icon name="calendar-o" size="16" color="#7D8B81" />
        <input type="date" :value="selectedDate" class="date-input" @change="onDateChange" />
        <div class="date-quick">
          <van-button size="mini" :type="isYesterday ? 'primary' : 'default'" round @click="goYesterday">昨天</van-button>
          <van-button size="mini" :type="isToday ? 'primary' : 'default'" round @click="goToday">今天</van-button>
          <van-button size="mini" :type="isTomorrow ? 'primary' : 'default'" round @click="goTomorrow">明天</van-button>
        </div>
        <van-tag type="success" round>共 {{ items.length }} 道</van-tag>
      </div>

      <div v-if="loading" class="loading-wrap"><van-loading /></div>

      <div v-else-if="Object.keys(groupedItems).length">
        <section v-for="(items, cat) in groupedItems" :key="cat" class="menu-group">
          <h3 class="menu-cat-title">{{ cat }}</h3>
          <div v-for="item in items" :key="item.id" class="menu-item surface">
            <img v-if="item.image" :src="item.image" :alt="item.name" class="menu-item-img" />
            <span v-else class="menu-item-placeholder">{{ item.name.slice(0, 1) }}</span>
            <div class="menu-item-info">
              <p class="menu-item-name">{{ item.name }}</p>
              <p class="menu-item-qty">x{{ item.quantity }}</p>
            </div>
          </div>
        </section>

        <div class="menu-actions">
          <van-button round block type="primary" icon="shopping-cart-o" to="/dishes">
            编辑菜单
          </van-button>
        </div>
      </div>

      <div v-else-if="!loading" class="empty-wrap">
        <van-empty description="当天还没有菜单">
          <van-button v-if="isToday" round type="primary" to="/dishes">去点菜</van-button>
        </van-empty>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
const { family, load: loadSession } = useFamilySession()

const items = ref<any[]>([])
const loading = ref(false)
const selectedDate = ref(new Date().toISOString().slice(0, 10))

const isToday = computed(() => selectedDate.value === new Date().toISOString().slice(0, 10))
const isYesterday = computed(() => {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return selectedDate.value === d.toISOString().slice(0, 10)
})
const isTomorrow = computed(() => {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return selectedDate.value === d.toISOString().slice(0, 10)
})

const groupedItems = computed(() => {
  const groups: Record<string, any[]> = {}
  for (const item of items.value) {
    const cat = item.category || '未分类'
    if (!groups[cat]) groups[cat] = []
    groups[cat].push(item)
  }
  return groups
})

function goToday() { selectedDate.value = new Date().toISOString().slice(0, 10); fetchByDate() }
function goYesterday() {
  const d = new Date(); d.setDate(d.getDate() - 1)
  selectedDate.value = d.toISOString().slice(0, 10); fetchByDate()
}
function goTomorrow() {
  const d = new Date(); d.setDate(d.getDate() + 1)
  selectedDate.value = d.toISOString().slice(0, 10); fetchByDate()
}
function onDateChange(e: Event) {
  selectedDate.value = (e.target as HTMLInputElement).value
  fetchByDate()
}

async function fetchByDate() {
  if (!family.value) return
  loading.value = true
  try {
    const result = await $fetch<{ items: any[] }>('/api/daily-menus', {
      query: { familyCode: family.value.code, date: selectedDate.value }
    })
    items.value = result.items || []
  } catch (e) {
    console.error('获取菜单失败:', e)
  } finally { loading.value = false }
}

onMounted(async () => {
  await loadSession()
  if (family.value) {
    await fetchByDate()
  }
})
</script>

<style scoped>
.daily-menus-page { display: grid; gap: 14px; padding-bottom: 20px; }
.date-bar { display: flex; align-items: center; gap: 8px; padding: 12px 16px; flex-wrap: wrap; }
.date-input { border: 0; background: transparent; font-size: 15px; font-weight: 600; color: var(--text-primary); outline: none; width: 110px; flex-shrink: 0; }
.date-input::-webkit-calendar-picker-indicator { opacity: 0.5; }
.date-quick { display: flex; gap: 4px; flex: 1; min-width: 0; }
.date-quick .van-button { flex: 1; }
.confirmed-tip { text-align: center; padding: 12px; border-radius: 10px; color: var(--green-700); font-weight: 600; font-size: 14px; }
.menu-group { margin-bottom: 16px; }
.menu-cat-title { padding: 0 2px; margin: 12px 0 8px; font-size: 15px; font-weight: 700; }
.menu-item { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-radius: 10px; }
.menu-item-img { width: 48px; height: 48px; border-radius: 8px; object-fit: cover; flex-shrink: 0; }
.menu-item-placeholder { display: flex; align-items: center; justify-content: center; width: 48px; height: 48px; border-radius: 8px; background: var(--green-100); color: var(--green-600); font-size: 20px; flex-shrink: 0; }
.menu-item-info { flex: 1; min-width: 0; }
.menu-item-name { font-size: 14px; font-weight: 600; margin: 0 0 2px; }
.menu-item-qty { font-size: 12px; color: var(--text-muted); margin: 0; }
.menu-actions { padding: 0; }
.loading-wrap { display: flex; justify-content: center; padding: 40px 0; }
</style>