<template>
  <div class="page-shell prices-page">
    <div class="prices-header">
      <van-search
        v-model="keyword"
        placeholder="搜索食材"
        shape="round"
        background="transparent"
      />
    </div>

    <div v-if="loading" class="loading-wrap"><van-loading /></div>

    <div v-else-if="filtered.length">
      <div
        v-for="item in filtered"
        :key="item.ingredient_name"
        class="price-row surface"
        @click="router.push(`/prices/ingredients/${encodeURIComponent(item.ingredient_name)}`)"
      >
        <div class="price-info">
          <p class="price-name">{{ item.ingredient_name }}</p>
          <p class="price-meta">{{ item.category }} · {{ item.market }}</p>
        </div>
        <div class="price-val">
          <span class="price-number">&yen;{{ item.price }}</span>
          <span class="price-unit">/{{ item.unit?.replace('元/', '') || '斤' }}</span>
        </div>
      </div>
    </div>

    <van-empty v-else description="暂无菜价数据" />
  </div>
</template>

<script setup lang="ts">
const router = useRouter()
const { family, load: loadSession } = useFamilySession()

const prices = ref<any[]>([])
const loading = ref(true)
const keyword = ref('')

const filtered = computed(() => {
  const grouped = new Map<string, any>()
  for (const p of prices.value) {
    if (!grouped.has(p.ingredient_name)) {
      grouped.set(p.ingredient_name, p)
    }
  }
  const list = Array.from(grouped.values())
  if (!keyword.value) return list
  const kw = keyword.value.toLowerCase()
  return list.filter((p: any) =>
    p.ingredient_name.toLowerCase().includes(kw) ||
    (p.category || '').toLowerCase().includes(kw) ||
    (p.market || '').toLowerCase().includes(kw)
  )
})

onMounted(async () => {
  await loadSession()
  if (family.value) {
    try {
      const data = await $fetch<any>('/api/prices', { query: { familyCode: family.value.code } })
      prices.value = data.prices || []
    } catch { prices.value = [] }
  }
  loading.value = false
})
</script>

<style scoped>
.prices-page { padding-bottom: 24px; }
.price-row { display: flex; align-items: center; gap: 10px; padding: 14px 16px; margin: 0 14px 8px; border-radius: 10px; cursor: pointer; }
.price-info { flex: 1; }
.price-name { font-size: 15px; font-weight: 600; margin: 0 0 2px; }
.price-meta { font-size: 12px; color: var(--text-muted); margin: 0; }
.price-val { text-align: right; }
.price-number { font-size: 18px; font-weight: 700; color: var(--red-500); }
.price-unit { font-size: 12px; color: var(--text-muted); margin-left: 2px; }
</style>