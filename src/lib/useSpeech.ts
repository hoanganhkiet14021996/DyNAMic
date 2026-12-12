import { useSyncExternalStore } from 'react'
import { toast } from 'sonner'

/**
 * Nghe giọng nói bằng Web Speech API có sẵn trong trình duyệt (Chrome, Safari iOS).
 * Không gửi gì qua server của app; trình duyệt tự chép giọng nói thành chữ.
 *
 * Dùng chung một bộ nghe cho cả app (không gắn vào component) để nút 🎤 ở thanh dưới /
 * cột trái gọi `startListening()` ngay trong cú bấm (iPhone đòi vậy), rồi mới mở bảng
 * Thêm việc; bảng đọc chữ qua `useSpeech()`.
 */

// Kiểu tối thiểu (lib.dom của TS không có đủ webkitSpeechRecognition)
interface RecEvent {
  results: ArrayLike<{ 0: { transcript: string } }>
}
interface Rec {
  lang: string
  interimResults: boolean
  continuous: boolean
  onresult: ((e: RecEvent) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
type RecCtor = new () => Rec

function getCtor(): RecCtor | null {
  const w = window as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export interface SpeechState {
  listening: boolean
  /** Chữ nghe được của lần nói này (cả phần tạm) */
  text: string
  /** Chữ đã có trong ô lúc bắt đầu nói; chữ mới nối vào sau */
  base: string
  /** Tăng mỗi lần bắt đầu nói, để bảng biết đây là lần nói mới */
  session: number
}

let state: SpeechState = { listening: false, text: '', base: '', session: 0 }
let rec: Rec | null = null
const listeners = new Set<() => void>()

function set(patch: Partial<SpeechState>) {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

/** Bắt đầu nghe; trả về false nếu trình duyệt không hỗ trợ (khi đó nên dùng mic bàn phím) */
export function startListening(base = ''): boolean {
  const Ctor = getCtor()
  if (!Ctor) return false
  if (rec) return true
  const r = new Ctor()
  r.lang = 'vi-VN'
  r.interimResults = true
  r.continuous = false
  r.onresult = (e) => {
    let text = ''
    for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript
    set({ text: text.trim() })
  }
  r.onerror = (e) => {
    if (e.error === 'aborted') return
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed')
      toast.error('Chưa được dùng micro. Bật quyền micro cho app rồi thử lại, hoặc bấm 🎤 trên bàn phím.')
    else if (e.error === 'no-speech') toast('Không nghe thấy gì, bấm 🎤 rồi nói lại nhé')
    else toast.error('Không nghe được. Thử bấm 🎤 trên bàn phím iPhone nhé.')
  }
  r.onend = () => {
    rec = null
    set({ listening: false })
  }
  rec = r
  try {
    r.start()
    set({ listening: true, text: '', base, session: state.session + 1 })
  } catch {
    rec = null
    toast.error('Không nghe được. Thử bấm 🎤 trên bàn phím iPhone nhé.')
  }
  return true
}

/** Dừng nghe, giữ chữ đã nghe được */
export function stopListening() {
  rec?.stop()
}

/** Dừng ngay và bỏ phần chữ còn đang chờ (khi đã bấm Thêm việc / đóng bảng) */
export function cancelListening() {
  if (rec) {
    rec.onresult = null
    rec.abort()
  }
  if (state.text) set({ text: '' })
}

export function useSpeech(): SpeechState {
  return useSyncExternalStore(subscribe, () => state)
}

/** Gọi `cb` mỗi khi nghe thêm chữ (chữ đầy đủ = base + chữ mới). Trả về hàm hủy. */
export function onSpeechText(cb: (full: string) => void) {
  return subscribe(() => {
    if (state.text) cb(state.base ? `${state.base} ${state.text}` : state.text)
  })
}

export const NO_SPEECH_HINT = 'Máy này chưa hỗ trợ nút nói trong app. Bấm 🎤 trên bàn phím để nói nhé.'
