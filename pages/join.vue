<template>
  <div class="page-shell join-page">
    <section class="join-panel surface">
      <div>
        <p class="eyebrow">家庭码</p>
        <h1>进入或创建家庭</h1>
        <p class="muted">每个家庭码对应一套独立的菜谱和菜价数据。示例家庭码：HOME2026。</p>
      </div>

      <van-form @submit="joinFamily">
        <van-cell-group inset>
          <van-field
            v-model="code"
            name="code"
            label="家庭码"
            placeholder="请输入家庭码"
            clearable
            left-icon="friends-o"
            :rules="[{ required: true, message: '请输入家庭码' }]"
          />
        </van-cell-group>

        <div class="actions">
          <van-button type="primary" native-type="submit" block round :loading="joining">进入家庭</van-button>
          <van-button block round plain :loading="creating" @click="createFamily">创建新家庭</van-button>
        </div>
      </van-form>

      <div v-if="family" class="current">
        <van-cell-group inset>
          <van-cell title="当前家庭" :value="family.name" />
          <van-cell title="家庭码" :value="family.code" />
        </van-cell-group>
        <van-button type="danger" block plain round icon="delete-o" @click="leaveFamily">退出当前家庭</van-button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { showToast } from 'vant'

const router = useRouter()
const { family, load, save, clear } = useFamilySession()
const code = ref('HOME2026')
const joining = ref(false)
const creating = ref(false)

onMounted(() => {
  load()
  code.value = family.value?.code || 'HOME2026'
})

async function joinFamily() {
  const nextCode = code.value.trim()
  if (!nextCode) return
  joining.value = true
  try {
    const next = await $fetch<{ code: string; name: string }>(`/api/family/${encodeURIComponent(nextCode)}`)
    save(next)
    showToast({ type: 'success', message: '已进入家庭' })
    router.push('/')
  } catch {
    showToast('家庭码不存在')
  } finally { joining.value = false }
}

async function createFamily() {
  const name = window.prompt('给这个家庭起个名字', '我的小家')
  if (!name) return
  creating.value = true
  try {
    const next = await $fetch<{ code: string; name: string }>('/api/family', {
      method: 'POST', body: { name }
    })
    save(next)
    code.value = next.code
    showToast({ type: 'success', message: `家庭码：${next.code}` })
    router.push('/')
  } finally { creating.value = false }
}

function leaveFamily() {
  clear()
  showToast('已退出当前家庭')
}
</script>

<style scoped>
.join-page {
  min-height: calc(100vh - 46px);
  display: grid;
  place-items: center;
}

.join-panel {
  width: min(480px, 100%);
  padding: 24px;
}

h1 { margin: 0 0 8px; font-size: 30px; color: var(--text-primary); }

.actions, .current { display: grid; gap: 12px; margin-top: 16px; }
</style>
