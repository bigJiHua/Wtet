<template>
  <div class="layout">
    <van-nav-bar
      :title="pageTitle"
      :left-arrow="showBack"
      :left-text="showBack ? '返回' : ''"
      fixed
      placeholder
      safe-area-inset-top
      :border="false"
      class="topbar"
      @click-left="goBack"
    >
      <template #right>
        <van-icon name="friends-o" size="19" @click="router.push('/join')" />
      </template>
    </van-nav-bar>

    <main class="main">
      <slot />
    </main>

    <van-tabbar
      v-if="hasFamily"
      v-model="activeTab"
      route
      fixed
      placeholder
      safe-area-inset-bottom
      active-color="#236B52"
      inactive-color="#7D8B81"
      :border="false"
      class="bottom-nav"
    >
      <van-tabbar-item to="/" icon="home-o">首页</van-tabbar-item>
      <van-tabbar-item to="/dishes" icon="orders-o">菜谱</van-tabbar-item>
      <van-tabbar-item to="/prices" icon="balance-o">菜价</van-tabbar-item>
      <van-tabbar-item to="/admin" icon="manager-o">我的</van-tabbar-item>
    </van-tabbar>
  </div>
</template>

<script setup lang="ts">
const route = useRoute()
const router = useRouter()
const hasFamily = useState<boolean>('has-family', () => false)

const pageTitle = computed(() => {
  if (route.path === '/') return '今天吃什么'
  if (route.path.startsWith('/dishes/manage')) return '菜品编辑'
  if (route.path.startsWith('/dishes')) return '菜谱'
  if (route.path.startsWith('/prices/ingredients/')) {
    const name = decodeURIComponent(String(route.params.name || ''))
    return name || '食材详情'
  }
  if (route.path.startsWith('/prices/manage')) return '菜价编辑'
  if (route.path.startsWith('/prices')) return '今日菜价'
  if (route.path.startsWith('/daily-menus/manage')) return '今日菜单编辑'
  if (route.path.startsWith('/daily-menus')) return '今日菜单'
  if (route.path.startsWith('/admin')) return '我的'
  if (route.path.startsWith('/join')) return '家庭码'
  return '今天吃什么'
})

const showBack = computed(() => {
  return !['/', '/dishes', '/prices', '/admin'].includes(route.path)
})

const activeTab = computed({
  get() {
    if (route.path.startsWith('/dishes')) return 1
    if (route.path.startsWith('/prices')) return 2
    if (route.path.startsWith('/admin')) return 3
    return 0
  },
  set() {}
})

onMounted(() => {
  hasFamily.value = Boolean(localStorage.getItem('family_code'))
})

function goBack() {
  if (history.length > 1) {
    router.back()
    return
  }
  router.push('/')
}
</script>

<style scoped>
.layout {
  min-height: 100vh;
}

.main {
  min-height: calc(100vh - 46px);
}

.topbar {
  backdrop-filter: blur(18px);
}

.bottom-nav {
  box-shadow: var(--shadow-up);
}
</style>
