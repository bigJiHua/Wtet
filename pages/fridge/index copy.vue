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
            <div class="fridge-3d">
              <div class="fridge-body">
                <div class="fridge-door door-left">
                  <div class="door-label">左门</div>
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

                <div class="door-gap">
                  <div class="gap-handle" />
                </div>

                <div class="fridge-door door-right">
                  <div class="door-label">右门</div>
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
          </template>

          <!-- 单门冰箱 -->
          <template v-else-if="fridge.type === 'single_door'">
            <div class="fridge-single">
              <div class="single-body">
                <div class="single-shelves">
                  <div v-for="(zone, zi) in fridge.zones" :key="zone.id" class="shelf-row">
                    <div class="shelf-front">
                      <div class="shelf-label">
                        <span class="zone-icon">🧊</span>
                        {{ zone.name }}
                        <span class="zone-count">{{ zone.item_count }} 件</span>
                      </div>
                      <van-icon name="plus" class="zone-add-icon" @click.stop="addItemToZone(zone)" />
                    </div>
                    <div class="zone-items shelf-items">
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
                    <div class="zone-actions shelf-actions">
                      <van-button size="mini" round plain icon="edit" @click.stop="editZoneName(zone)">重命名</van-button>
                      <van-button size="mini" round plain icon="delete" @click.stop="deleteZone(zone)">删除</van-button>
                    </div>
                  </div>
                </div>
                <van-button size="mini" round plain icon="plus" class="add-zone-btn"
                  @click="openAddZoneForFridge(fridge, 'left')">+ 新增分区</van-button>
              </div>
            </div>
          </template>

          <!-- 冰柜 -->
          <template v-else>
            <div class="fridge-chest">
              <div class="chest-body">
                <div class="chest-lid">
                  <span class="chest-temp">-18°C</span>
                </div>
                <div class="chest-content">
                  <div v-for="zone in fridge.zones" :key="zone.id" class="chest-zone">
                    <div class="zone-header chest-zone-header">
                      <span class="zone-icon">🍦</span>
                      <span class="zone-name">{{ zone.name }}</span>
                      <span class="zone-count">{{ zone.item_count }} 件</span>
                      <van-icon name="plus" class="zone-add-icon" @click.stop="addItemToZone(zone)" />
                    </div>
                    <div class="zone-items chest-items">
                      <div v-for="item in zoneItems(zone.id)" :key="item.id" class="zone-item chest-item"
                        @click.stop="adjustItem(item)">
                        <span class="item-name">{{ item.name }}</span>
                        <div class="zone-item-actions">
                          <span class="item-qty">x{{ item.quantity }}<small>{{ item.unit }}</small></span>
                          <van-icon name="delete" class="item-del-icon" @click.stop="deleteItemDirect(item)" />
                        </div>
                      </div>
                      <div v-if="!zoneItems(zone.id).length" class="zone-empty">暂无物品</div>
                    </div>
                    <div class="zone-actions chest-actions">
                      <van-button size="mini" round plain icon="edit" @click.stop="editZoneName(zone)">重命名</van-button>
                      <van-button size="mini" round plain icon="delete" @click.stop="deleteZone(zone)">删除</van-button>
                    </div>
                  </div>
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
.fridge-page {
  padding: 0 0 24px 0;
  min-height: 100vh;
}

/* ===== 工具栏 ===== */
.toolbar {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  position: sticky;
  top: 0;
  z-index: 10;
}

.toolbar-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary);
  margin-right: auto;
}

.toolbar-actions {
  display: flex;
  gap: 6px;
}

.fridge-page .van-button--mini {
  font-size: 11px;
  padding: 0 8px;
}

.fridge-page .van-button--small {
  font-size: 11px;
}

/* ===== 冰箱列表 ===== */
.fridge-list {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.fridge-unit {
  width: 100%;
}

.fridge-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  background: var(--surface);
  border-radius: 12px 12px 0 0;
  border-bottom: 1px solid var(--border-soft);
}

.fridge-name {
  font-size: 15px;
  font-weight: 700;
}

.fridge-type-badge {
  font-size: 10px;
  background: var(--primary-soft, #e8f4fd);
  color: var(--primary, #1989fa);
  padding: 1px 8px;
  border-radius: 10px;
  font-weight: 500;
}

.fridge-count {
  margin-left: auto;
  font-size: 12px;
  color: var(--text-secondary);
}

.fridge-del {
  font-size: 16px;
  color: var(--danger, #ee0a24);
  opacity: 0.6;
}

.fridge-empty-state {
  padding-top: 40px;
}

/* ===== 双门冰箱 3D ===== */
.fridge-3d {
  perspective: 1200px;
  width: 100%;
}

.fridge-body {
  display: flex;
  gap: 0;
  background: var(--surface);
  border-radius: 0 0 14px 14px;
  overflow: hidden;
  min-height: 200px;
}

.fridge-door {
  flex: 1;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 180px;
}

.door-left {
  background: linear-gradient(135deg, #f0f8ff 0%, #e6f3ff 100%);
  border-right: 2px solid #dce8f0;
}

.door-right {
  background: linear-gradient(135deg, #fff5f5 0%, #ffeaea 100%);
}

.door-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-secondary);
  text-align: center;
  padding: 4px 0;
  letter-spacing: 2px;
}

.door-gap {
  width: 20px;
  background: linear-gradient(180deg, #c0c0c0 0%, #a8a8a8 50%, #c0c0c0 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.gap-handle {
  width: 6px;
  height: 40px;
  background: #888;
  border-radius: 3px;
}

/* ===== 分区卡片 ===== */
.zone-card {
  background: rgba(255, 255, 255, 0.85);
  border-radius: 10px;
  padding: 8px 10px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, .04);
}

.zone-header {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  font-weight: 600;
}

.zone-icon {
  font-size: 14px;
}

.zone-count {
  margin-left: auto;
  font-size: 11px;
  color: var(--text-secondary);
  font-weight: 400;
}

.zone-add-icon {
  font-size: 14px;
  color: var(--primary, #1989fa);
  margin-left: 4px;
  opacity: 0.7;
}

.zone-add-icon:active {
  opacity: 1;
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
  padding: 4px 6px;
  background: rgba(0, 0, 0, .02);
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
}

.zone-item:active {
  background: rgba(0, 0, 0, .05);
}

.item-name {
  flex: 1;
  font-weight: 500;
}

.zone-item-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.item-qty {
  font-size: 12px;
  color: var(--text-secondary);
}

.item-qty small {
  font-size: 10px;
}

.item-del-icon {
  font-size: 14px;
  color: var(--danger, #ee0a24);
  opacity: 0.5;
}

.item-del-icon:active {
  opacity: 1;
}

.zone-empty {
  font-size: 11px;
  color: var(--text-disabled, #ccc);
  text-align: center;
  padding: 6px 0;
}

.zone-actions {
  display: flex;
  gap: 4px;
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px solid var(--border-soft);
  justify-content: center;
}

.zone-actions .van-button {
  font-size: 10px;
  padding: 0 8px;
  height: 22px;
  line-height: 22px;
}

.add-zone-btn {
  margin-top: 4px;
  align-self: center;
  font-size: 11px;
}

/* ===== 单门冰箱 ===== */
.fridge-single {
  width: 100%;
  background: var(--surface);
  border-radius: 0 0 14px 14px;
  overflow: hidden;
}

.single-body {
  padding: 10px 14px;
}

.single-shelves {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.shelf-row {
  background: linear-gradient(135deg, #f5faff 0%, #edf5ff 100%);
  border-radius: 10px;
  padding: 8px 10px;
  border-left: 3px solid #1989fa;
}

.shelf-front {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.shelf-label {
  font-size: 13px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 4px;
}

.shelf-items {
  margin-top: 4px;
}

.shelf-actions {
  margin-top: 4px;
}

/* ===== 冰柜 ===== */
.fridge-chest {
  width: 100%;
  background: var(--surface);
  border-radius: 0 0 14px 14px;
  overflow: hidden;
}

.chest-body {
  background: linear-gradient(180deg, #e0f0ff 0%, #d0e8ff 100%);
  border: 2px solid #b0d0f0;
  border-top-width: 0;
  border-radius: 0 0 12px 12px;
}

.chest-lid {
  background: linear-gradient(180deg, #c8d8e8 0%, #b8c8d8 100%);
  padding: 10px 14px;
  text-align: center;
  border-bottom: 2px solid #a8b8c8;
}

.chest-temp {
  font-size: 12px;
  font-weight: 700;
  color: #4a6a8a;
}

.chest-content {
  padding: 10px;
}

.chest-zone {
  display: flex;
  flex-direction: column;
}

.chest-zone-header {
  padding: 6px 0;
}

.chest-items {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.chest-item {
  background: rgba(255, 255, 255, 0.7);
  border-radius: 8px;
  padding: 4px 8px;
  flex: 0 0 auto;
  min-width: 80px;
}

.chest-actions {
  margin-top: 6px;
}

/* ===== 弹窗 ===== */
.popup-form {
  border-radius: 16px 16px 0 0;
  padding-bottom: max(24px, env(safe-area-inset-bottom));
}

.popup-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px 0;
  font-size: 16px;
  font-weight: 700;
}

.popup-header .van-icon {
  font-size: 20px;
  color: var(--text-secondary);
}

.popup-body {
  padding: 12px 20px;
}

.type-selector {
  margin-bottom: 12px;
}

.type-label {
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 6px;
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
  gap: 4px;
  padding: 12px 8px;
  border: 1px solid var(--border-soft);
  border-radius: 12px;
  cursor: pointer;
  transition: all .15s;
}

.type-option.active {
  border-color: var(--primary, #1989fa);
  background: var(--primary-soft, #e8f4fd);
}

.type-emoji {
  font-size: 24px;
}

.type-text {
  font-size: 12px;
  font-weight: 500;
}

/* ===== 响应式 ===== */
@media (max-width: 420px) {
  .fridge-door {
    padding: 6px;
  }

  .zone-card {
    padding: 6px 8px;
  }
}
</style>

<style>
/* 冰箱页 toast 修复：避免与全局 --van-background-2 冲突 */
.van-toast {
  --van-toast-background: #fff;
  --van-toast-text-color: #1A241D;
  --van-toast-border-radius: 12px;
}
</style>