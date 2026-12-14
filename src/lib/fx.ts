// Hiệu ứng "vui" khi xong việc: dấu +1 bay lên, dòng nháy sáng rồi trượt đi, rung nhẹ, giấy màu + màn chúc mừng.
// Tắt được trong Cài đặt (localStorage `dyn.fun`); máy bật "Giảm chuyển động" thì tự tắt.
import { useSyncExternalStore } from 'react'

const KEY = 'dyn.fun'
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

function readSetting() {
  try {
    return localStorage.getItem(KEY) !== '0'
  } catch {
    return true
  }
}
let setting = readSetting()

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** Có chạy hiệu ứng không (cài đặt + máy không bật giảm chuyển động) */
export const funOn = () => setting && !reducedMotion()

export function setFun(on: boolean) {
  setting = on
  try {
    localStorage.setItem(KEY, on ? '1' : '0')
  } catch {
    /* chế độ riêng tư: chỉ không nhớ được */
  }
  emit()
}
export const useFunSetting = () => useSyncExternalStore(subscribe, () => setting)

/** Hiệu ứng ngay lúc bấm vòng tích: rung, +1, dòng nháy. Trả về hàm cho dòng trượt đi. */
export function completeFx(from: Element) {
  if (!funOn()) return null
  navigator.vibrate?.(12)
  const r = from.getBoundingClientRect()
  const plus = document.createElement('span')
  plus.className = 'fx-plus'
  plus.textContent = '+1'
  plus.style.left = `${r.left + r.width / 2}px`
  plus.style.top = `${r.top - 6}px`
  document.body.appendChild(plus)
  setTimeout(() => plus.remove(), 1000)

  const row = from.closest<HTMLElement>('[data-fx-row]')
  if (row) {
    if (getComputedStyle(row).position === 'static') row.style.position = 'relative'
    row.classList.add('fx-flash')
    setTimeout(() => row.classList.remove('fx-flash'), 650)
  }
  return () => {
    if (!row) return
    row.classList.add('fx-out')
    // dòng không biến mất (vd. trang có mục "Đã xong") thì hiện lại
    setTimeout(() => row.isConnected && row.classList.remove('fx-out'), 900)
  }
}

/** Giấy màu rơi khắp màn hình */
export function confetti() {
  if (!funOn()) return
  const box = document.createElement('div')
  box.className = 'fx-confetti'
  const cols = ['#0c4243', '#a8f0e6', '#f5c542', '#d22d2d', '#24508f', '#2f7a4b', '#ffffff']
  for (let i = 0; i < 80; i++) {
    const c = document.createElement('i')
    c.style.left = `${Math.random() * 100}%`
    c.style.background = cols[i % cols.length]
    c.style.setProperty('--dx', `${Math.random() * 180 - 90}px`)
    c.style.setProperty('--r', `${Math.random() * 720 - 360}deg`)
    c.style.animationDelay = `${Math.random() * 0.35}s`
    box.appendChild(c)
  }
  document.body.appendChild(box)
  setTimeout(() => box.remove(), 2600)
}

// ---- Màn chúc mừng (xong hết tiêu điểm) ----
let party = false
export function showParty() {
  if (!funOn()) return
  party = true
  emit()
  confetti()
}
export function hideParty() {
  party = false
  emit()
}
export const useParty = () => useSyncExternalStore(subscribe, () => party)
