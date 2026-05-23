<template>
  <div class="page-shell manage-page">
    <van-empty v-if="!family" image="search" description="请先输入家庭码">
      <van-button round type="primary" to="/join">去输入家庭码</van-button>
    </van-empty>

    <template v-else>
      <!-- 顶部操作栏 -->
      <div class="toolbar surface">
        <span class="toolbar-title">全部食材</span>
        <span class="toolbar-count">{{ ingredientList.length }} 种</span>
        <van-button size="small" round type="primary" icon="plus" @click="openAddPopup">新增食材</van-button>
      </div>

      <!-- 食材列表 -->
      <section class="list surface">
        <van-empty v-if="!ingredientList.length" image="search" description="还没有菜价记录" />

        <div v-for="group in groupedIngredients" :key="group.category" class="ingredient-group">
          <div class="group-title">{{ group.category }}</div>
          <van-cell
            v-for="item in group.items"
            :key="item.ingredient_name"
            :title="item.ingredient_name"
            :label="`最新 ${item.date}`"
            is-link
            @click="router.push(`/prices/ingredients/${encodeURIComponent(item.ingredient_name)}`)"
          >
            <template #value>
              <strong>¥{{ item.price }}</strong>
              <span>/{{ item.unit }}</span>
            </template>
          </van-cell>
        </div>
      </section>

      <!-- 新增食材弹窗 -->
      <van-popup v-model:show="showAddPopup" position="bottom" round :style="{ height: '60vh' }">
        <div class="add-popup">
          <div class="popup-header">
            <span class="popup-title">新增食材价格</span>
            <van-icon name="cross" @click="showAddPopup = false" />
          </div>
          <div class="popup-body">
            <van-form @submit="submitNewIngredient">
              <van-cell-group inset>
                <van-field v-model="addForm.ingredientName" name="ingredientName" label="食材名称" placeholder="如 西红柿"
                  :rules="[{ required: true, message: '请输入食材名称' }]" />
                <van-field v-model="addForm.category" name="category" label="分类" placeholder="如 蔬菜、水果" />
                <van-field v-model="addForm.price" name="price" label="价格" placeholder="输入价格" type="number"
                  :step="0.001" :min="0" :max="9999.999"
                  :rules="[
                    { required: true, message: '请输入价格' },
                    { validator: (v: string) => !v || /^\d+(\.\d{1,3})?$/.test(v), message: '最多3位小数' },
                    { validator: (v: string) => !v || Number(v) <= 9999.999, message: '价格不能超过9999.999' }
                  ]">
                  <template #button>
                    <van-button size="small" round plain @click="showAddUnitPicker = true">{{ addForm.unit }}</van-button>
                  </template>
                </van-field>
                <van-field v-model="addForm.market" name="market" label="市场" placeholder="本地市场" />
                <van-field v-model="addForm.date" type="date" name="date" label="日期" />
              </van-cell-group>
              <div class="form-actions">
                <van-button round block type="primary" native-type="submit" :loading="savingNew">添加</van-button>
              </div>
            </van-form>
          </div>
        </div>
      </van-popup>

      <!-- 单位选择器 -->
      <van-action-sheet v-model:show="showAddUnitPicker" :actions="units" cancel-text="取消" @select="pickAddUnit" />
    </template>
  </div>
</template>

<script setup lang="ts">
import { showToast } from 'vant'

type Price = {
  id: number
  ingredient_name: string
  category: string
  price: number
  unit: string
  market: string
  date: string
}

const router = useRouter()
const { family, adminPin, load } = useFamilySession()
const prices = ref<Price[]>([])
const savingNew = ref(false)
const showAddUnitPicker = ref(false)
const showAddPopup = ref(false)
const today = new Date().toISOString().slice(0, 10)

const addForm = reactive({
  ingredientName: '',
  category: '',
  price: '',
  unit: '元/斤',
  market: '',
  date: today
})

const units = ['元/斤', '元/公斤', '元/个', '元/袋', '元/把', '元/盒'].map(v => ({ text: v, value: v }))

const groupedIngredients = computed(() => {
  const map: Record<string, Price[]> = {}
  for (const p of prices.value) {
    const cat = p.category || '未分类'
    if (!map[cat]) map[cat] = []
    map[cat].push(p)
  }
  const result = []
  for (const [category, items] of Object.entries(map)) {
    const latestByName: Record<string, Price> = {}
    for (const p of items) {
      if (!latestByName[p.ingredient_name] || p.date > latestByName[p.ingredient_name].date) {
        latestByName[p.ingredient_name] = p
      }
    }
    result.push({
      category,
      items: Object.values(latestByName).sort((a, b) => a.ingredient_name.localeCompare(b.ingredient_name, 'zh-CN'))
    })
  }
  return result.sort((a, b) => a.category.localeCompare(b.category, 'zh-CN'))
})

const ingredientList = computed(() => {
  const map: Record<string, Price> = {}
  for (const p of prices.value) {
    if (!map[p.ingredient_name] || p.date > map[p.ingredient_name].date) {
      map[p.ingredient_name] = p
    }
  }
  return Object.values(map)
})

function openAddPopup() {
  addForm.ingredientName = ''
  addForm.category = ''
  addForm.price = ''
  addForm.unit = '元/斤'
  addForm.market = ''
  addForm.date = today
  showAddPopup.value = true
}

function pickAddUnit({ selectedOptions }: { selectedOptions: Array<{ text: string }> }) {
  addForm.unit = selectedOptions[0]?.text || '元/斤'
  showAddUnitPicker.value = false
}

function requirePin() {
  if (!adminPin.value) { showToast('请先在「我的」页面设置管理 PIN'); return '' }
  return adminPin.value
}

async function submitNewIngredient() {
  if (!family.value) return
  const pin = requirePin()
  if (!pin) return
  savingNew.value = true
  try {
    await $fetch('/api/prices', {
      method: 'POST',
      body: {
        ingredientName: addForm.ingredientName,
        category: addForm.category || '未分类',
        price: addForm.price,
        unit: addForm.unit,
        market: addForm.market || '本地市场',
        date: addForm.date,
        familyCode: family.value.code,
        adminPin: pin
      }
    })
    showAddPopup.value = false
    await fetchPrices()
    showToast({ type: 'success', message: '食材已添加' })
  } catch (error: any) {
    showToast(error?.data?.statusMessage || error?.statusMessage || '添加失败')
  } finally {
    savingNew.value = false
  }
}

onMounted(async () => {
  load()
  await fetchPrices()
})

async function fetchPrices() {
  if (!family.value) return
  const result = await $fetch<{ prices: Price[] }>('/api/prices', {
    query: { familyCode: family.value.code }
  })
  prices.value = result.prices
}
</script>

<style scoped>
.manage-page {
  display: grid;
  gap: 14px;
  padding-bottom: 20px;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
}

.toolbar-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary);
}

.toolbar-count {
  font-size: 13px;
  color: var(--text-muted);
  margin-right: auto;
}

.list {
  overflow: hidden;
  padding: 16px;
}

.ingredient-group {
  margin-top: 8px;
}

.group-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  padding: 8px 0 4px;
}

.form-actions {
  margin-top: 16px;
}

/* 新增食材弹窗 */
.add-popup {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.popup-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  border-bottom: 1px solid var(--border-soft);
}

.popup-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
}

.popup-body {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}
</style>
