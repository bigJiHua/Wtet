<template>
  <div class="page-shell fridge-page">
    <van-empty v-if="!family" image="search" description="请先输入家庭码">
      <van-button round type="primary" to="/join">去输入家庭码</van-button>
    </van-empty>

    <template v-else>
      <!-- 顶部操作栏 -->
      <div class="toolbar surface">
        <span class="toolbar-title">冰箱管理</span>
        <div class="toolbar-actions">
          <van-button size="mini" round plain icon="plus" @click="openCreateFridge">创建冰箱</van-button>
        </div>
      </div>

      <!-- 冰箱列表 -->
      <div v-if="fridges.length" class="fridge-list">
        <div v-for="fridge in fridges" :key="fridge.id" class="fridge-unit">
          <!-- 冰箱头 -->
          <div class="fridge-header">
            <span class="fridge-name">{{ fridge.name }}</span>
            <span class="fridge-type-badge">{{ typeLabel(fridge.type) }}</span>
            <span class="fridge-count">{{ fridge.itemCount }} 件</span>
            <van-icon name="delete" class="fridge-del" @click="deleteFridge(fridge)" />
          </div>

          <!-- 双门冰箱 -->
          <template v-if="fridge.type === 'double_door'">
            <div class="fridge-double-wrapper">
              <div class="fridge-double">
                <div class="fridge-top-bar">
                  <div class="brand-logo">✨</div>
                  <div class="status-indicator">
                    <span class="status-dot"></span> 运行中
                  </div>
                </div>
                <div class="fridge-doors">
                  <div class="door door-left">
                    <div class="door-handle left-handle"></div>
                    <div class="door-content">
                      <div class="door-title">冷冻室</div>
                      <div v-for="zone in fridge.zones.filter((z: any) => z.side === 'left')" :key="zone.id"
                        class="zone-card">
                        <div class="zone-header">
                          <span class="zone-icon">🧊</span>
                          <span class="zone-name">{{ zone.name }}</span>
                          <span class="zone-count">{{ zone.item_count }} 件</span>
                          <van-icon name="plus" class="zone-add-icon" @click.stop="addItemToZone(zone)" />
                        </div>
                        <div class="zone-items">
                          <div v-for="item in zoneItems(zone.id)" :key="item.id" class="zone-item"
                            @click.stop="adjustItem(item)">
                            <span class="item-name">{{ item.name }}</span>
                            <div class="zone-item-actions">
                              <span class="item-qty">x{{ item.quantity }}<small>{{ item.unit }}</small></span>
                              <van-icon name="delete" class="item-del-icon" @click.stop="deleteItemDirect(item)" />
                            </div>
                          </div>
                          <div v-if="!zoneItems(zone.id).length" class="zone-empty">暂无物品</div>
                        </div>
                        <div class="zone-actions">
                          <van-button size="mini" round plain icon="edit" @click.stop="editZoneName(zone)">重命名</van-button>
                          <van-button size="mini" round plain icon="delete" @click.stop="deleteZone(zone)">删除</van-button>
                        </div>
                      </div>
                      <van-button size="mini" round plain icon="plus" class="add-zone-btn"
                        @click="openAddZoneForFridge(fridge, 'left')">+ 新增分区</van-button>
                    </div>
                  </div>
                  <div class="door-separator"></div>
                  <div class="door door-right">
                    <div class="door-handle right-handle"></div>
                    <div class="door-content">
                      <div class="door-title">冷藏室</div>
                      <div v-for="zone in fridge.zones.filter((z: any) => z.side === 'right')" :key="zone.id"
                        class="zone-card">
                        <div class="zone-header">
                          <span class="zone-icon">❄️</span>
                          <span class="zone-name">{{ zone.name }}</span>
                          <span class="zone-count">{{ zone.item_count }} 件</span>
                          <van-icon name="plus" class="zone-add-icon" @click.stop="addItemToZone(zone)" />
                        </div>
                        <div class="zone-items">
                          <div v-for="item in zoneItems(zone.id)" :key="item.id" class="zone-item"
                            @click.stop="adjustItem(item)">
                            <span class="item-name">{{ item.name }}</span>
                            <div class="zone-item-actions">
                              <span class="item-qty">x{{ item.quantity }}<small>{{ item.unit }}</small></span>
                              <van-icon name="delete" class="item-del-icon" @click.stop="deleteItemDirect(item)" />
                            </div>
                          </div>
                          <div v-if="!zoneItems(zone.id).length" class="zone-empty">暂无物品</div>
                        </div>
                        <div class="zone-actions">
                          <van-button size="mini" round plain icon="edit" @click.stop="editZoneName(zone)">重命名</van-button>
                          <van-button size="mini" round plain icon="delete" @click.stop="deleteZone(zone)">删除</van-button>
                        </div>
                      </div>
                      <van-button size="mini" round plain icon="plus" class="add-zone-btn"
                        @click="openAddZoneForFridge(fridge, 'right')">+ 新增分区</van-button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </template>

          <!-- 单门冰箱 -->
          <template v-else-if="fridge.type === 'single_door'">
            <div class="fridge-single-wrapper">
              <div class="fridge-single">
                <div class="fridge-top-bar">
                  <div class="brand-logo">❄️ 直冷冰箱</div>
                  <div class="status-indicator">
                    <span class="status-dot"></span>
                    4°C / -18°C
                  </div>
                </div>
                <div class="single-body-shelves">
                  <!-- 每层为一个分区 -->
                  <div v-for="(zone, zi) in fridge.zones" :key="zone.id" class="single-shelf">
                    <div class="shelf-dash"></div>
                    <div class="shelf-panel">
                      <div class="shelf-label-row">
                        <span class="zone-icon">{{ zi === 0 ? '🥬' : '🧊' }}</span>
                        <span class="zone-name">{{ zone.name }}</span>
                        <span class="shelf-temp-badge">{{ zi === 0 ? '4°C' : '-18°C' }}</span>
                        <span class="zone-count">{{ zone.item_count }} 件</span>
                        <van-icon name="plus" class="zone-add-icon" @click.stop="addItemToZone(zone)" />
                      </div>
                      <div class="zone-items">
                        <div v-for="item in zoneItems(zone.id)" :key="item.id" class="zone-item"
                          @click.stop="adjustItem(item)">
                          <span class="item-name">{{ item.name }}</span>
                          <div class="zone-item-actions">
                            <span class="item-qty">x{{ item.quantity }}<small>{{ item.unit }}</small></span>
                            <van-icon name="delete" class="item-del-icon" @click.stop="deleteItemDirect(item)" />
                          </div>
                        </div>
                        <div v-if="!zoneItems(zone.id).length" class="zone-empty">暂无物品</div>
                      </div>
                      <div class="zone-actions">
                        <van-button size="mini" round plain icon="edit" @click.stop="editZoneName(zone)">重命名</van-button>
                        <van-button v-if="fridge.zones.length > 1" size="mini" round plain icon="delete" @click.stop="deleteZone(zone)">删除</van-button>
                      </div>
                    </div>
                  </div>
                  <van-button size="mini" round plain icon="plus" class="add-zone-btn shelf-add-btn"
                    @click="openAddZoneForFridge(fridge, 'left')">+ 新增一层</van-button>
                </div>
              </div>
            </div>
          </template>

          <!-- 冰柜 -->
          <template v-else>
            <div class="fridge-chest-wrapper">
              <div class="fridge-chest">
                <div class="fridge-top-bar">
                  <div class="brand-logo">🍦 卧式冰柜</div>
                  <div class="status-indicator">
                    <span class="status-dot"></span>
                    -18°C
                  </div>
                </div>
                <div class="chest-body">
                  <div class="chest-lid">
                    <span class="chest-lid-text">上开盖</span>
                  </div>
                  <!-- 只有一个分区：无隔断的整柜 -->
                  <template v-if="fridge.zones.length === 1">
                    <div class="chest-single-box">
                      <div class="chest-box-header">
                        <span class="zone-icon">🧊</span>
                        <span class="zone-name">{{ fridge.zones[0].name }}</span>
                        <span class="zone-count">{{ fridge.zones[0].item_count }} 件</span>
                        <van-icon name="plus" class="zone-add-icon" @click.stop="addItemToZone(fridge.zones[0])" />
                      </div>
                      <div class="zone-items chest-items-grid">
                        <div v-for="item in zoneItems(fridge.zones[0].id)" :key="item.id" class="chest-item-tag"
                          @click.stop="adjustItem(item)">
                          <span class="item-name">{{ item.name }}</span>
                          <span class="item-qty">x{{ item.quantity }}<small>{{ item.unit }}</small></span>
                          <van-icon name="delete" class="item-del-icon" @click.stop="deleteItemDirect(item)" />
                        </div>
                        <div v-if="!zoneItems(fridge.zones[0].id).length" class="zone-empty">暂无物品</div>
                      </div>
                      <div class="zone-actions">
                        <van-button size="mini" round plain icon="edit" @click.stop="editZoneName(fridge.zones[0])">重命名</van-button>
                      </div>
                    </div>
                  </template>
                  <!-- 多个分区：用隔板分开 -->
                  <template v-else>
                    <div class="chest-divided-box">
                      <div v-for="zone in fridge.zones" :key="zone.id" class="chest-div-zone">
                        <div class="chest-div-bar"></div>
                        <div class="chest-box-header chest-box-header-sm">
                          <span class="zone-icon">🧊</span>
                          <span class="zone-name">{{ zone.name }}</span>
                          <span class="zone-count">{{ zone.item_count }} 件</span>
                          <van-icon name="plus" class="zone-add-icon" @click.stop="addItemToZone(zone)" />
                        </div>
                        <div class="zone-items chest-items-grid">
                          <div v-for="item in zoneItems(zone.id)" :key="item.id" class="chest-item-tag"
                            @click.stop="adjustItem(item)">
                            <span class="item-name">{{ item.name }}</span>
                            <span class="item-qty">x{{ item.quantity }}<small>{{ item.unit }}</small></span>
                            <van-icon name="delete" class="item-del-icon" @click.stop="deleteItemDirect(item)" />
                          </div>
                          <div v-if="!zoneItems(zone.id).length" class="zone-empty">暂无物品</div>
                        </div>
                        <div class="zone-actions">
                          <van-button size="mini" round plain icon="edit" @click.stop="editZoneName(zone)">重命名</van-button>
                          <van-button size="mini" round plain icon="delete" @click.stop="deleteZone(zone)">删除</van-button>
                        </div>
                      </div>
                    </div>
                  </template>
                  <van-button size="mini" round plain icon="plus" class="add-zone-btn chest-add-btn"
                    @click="openAddZoneForFridge(fridge, 'left')">+ 新增隔间</van-button>
                </div>
              </div>
            </div>
          </template>
        </div>
      </div>

      <div v-else class="fridge-empty-state">
        <van-empty description="还没有冰箱，点击上方「创建冰箱」开始吧" />
      </div>
    </template>

    <!-- 创建冰箱弹窗 -->
    <van-popup v-model:show="showCreateFridge" round position="bottom" class="popup-form">
      <div class="popup-header">
        <span>创建冰箱</span>
        <van-icon name="cross" @click="showCreateFridge = false" />
      </div>
      <div class="popup-body">
        <van-field v-model="createForm.name" label="名称" placeholder="例如：客厅冰箱" maxlength="20" />
        <div class="type-selector">
          <div class="type-label">类型</div>
          <div class="type-options">
            <div v-for="t in fridgeTypes" :key="t.value" class="type-option"
              :class="{ active: createForm.type === t.value }" @click="createForm.type = t.value">
              <span class="type-emoji">{{ t.emoji }}</span>
              <span class="type-text">{{ t.label }}</span>
            </div>
          </div>
        </div>
        <van-button round block type="primary" :loading="savingFridge" @click="submitCreateFridge">创建</van-button>
      </div>
    </van-popup>

    <!-- 新增分区弹窗 -->
    <van-popup v-model:show="showAddZone" round position="bottom" class="popup-form">
      <div class="popup-header">
        <span>新增分区</span>
        <van-icon name="cross" @click="showAddZone = false" />
      </div>
      <div class="popup-body">
        <van-field v-model="zoneForm.name" label="名称" placeholder="例如：零食区" maxlength="20" />
        <van-field v-model="zoneForm.fridgeId" label="冰箱ID" v-if="false" />
        <van-button round block type="primary" :loading="savingZone" @click="submitAddZone">创建</van-button>
      </div>
    </van-popup>

    <!-- 新增物品弹窗 -->
    <van-popup v-model:show="showAddItem" round position="bottom" class="popup-form">
      <div class="popup-header">
        <span>物品入库</span>
        <van-icon name="cross" @click="showAddItem = false" />
      </div>
      <div class="popup-body">
        <van-field v-model="itemForm.name" label="名称" placeholder="物品名称" maxlength="20" />
        <van-field v-model="itemForm.quantity" label="数量" type="digit" placeholder="数量" />
        <van-field v-model="itemForm.unit" label="单位" placeholder="个/斤/袋…" maxlength="6" />
        <van-field v-model="itemForm.fridgeId" label="冰箱ID" v-if="false" />
        <van-button round block type="primary" :loading="savingItem" @click="submitAddItem">入库</van-button>
      </div>
    </van-popup>

    <!-- 调整物品弹窗 -->
    <van-popup v-model:show="showAdjustPopup" round position="bottom" class="popup-form">
      <div class="popup-header">
        <span>调整物品</span>
        <van-icon name="cross" @click="showAdjustPopup = false" />
      </div>
      <div class="popup-body">
        <van-cell title="物品" :value="adjustItemData?.name" />
        <van-cell title="当前数量" :value="`${adjustItemData?.quantity} ${adjustItemData?.unit}`" />
        <van-field v-model="adjustForm.change" type="digit" label="调整量" placeholder="正数入库，负数出库">
          <template #button>
            <van-button size="mini" @click="quickAdjust(1)">+1</van-button>
            <van-button size="mini" @click="quickAdjust(-1)">-1</van-button>
            <van-button size="mini" @click="quickAdjust(5)">+5</van-button>
            <van-button size="mini" @click="quickAdjust(-5)">-5</van-button>
          </template>
        </van-field>
        <van-button round block type="primary" :loading="savingAdjust" @click="submitAdjust">确认调整</van-button>
        <van-button round block plain type="danger" style="margin-top: 8px;"
          @click="deleteItemFromAdjust">移除此物品</van-button>
      </div>
    </van-popup>

    <!-- 重命名分区弹窗 -->
    <van-popup v-model:show="showRenamePopup" round position="bottom" class="popup-form">
      <div class="popup-header">
        <span>重命名分区</span>
        <van-icon name="cross" @click="showRenamePopup = false" />
      </div>
      <div class="popup-body">
        <van-field v-model="renameForm.name" label="名称" placeholder="新名称" maxlength="20" />
        <van-button round block type="primary" :loading="savingRename" @click="submitRename">保存</van-button>
      </div>
    </van-popup>
  </div>
</template>

<script setup lang="ts">
import { showToast, showConfirmDialog } from 'vant'
import { showDialog } from 'vant'
import 'vant/es/dialog/style'

const router = useRouter()
const route = useRoute()
const { family, adminPin, load: loadSession } = useFamilySession()
onMounted(() => { loadSession(); loadAll() })

const fridgeTypes = [
  { value: 'double_door', label: '双门冰箱', emoji: '🧊' },
  { value: 'single_door', label: '单门冰箱', emoji: '❄️' },
  { value: 'freezer_chest', label: '冰柜', emoji: '🍦' },
]

function typeLabel(type: string) {
  return fridgeTypes.find(t => t.value === type)?.label || type
}

// ---- state ----
const fridges = ref<any[]>([])
const items = ref<any[]>([])

// create fridge
const showCreateFridge = ref(false)
const createForm = ref({ name: '新冰箱', type: 'double_door' })
const savingFridge = ref(false)

// add zone
const showAddZone = ref(false)
const zoneForm = ref({ name: '', fridgeId: 0, side: 'left' })
const savingZone = ref(false)

// add item
const showAddItem = ref(false)
const itemForm = ref({ name: '', quantity: '1', unit: '个', fridgeId: 0 })
const savingItem = ref(false)

// adjust item
const showAdjustPopup = ref(false)
const adjustItemData = ref<any>(null)
const adjustForm = ref({ change: '' })
const savingAdjust = ref(false)

// rename
const showRenamePopup = ref(false)
const renameZoneTarget = ref<any>(null)
const renameForm = ref({ name: '' })
const savingRename = ref(false)

// ---- helpers ----
function errMsg(e: any, fallback: string) {
  return e?.data?.statusMessage || e?.statusMessage || fallback
}

function requirePin() {
  if (!adminPin.value) {
    showDialog({ title: '提示', message: '请先设置管理密码' }).then(() => router.push('/admin'))
    return null
  }
  return adminPin.value
}

function zoneItems(zoneId: number) {
  return items.value.filter((i: any) => i.fridge_zone_id === zoneId)
}

async function loadAll() {
  if (!family.value) return
  try {
    const [fridgeData, itemsData] = await Promise.all([
      $fetch('/api/fridge', { query: { familyCode: family.value.code } }),
      $fetch('/api/fridge/items', { query: { familyCode: family.value.code } }),
    ])
    fridges.value = (fridgeData as any).fridges
    items.value = (itemsData as any).items
  } catch {
    // ignore
  }
}



// ---- create fridge ----
function openCreateFridge() {
  createForm.value = { name: '新冰箱', type: 'double_door' }
  showCreateFridge.value = true
}

async function submitCreateFridge() {
  const adminPin = requirePin()
  if (!adminPin) return
  savingFridge.value = true
  try {
    await $fetch('/api/fridge', {
      method: 'POST',
      body: { ...createForm.value, familyCode: family.value.code, adminPin },
    })
    console.log('[fridge] 创建冰箱成功', createForm.value)
    showToast({ type: 'success', message: '冰箱已创建' })
    showCreateFridge.value = false
    await loadAll()
  } catch (error: any) {
    console.error('[fridge] 创建冰箱失败', error)
    showToast(errMsg(error, '创建失败'))
  } finally { savingFridge.value = false }
}

// ---- delete fridge ----
async function deleteFridge(fridge: any) {
  try {
    await showConfirmDialog({
      title: '提示',
      message: `确定删除冰箱「${fridge.name}」？其内部所有分区和物品都将被移除。`,
    })
    const adminPin = requirePin()
    if (!adminPin) return
    await $fetch(`/api/fridge/${fridge.id}`, {
      method: 'DELETE',
      body: { adminPin },
    })
    console.log('[fridge] 删除冰箱成功', fridge)
    showToast({ type: 'success', message: '冰箱已删除' })
    await loadAll()
  } catch {
    // cancelled
  }
}

// ---- add zone ----
function openAddZoneForFridge(fridge: any, side: string) {
  zoneForm.value = { name: '', fridgeId: fridge.id, side }
  showAddZone.value = true
}

async function submitAddZone() {
  if (!zoneForm.value.name) return
  const adminPin = requirePin()
  if (!adminPin) return
  savingZone.value = true
  try {
    await $fetch('/api/fridge/zones', {
      method: 'POST',
      body: {
        name: zoneForm.value.name,
        side: zoneForm.value.side,
        fridge_id: zoneForm.value.fridgeId,
        familyCode: family.value.code,
        adminPin,
      },
    })
    console.log('[fridge] 创建分区成功', zoneForm.value)
    showToast({ type: 'success', message: '分区已创建' })
    showAddZone.value = false
    await loadAll()
  } catch (error: any) {
    console.error('[fridge] 创建分区失败', error)
    showToast(errMsg(error, '创建失败'))
  } finally { savingZone.value = false }
}

async function submitAddItem() {
  if (!itemForm.value.name || !itemForm.value.quantity) return
  const adminPin = requirePin()
  if (!adminPin) return
  savingItem.value = true
  try {
    let zoneId = tempZoneId.value
    if (!zoneId) {
      const fridgeId = itemForm.value.fridgeId
      const zones = fridges.value.find((f: any) => f.id === fridgeId)?.zones
      if (!zones || !zones.length) {
        showToast('请先选择分区')
        return
      }
      zoneId = zones[0].id
    }
    await $fetch('/api/fridge/items', {
      method: 'POST',
      body: {
        fridgeZoneId: zoneId,
        name: itemForm.value.name,
        quantity: Number(itemForm.value.quantity),
        unit: itemForm.value.unit,
        familyCode: family.value.code,
        adminPin,
      },
    })
    tempZoneId.value = 0
    console.log('[fridge] 物品入库成功', itemForm.value)
    showToast({ type: 'success', message: '已入库' })
    showAddItem.value = false
    await loadAll()
  } catch (error: any) {
    console.error('[fridge] 物品入库失败', error)
    showToast(errMsg(error, '入库失败'))
  } finally { savingItem.value = false }
}

function addItemToZone(zone: any) {
  itemForm.value = { name: '', quantity: '1', unit: '个', fridgeId: 0 }
  tempZoneId.value = zone.id
  showAddItem.value = true
}

const tempZoneId = ref(0)
function adjustItem(item: any) {
  adjustItemData.value = item
  adjustForm.value.change = ''
  showAdjustPopup.value = true
}

function quickAdjust(delta: number) {
  const cur = Number(adjustForm.value.change) || 0
  adjustForm.value.change = String(cur + delta)
}

async function submitAdjust() {
  if (!adjustItemData.value || !adjustForm.value.change) return
  const adminPin = requirePin()
  if (!adminPin) return
  savingAdjust.value = true
  try {
    const delta = Number(adjustForm.value.change)
    await $fetch(`/api/fridge/items/${adjustItemData.value.id}`, {
      method: 'PUT',
      body: { delta, adminPin },
    })
    console.log('[fridge] 调整物品成功', adjustItemData.value, { delta })
    showToast({ type: 'success', message: '已调整' })
    showAdjustPopup.value = false
    await loadAll()
  } catch (error: any) {
    console.error('[fridge] 调整物品失败', error)
    showToast(errMsg(error, '调整失败'))
  } finally { savingAdjust.value = false }
}

async function deleteItemFromAdjust() {
  if (!adjustItemData.value) return
  showAdjustPopup.value = false
  await deleteItemDirect(adjustItemData.value)
}

// ---- delete item ----
async function deleteItemDirect(item: any) {
  try {
    await showConfirmDialog({
      title: '提示',
      message: `确定移除「${item.name}」x${item.quantity}${item.unit}？`,
    })
    const adminPin = requirePin()
    if (!adminPin) return
    await $fetch(`/api/fridge/items/${item.id}`, {
      method: 'DELETE',
      body: { adminPin },
    })
    console.log('[fridge] 移除物品成功', item)
    showToast({ type: 'success', message: '已移除' })
    await loadAll()
  } catch {
    // cancelled
  }
}

// ---- rename zone ----
function editZoneName(zone: any) {
  renameZoneTarget.value = zone
  renameForm.value.name = zone.name
  showRenamePopup.value = true
}

async function submitRename() {
  if (!renameZoneTarget.value || !renameForm.value.name) return
  const adminPin = requirePin()
  if (!adminPin) return
  savingRename.value = true
  try {
    await $fetch(`/api/fridge/zones/${renameZoneTarget.value.id}`, {
      method: 'PUT',
      body: { name: renameForm.value.name, adminPin },
    })
    console.log('[fridge] 重命名分区成功', renameZoneTarget.value, renameForm.value)
    showToast({ type: 'success', message: '已重命名' })
    showRenamePopup.value = false
    await loadAll()
  } catch (error: any) {
    console.error('[fridge] 重命名分区失败', error)
    showToast(errMsg(error, '重命名失败'))
  } finally { savingRename.value = false }
}

// ---- delete zone ----
async function deleteZone(zone: any) {
  try {
    await showConfirmDialog({
      title: '提示',
      message: `确定删除分区「${zone.name}」？其内部所有物品也将被移除。`,
    })
    const adminPin = requirePin()
    if (!adminPin) return
    await $fetch(`/api/fridge/zones/${zone.id}`, {
      method: 'DELETE',
      body: { adminPin },
    })
    console.log('[fridge] 删除分区成功', zone)
    showToast({ type: 'success', message: '分区已删除' })
    await loadAll()
  } catch {
    // cancelled
  }
}


</script>

<style scoped>
/* ===== 页面底色 ===== */
.fridge-page {
  padding: 0 0 32px 0;
  min-height: 100vh;
  background: linear-gradient(180deg, #eef2f5 0%, #e2e8f0 50%, #dbe4ec 100%);
}

/* ===== 工具栏 ===== */
.toolbar {
  display: flex;
  align-items: center;
  padding: 10px 12px;
  margin: 8px;
  position: sticky;
  top: 0;
  z-index: 10;
  backdrop-filter: blur(16px);
  background: rgba(255, 255, 255, 0.82);
  border-radius: 16px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
}

.toolbar-title {
  font-size: 18px;
  font-weight: 800;
  color: #1e293b;
  margin-right: auto;
  letter-spacing: -0.3px;
}

.toolbar-actions {
  display: flex;
  gap: 8px;
}

.fridge-page :deep(.van-button--small) {
  font-size: 12px;
  padding: 0 12px;
  height: 30px;
  border-radius: 15px;
}

/* ===== 冰箱列表 ===== */
.fridge-list {
  padding: 4px 6px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.fridge-unit {
  width: 100%;
}

/* ===== 冰箱头部 ===== */
.fridge-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  background: linear-gradient(135deg, #ffffff 0%, #f1f5f9 100%);
  border-radius: 16px 16px 4px 4px;
  border-bottom: 2px solid #e2e8f0;
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.03);
}

.fridge-name {
  font-size: 16px;
  font-weight: 700;
  color: #1e293b;
  letter-spacing: -0.2px;
}

.fridge-type-badge {
  font-size: 10px;
  background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%);
  color: #1d4ed8;
  padding: 2px 10px;
  border-radius: 10px;
  font-weight: 600;
}

.fridge-count {
  margin-left: auto;
  font-size: 12px;
  color: #94a3b8;
  font-weight: 500;
  background: #f1f5f9;
  padding: 2px 10px;
  border-radius: 10px;
}

.fridge-del {
  font-size: 18px;
  color: #ef4444;
  opacity: 0.5;
  transition: all 0.2s;
}

.fridge-del:active {
  opacity: 1;
  transform: scale(1.15);
}

.fridge-empty-state {
  padding-top: 80px;
}

/* =====================================================
   双门冰箱 - 不锈钢左右对开门
   ===================================================== */
.fridge-double-wrapper {
  padding: 0;
}

.fridge-double {
  background: linear-gradient(180deg, #c8cdd2 0%, #b0b8bf 3%, #d8dde2 6%, #c4cad0 100%);
  border-radius: 0 0 14px 14px;
  overflow: hidden;
  box-shadow:
    0 4px 20px rgba(0, 0, 0, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.3);
  border: 3px solid #a8b0b8;
  border-top: none;
}

.fridge-top-bar {
  background: linear-gradient(180deg, #3b4148 0%, #2d3338 100%);
  padding: 8px 14px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #1e2226;
}

.brand-logo {
  font-size: 12px;
  color: #e2e8f0;
  font-weight: 700;
  letter-spacing: 1px;
  text-transform: uppercase;
}

.status-indicator {
  font-size: 11px;
  color: #94a3b8;
  display: flex;
  align-items: center;
  gap: 5px;
}

.status-dot {
  width: 6px;
  height: 6px;
  background: #22c55e;
  border-radius: 50%;
  box-shadow: 0 0 6px rgba(34, 197, 94, 0.6);
}

.fridge-doors {
  display: flex;
  padding: 6px;
  gap: 0;
  background: linear-gradient(180deg, #bcc3c9 0%, #a8b0b7 50%, #bcc3c9 100%);
}

.door {
  flex: 1;
  background: linear-gradient(135deg, #f8fafc 0%, #e8edf2 30%, #f0f4f8 60%, #dce3e9 100%);
  border-radius: 10px;
  padding: 8px;
  display: flex;
  position: relative;
  box-shadow:
    inset 0 2px 6px rgba(255, 255, 255, 0.6),
    0 2px 8px rgba(0, 0, 0, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.4);
}

.door-left {
  border-radius: 10px 2px 2px 10px;
}

.door-right {
  border-radius: 2px 10px 10px 2px;
}

/* 门把手 */
.door-handle {
  position: absolute;
  width: 3px;
  height: 40px;
  background: linear-gradient(180deg, #e2e8f0 0%, #94a3b8 30%, #cbd5e1 50%, #94a3b8 70%, #e2e8f0 100%);
  border-radius: 2px;
  top: 50%;
  transform: translateY(-50%);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
}

.left-handle { right: 3px; }

.right-handle { left: 3px; }

.door-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0 6px;
}

.door-title {
  font-size: 10px;
  font-weight: 700;
  color: #64748b;
  text-align: center;
  padding: 4px;
  background: linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%);
  border-radius: 6px;
  letter-spacing: 1px;
  text-transform: uppercase;
  border: 1px solid #e2e8f0;
}

.door-separator {
  width: 14px;
  background: linear-gradient(180deg, #64748b 0%, #475569 20%, #94a3b8 50%, #475569 80%, #64748b 100%);
  border-radius: 6px;
  flex-shrink: 0;
  box-shadow: inset 0 1px 2px rgba(255, 255, 255, 0.15), 0 1px 3px rgba(0, 0, 0, 0.2);
}

/* =====================================================
   单门冰箱 - 上下分层
   ===================================================== */
.fridge-single-wrapper {
  padding: 0;
}

.fridge-single {
  background: linear-gradient(180deg, #c8cdd2 0%, #b0b8bf 3%, #d8dde2 6%, #c4cad0 100%);
  border-radius: 0 0 14px 14px;
  overflow: hidden;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.3);
  border: 3px solid #a8b0b8;
  border-top: none;
}

.single-body-shelves {
  padding: 8px;
  background: linear-gradient(180deg, #bcc3c9 0%, #a8b0b7 50%, #bcc3c9 100%);
  display: flex;
  flex-direction: column;
  gap: 0;
}

.single-shelf {
  display: flex;
  flex-direction: column;
}

.shelf-dash {
  height: 8px;
  background: linear-gradient(180deg, #e2e8f0 0%, #cbd5e1 40%, #94a3b8 50%, #cbd5e1 60%, #e2e8f0 100%);
  border-radius: 2px;
  margin: 0 4px;
  box-shadow: 0 1px 2px rgba(0,0,0,0.1);
}

.shelf-panel {
  background: linear-gradient(135deg, #f8fafc 0%, #eef2f6 50%, #f0f4f8 100%);
  border-radius: 0 0 10px 10px;
  padding: 10px;
  border: 1px solid rgba(255, 255, 255, 0.5);
  box-shadow: inset 0 2px 6px rgba(255, 255, 255, 0.6), 0 2px 6px rgba(0, 0, 0, 0.05);
}

.shelf-label-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
}

.shelf-temp-badge {
  font-size: 9px;
  font-weight: 600;
  color: #2563eb;
  background: #dbeafe;
  padding: 1px 6px;
  border-radius: 6px;
  margin-left: auto;
}

.shelf-add-btn {
  margin-top: 6px;
}

/* =====================================================
   冰柜 - 卧式上开门
   ===================================================== */
.fridge-chest-wrapper {
  padding: 0;
}

.fridge-chest {
  background: linear-gradient(180deg, #c8cdd2 0%, #b0b8bf 3%, #d8dde2 6%, #c4cad0 100%);
  border-radius: 0 0 14px 14px;
  overflow: hidden;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.3);
  border: 3px solid #a8b0b8;
  border-top: none;
}

.chest-body {
  padding: 12px 10px 10px;
  background: linear-gradient(180deg, #bcc3c9 0%, #a8b0b7 50%, #bcc3c9 100%);
}

.chest-lid {
  text-align: center;
  margin-bottom: 10px;
}

.chest-lid-text {
  font-size: 10px;
  color: #64748b;
  font-weight: 600;
  background: #e2e8f0;
  padding: 2px 14px;
  border-radius: 8px;
  letter-spacing: 1px;
}

/* 单分区整柜 */
.chest-single-box {
  background: linear-gradient(135deg, #f8fafc 0%, #eef2f6 100%);
  border-radius: 10px;
  padding: 12px;
  border: 1px solid rgba(255, 255, 255, 0.5);
  box-shadow: inset 0 4px 8px rgba(0, 0, 0, 0.04);
}

.chest-box-header {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  color: #334155;
  margin-bottom: 8px;
}

.chest-box-header-sm {
  font-size: 12px;
  margin-bottom: 6px;
}

/* 多分区带隔板 */
.chest-divided-box {
  background: linear-gradient(135deg, #f8fafc 0%, #eef2f6 100%);
  border-radius: 10px;
  padding: 10px;
  border: 1px solid rgba(255, 255, 255, 0.5);
  box-shadow: inset 0 4px 8px rgba(0, 0, 0, 0.04);
}

.chest-div-zone {
  padding: 4px 0;
}

.chest-div-bar {
  height: 4px;
  background: linear-gradient(90deg, #e2e8f0 0%, #94a3b8 50%, #e2e8f0 100%);
  border-radius: 2px;
  margin-bottom: 8px;
  box-shadow: 0 1px 2px rgba(0,0,0,0.08);
}

/* 冰柜物品网格 */
.chest-items-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 4px;
}

.chest-item-tag {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  background: #f1f5f9;
  border-radius: 8px;
  font-size: 12px;
  cursor: pointer;
  transition: background 0.15s;
  white-space: nowrap;
}

.chest-item-tag:active {
  background: #e0e7ff;
}

.chest-item-tag .item-name {
  font-weight: 500;
  color: #334155;
}

.chest-item-tag .item-qty {
  font-size: 11px;
  color: #64748b;
  min-width: unset;
}

.chest-item-tag .item-del-icon {
  font-size: 13px;
  opacity: 0.4;
}

.chest-add-btn {
  margin-top: 8px;
}

/* =====================================================
   分区卡片 & 物品（三种冰箱共用）
   ===================================================== */
.zone-card {
  background: #ffffff;
  border-radius: 8px;
  padding: 8px;
  border: 1px solid #e2e8f0;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
}

.zone-header {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  font-weight: 600;
  color: #334155;
  margin-bottom: 4px;
}

.zone-icon {
  font-size: 14px;
}

.zone-name {
  flex: 0 1 auto;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.zone-count {
  margin-left: auto;
  font-size: 10px;
  color: #94a3b8;
  font-weight: 500;
  background: #f8fafc;
  padding: 1px 8px;
  border-radius: 8px;
}

.zone-add-icon {
  font-size: 15px;
  color: #64748b;
  cursor: pointer;
  flex-shrink: 0;
  padding: 2px;
}

.zone-add-icon:active {
  color: #1d4ed8;
  transform: scale(1.2);
}

.zone-items {
  margin-top: 6px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.zone-item {
  display: flex;
  align-items: center;
  padding: 6px 8px;
  background: #f8fafc;
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
  transition: background 0.15s;
  border: 1px solid transparent;
}

.zone-item:active {
  background: #e8f0fe;
  border-color: #bfdbfe;
}

.item-name {
  flex: 1;
  font-weight: 500;
  color: #334155;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.zone-item-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.item-qty {
  font-size: 12px;
  color: #475569;
  font-weight: 600;
  min-width: 40px;
  text-align: right;
}

.item-qty small {
  font-size: 10px;
  color: #94a3b8;
  font-weight: 400;
  margin-left: 2px;
}

.item-del-icon {
  font-size: 14px;
  color: #ef4444;
  opacity: 0.4;
  transition: all 0.15s;
}

.item-del-icon:active {
  opacity: 1;
  transform: scale(1.2);
}

.zone-empty {
  font-size: 11px;
  color: #cbd5e1;
  text-align: center;
  padding: 12px 0;
  font-style: italic;
}

.zone-actions {
  display: flex;
  gap: 4px;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px dashed #e2e8f0;
  justify-content: center;
}

.zone-actions :deep(.van-button) {
  font-size: 10px;
  padding: 0 10px;
  height: 24px;
  line-height: 24px;
  border-radius: 12px;
  white-space: nowrap;
}

.add-zone-btn {
  margin-top: 8px;
  align-self: center;
  font-size: 11px;
  border-radius: 16px !important;
  color: #64748b !important;
  border-color: #cbd5e1 !important;
}

.add-zone-btn:active {
  border-color: #3b82f6 !important;
  color: #3b82f6 !important;
}

/* =====================================================
   弹窗
   ===================================================== */
.popup-form {
  border-radius: 20px 20px 0 0;
  padding-bottom: max(20px, env(safe-area-inset-bottom));
  background: #ffffff;
}

.popup-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 18px 0;
  font-size: 16px;
  font-weight: 700;
  color: #1e293b;
}

.popup-header .van-icon {
  font-size: 20px;
  color: #94a3b8;
}

.popup-body {
  padding: 12px 16px;
}

.type-selector {
  margin-bottom: 14px;
}

.type-label {
  font-size: 13px;
  color: #64748b;
  margin-bottom: 8px;
  font-weight: 500;
}

.type-options {
  display: flex;
  gap: 8px;
}

.type-option {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 14px 8px;
  border: 2px solid #e2e8f0;
  border-radius: 14px;
  cursor: pointer;
  transition: all 0.2s;
  background: #f8fafc;
  -webkit-tap-highlight-color: transparent;
}

.type-option:active {
  border-color: #93c5fd;
  background: #eff6ff;
}

.type-option.active {
  border-color: #3b82f6;
  background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.15);
}

.type-emoji {
  font-size: 26px;
}

.type-text {
  font-size: 12px;
  font-weight: 600;
  color: #475569;
}

/* =====================================================
   响应式 - 小屏手机
   ===================================================== */
@media (max-width: 420px) {
  .fridge-list {
    padding: 2px 4px;
    gap: 16px;
  }

  .fridge-header {
    padding: 10px 12px;
    gap: 6px;
  }

  .fridge-name {
    font-size: 14px;
  }

  .door-handle {
    height: 28px;
  }

  .door-content {
    gap: 4px;
    margin: 0 4px;
  }

  .door-title {
    font-size: 9px;
    padding: 3px;
  }

  .zone-card {
    padding: 6px;
  }

  .zone-header {
    font-size: 11px;
  }

  .zone-item {
    padding: 5px 6px;
    font-size: 11px;
  }

  .item-qty {
    font-size: 11px;
    min-width: 32px;
  }

  .zone-actions :deep(.van-button) {
    font-size: 9px;
    padding: 0 8px;
    height: 22px;
    line-height: 22px;
  }

  .chest-item-tag {
    font-size: 11px;
    padding: 4px 8px;
  }

  .door {
    padding: 5px;
  }

  .fridge-doors {
    padding: 4px;
  }

  .shelf-panel {
    padding: 7px;
  }

  .chest-single-box,
  .chest-divided-box {
    padding: 8px;
  }

  .type-option {
    padding: 10px 6px;
    border-radius: 12px;
  }

  .type-emoji {
    font-size: 22px;
  }
}

@media (max-width: 360px) {
  .door {
    padding: 3px;
  }

  .door-content {
    margin: 0 2px;
    gap: 3px;
  }

  .zone-item {
    flex-wrap: wrap;
    gap: 4px;
  }

  .zone-item-actions {
    width: 100%;
    justify-content: flex-end;
  }
}
</style>

<style>
/* 冰箱页 toast 修复：避免与全局 --van-background-2 冲突 */
.van-toast {
  --van-toast-background: #fff;
  --van-toast-text-color: #1A241D;
  --van-toast-border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
}
</style>
