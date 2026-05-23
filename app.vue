<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>

<style>
/* ========== 墨绿色全局调色盘 ========== */
:root {
  --green-900: #1A3C2E;
  --green-800: #1B4D3E;
  --green-700: #236B52;
  --green-600: #2D7A5F;
  --green-500: #3D8B6E;
  --green-400: #52A881;
  --green-300: #89C9A8;
  --green-200: #B7E0CA;
  --green-100: #D8F3DC;
  --green-50:  #EEF7F0;

  --gold-500: #C9A96E;
  --gold-300: #E2CFA1;
  --gold-100: #F5EFDF;

  --red-500:  #C0392B;
  --red-100:  #FDEBEA;

  --bg-page:      #F0F4EF;
  --bg-surface:   #FFFFFF;
  --bg-card:      #F6F9F5;
  --bg-card-hover:#E9F2EC;

  --text-primary:   #1A241D;
  --text-secondary: #4B5A4F;
  --text-muted:     #7D8B81;
  --text-inverse:   #FFFFFF;

  --border-light: #D8DFD6;
  --border-soft:  #E6EBE4;

  --shadow-sm:  0 1px 3px rgba(26, 60, 46, 0.06);
  --shadow-md:  0 4px 16px rgba(26, 60, 46, 0.08);
  --shadow-lg:  0 12px 36px rgba(26, 60, 46, 0.10);
  --shadow-up:  0 -4px 20px rgba(26, 60, 46, 0.06);

  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 16px;
}

/* ========== 覆盖 Vant 主题 ========== */
:root {
  --van-primary-color: var(--green-700);
  --van-success-color: var(--green-600);
  --van-danger-color:  var(--red-500);
  --van-warning-color: var(--gold-500);
  --van-text-color:    var(--text-primary);
  --van-text-color-2:  var(--text-secondary);
  --van-background:    var(--bg-page);
  --van-background-2:  var(--bg-card);
  --van-border-color:  var(--border-light);
  --van-gray-1:        var(--bg-card);
  --van-gray-2:        var(--bg-card-hover);
}

/* ========== 全局重置 ========== */
*,
*::before,
*::after {
  box-sizing: border-box;
}

html {
  background: var(--bg-page);
  color: var(--text-primary);
  font-family:
    -apple-system, BlinkMacSystemFont,
    "Segoe UI", "PingFang SC", "Microsoft YaHei",
    Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

body {
  margin: 0;
  min-width: 320px;
  background: var(--bg-page);
}

button, input, textarea {
  font: inherit;
}

img {
  max-width: 100%;
  display: block;
}

/* ========== 通用工具类 ========== */
.page-shell {
  width: min(1120px, 100%);
  margin: 0 auto;
  padding: 16px 16px 90px;
}

.surface {
  background: var(--bg-surface);
  border: 1px solid var(--border-soft);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
}

.section-title {
  margin: 0 0 12px;
  font-size: 18px;
  line-height: 1.35;
  font-weight: 700;
  color: var(--text-primary);
}

.muted {
  color: var(--text-muted);
}

.eyebrow {
  margin: 0 0 6px;
  font-size: 12px;
  font-weight: 700;
  color: var(--green-600);
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

/* ========== Vant 微调 ========== */
.van-button {
  font-weight: 650;
}

.van-cell-group--inset {
  margin-left: 0;
  margin-right: 0;
}

.van-card {
  background: var(--bg-surface);
}

.van-nav-bar {
  --van-nav-bar-background: rgba(255,255,255,0.94);
  --van-nav-bar-title-text-color: var(--text-primary);
  --van-nav-bar-icon-color: var(--green-700);
  --van-nav-bar-text-color: var(--green-700);
}

.van-tabbar {
  --van-tabbar-background: rgba(255,255,255,0.96);
}

/* ========== 响应式 ========== */
@media (max-width: 640px) {
  .page-shell {
    padding: 12px 12px 78px;
  }
}
</style>
