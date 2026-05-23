<template>
  <div class="page-shell detail-page">
    <van-empty v-if="!family" image="search" description="请先输入家庭码">
      <van-button round type="primary" to="/join">去输入家庭码</van-button>
    </van-empty>

    <template v-else>
      <!-- 统计卡片 -->
      <section class="stats-bar">
        <div class="stat-card surface">
          <div class="stat-num">¥{{ avgPrice }}</div>
          <div class="stat-label">平均价格</div>
        </div>
        <div class="stat-card surface">
          <div class="stat-num">{{ trendLabel }}</div>
          <div class="stat-label">趋势提示</div>
        </div>
      </section>

      <!-- 价格走势图（切换视图） -->
      <section class="chart-section surface">
        <div class="chart-head">
          <h2 class="section-title">价格走势图</h2>
          <van-button size="small" round plain @click="toggleChart">
            {{ chartMode === 'bar' ? '切换折线图' : '切换柱状图' }}
          </van-button>
        </div>

        <!-- 柱状图 -->
        <div v-if="chartMode === 'bar' && chartData.length" class="bar-chart">
          <div v-for="(item, idx) in chartData" :key="idx" class="bar-col">
            <div class="bar-value">¥{{ item.price }}</div>
            <div class="bar-fill" :style="{ height: barHeight(item.price) + '%' }" />
            <div class="bar-date">{{ item.date.slice(5) }}</div>
          </div>
        </div>

        <!-- 折线图（ECharts） -->
        <div v-show="chartMode === 'line'" ref="chartRef" class="chart-box" />

        <div class="chart-summary">
          <span>最高 ¥{{ chartMax }}</span>
          <span>最低 ¥{{ chartMin }}</span>
          <span>最新 ¥{{ chartLatest }}</span>
        </div>
      </section>

      <!-- 登记菜价 -->
      <van-form class="form surface" @submit="submitPrice">
        <h2 class="section-title">{{ editingPrice ? '编辑菜价' : `登记「${ingredientName}」菜价` }}</h2>
        <van-cell-group inset>
          <van-field
            v-model="priceForm.price"
            label="价格"
            type="number"
            :step="0.001" :min="0" :max="9999.999"
            placeholder="例如 5.8"
            clearable
            :rules="[
              { required: true, message: '请输入价格' },
              { validator: (v: string) => !v || /^\d+(\.\d{1,3})?$/.test(v), message: '最多3位小数' },
              { validator: (v: string) => !v || Number(v) <= 9999.999, message: '价格不能超过9999.999' }
            ]"
          />
          <van-field
            v-model="priceForm.unit"
            label="单位"
            is-link readonly
            @click="showUnitPicker = true"
          />
          <van-field
            v-model="priceForm.category"
            label="类别"
            is-link readonly
            placeholder="请选择类别"
            @click="showCategoryPicker = true"
          />
          <van-field v-model="priceForm.market" label="市场" placeholder="例如 社区菜场" clearable />
          <van-field v-model="priceForm.date" label="日期" type="date" />
        </van-cell-group>
        <div class="form-actions">
          <van-button type="primary" round block native-type="submit" :loading="savingPrice">
            {{ editingPrice ? '保存修改' : '登记菜价' }}
          </van-button>
          <van-button v-if="editingPrice" round block plain @click="cancelEdit">取消编辑</van-button>
        </div>
      </van-form>

      <!-- 历史记录 -->
      <section class="list surface">
        <div class="list-head">
          <h2 class="section-title">历史记录</h2>
          <span>{{ ingredientPrices.length }} 条</span>
        </div>

        <van-empty v-if="!ingredientPrices.length" image="search" description="暂无该食材的菜价" />

        <van-cell
          v-for="price in ingredientPrices" v-else :key="price.id"
          :title="`¥${price.price} / ${price.unit}`"
          :label="`${price.category || '未分类'} · ${price.market || '本地市场'} · ${price.date}`"
          is-link
          @click="showPriceAction(price)"
        />
      </section>

      <!-- 历史记录操作弹窗 -->
      <van-action-sheet
        v-model:show="showActionSheet"
        :title="`¥${actionPrice?.price} / ${actionPrice?.unit}`"
        round
        :actions="actionSheetActions"
        @select="onActionSelect"
        cancel-text="取消"
        close-on-click-action
      />

      <!-- 选择器 -->
      <van-popup v-model:show="showCategoryPicker" position="bottom" round>
        <van-picker :columns="priceCategories" title="选择类别" @confirm="pickCategory" @cancel="showCategoryPicker = false" />
      </van-popup>
      <van-popup v-model:show="showUnitPicker" position="bottom" round>
        <van-picker :columns="units" title="选择单位" @confirm="pickUnit" @cancel="showUnitPicker = false" />
      </van-popup>
    </template>
  </div>
</template>

<script setup lang="ts">
import { showConfirmDialog, showToast } from 'vant'
import * as echarts from 'echarts/core'
import { BarChart, LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([BarChart, LineChart, GridComponent, TooltipComponent, CanvasRenderer])

type Price = {
  id: number
  ingredient_name: string
  category: string
  price: number
  unit: string
  market: string
  date: string
}

const route = useRoute()
const ingredientName = computed(() => decodeURIComponent(String(route.params.name || '')))

const { family, adminPin, load } = useFamilySession()
const prices = ref<Price[]>([])
const savingPrice = ref(false)
const editingPrice = ref<Price | null>(null)
const showCategoryPicker = ref(false)
const showUnitPicker = ref(false)
const showActionSheet = ref(false)
const actionPrice = ref<Price | null>(null)
const chartMode = ref<'bar' | 'line'>('bar')
const chartRef = ref<HTMLElement | null>(null)
let chartInstance: echarts.ECharts | null = null
const today = new Date().toISOString().slice(0, 10)

const priceForm = reactive({
  price: '',
  unit: '元/斤',
  category: '蔬菜',
  market: '社区菜场',
  date: today
})

const priceCategories = ref<{ text: string; value: string }[]>([])
const units = ['元/斤', '元/公斤', '元/个', '元/袋', '元/把', '元/盒'].map(v => ({ text: v, value: v }))

const actionSheetActions = computed(() => [
  { name: '编辑此记录', subname: '修改后保存', value: 'edit', color: 'var(--green-700)' },
  { name: '删除记录', subname: '删除此条菜价', value: 'delete', color: 'var(--red-500)' },
])

onMounted(async () => {
  load()
  await Promise.all([fetchCategories(), fetchPrices()])
})

onUnmounted(() => {
  chartInstance?.dispose()
  chartInstance = null
})

async function fetchCategories() {
  if (!family.value) return
  try {
    const result = await $fetch<{ categories: { name: string }[] }>('/api/categories', {
      query: { familyCode: family.value.code, type: 'prices' }
    })
    priceCategories.value = result.categories.map(c => ({ text: c.name, value: c.name }))
  } catch { priceCategories.value = [] }
}

watch(ingredientName, async () => {
  await fetchPrices()
  cancelEdit()
})

async function fetchPrices() {
  if (!family.value) return
  const result = await $fetch<{ prices: Price[] }>('/api/prices', {
    query: { familyCode: family.value.code }
  })
  prices.value = result.prices
  if (chartMode.value === 'line') {
    nextTick(renderChart)
  }
}

// 当前食材的价格记录
const ingredientPrices = computed(() =>
  prices.value
    .filter(p => p.ingredient_name === ingredientName.value)
    .sort((a, b) => b.date.localeCompare(a.date))
)

// 走势图数据（从旧到新，最近 14 条）
const chartDataList = computed(() =>
  [...ingredientPrices.value].reverse().slice(-14)
)

// 柱状图数据
const chartData = computed(() => {
  const list = chartDataList.value
  if (list.length === 0) return []
  if (list.length >= 2) return list
  const only = list[0]
  const d = new Date(only.date)
  const result: { date: string; price: number }[] = []
  for (let i = -3; i <= 3; i++) {
    const dt = new Date(d)
    dt.setDate(dt.getDate() + i)
    result.push({ date: dt.toISOString().slice(0, 10), price: only.price })
  }
  return result
})

// 折线图数据（与柱状图同源，最近 14 条，从旧到新）
const lineChartData = computed(() => {
  const list = chartData.value
  return {
    xAxis: list.map(p => p.date),
    prices: list.map(p => p.price)
  }
})

const chartMax = computed(() => Math.max(...chartData.value.map(p => p.price), 0))
const chartMin = computed(() => Math.min(...chartData.value.map(p => p.price), 0))
const chartLatest = computed(() => ingredientPrices.value.length ? ingredientPrices.value[0].price : 0)

const avgPrice = computed(() => {
  if (!ingredientPrices.value.length) return '--'
  const sum = ingredientPrices.value.reduce((s, p) => s + p.price, 0)
  return (sum / ingredientPrices.value.length).toFixed(2)
})

const trendLabel = computed(() => {
  const list = ingredientPrices.value
  if (list.length < 2) return '数据不足'
  const latest = list[0].price
  const prev = list[1].price
  if (latest > prev) return '↑ 上涨'
  if (latest < prev) return '↓ 下跌'
  return '→ 持平'
})

function barHeight(price: number) {
  const range = chartMax.value - chartMin.value || 1
  return 20 + ((price - chartMin.value) / range) * 80
}

function toggleChart() {
  chartMode.value = chartMode.value === 'bar' ? 'line' : 'bar'
  if (chartMode.value === 'line') {
    nextTick(() => {
      renderChart()
      chartInstance?.resize()
    })
  }
}

function renderChart() {
  if (!chartRef.value || !lineChartData.value.xAxis.length) return
  if (!chartInstance) {
    chartInstance = echarts.init(chartRef.value)
  }
  chartInstance.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 50, right: 20, top: 10, bottom: 30 },
    xAxis: { type: 'category', data: lineChartData.value.xAxis, boundaryGap: false },
    yAxis: { type: 'value', scale: true },
    series: [{
      type: 'line',
      data: lineChartData.value.prices,
      smooth: true,
      lineStyle: { color: '#2f7d4f', width: 2 },
      itemStyle: { color: '#2f7d4f' },
      areaStyle: { color: 'rgba(47,125,79,0.1)' }
    }]
  })
}

// ==== 操作弹窗 ====
function showPriceAction(price: Price) {
  actionPrice.value = price
  showActionSheet.value = true
}

function onActionSelect(action: { value: string }) {
  if (!actionPrice.value) return
  if (action.value === 'edit') {
    editPrice(actionPrice.value)
  } else if (action.value === 'delete') {
    deletePrice(actionPrice.value.id)
  }
}

// ==== 表单操作 ====
function requirePin() {
  if (!adminPin.value) { showToast('请先在「我的」页面设置管理 PIN'); return '' }
  return adminPin.value
}

async function submitPrice() {
  if (!family.value || !ingredientName.value) return
  const pin = requirePin()
  if (!pin) return

  savingPrice.value = true
  try {
    const body = {
      ...priceForm,
      ingredientName: ingredientName.value,
      familyCode: family.value.code,
      adminPin: pin
    }

    if (editingPrice.value) {
      await $fetch(`/api/prices/${editingPrice.value.id}`, { method: 'PUT', body })
      showToast({ type: 'success', message: '菜价已更新' })
    } else {
      await $fetch('/api/prices', { method: 'POST', body })
      showToast({ type: 'success', message: '菜价已登记' })
    }
    resetForm()
    await fetchPrices()
  } catch (error: any) {
    showToast(error?.statusMessage || '保存失败，请检查 PIN')
  } finally { savingPrice.value = false }
}

function editPrice(price: Price) {
  editingPrice.value = price
  priceForm.price = String(price.price)
  priceForm.unit = price.unit || '元/斤'
  priceForm.category = price.category || '蔬菜'
  priceForm.market = price.market || '社区菜场'
  priceForm.date = price.date || today
  scrollTo({ top: 0, behavior: 'smooth' })
}

function cancelEdit() { resetForm() }

function resetForm() {
  editingPrice.value = null
  priceForm.price = ''
  priceForm.unit = '元/斤'
  priceForm.category = '蔬菜'
  priceForm.market = '社区菜场'
  priceForm.date = today
}

async function deletePrice(id: number) {
  if (!family.value) return
  const pin = requirePin()
  if (!pin) return
  const found = prices.value.find(p => p.id === id)
  await showConfirmDialog({
    title: '删除菜价记录',
    message: `确定删除 ${found?.ingredient_name || ''} ¥${found?.price}/${found?.unit} 这条记录吗？`,
  })
  try {
    await $fetch(`/api/prices/${id}`, { method: 'DELETE', query: { familyCode: family.value.code, adminPin: pin } })
    await fetchPrices()
    showToast({ type: 'success', message: '已删除' })
  } catch (error: any) { showToast(error?.statusMessage || '删除失败') }
}

function pickCategory({ selectedOptions }: { selectedOptions: Array<{ text: string }> }) {
  priceForm.category = selectedOptions[0]?.text || ''
  showCategoryPicker.value = false
}
function pickUnit({ selectedOptions }: { selectedOptions: Array<{ text: string }> }) {
  priceForm.unit = selectedOptions[0]?.text || ''
  showUnitPicker.value = false
}
</script>

<style scoped>
.detail-page { display: grid; gap: 14px; padding-bottom: 24px; }
.stats-bar { display: flex; gap: 10px; }
.stat-card { flex: 1; text-align: center; padding: 16px 10px; }
.stat-num { font-size: 20px; font-weight: 700; color: var(--green-700); }
.stat-label { font-size: 12px; color: var(--text-muted); margin-top: 4px; }
.chart-section, .form, .list { overflow: hidden; padding: 16px; }
.chart-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.chart-head .section-title { margin: 0; }
.section-title { font-size: 16px; font-weight: 700; color: var(--text-primary); }
.bar-chart { display: flex; align-items: flex-end; gap: 6px; height: 180px; padding: 0 4px; }
.bar-col { flex: 1; display: flex; flex-direction: column; align-items: center; height: 100%; justify-content: flex-end; }
.bar-value { font-size: 10px; color: var(--text-muted); margin-bottom: 4px; white-space: nowrap; }
.bar-fill { width: 100%; max-width: 36px; background: linear-gradient(180deg, var(--green-400), var(--green-700)); border-radius: 4px 4px 0 0; min-height: 8px; transition: height 0.3s; }
.bar-date { font-size: 10px; color: var(--text-muted); margin-top: 4px; }
.chart-box { width: 100%; height: 200px; }
.chart-summary { display: flex; justify-content: space-between; margin-top: 10px; font-size: 12px; color: var(--text-secondary); }
.form-actions { margin-top: 14px; display: flex; flex-direction: column; gap: 8px; }
.list-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
</style>