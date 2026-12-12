import { toast } from 'sonner'
import { useAddSheet } from './useSheets'
import { NO_SPEECH_HINT, startListening } from './useSpeech'

/** Nút 🎤 cạnh nút Thêm việc: bắt đầu nghe ngay trong cú bấm (iPhone đòi vậy) rồi mở bảng Thêm việc */
export function useVoiceAdd() {
  const add = useAddSheet()
  return () => {
    const ok = startListening()
    add.open()
    if (!ok) toast(NO_SPEECH_HINT)
  }
}
