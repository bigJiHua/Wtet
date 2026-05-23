import { showToast } from 'vant'

export function toastSuccess(message: string) {
  showToast({ type: 'success', message })
}