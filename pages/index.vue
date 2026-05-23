<template>
  <div class="page-shell home-page">
    <section v-if="!family" class="hero surface">
      <div class="hero-copy">
        <p class="eyebrow">家庭菜谱和菜价都放在一起</p>
        <h1>今天吃什么</h1>
        <p class="hero-text">输入家庭码即可进入对应家庭的数据空间。菜谱、菜价和管理权限都会按家庭隔离。</p>
      </div>

      <van-form class="entry-form" @submit="joinFamily">
        <van-cell-group inset>
          <van-field v-model="familyCodeInput" name="familyCode" label="家庭码" placeholder="例如 HOME2026" clearable
            left-icon="friends-o" :rules="[{ required: true, message: '请输入家庭码' }]" />
        </van-cell-group>

        <div class="hero-actions">
          <van-button type="primary" native-type="submit" block round :loading="joining">进入家庭</van-button>
          <van-button block round plain :loading="creating" @click="createFamily">创建新家庭</van-button>

          <van-button block round plain icon="apps-o" :disabled="!canInstall" :loading="installing" @click="installPwa">
            {{ isStandalone ? '已安装 PWA 应用' : '安装 PWA 应用' }}
          </van-button>

          <van-button v-if="debugLogs.length" icon="info-o" size="small" plain round @click="showPwaDebug = true">
            安装信息
          </van-button>
        </div>
      </van-form>
    </section>

    <template v-else>
      <section class="dashboard">
        <div class="family-card surface">
          <div>
            <p class="eyebrow">当前家庭</p>
            <h1>{{ family.name }}</h1>
            <p class="muted">{{ family.code }}</p>
          </div>
          <van-button size="small" round plain icon="exchange" @click="router.push('/join')">
            切换
          </van-button>
        </div>

        <section class="main-hub surface">
          <div class="hub-left">
            <button type="button" class="hub-quick" @click="router.push('/dishes')">
              <van-icon name="orders-o" size="22" />
              <span>看菜谱</span>
              <van-icon name="arrow" size="14" />
            </button>
            <button type="button" class="hub-quick" @click="router.push('/prices')">
              <van-icon name="balance-o" size="22" />
              <span>查菜价</span>
              <van-icon name="arrow" size="14" />
            </button>
            <button type="button" class="hub-quick" @click="router.push('/admin')">
              <van-icon name="manager-o" size="22" />
              <span>我的</span>
              <van-icon name="arrow" size="14" />
            </button>
          </div>
          <div class="hub-right recommend">
            <div class="recommend-top">
              <span class="eyebrow green">随机推荐</span>
              <van-button v-if="activeDish" round icon="replay" size="small" :loading="picking" loading-text="换一道"
                @click="pickRandomDish">换一道</van-button>
            </div>
            <div class="recommend-body">
              <div class="recommend-info">
                <div class="recommend-name">{{ activeDish?.name || '还没有可推荐的菜' }}</div>
                <div class="recommend-ingredients">{{ activeDish?.ingredients || '去后台先添加几道家常菜，首页就能帮你快速做决定。' }}</div>
              </div>
            </div>
          </div>
        </section>

        <van-pull-refresh v-model="refreshing" @refresh="refresh">
          <section class="surface today-menu-hub">
            <div class="today-menu-left">
              <div class="fridge-icon" @click="router.push('/fridge')">
                <div class="fridge-body">
                  <div class="fridge-door fridge-door-l">
                    <div class="fridge-handle" />
                    <div class="fridge-ice">❄️</div>
                  </div>
                  <div class="fridge-door-gap" />
                  <div class="fridge-door fridge-door-r">
                    <div class="fridge-handle" />
                    <div class="fridge-temp">-18°</div>
                  </div>
                </div>
                <div class="fridge-label">冰箱</div>
                <div class="fridge-badge">{{ fridgeItemCount }} 件</div>
              </div>
            </div>

            <div class="today-menu-right">
              <div class="section-head">
                <h2 class="section-title">今日菜单</h2>
                <div class="section-head-actions">
                  <van-button size="mini" round plain to="/daily-menus">详情</van-button>
                  <van-button size="mini" round type="primary" to="/dishes">点菜</van-button>
                </div>
              </div>
              <van-empty v-if="!todayMenuItems.length" image="search" description="还没有今日菜单，去点菜吧" />
              <div v-else class="today-menu-list">
                <div v-for="item in todayMenuItems" :key="item.id" class="today-menu-item">
                  <van-image :src="item.image || fallbackImage" width="48" height="48" fit="cover" radius="6" />
                  <div class="today-menu-item-info">
                    <span class="today-menu-item-name">{{ item.name }}</span>
                    <span class="today-menu-item-meta">{{ item.category }} · {{ item.ingredients }}</span>
                  </div>
                  <span class="today-menu-item-qty">x{{ item.quantity }}</span>
                </div>
              </div>
            </div>
          </section>

          <section class="surface recent">
            <div class="section-head">
              <h2 class="section-title">最近菜价</h2>
              <van-button size="small" round plain to="/prices">全部</van-button>
            </div>

            <van-empty v-if="!recentPrices.length" image="search" description="暂无菜价记录" />
            <van-cell v-for="price in recentPrices" v-else :key="price.id" :title="price.ingredient_name"
              :label="`${price.category || '未分类'} · ${price.market || '本地市场'} · ${price.date}`">
              <template #value>
                <span class="price-value">¥{{ price.price }}</span>
                <span class="price-unit">/{{ price.unit }}</span>
              </template>
            </van-cell>
          </section>
        </van-pull-refresh>
      </section>
    </template>

    <!-- PWA 调试弹窗 -->
    <van-popup v-model:show="showPwaDebug" position="bottom" round :style="{ height: '50vh' }">
      <div class="pwa-debug-popup">
        <div class="popup-header">
          <span class="popup-title">PWA 安装信息</span>
          <van-icon name="cross" @click="showPwaDebug = false" />
        </div>
        <div class="popup-body">
          <div class="debug-row">
            <span class="debug-label">安装状态</span>
            <span class="debug-value">{{ isStandalone ? '✅ 已安装' : '❌ 未安装' }}</span>
          </div>
          <div class="debug-row">
            <span class="debug-label">可安装</span>
            <span class="debug-value">{{ canInstall ? '✅ 是' : '❌ 否' }}</span>
          </div>
          <div class="debug-row">
            <span class="debug-label">浏览器支持</span>
            <span class="debug-value">{{ supportsPwa ? '✅ 支持' : '❌ 不支持' }}</span>
          </div>
          <div class="debug-row" v-if="displayMode">
            <span class="debug-label">显示模式</span>
            <span class="debug-value">{{ displayMode }}</span>
          </div>
          <div class="debug-divider" />
          <div class="debug-section-title">调试日志</div>
          <div class="debug-logs" ref="debugLogRef">
            <div v-for="(log, i) in debugLogs" :key="i" class="debug-log-line">{{ log }}</div>
            <div v-if="!debugLogs.length" class="debug-log-line muted">暂无日志</div>
          </div>
        </div>
      </div>
    </van-popup>
  </div>
</template>

<script setup lang="ts">
import { showDialog, showToast } from 'vant'

type Dish = {
  id: number
  name: string
  image: string
  category: string
  ingredients: string
  method: string
}

type Price = {
  id: number
  ingredient_name: string
  category: string
  price: number
  unit: string
  market: string
  date: string
}

type MenuItem = {
  id: number; dish_id: number; quantity: number
  name: string; image: string; category: string
  ingredients: string; method: string
}

const router = useRouter()
const { family, load, save } = useFamilySession()

const familyCodeInput = ref('')
const joining = ref(false)
const creating = ref(false)
const refreshing = ref(false)
const picking = ref(false)
const activeDish = ref<Dish | null>(null)
const fallbackImage = 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=700&q=80'

const dishCount = ref(0)
const priceCount = ref(0)
const todayMenuItems = ref<MenuItem[]>([])
const recentPrices = ref<Price[]>([])
const recentDishes = ref<Dish[]>([])
const fridgeItemCount = ref(0)

const menuCount = computed(() => todayMenuItems.value.length)

// PWA
const showPwaDebug = ref(false)
const debugLogs = ref<string[]>([])
const debugLogRef = ref<HTMLElement | null>(null)
const isStandalone = ref(false)
const supportsPwa = ref(false)
const canInstall = ref(false)
const installing = ref(false)
const displayMode = ref('')
let deferredPrompt: any = null

function addLog(msg: string) {
  const t = new Date().toLocaleTimeString()
  debugLogs.value.push(`[${t}] ${msg}`)
  nextTick(() => {
    if (debugLogRef.value) debugLogRef.value.scrollTop = debugLogRef.value.scrollHeight
  })
}

function checkStandalone() {
  if (import.meta.client) {
    const mode = (window.navigator as any).standalone ? 'ios-standalone' : window.matchMedia('(display-mode: standalone)').matches ? 'standalone' : window.matchMedia('(display-mode: window-controls-overlay)').matches ? 'window-controls-overlay' : ''
    displayMode.value = mode || 'browser'
    isStandalone.value = !!mode
    if (isStandalone.value) addLog('应用已安装，当前模式：' + displayMode.value)
  }
}

async function installPwa() {
  if (!deferredPrompt) return
  installing.value = true
  addLog('用户点击安装...')
  try {
    deferredPrompt.prompt()
    const result = await deferredPrompt.userChoice
    addLog('用户选择：' + result.outcome)
    if (result.outcome === 'accepted') {
      isStandalone.value = true
      canInstall.value = false
      deferredPrompt = null
    }
  } catch (e: any) {
    addLog('安装失败：' + e.message)
  } finally {
    installing.value = false
  }
}

function detectPwaSupport() {
  if (import.meta.client) {
    checkStandalone()
    supportsPwa.value = 'BeforeInstallPromptEvent' in window || 'onbeforeinstallprompt' in window
    addLog('PWA 支持检测完成' + (supportsPwa.value ? '' : '（不支持）'))
    if (isStandalone.value) addLog('应用已安装，跳过安装提示')
  }
}

onMounted(async () => {
  load()
  familyCodeInput.value = family.value?.code || 'HOME2026'
  if (family.value) await loadAll()

  detectPwaSupport()

  if (import.meta.client) {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault()
      deferredPrompt = e
      canInstall.value = true
      addLog('浏览器触发安装提示（beforeinstallprompt），用户可安装应用')
    })
    window.addEventListener('appinstalled', () => {
      isStandalone.value = true
      canInstall.value = false
      deferredPrompt = null
      addLog('应用安装成功（appinstalled）')
    })
  }
})

async function loadAll() {
  if (!family.value) return
  try {
    const [summary, menu, fridgeData] = await Promise.all([
      $fetch<{ dishCount: number; priceCount: number; randomDish: Dish | null; recentDishes: Dish[]; recentPrices: Price[] }>(
        '/api/summary', { query: { familyCode: family.value.code } }
      ),
      $fetch<{ items: MenuItem[] }>('/api/daily-menus', {
        query: { familyCode: family.value.code }
      }),
      $fetch<{ fridges: any[] }>('/api/fridge', {
        query: { familyCode: family.value.code }
      })
    ])

    dishCount.value = summary.dishCount || 0
    priceCount.value = summary.priceCount || 0
    activeDish.value = summary.randomDish
    recentDishes.value = summary.recentDishes || []
    recentPrices.value = summary.recentPrices || []
    todayMenuItems.value = menu.items || []
    fridgeItemCount.value = (fridgeData.fridges || []).reduce((sum: number, f: any) => sum + (f.itemCount || 0), 0)
  } catch (e) {
    console.error('加载首页数据失败:', e)
  }
}

async function refresh() {
  try { await loadAll() } finally { refreshing.value = false }
}

async function joinFamily() {
  const code = familyCodeInput.value.trim()
  if (!code) return
  joining.value = true
  try {
    const next = await $fetch<{ code: string; name: string }>(`/api/family/${encodeURIComponent(code)}`)
    save(next)
    await loadAll()
    showToast({ type: 'success', message: '已进入家庭' })
  } catch {
    showToast('家庭码不存在，请检查后再试')
  } finally { joining.value = false }
}

async function createFamily() {
  try {
    const res = await showDialog({
      title: '创建新家庭',
      message: '给这个家庭起个名字',
      showInput: true,
      inputValue: '我的小家',
      confirmButtonText: '创建',
      cancelButtonText: '取消'
    })
    const name = ((res as any)?.value || '').trim()
    if (!name) return
    creating.value = true
    const next = await $fetch<{ code: string; name: string }>('/api/family', {
      method: 'POST', body: { name }
    })
    save(next)
    await loadAll()
    showToast({ type: 'success', message: `创建成功：${next.code}` })
  } catch {
    // cancelled or error
  } finally { creating.value = false }
}

function pickRandomDish() {
  const dishes = recentDishes.value
  if (!dishes.length) { showToast('还没有菜谱，先去后台添加吧'); return }
  picking.value = true
  setTimeout(() => {
    activeDish.value = dishes[Math.floor(Math.random() * dishes.length)]
    picking.value = false
  }, 300)
}
</script>

<style scoped>
.home-page {
  min-height: calc(100vh - 46px);
}

.hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 390px;
  gap: 28px;
  align-items: center;
  min-height: min(640px, calc(100vh - 84px));
  padding: 32px;
  background:
    linear-gradient(rgba(255, 255, 255, 0.86), rgba(255, 255, 255, 0.92)),
    url("https://images.unsplash.com/photo-1543339308-43e59d6b73a6?auto=format&fit=crop&w=1600&q=80") center/cover;
}

h1,
h2 {
  margin: 0;
  color: var(--text-primary);
}

.hero h1 {
  font-size: clamp(34px, 8vw, 58px);
  letter-spacing: 0;
}

.hero-text {
  max-width: 540px;
  color: var(--text-secondary);
  font-size: 16px;
  line-height: 1.8;
}

.entry-form {
  padding: 20px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.94);
}

.hero-actions {
  display: grid;
  gap: 12px;
  margin-top: 16px;
}

.dashboard {
  display: grid;
  gap: 14px;
}

.family-card,
.recommend {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 16px;
}

.family-card h1 {
  font-size: 24px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin: 14px 0;
}

.stat {
  padding: 16px;
  text-align: center;
}

.stat span {
  display: block;
  color: var(--green-700);
  font-size: 26px;
  font-weight: 800;
}

.stat p {
  margin: 4px 0 0;
  color: var(--text-muted);
  font-size: 13px;
}

.recommend-copy {
  min-width: 0;
  flex: 1;
}

.recommend-copy h2 {
  margin-bottom: 8px;
  font-size: 22px;
}

.recommend-copy p:last-child {
  margin: 0;
  color: var(--text-muted);
  line-height: 1.6;
}

.recommend-image {
  flex: 0 0 100px;
  border-radius: 8px;
  overflow: hidden;
}

.main-hub {
  display: flex;
  gap: 16px;
  padding: 16px;
}

.hub-left {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 0 0 120px;
}

.hub-quick {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 12px;
  border: 0;
  border-radius: var(--radius-md);
  background: var(--bg-card);
  color: var(--green-700);
  cursor: pointer;
  transition: background 0.2s;
}

.hub-quick:active {
  background: var(--bg-card-hover);
}

.hub-quick .van-icon {
  font-size: 18px;
}

.hub-quick .van-icon:last-child {
  margin-left: auto;
  color: var(--text-muted);
}

.hub-quick span {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.hub-right {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.hub-right.recommend {
  background: var(--green-50);
  border-radius: var(--radius-lg);
  padding: 12px;
}

.recommend-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.recommend-top .eyebrow.green {
  color: var(--green-600);
  font-weight: 600;
}

.recommend-body {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-top: 8px;
}

.recommend-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 70px;
}

.recommend-name {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary);
}

.recommend-ingredients {
  font-size: 12px;
  color: var(--text-muted);
  word-break: break-all;
}

.recommend-image {
  flex: 0 0 80px;
  border-radius: 8px;
  overflow: hidden;
}

.today-menu-hub {
  display: flex;
  gap: 16px;
  padding: 16px;
  overflow: hidden;
}

.today-menu-left {
  flex: 0 0 110px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.fridge-icon {
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  transition: transform 0.2s;
}

.fridge-icon:active {
  transform: scale(0.95);
}

.fridge-body {
  width: 80px;
  height: 110px;
  background: linear-gradient(180deg, #dce4df, #c8d4cd);
  border-radius: 8px 8px 6px 6px;
  display: flex;
  padding: 4px;
  gap: 3px;
  box-shadow:
    0 4px 12px rgba(0,0,0,0.10),
    inset 0 1px 0 rgba(255,255,255,0.5);
  position: relative;
}

.fridge-body::before {
  content: '';
  position: absolute;
  top: 8px;
  left: 50%;
  transform: translateX(-50%);
  width: 10px;
  height: 10px;
  background: #236B52;
  border-radius: 50%;
  opacity: 0.8;
  z-index: 1;
  box-shadow: 0 0 4px rgba(35,107,82,0.4);
}

.fridge-door {
  flex: 1;
  border-radius: 4px;
  background: linear-gradient(135deg, #e8efeb, #d2ddd6);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  padding: 4px;
  position: relative;
  border: 1px solid rgba(255,255,255,0.4);
}

.fridge-door-l {
  border-right: 1px solid rgba(0,0,0,0.06);
}

.fridge-door-r {
  border-left: 1px solid rgba(0,0,0,0.06);
}

.fridge-door-gap {
  width: 4px;
  flex-shrink: 0;
  background: linear-gradient(to bottom, #b0bfb5, #9aad9f);
  border-radius: 1px;
  margin: 4px 0;
}

.fridge-handle {
  width: 14px;
  height: 3px;
  background: linear-gradient(to right, #9aad9f, #b8c8bd);
  border-radius: 2px;
  position: absolute;
  top: 50%;
  margin-top: -1.5px;
}

.fridge-door-l .fridge-handle {
  right: 3px;
}

.fridge-door-r .fridge-handle {
  left: 3px;
}

.fridge-ice {
  font-size: 12px;
  line-height: 1;
  margin-bottom: 6px;
}

.fridge-temp {
  font-size: 7px;
  font-weight: 700;
  color: #3a6b8c;
  margin-bottom: 6px;
}

.fridge-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
}

.fridge-badge {
  font-size: 10px;
  color: var(--text-muted);
  background: var(--bg-page);
  padding: 1px 8px;
  border-radius: 8px;
}

.today-menu-right {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.today-menu-right .section-head {
  padding: 0;
}

.today-menu-list {
  display: grid;
  gap: 8px;
}

.today-menu-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 0;
}

.today-menu-item+.today-menu-item {
  border-top: 1px solid var(--border-soft);
}

.today-menu-item-info {
  display: grid;
  gap: 3px;
  flex: 1;
  min-width: 0;
}

.today-menu-item-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.today-menu-item-meta {
  font-size: 11px;
  color: var(--text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.today-menu-item-qty {
  font-size: 13px;
  font-weight: 600;
  color: var(--green-700);
  background: var(--green-100);
  padding: 1px 8px;
  border-radius: 10px;
}

.recent {
  overflow: hidden;
  padding: 14px 0;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 14px;
}

.section-head-actions {
  display: flex;
  gap: 8px;
}

.price-value {
  color: var(--red-500);
  font-size: 17px;
  font-weight: 600;
}

.price-unit {
  color: var(--text-muted);
  font-size: 12px;
}

@media (max-width: 760px) {
  .hero {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: stretch;
    min-height: calc(100vh - 74px);
    padding: 22px;
  }

  .recommend {
    align-items: stretch;
  }

  .recommend-image {
    display: none;
  }
}

/* PWA 调试弹窗 */
.pwa-debug-popup { display: flex; flex-direction: column; height: 100%; }
.popup-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 16px; border-bottom: 1px solid var(--border-soft);
}
.popup-title { font-size: 16px; font-weight: 600; color: var(--text-primary); }
.popup-body { flex: 1; overflow-y: auto; padding: 16px; }
.debug-row {
  display: flex; align-items: center; justify-content: space-between;
  padding: 10px 0; border-bottom: 1px solid var(--border-soft);
}
.debug-label { font-size: 14px; color: var(--text-secondary); }
.debug-value { font-size: 14px; font-weight: 600; color: var(--text-primary); }
.debug-divider { height: 1px; background: var(--border-soft); margin: 12px 0; }
.debug-section-title { font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 8px; }
.debug-logs {
  background: #1a1a2e; color: #e0e0e0; border-radius: 8px;
  padding: 12px; font-size: 12px; line-height: 1.8; font-family: monospace;
  max-height: 200px; overflow-y: auto;
}
.debug-log-line { white-space: pre-wrap; word-break: break-all; }
.debug-log-line.muted { color: #666; }
</style>
