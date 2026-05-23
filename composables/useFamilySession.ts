export type FamilySession = {
  code: string
  name: string
}

export function useFamilySession() {
  const family = useState<FamilySession | null>('family-session', () => null)
  const hasFamily = useState<boolean>('has-family', () => false)
  const adminPin = useState<string>('admin-pin', () => '')

  function load() {
    if (!import.meta.client) return

    const code = localStorage.getItem('family_code') || ''
    const name = localStorage.getItem('family_name') || ''
    const pin = localStorage.getItem('admin_pin') || ''
    family.value = code ? { code, name: name || code } : null
    hasFamily.value = Boolean(code)
    adminPin.value = pin
  }

  function save(next: FamilySession) {
    family.value = next
    hasFamily.value = true
    if (!import.meta.client) return
    localStorage.setItem('family_code', next.code)
    localStorage.setItem('family_name', next.name)
  }

  function saveAdminPin(pin: string) {
    adminPin.value = pin
    if (import.meta.client) {
      localStorage.setItem('admin_pin', pin)
    }
  }

  function clear() {
    family.value = null
    hasFamily.value = false
    if (!import.meta.client) return
    localStorage.removeItem('family_code')
    localStorage.removeItem('family_name')
  }

  return {
    family,
    hasFamily,
    adminPin,
    load,
    save,
    saveAdminPin,
    clear
  }
}
