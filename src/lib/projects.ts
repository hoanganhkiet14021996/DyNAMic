import type { Task } from './types'

/**
 * Bảng màu project: tông vừa (không quá đậm, không quá tươi), các sắc độ cách xa nhau để dễ phân biệt.
 * Bản tối tự sáng lên nhờ .pcolor / --lift. Project cũ có màu ngoài bảng này vẫn hiển thị bình thường.
 */
export const PROJECT_COLORS = [
  { value: '#4f86c6', name: 'Xanh dương' },
  { value: '#5bb8e6', name: 'Xanh trời' },
  { value: '#2fb3a3', name: 'Xanh ngọc' },
  { value: '#5fae5f', name: 'Xanh lá' },
  { value: '#a8b545', name: 'Xanh chanh' },
  { value: '#e3b23c', name: 'Vàng' },
  { value: '#ee8a3e', name: 'Cam' },
  { value: '#e0605e', name: 'Đỏ san hô' },
  { value: '#e47fae', name: 'Hồng' },
  { value: '#9b7bd4', name: 'Tím' },
  { value: '#a97c56', name: 'Nâu' },
  { value: '#8796a8', name: 'Xám xanh' },
]

/** % việc gốc đã xong (theo dữ liệu đang tải: việc đang mở + việc xong trong 90 ngày). */
export function completion(tasks: Task[]) {
  if (!tasks.length) return 0
  return Math.round((tasks.filter((t) => t.status === 'done').length / tasks.length) * 100)
}
