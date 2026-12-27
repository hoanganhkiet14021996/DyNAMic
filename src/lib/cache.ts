// Bản chụp dữ liệu lần trước (localStorage), để mở app là thấy việc ngay rồi mới tải bản mới phía sau.
// Dữ liệu khôi phục luôn bị coi là cũ (updatedAt = 1) nên React Query tự tải lại từ Supabase.
import type { QueryClient, QueryKey } from '@tanstack/react-query'

const KEY = 'dyn.cache'
const BOOT_KEY = 'dyn.booted'
/** Tăng số này khi đổi kiểu dữ liệu của bảng theo cách mà bản chụp cũ làm hỏng giao diện. */
const VERSION = 1

interface Snapshot {
  v: number
  userId: string
  entries: { key: QueryKey; data: unknown }[]
}

let owner: string | null = null
let timer: ReturnType<typeof setTimeout> | undefined

/** Khôi phục bản chụp của đúng tài khoản này; của người khác hoặc bản cũ thì xóa. */
export function openCache(qc: QueryClient, userId: string) {
  owner = userId
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return
    const snap = JSON.parse(raw) as Snapshot
    if (snap.v !== VERSION || snap.userId !== userId) {
      localStorage.removeItem(KEY)
      return
    }
    for (const { key, data } of snap.entries) qc.setQueryData(key, data, { updatedAt: 1 })
  } catch {
    /* bản chụp hỏng / chế độ riêng tư: tải từ server như bình thường */
  }
}

/** Đăng xuất: xóa dữ liệu khỏi máy này. */
export function dropCache() {
  owner = null
  clearTimeout(timer)
  timer = undefined
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* chế độ riêng tư */
  }
}

function save(qc: QueryClient) {
  clearTimeout(timer)
  timer = undefined
  if (!owner) return
  const entries = qc
    .getQueryCache()
    .getAll()
    .filter((q) => q.state.data !== undefined && q.queryKey[0] !== 'bootstrap')
    .map((q) => ({ key: q.queryKey, data: q.state.data }))
  if (!entries.length) return
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: VERSION, userId: owner, entries } satisfies Snapshot))
  } catch {
    /* hết chỗ lưu: chỉ mất phần mở nhanh */
  }
}

/** Tự lưu 1 giây sau mỗi lần dữ liệu đổi, và ngay khi rời tab. Gọi 1 lần lúc khởi động. */
export function watchCache(qc: QueryClient) {
  qc.getQueryCache().subscribe((e) => {
    if (e.type === 'updated' && e.action.type === 'success' && owner) timer ??= setTimeout(() => save(qc), 1000)
  })
  const flush = () => {
    if (timer) save(qc)
  }
  window.addEventListener('pagehide', flush)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush()
  })
}

/** Tài khoản đã có cài đặt + khu vực mặc định (ensureDefaults đã chạy trên máy này) → khỏi hỏi lại mỗi lần mở. */
export function isBooted(userId: string) {
  try {
    return localStorage.getItem(BOOT_KEY) === userId
  } catch {
    return false
  }
}

export function markBooted(userId: string) {
  try {
    localStorage.setItem(BOOT_KEY, userId)
  } catch {
    /* chế độ riêng tư */
  }
}
