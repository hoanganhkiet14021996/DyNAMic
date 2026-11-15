import { useSyncExternalStore } from 'react'

/** Màn hình máy tính đủ rộng cho bố cục 2 cột (Danh sách | Lịch giờ, cột chi tiết bên phải). */
export const WIDE_QUERY = '(min-width: 1280px)'

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(query)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => matchMedia(query).matches,
    () => false,
  )
}

export const useWide = () => useMediaQuery(WIDE_QUERY)
