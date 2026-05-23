<template>
  <div class="order-page">
    <van-empty v-if="!family" image="search" description="请先输入家庭码">
      <van-button round type="primary" to="/join">去输入家庭码</van-button>
    </van-empty>

    <template v-else>
      <van-search v-model="keyword" placeholder="搜索菜品" shape="round" clearable />

      <div class="order-body" :class="{ 'has-cart': cartCount > 0 }">
        <div class="category-side">
          <div class="category-scroll">
            <div
              v-for="(cat, index) in categories"
              :key="cat"
              class="category-item"
              :class="{ active: activeCategoryIndex === index }"
              @click="scrollToCategory(index)"
            >
              <span>{{ cat }}</span>
            </div>
          </div>
        </div>

        <div class="dish-area" ref="dishAreaRef" @scroll="onDishScroll">
          <template v-for="(cat, catIndex) in categories" :key="cat">
            <div :ref="el => setCategoryRef(catIndex, el)" class="category-section">
              <div class="category-header">
                <span class="cat-title">{{ cat }}</span>
                <span class="cat-count">{{ dishesByCategory(cat).length }} 道</span>
              </div>
              <div class="dish-list">
                <div
                  v-for="dish in dishesByCategory(cat)"
                  :key="dish.id"
                  class="dish-item"
                  @click="openDetail(dish)"
                >
                  <van-image
                    :src="dish.image || fallbackImage"
                    class="dish-thumb"
                    width="80"
                    height="80"
                    fit="cover"
                    radius="6"
                  />
                  <div class="dish-info">
                    <div class="dish-name">{{ dish.name }}</div>
                    <div class="dish-ingredients">{{ dish.ingredients || '暂无食材说明' }}</div>
                    <div class="dish-footer">
                      <van-tag plain size="mini" type="success">{{ dish.category }}</van-tag>
                      <div class="qty-control" @click.stop>
                        <van-button
                          v-if="cart[dish.id]"
                          round size="small" icon="minus" class="qty-btn"
                          @click="decrement(dish.id)"
                        />
                        <span v-if="cart[dish.id]" class="qty-num">{{ cart[dish.id] }}</span>
                        <van-button
                          round size="small" :icon="cart[dish.id] ? 'plus' : 'cart-o'"
                          :type="cart[dish.id] ? 'primary' : 'danger'"
                          class="qty-btn add-btn"
                          @click="increment(dish.id)"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <van-empty v-if="!dishesByCategory(cat).length" image="search" description="暂无菜品" />
            </div>
          </template>
        </div>
      </div>

      <!-- 详情面板 -->
      <van-action-sheet
        v-model:show="showDetail"
        :title="selectedDish?.name || '菜品详情'"
        round close-on-click-action
      >
        <div v-if="selectedDish" class="detail-content">
          <van-image
            :src="selectedDish.image || fallbackImage"
            width="100%" height="220" fit="cover" radius="8"
          />
          <div class="detail-body">
            <div class="detail-name">{{ selectedDish.name }}</div>
            <van-tag plain type="success">{{ selectedDish.category || '未分类' }}</van-tag>
            <div class="detail-section">
              <div class="detail-label">所需食材</div>
              <p class="detail-text">{{ selectedDish.ingredients }}</p>
            </div>
            <div class="detail-section">
              <div class="detail-label">烹饪方法</div>
              <p class="detail-text">{{ selectedDish.method }}</p>
            </div>
          </div>
          <div class="detail-cart-bar">
            <div class="detail-cart-info">
              <span v-if="cart[selectedDish.id]" class="detail-cart-count">已选 {{ cart[selectedDish.id] }} 份</span>
              <span v-else class="detail-cart-empty">未选择</span>
            </div>
            <div class="qty-control">
              <van-button v-if="cart[selectedDish.id]" round size="small" icon="minus" class="qty-btn" @click="decrement(selectedDish.id)" />
              <span v-if="cart[selectedDish.id]" class="qty-num">{{ cart[selectedDish.id] }}</span>
              <van-button
                round size="small" :icon="cart[selectedDish.id] ? 'plus' : 'cart-o'"
                :type="cart[selectedDish.id] ? 'primary' : 'danger'"
                class="qty-btn add-btn" @click="increment(selectedDish.id)"
              />
            </div>
          </div>
        </div>
      </van-action-sheet>

      <!-- 购物车清单 -->
      <van-action-sheet
        v-model:show="showCart"
        title="已选菜品"
        round close-on-click-action
      >
        <div class="cart-content">
          <div v-for="item in cartList" :key="item.id" class="cart-item">
            <van-image
              :src="item.dish.image || fallbackImage"
              class="cart-item-thumb" width="50" height="50" fit="cover" radius="6"
            />
            <div class="cart-item-info">
              <div class="cart-item-name">{{ item.dish.name }}</div>
              <div class="cart-item-tag">
                <van-tag plain size="mini" type="success">{{ item.dish.category }}</van-tag>
              </div>
            </div>
            <div class="qty-control">
              <van-button round size="small" icon="minus" class="qty-btn" @click="decrement(item.id)" />
              <span class="qty-num">{{ item.qty }}</span>
              <van-button round size="small" icon="plus" class="qty-btn add-btn" type="primary" @click="increment(item.id)" />
            </div>
          </div>
          <van-empty v-if="!cartList.length" image="cart" description="还没有选菜" />
          <div class="cart-action-btns">
            <van-button round class="cart-float-btn-submit" @click="() => router.push('/daily-menus/manage')">查看今日菜单</van-button>
            <van-button round class="cart-float-btn-submit" @click.stop="handleSubmit">提交菜单</van-button>
          </div>
        </div>
      </van-action-sheet>

      <!-- 底部浮动购物车 -->
      <div v-if="cartCount > 0" class="cart-float">
        <div class="cart-float-body">
          <div class="cart-float-icon" @click="showCart = true">
            <van-icon name="cart-o" size="22" color="#fff" />
            <span class="cart-float-badge">{{ cartCount }}</span>
          </div>
          <div class="cart-float-info" @click="showCart = true">
            <span class="cart-float-text">{{ cartList.length }} 道 · 共 {{ cartCount }} 份</span>
          </div>
          <van-button round class="cart-float-btn" @click.stop="showCart = true">提交</van-button>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { showToast } from 'vant'

type Dish = {
  id: number
  name: string
  image: string
  category: string
  ingredients: string
  method: string
}

const { family, load } = useFamilySession()
const router = useRouter()
const { items: menuItems, cartMap: cart, totalCount: cartCount, fetch: fetchMenu, add: addToMenu, remove: removeFromMenu } = useDailyMenu()

const dishes = ref<Dish[]>([])
const keyword = ref('')
const showDetail = ref(false)
const showCart = ref(false)
const selectedDish = ref<Dish | null>(null)
const activeCategoryIndex = ref(0)
const dishAreaRef = ref<HTMLElement | null>(null)
const categoryRefs = ref<(HTMLElement | null)[]>([])
const fallbackImage = 'https://images.unsplash.com/photo-1543353071-10c8ba85a904?auto=format&fit=crop&w=700&q=80'

const categories = ref<string[]>([])

const cartList = computed(() => {
  return menuItems.value.map(item => {
    const dish = dishes.value.find(d => d.id === item.dish_id)
    return dish ? { id: item.dish_id, dish, qty: item.quantity } : null
  }).filter(Boolean) as { id: number; dish: Dish; qty: number }[]
})

function dishesByCategory(cat: string) {
  const text = keyword.value.trim().toLowerCase()
  return dishes.value.filter(d => {
    const match = !text || d.name.toLowerCase().includes(text) || d.ingredients.toLowerCase().includes(text)
    if (cat === '其它') {
      return (!d.category || !categories.value.includes(d.category) || d.category === '其它') && match
    }
    return d.category === cat && match
  })
}

function setCategoryRef(index: number, el: any) { categoryRefs.value[index] = el as HTMLElement }
function scrollToCategory(index: number) {
  activeCategoryIndex.value = index
  const el = categoryRefs.value[index]
  if (el && dishAreaRef.value) dishAreaRef.value.scrollTo({ top: el.offsetTop - 10, behavior: 'smooth' })
}
function onDishScroll() {
  const area = dishAreaRef.value
  if (!area) return
  const scrollTop = area.scrollTop + 50
  let idx = 0
  for (let i = 0; i < categoryRefs.value.length; i++) {
    const el = categoryRefs.value[i]
    if (el && el.offsetTop <= scrollTop) idx = i
  }
  activeCategoryIndex.value = idx
}

async function increment(id: number) { await addToMenu(id, 1) }
async function decrement(id: number) { await removeFromMenu(id, 1) }
function openDetail(dish: Dish) { selectedDish.value = dish; showDetail.value = true }

// 提交菜单
async function handleSubmit() {
  if (!family.value || !menuItems.value.length) return
  try {
    await $fetch('/api/daily-menus/confirm', {
      method: 'POST',
      body: { familyCode: family.value.code, date: new Date().toISOString().slice(0, 10) }
    })
    showToast({ type: 'success', message: '今日菜单已提交 🎉' })
  } catch {
    showToast('提交失败，请重试')
  }
}

onMounted(async () => {
  load()
  await Promise.all([fetchCategories(), fetchDishes(), fetchMenu()])
})

async function fetchCategories() {
  if (!family.value) return
  try {
    const result = await $fetch<{ categories: { id: number; name: string; sort_order: number }[] }>('/api/categories', {
      query: { familyCode: family.value.code, type: 'dish' }
    })
    categories.value = result.categories.map(c => c.name)
  } catch { categories.value = [] }
  if (!categories.value.length) categories.value = ['荤菜', '素菜', '汤类', '主食', '小食']
  ensureOtherCategory()
}

function ensureOtherCategory() {
  const hasOther = categories.value.includes('其它')
  if (!hasOther) categories.value.push('其它')
}

async function fetchDishes() {
  if (!family.value) return
  const result = await $fetch<{ dishes: Dish[] }>('/api/dishes', { query: { familyCode: family.value.code } })
  dishes.value = result.dishes
}
</script>

<style scoped>
.order-page { display: flex; flex-direction: column; height: calc(100vh - 46px - 50px); background: var(--bg-page); overflow: hidden; }
.van-search { flex-shrink: 0; }

.order-body { display: flex; flex: 1; overflow: hidden; transition: padding-bottom 0.2s; }
.order-body.has-cart { padding-bottom: 80px; }

.category-side { width: 80px; flex-shrink: 0; background: var(--bg-card); overflow: hidden; }
.category-scroll { height: 100%; overflow-y: auto; padding: 8px 0; }
.category-scroll::-webkit-scrollbar { display: none; }

.category-item {
  display: flex; align-items: center; justify-content: center; height: 44px; margin: 2px 0;
  font-size: 13px; color: var(--text-secondary); cursor: pointer; position: relative; transition: all 0.2s;
}
.category-item.active { background: var(--bg-surface); color: var(--green-700); font-weight: 600; }
.category-item.active::before {
  content: ''; position: absolute; left: 0; top: 8px; bottom: 8px;
  width: 3px; background: var(--green-700); border-radius: 0 2px 2px 0;
}

.dish-area { flex: 1; overflow-y: auto; background: var(--bg-surface); -webkit-overflow-scrolling: touch; }
.dish-area::-webkit-scrollbar { display: none; }

.category-section { padding: 0 12px; }
.category-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 14px 0 10px; background: var(--bg-surface); position: sticky; top: 0; z-index: 1;
}
.cat-title { font-size: 15px; font-weight: 600; color: var(--text-primary); }
.cat-count { font-size: 12px; color: var(--text-muted); }

.dish-list { display: flex; flex-direction: column; }
.dish-item {
  display: flex; padding: 12px 0; border-bottom: 1px solid var(--border-soft); cursor: pointer;
}
.dish-item:active { background: var(--bg-card); }
.dish-thumb { flex-shrink: 0; border-radius: 6px; overflow: hidden; }
.dish-info { flex: 1; min-width: 0; padding-left: 12px; display: flex; flex-direction: column; justify-content: space-between; }
.dish-name { font-size: 15px; font-weight: 600; color: var(--text-primary); line-height: 1.4; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dish-ingredients { font-size: 12px; color: var(--text-muted); line-height: 1.4; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin: 4px 0; }
.dish-footer { display: flex; align-items: center; justify-content: space-between; margin-top: auto; }

.qty-control { display: flex; align-items: center; gap: 6px; }
.qty-btn { width: 26px; height: 26px; min-width: unset; padding: 0; border: none; }
.qty-btn:deep(.van-button__icon) { font-size: 14px; }
.qty-btn:deep(.van-button__content) { height: 26px; }

.add-btn { background: var(--green-700); border-color: var(--green-700); }
.add-btn:deep(.van-button__icon) { color: #fff; }

.qty-num { font-size: 14px; font-weight: 600; color: var(--text-primary); min-width: 16px; text-align: center; }

/* 详情 */
.detail-content { max-height: 80vh; overflow-y: auto; }
.detail-body { padding: 16px; }
.detail-name { font-size: 20px; font-weight: 700; color: var(--text-primary); margin-bottom: 8px; }
.detail-section { margin-top: 16px; }
.detail-label { font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 8px; padding-left: 8px; border-left: 3px solid var(--green-600); }
.detail-text { font-size: 14px; color: var(--text-secondary); line-height: 1.7; white-space: pre-line; margin: 0; }
.detail-cart-bar { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px 20px; border-top: 1px solid var(--border-soft); }
.detail-cart-info { font-size: 14px; color: var(--text-secondary); }
.detail-cart-count { color: var(--green-600); font-weight: 600; }

/* 购物车清单 */
.cart-content { max-height: 70vh; overflow-y: auto; padding: 8px 16px 20px; }
.cart-item { display: flex; align-items: center; padding: 12px 0; border-bottom: 1px solid var(--border-soft); }
.cart-item-thumb { border-radius: 6px; overflow: hidden; }
.cart-item-info { flex: 1; min-width: 0; padding: 0 12px; }
.cart-item-name { font-size: 14px; font-weight: 600; color: var(--text-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cart-item-tag { margin-top: 4px; }

/* 底部浮动购物车 */
.cart-float {
  position: fixed; bottom: 68px; left: 12px; right: 12px;
  z-index: 100; animation: cartSlideUp 0.3s ease;
}
@keyframes cartSlideUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}
.cart-float-body {
  display: flex; align-items: center; height: 50px; gap: 10px;
  background: linear-gradient(135deg, var(--green-900), var(--green-700));
  border-radius: 25px; padding: 0 6px 0 4px; box-shadow: 0 4px 18px rgba(27, 61, 46, 0.35);
}
.cart-float-icon {
  position: relative; display: flex; align-items: center; justify-content: center;
  width: 44px; height: 44px; border-radius: 50%; cursor: pointer; flex-shrink: 0;
  background: linear-gradient(135deg, var(--gold-500), var(--green-600));
  box-shadow: 0 2px 8px rgba(27, 61, 46, 0.3);
}
.cart-float-badge {
  position: absolute; top: -4px; right: -4px; min-width: 18px; height: 18px;
  padding: 0 5px; background: var(--red-500); color: #fff; font-size: 10px;
  font-weight: 700; border-radius: 9px; display: flex; align-items: center; justify-content: center;
}
.cart-float-info { flex: 1; min-width: 0; cursor: pointer; }
.cart-float-text { color: #fff; font-size: 13px; font-weight: 600; white-space: nowrap; }
.cart-float-btn {
  height: 34px; font-size: 13px; font-weight: 600; padding: 0 18px;
  background: linear-gradient(135deg, var(--gold-500), #e88d2a);
  border: none; color: #fff; flex-shrink: 0; border-radius: 17px;
}
.cart-float-btn:active { opacity: 0.85; }

.cart-action-btns {
  display: flex;
  gap: 12px;
  padding: 16px 20px 24px;
}

.cart-float-btn-submit {
  flex: 1;
  height: 40px;
  font-size: 14px;
  font-weight: 600;
  border-radius: 20px;
  border: none;
}

.cart-float-btn-submit:first-child {
  background: linear-gradient(135deg, var(--green-600), var(--green-700));
  color: #fff;
}

.cart-float-btn-submit:last-child {
  background: linear-gradient(135deg, var(--gold-500), #e88d2a);
  color: #fff;
}

.fab-add {
  position: fixed;
  bottom: calc(env(safe-area-inset-bottom) + 72px);
  right: 16px;
  z-index: 200;
}
</style>
