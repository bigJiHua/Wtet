<template>
  <div class="page-shell admin-page">
    <van-empty v-if="!family" image="search" description="请先输入家庭码">
      <van-button round type="primary" to="/join">去输入家庭码</van-button>
    </van-empty>

    <template v-else>
      <!-- 家庭信息卡片 -->
      <section class="profile-card surface">
        <div class="profile-avatar">
          <van-icon name="friends-o" size="32" color="#fff" />
        </div>
        <div class="profile-info">
          <h1>{{ family.name }}</h1>
          <div class="profile-code" @click="copyCode">
            <span>{{ family.code }}</span>
            <van-icon name="description" size="14" />
          </div>
        </div>
      </section>

      <!-- 统计 -->
      <section class="stats-row">
        <div class="stat-item surface" @click="router.push('/daily-menus')">
          <span class="stat-num">{{ menuCount }}</span>
          <span class="stat-label">今日菜单</span>
          <van-icon name="arrow" size="14" color="#7D8B81" />
        </div>
        <div class="stat-item surface" @click="router.push('/dishes')">
          <span class="stat-num">{{ dishCount }}</span>
          <span class="stat-label">道菜谱</span>
          <van-icon name="arrow" size="14" color="#7D8B81" />
        </div>
        <div class="stat-item surface" @click="router.push('/prices')">
          <span class="stat-num">{{ priceCount }}</span>
          <span class="stat-label">条菜价</span>
          <van-icon name="arrow" size="14" color="#7D8B81" />
        </div>
      </section>

      <!-- 管理中心 -->
      <section class="menu-group surface">
        <h2 class="section-title">管理中心</h2>
        <div class="menu-list">
          <div class="menu-item" @click="router.push('/dishes/manage')">
            <div class="menu-icon-wrap green">
              <van-icon name="orders-o" size="20" />
            </div>
            <div class="menu-text">
              <span class="menu-name">菜品编辑</span>
              <span class="menu-desc">增删改家庭菜谱</span>
            </div>
            <van-icon name="arrow" size="16" color="#C5CBC6" />
          </div>

          <div class="menu-item" @click="router.push('/daily-menus/manage')">
            <div class="menu-icon-wrap gold">
              <van-icon name="cart-o" size="20" />
            </div>
            <div class="menu-text">
              <span class="menu-name">今日菜单编辑</span>
              <span class="menu-desc">管理今日点菜清单</span>
            </div>
            <van-icon name="arrow" size="16" color="#C5CBC6" />
          </div>

          <div class="menu-item" @click="router.push('/prices/manage')">
            <div class="menu-icon-wrap teal">
              <van-icon name="balance-o" size="20" />
            </div>
            <div class="menu-text">
              <span class="menu-name">菜价编辑</span>
              <span class="menu-desc">记录市场菜价</span>
            </div>
            <van-icon name="arrow" size="16" color="#C5CBC6" />
          </div>
        </div>
      </section>

      <!-- 安全 -->
      <section class="menu-group surface">
        <h2 class="section-title">安全</h2>
        <div class="menu-list">
          <div class="menu-item" @click="openPinDialog">
            <div class="menu-icon-wrap teal">
              <van-icon name="lock" size="20" />
            </div>
            <div class="menu-text">
              <span class="menu-name">管理 PIN</span>
              <span class="menu-desc">{{ adminPin ? '已设置（点击修改）' : '未设置，编辑菜品/菜价需要' }}</span>
            </div>
            <van-icon name="arrow" size="16" color="#C5CBC6" />
          </div>
        </div>
      </section>

      <!-- 设置 -->
      <section class="menu-group surface">
        <h2 class="section-title">设置</h2>
        <div class="menu-list">
          <div class="menu-item" @click="router.push('/join')">
            <div class="menu-icon-wrap gray">
              <van-icon name="exchange" size="20" />
            </div>
            <div class="menu-text">
              <span class="menu-name">切换家庭</span>
              <span class="menu-desc">加入或创建其他家庭</span>
            </div>
            <van-icon name="arrow" size="16" color="#C5CBC6" />
          </div>

          <div class="menu-item danger" @click="handleLeave">
            <div class="menu-icon-wrap red">
              <van-icon name="delete-o" size="20" />
            </div>
            <div class="menu-text">
              <span class="menu-name">退出当前家庭</span>
              <span class="menu-desc">退出后将清除本地家庭记录</span>
            </div>
            <van-icon name="arrow" size="16" color="#C5CBC6" />
          </div>
        </div>
      </section>

      <!-- PIN 设置弹窗 -->
      <van-dialog
        v-model:show="showPinEdit"
        title="设置管理 PIN"
        show-cancel-button
        @confirm="handleSavePin"
      >
        <div style="padding: 16px;">
          <van-field
            v-model="pinInput"
            type="password"
            placeholder="请输入管理 PIN（默认 2468）"
            clearable
          />
        </div>
      </van-dialog>

      <!-- 关于 -->
      <div class="about">
        <span>今天吃什么 · 家庭菜谱助手</span>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { showConfirmDialog, showToast } from 'vant'

const router = useRouter()
const { family, adminPin, load, saveAdminPin, clear } = useFamilySession()

const dishCount = ref(0)
const priceCount = ref(0)
const menuCount = ref(0)
const showPinEdit = ref(false)
const pinInput = ref('')

onMounted(async () => {
  load()
  pinInput.value = adminPin.value || ''
  if (!family.value) return
  await loadStats()
})

async function loadStats() {
  if (!family.value) return
  try {
    const [summary, menu] = await Promise.all([
      $fetch<{ dishCount: number; priceCount: number; todayMenu: any[] }>('/api/summary', {
        query: { familyCode: family.value.code }
      }),
      $fetch<{ items: any[] }>('/api/daily-menus', {
        query: { familyCode: family.value.code }
      })
    ])
    dishCount.value = summary.dishCount || 0
    priceCount.value = summary.priceCount || 0
    menuCount.value = menu.items?.length || 0
  } catch {
    // 静默降级
  }
}

async function copyCode() {
  if (!family.value) return
  try {
    await navigator.clipboard.writeText(family.value.code)
    showToast({ type: 'success', message: '家庭码已复制' })
  } catch {
    showToast(family.value.code)
  }
}

async function handleLeave() {
  await showConfirmDialog({
    title: '退出家庭',
    message: '退出后将清除本地家庭记录，确定退出吗？'
  })
  clear()
  router.push('/')
  showToast('已退出当前家庭')
}

function openPinDialog() {
  pinInput.value = adminPin.value || ''
  showPinEdit.value = true
}

function handleSavePin() {
  const pin = pinInput.value.trim()
  if (!pin) {
    showToast('请输入管理 PIN')
    return
  }
  saveAdminPin(pin)
  showToast({ type: 'success', message: '管理 PIN 已保存' })
}
</script>

<style scoped>
.admin-page {
  display: grid;
  gap: 14px;
  padding-bottom: 24px;
}

/* ---- 个人卡片 ---- */
.profile-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px;
  background: linear-gradient(135deg, var(--green-700), var(--green-800));
}

.profile-avatar {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: rgba(255,255,255,0.18);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.profile-info {
  flex: 1;
  min-width: 0;
}

.profile-info h1 {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  color: #fff;
}

.profile-code {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
  padding: 2px 10px;
  background: rgba(255,255,255,0.15);
  border-radius: 12px;
  font-size: 13px;
  color: rgba(255,255,255,0.9);
  cursor: pointer;
}

/* ---- 统计 ---- */
.stats-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 14px 10px;
  cursor: pointer;
  position: relative;
}

.stat-item .van-icon {
  position: absolute;
  top: 8px;
  right: 8px;
}

.stat-num {
  font-size: 26px;
  font-weight: 800;
  color: var(--green-700);
}

.stat-label {
  font-size: 12px;
  color: var(--text-muted);
}

/* ---- 菜单组 ---- */
.menu-group {
  overflow: hidden;
  padding: 16px;
}

.menu-list {
  display: grid;
  gap: 4px;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: background 0.2s;
}

.menu-item:active {
  background: var(--bg-card-hover);
}

.menu-icon-wrap {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: #fff;
}

.menu-icon-wrap.green  { background: var(--green-600); }
.menu-icon-wrap.gold   { background: var(--gold-500); }
.menu-icon-wrap.teal   { background: var(--green-400); }
.menu-icon-wrap.gray   { background: var(--text-muted); }
.menu-icon-wrap.red    { background: var(--red-500); }

.menu-text {
  flex: 1;
  min-width: 0;
  display: grid;
  gap: 1px;
}

.menu-name {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
}

.menu-desc {
  font-size: 12px;
  color: var(--text-muted);
}

.menu-item.danger .menu-name {
  color: var(--red-500);
}

/* ---- 关于 ---- */
.about {
  text-align: center;
  padding: 12px 0 4px;
  font-size: 12px;
  color: var(--text-muted);
}
</style>
