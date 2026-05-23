<template>
  <div class="page-shell manage-page">
    <van-empty v-if="!family" image="search" description="请先输入家庭码">
      <van-button round type="primary" to="/join">去输入家庭码</van-button>
    </van-empty>

    <template v-else>
      <!-- 日期选择 + 快捷切换 -->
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

      <!-- 菜单列表 -->
      <section class="list surface">
        <div class="list-head">
          <h2 class="section-title">{{ isToday ? '今日' : selectedDate }}菜单</h2>
          <van-button v-if="!items.length" size="small" round type="primary" to="/dishes">去点菜</van-button>
        </div>

        <van-empty v-if="!items.length && loading" image="default" description="加载中…" />
        <van-empty v-else-if="!items.length" image="default" description="还没有菜单">
          <van-button round type="primary" to="/dishes">去点菜</van-button>
        </van-empty>

        <van-swipe-cell v-for="item in items" v-else :key="item.id">
          <van-card :title="item.name" :desc="item.ingredients" :thumb="item.image || fallbackImage"
            class="manage-card">
            <template #tags>
              <van-tag plain type="success">{{ item.category || '未分类' }}</van-tag>
              <van-tag plain type="primary">x{{ item.quantity }}</van-tag>
            </template>
            <template #bottom>
              <div class="qty-row" @click.stop>
                <van-button round size="small" icon="minus" class="qty-btn" @click="decreaseQty(item)" />
                <span class="qty-num">{{ item.quantity }}</span>
                <van-button round size="small" icon="plus" type="primary" class="qty-btn" @click="increaseQty(item)" />
              </div>
            </template>
          </van-card>
          <template #right>
            <van-button square type="danger" text="删除" class="row-action" @click="deleteItem(item.id)" />
          </template>
        </van-swipe-cell>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { showConfirmDialog, showToast } from 'vant'

const { family, load } = useFamilySession()

type MenuItem = {
  id: number; dish_id: number; quantity: number; date: string
  name: string; image: string; category: string; ingredients: string; method: string
}

const items = ref<MenuItem[]>([])
const loading = ref(false)
const selectedDate = ref(new Date().toISOString().slice(0, 10))
const fallbackImage = 'https://images.unsplash.com/photo-1543353071-10c8ba85a904?auto=format&fit=crop&w=700&q=80'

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

function goToday() { selectedDate.value = new Date().toISOString().slice(0, 10); fetchItems() }
function goYesterday() {
  const d = new Date(); d.setDate(d.getDate() - 1)
  selectedDate.value = d.toISOString().slice(0, 10); fetchItems()
}
function goTomorrow() {
  const d = new Date(); d.setDate(d.getDate() + 1)
  selectedDate.value = d.toISOString().slice(0, 10); fetchItems()
}
function onDateChange(e: Event) {
  selectedDate.value = (e.target as HTMLInputElement).value
  fetchItems()
}

async function fetchItems() {
  if (!family.value) return
  loading.value = true
  try {
    const result = await $fetch<{ items: MenuItem[] }>('/api/daily-menus', {
      query: { familyCode: family.value.code, date: selectedDate.value }
    })
    items.value = result.items || []
  } catch (e) {
    console.error('获取菜单失败:', e)
  } finally { loading.value = false }
}

async function updateQty(dishId: number, delta: number) {
  if (!family.value) return
  const res = await $fetch<{ item: MenuItem | null; removed: boolean }>('/api/daily-menus', {
    method: 'POST',
    body: { familyCode: family.value.code, dishId, date: selectedDate.value, delta }
  })
  if (res.removed) {
    items.value = items.value.filter(i => i.dish_id !== dishId)
  } else if (res.item) {
    const idx = items.value.findIndex(i => i.dish_id === dishId)
    if (idx >= 0) items.value[idx] = res.item
    else items.value.push(res.item)
  }
}

async function increaseQty(item: { dish_id: number }) { await updateQty(item.dish_id, 1) }
async function decreaseQty(item: { dish_id: number; quantity: number; name?: string }) {
  if (item.quantity <= 1) {
    await showConfirmDialog({ title: '移除菜品', message: `确定从菜单移除「${item.name}」吗？` })
  }
  await updateQty(item.dish_id, -1)
}

async function deleteItem(id: number) {
  if (!family.value) return
  const found = items.value.find(i => i.id === id)
  await showConfirmDialog({ title: '删除', message: `确定从菜单移除「${found?.name || '此菜品'}」吗？` })
  try {
    await $fetch(`/api/daily-menus/${id}`, { method: 'DELETE', query: { familyCode: family.value.code } })
    items.value = items.value.filter(i => i.id !== id)
    showToast({ type: 'success', message: '已移除' })
  } catch { showToast('删除失败') }
}

onMounted(async () => { load(); await fetchItems() })
</script>

<style scoped>
.manage-page {
  display: grid;
  gap: 14px;
  padding-bottom: 20px;
}

.date-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  flex-wrap: wrap;
}

.date-input {
  border: 0;
  background: transparent;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  outline: none;
  width: 110px;
  flex-shrink: 0;
}

.date-input::-webkit-calendar-picker-indicator {
  opacity: 0.5;
}

.date-quick {
  display: flex;
  gap: 4px;
  flex: 1;
  min-width: 0;
}
.date-quick .van-button { flex: 1; }

.list {
  overflow: hidden;
  padding: 16px;
}

.list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.manage-card {
  margin-bottom: 8px;
  border-radius: var(--radius-md);
}

.manage-card :deep(.van-card__thumb) {
  width: 82px;
  height: 82px;
  border-radius: var(--radius-md);
}

.manage-card :deep(.van-tag) {
  margin-right: 6px;
}
.manage-card :deep(.van-tag:last-child) {
  margin-right: 0;
}

.qty-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
}

.qty-btn {
  width: 28px;
  height: 28px;
  min-width: unset;
  padding: 0;
}

.qty-num {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  min-width: 18px;
  text-align: center;
}

.row-action {
  height: 100%;
}
</style>
