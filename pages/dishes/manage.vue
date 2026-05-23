<template>
  <div class="manage-page">
    <van-empty v-if="!family" image="search" description="请先输入家庭码">
      <van-button round type="primary" to="/join">去输入家庭码</van-button>
    </van-empty>

    <template v-else>
      <div class="manage-body">
        <!-- 左侧分类栏 -->
        <div class="category-side">
          <div class="category-scroll">
            <div
              v-for="(cat, index) in categories"
              :key="cat.id"
              class="category-item"
              :class="{ active: activeIndex === index }"
              @click="scrollToCategory(index)"
            >
              <div class="category-info">
                <span class="category-name">{{ cat.name }}</span>
                <span class="category-count">{{ countByCategory(cat.name) }}</span>
              </div>
            </div>
            <div class="category-item manage-item" @click="showEditCategoryPopup = true">
              <van-icon name="edit" size="14" />
              <span>编辑分类</span>
            </div>
          </div>
        </div>

        <!-- 右侧菜品区 -->
        <div class="dish-area" ref="dishAreaRef" @scroll="onDishScroll">
          <template v-for="(cat, catIndex) in categories" :key="cat.id">
            <div :ref="el => setCategoryRef(catIndex, el)" class="category-section">
              <div class="category-header">
                <span class="cat-title">{{ cat.name }}</span>
                <van-button size="mini" round plain type="primary" icon="plus" @click="openAdd(cat.name)">
                  添加
                </van-button>
              </div>

              <van-empty v-if="!dishesByCategory(cat.name).length" image="default" description="暂无菜品" />

              <div v-else class="dish-list">
                <div
                  v-for="dish in dishesByCategory(cat.name)"
                  :key="dish.id"
                  class="dish-row"
                >
                  <van-image
                    :src="dish.image || fallbackImage"
                    width="64" height="64"
                    fit="cover" radius="8"
                  />
                  <div class="dish-info">
                    <span class="dish-name">{{ dish.name }}</span>
                    <span class="dish-ingredients">{{ dish.ingredients.slice(0, 28) }}{{ dish.ingredients.length > 28 ? '…' : '' }}</span>
                  </div>
                  <div class="dish-actions">
                    <van-button size="small" icon="edit" type="primary" plain round @click="openEdit(dish)" />
                    <van-button size="small" icon="delete-o" type="danger" plain round @click="confirmDeleteDish(dish)" />
                  </div>
                </div>
              </div>
            </div>
          </template>
        </div>
      </div>

      <!-- 添加/编辑菜品弹窗 -->
      <van-popup
        v-model:show="showForm"
        :title="editingDish ? '编辑菜品' : '添加菜品'"
        position="bottom"
        round
        closeable
        :style="{ height: '85vh' }"
      >
        <div class="form-wrap">
          <van-form @submit="submitDish">
            <van-cell-group inset>
              <van-field
                v-model="dishForm.name"
                label="名称" placeholder="例如 红烧肉" clearable
                :rules="[{ required: true, message: '请输入菜品名称' }]"
              />
              <van-field
                v-model="dishForm.category"
                label="分类" is-link readonly placeholder="请选择分类"
                @click="showCategoryPicker = true"
              />
              <van-field v-model="dishForm.image" label="图片 URL" placeholder="可选，填入图片链接" clearable />
              <van-field
                v-model="dishForm.ingredients"
                label="食材及用量" type="textarea" rows="2" autosize
                placeholder="五花肉 500g，姜 3 片，冰糖 20g"
                :rules="[{ required: true, message: '请输入食材' }]"
              />
              <van-field
                v-model="dishForm.method"
                label="烹饪方法" type="textarea" rows="3" autosize
                placeholder="写下主要步骤、火候和时间"
                :rules="[{ required: true, message: '请输入烹饪方法' }]"
              />
            </van-cell-group>
            <div class="form-actions">
              <van-button
                v-if="editingDish"
                type="danger" round block plain
                @click="confirmDeleteDish(editingDish)"
              >
                删除此菜品
              </van-button>
              <van-button type="primary" round block native-type="submit" :loading="savingDish">
                {{ editingDish ? '保存修改' : '添加菜品' }}
              </van-button>
            </div>
          </van-form>
        </div>
      </van-popup>

      <!-- 分类选择器 -->
      <van-popup v-model:show="showCategoryPicker" position="bottom" round>
        <van-picker :columns="categoryColumns" title="选择分类" @confirm="pickCategory" @cancel="showCategoryPicker = false" />
      </van-popup>

      <!-- 编辑分类弹窗 -->
      <van-popup v-model:show="showEditCategoryPopup" position="bottom" round :style="{ height: '70vh' }">
        <div class="edit-category-popup">
          <div class="popup-header">
            <span class="popup-title">编辑分类</span>
            <van-icon name="cross" @click="showEditCategoryPopup = false" />
          </div>
          <div class="popup-body">
            <div class="popup-add-cat">
              <van-field v-model="newCategoryName" placeholder="新分类名称" clearable class="popup-add-field" />
              <van-button size="small" type="primary" @click="addCategoryFromPopup">添加</van-button>
            </div>
            <div
              v-for="(cat, index) in categories"
              :key="cat.id"
              class="edit-cat-row"
            >
              <van-icon name="arrow-up" size="16" class="sort-btn" @click="moveCategory(index, -1)" />
              <van-icon name="arrow-down" size="16" class="sort-btn" @click="moveCategory(index, 1)" />
              <span class="edit-cat-name">{{ cat.name }}</span>
              <van-icon name="edit" size="16" class="action-btn" @click="openEditCategory(cat)" v-if="cat.name !== '其它'" />
              <van-icon name="delete-o" size="16" class="action-btn danger" @click="confirmDeleteCategory(cat)" v-if="cat.name !== '其它'" />
            </div>
          </div>
        </div>
      </van-popup>

      <!-- 修改分类名弹窗 -->
      <van-dialog
        v-model:show="showEditCategory"
        title="修改分类名"
        show-cancel-button
        @confirm="saveEditCategory"
      >
        <div style="padding: 16px;">
          <van-field v-model="editCategoryName" placeholder="分类名称" clearable />
        </div>
      </van-dialog>
    </template>
  </div>
</template>

<script setup lang="ts">
import { showConfirmDialog, showToast } from 'vant'

type Dish = { id: number; name: string; image: string; category: string; ingredients: string; method: string }
type CategoryItem = { id: number; name: string; sort_order: number }

const { family, adminPin, load } = useFamilySession()
const dishes = ref<Dish[]>([])
const editingDish = ref<Dish | null>(null)
const savingDish = ref(false)
const showForm = ref(false)
const showCategoryPicker = ref(false)
const showEditCategory = ref(false)
const showEditCategoryPopup = ref(false)
const newCategoryName = ref('')
const editCategoryId = ref<number | null>(null)
const editCategoryName = ref('')
const activeIndex = ref(0)
const dishAreaRef = ref<HTMLElement | null>(null)
const categoryRefs = ref<(HTMLElement | null)[]>([])
const fallbackImage = 'https://images.unsplash.com/photo-1543353071-10c8ba85a904?auto=format&fit=crop&w=700&q=80'

const categories = ref<CategoryItem[]>([])
const allCategoryNames = computed(() => categories.value.map(c => c.name))
const categoryColumns = computed(() => allCategoryNames.value.map(v => ({ text: v, value: v })))

const dishForm = reactive({ name: '', image: '', category: '', ingredients: '', method: '' })

useHead({
  style: [{ children: 'main.main { overflow: hidden; height: calc(100vh - 46px); min-height: calc(100vh - 46px); }' }]
})

onMounted(() => {
  load()
  fetchCategories()
  fetchDishes()
})

async function fetchCategories() {
  if (!family.value) return
  try {
    const result = await $fetch<{ categories: CategoryItem[] }>('/api/categories', {
      query: { familyCode: family.value.code, type: 'dish' }
    })
    categories.value = result.categories
    ensureOtherCategory()
  } catch { categories.value = [] }
  if (!categories.value.length) categories.value = [{ id: 0, name: '荤菜', sort_order: 0 }, { id: 0, name: '素菜', sort_order: 1 }, { id: 0, name: '汤类', sort_order: 2 }, { id: 0, name: '主食', sort_order: 3 }, { id: 0, name: '小食', sort_order: 4 }]
  ensureOtherCategory()
}

function ensureOtherCategory() {
  const hasOther = categories.value.some(c => c.name === '其它')
  if (!hasOther) {
    const maxOrder = categories.value.length > 0 ? Math.max(...categories.value.map(c => c.sort_order)) : -1
    categories.value.push({ id: -1, name: '其它', sort_order: maxOrder + 1 })
  }
}

async function fetchDishes() {
  if (!family.value) return
  const result = await $fetch<{ dishes: Dish[] }>('/api/dishes', { query: { familyCode: family.value.code } })
  dishes.value = result.dishes
}

function defaultCategory() { return allCategoryNames.value.find(n => n !== '其它') || allCategoryNames.value[0] || '荤菜' }

function countByCategory(cat: string) { return dishes.value.filter(d => d.category === cat).length }

function dishesByCategory(cat: string) {
  if (cat === '其它') {
    return dishes.value.filter(d => d.category === '其它' || !d.category || !allCategoryNames.value.includes(d.category))
  }
  return dishes.value.filter(d => d.category === cat)
}

function setCategoryRef(index: number, el: any) { categoryRefs.value[index] = el as HTMLElement }

function scrollToCategory(index: number) {
  activeIndex.value = index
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
  activeIndex.value = idx
}

async function moveCategory(index: number, direction: number) {
  const pin = requirePin(); if (!pin) return
  const newIndex = index + direction
  if (newIndex < 0 || newIndex >= categories.value.length) return
  const cat = categories.value[index]
  const targetCat = categories.value[newIndex]
  const tempOrder = cat.sort_order
  cat.sort_order = targetCat.sort_order
  targetCat.sort_order = tempOrder
  categories.value = [...categories.value].sort((a, b) => a.sort_order - b.sort_order)
  try {
    await $fetch(`/api/categories/${cat.id}`, {
      method: 'PUT',
      body: { familyCode: family.value!.code, sort_order: cat.sort_order, adminPin: pin }
    })
    await $fetch(`/api/categories/${targetCat.id}`, {
      method: 'PUT',
      body: { familyCode: family.value!.code, sort_order: targetCat.sort_order, adminPin: pin }
    })
  } catch (e: any) {
    showToast(e?.statusMessage || '排序失败')
    await fetchCategories()
  }
}

function openEditCategory(cat: CategoryItem) {
  editCategoryId.value = cat.id
  editCategoryName.value = cat.name
  showEditCategory.value = true
}

async function saveEditCategory() {
  if (!editCategoryId.value || editCategoryId.value < 0) return
  const name = editCategoryName.value.trim()
  if (!name) { showToast('请输入分类名'); return }
  if (name === '其它') { showToast('不能修改「其它」分类'); return }
  if (categories.value.some(c => c.id !== editCategoryId.value && c.name === name)) {
    showToast('分类名已存在'); return
  }
  const pin = requirePin(); if (!pin) return
  try {
    await $fetch(`/api/categories/${editCategoryId.value}`, {
      method: 'PUT',
      body: { familyCode: family.value!.code, name, adminPin: pin }
    })
    await fetchCategories()
    showToast({ type: 'success', message: `已修改为「${name}」` })
  } catch (e: any) { showToast(e?.statusMessage || '修改失败') }
}

async function addCategory() {
  const name = newCategoryName.value.trim()
  if (!name) { showToast('请输入分类名'); return }
  if (name === '其它') { showToast('不能添加「其它」分类'); return }
  if (categories.value.some(c => c.name === name)) { showToast('分类已存在'); return }
  const pin = requirePin(); if (!pin) return
  try {
    await $fetch('/api/categories', {
      method: 'POST',
      body: { familyCode: family.value!.code, type: 'dish', name, adminPin: pin }
    })
    await fetchCategories()
    newCategoryName.value = ''
    showToast({ type: 'success', message: `已添加分类「${name}」` })
  } catch (e: any) { showToast(e?.statusMessage || '添加失败') }
}

async function addCategoryFromPopup() {
  await addCategory()
}

async function confirmDeleteCategory(cat: CategoryItem) {
  if (cat.name === '其它') { showToast('「其它」分类不能删除'); return }
  const pin = requirePin(); if (!pin) return
  try {
    await showConfirmDialog({ title: '删除分类', message: `确定删除「${cat.name}」分类吗？已有菜品不受影响。` })
  } catch { return }
  try {
    await $fetch(`/api/categories/${cat.id}`, {
      method: 'DELETE',
      query: { familyCode: family.value!.code, adminPin: pin }
    })
    await fetchCategories()
    showToast('分类已删除')
  } catch (e: any) { showToast(e?.statusMessage || '删除失败') }
}

function requirePin() {
  if (!adminPin.value) { showToast('请先在「我的」页面设置管理 PIN'); return '' }
  return adminPin.value
}

function openAdd(cat?: string) {
  if (!requirePin()) return
  editingDish.value = null
  dishForm.name = ''; dishForm.image = ''; dishForm.category = cat || defaultCategory()
  dishForm.ingredients = ''; dishForm.method = ''
  showForm.value = true
}

function openEdit(dish: Dish) {
  editingDish.value = dish
  dishForm.name = dish.name; dishForm.image = dish.image
  dishForm.category = dish.category || defaultCategory()
  dishForm.ingredients = dish.ingredients; dishForm.method = dish.method
  showForm.value = true
}

async function submitDish() {
  if (!family.value) return
  savingDish.value = true
  try {
    const body = { ...dishForm, familyCode: family.value.code, adminPin: requirePin() }
    if (editingDish.value) {
      await $fetch(`/api/dishes/${editingDish.value.id}`, { method: 'PUT', body })
      showToast({ type: 'success', message: '菜品已更新' })
    } else {
      await $fetch('/api/dishes', { method: 'POST', body })
      showToast({ type: 'success', message: '菜品已添加' })
    }
    showForm.value = false
    await fetchDishes()
  } catch (e: any) { showToast(e?.statusMessage || '保存失败，请检查 PIN') }
  finally { savingDish.value = false }
}

async function confirmDeleteDish(dish: Dish) {
  if (!family.value) return
  const pin = requirePin(); if (!pin) return
  try {
    await showConfirmDialog({ title: '删除菜品', message: `确定删除「${dish.name}」吗？` })
  } catch { return }
  try {
    await $fetch(`/api/dishes/${dish.id}`, { method: 'DELETE', query: { familyCode: family.value.code, adminPin: pin } })
    if (editingDish.value?.id === dish.id) showForm.value = false
    await fetchDishes()
    showToast({ type: 'success', message: '已删除' })
  } catch (e: any) { showToast(e?.statusMessage || '删除失败') }
}

function pickCategory({ selectedOptions }: { selectedOptions: Array<{ text: string }> }) {
  dishForm.category = selectedOptions[0]?.text || ''
  showCategoryPicker.value = false
}
</script>

<style scoped>
.manage-page { display: flex; flex-direction: column; height: 100%; background: var(--bg-page); overflow: hidden; }

.manage-body { display: flex; flex: 1; overflow: hidden; }

/* 左侧分类栏 */
.category-side {
  width: 100px; flex-shrink: 0; background: var(--bg-card); overflow: hidden;
  display: flex; flex-direction: column;
}

.category-scroll { flex: 1; overflow-y: auto; padding: 8px 0; }
.category-scroll::-webkit-scrollbar { display: none; }

.category-item {
  display: flex; align-items: center; justify-content: space-between;
  padding: 10px 12px; margin: 2px 4px;
  border-radius: 8px; cursor: pointer; position: relative; transition: all 0.2s;
}
.category-item.active { background: var(--bg-surface); }
.category-item.active::before {
  content: ''; position: absolute; left: 0; top: 6px; bottom: 6px;
  width: 3px; background: var(--green-700); border-radius: 0 2px 2px 0;
}

.category-info { display: flex; align-items: center; gap: 6px; min-width: 0; }
.category-name { font-size: 13px; color: var(--text-primary); }
.category-count {
  font-size: 10px; color: var(--text-muted); flex-shrink: 0;
  background: var(--bg-page); border-radius: 8px; padding: 1px 6px; line-height: 1.6;
}

.category-actions { display: none; }

.manage-item {
  display: flex !important; flex-direction: row !important;
  align-items: center; justify-content: center; gap: 4px;
  padding: 10px; color: var(--green-600); font-size: 13px; font-weight: 500;
  border-top: 1px solid var(--border-soft); margin-top: 4px;
}
.manage-item:hover { background: var(--bg-surface); color: var(--green-700); }

/* 编辑分类弹窗 */
.edit-category-popup { display: flex; flex-direction: column; height: 100%; }
.popup-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 16px; border-bottom: 1px solid var(--border-soft);
}
.popup-title { font-size: 16px; font-weight: 600; color: var(--text-primary); }
.popup-body { flex: 1; overflow-y: auto; padding: 12px; }

.popup-add-cat { display: flex; align-items: center; gap: 8px; padding: 0 4px 12px; border-bottom: 1px solid var(--border-soft); margin-bottom: 12px; }
.popup-add-field { flex: 1; }
.popup-add-cat .van-button { flex-shrink: 0; }

.edit-cat-row {
  display: flex; align-items: center; gap: 8px;
  padding: 12px 8px; border-bottom: 1px solid var(--border-soft);
}
.edit-cat-row:last-child { border-bottom: none; }
.edit-cat-name { flex: 1; font-size: 14px; color: var(--text-primary); }
.sort-btn { color: var(--text-muted); cursor: pointer; padding: 4px; }
.sort-btn:hover { color: var(--green-600); }
.action-btn { cursor: pointer; padding: 4px; color: var(--green-600); }
.action-btn.danger { color: var(--red-500); }

/* 右侧菜品区 */
.dish-area { flex: 1; overflow-y: auto; background: var(--bg-surface); -webkit-overflow-scrolling: touch; }
.dish-area::-webkit-scrollbar { display: none; }

.category-section { padding: 0 12px; }
.category-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 14px 0 10px; background: var(--bg-surface); position: sticky; top: 0; z-index: 1;
}
.cat-title { font-size: 15px; font-weight: 600; color: var(--text-primary); }

:deep(.van-empty) { padding: 20px 0; }
:deep(.van-empty__image) { width: 60px; height: 60px; }
:deep(.van-empty__description) { font-size: 12px; margin-top: 8px; }

.dish-list { display: flex; flex-direction: column; gap: 8px; padding-bottom: 16px; }

.dish-row {
  display: flex; align-items: center; gap: 10px;
  padding: 10px; border-radius: 10px; background: var(--bg-card);
}

.dish-info { flex: 1; min-width: 0; display: grid; gap: 4px; }
.dish-name {
  font-size: 14px; font-weight: 600; color: var(--text-primary);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.dish-ingredients { font-size: 12px; color: var(--text-muted); }

.dish-actions { display: flex; gap: 6px; flex-shrink: 0; }

/* 弹窗表单 */
.form-wrap {
  padding: 20px 16px; height: calc(85vh - 60px); overflow-y: auto; box-sizing: border-box;
}
.form-actions { display: grid; gap: 12px; margin-top: 24px; padding: 0 16px 32px; }
</style>