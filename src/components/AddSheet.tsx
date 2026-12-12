import { addDays, format } from 'date-fns'
import { ChevronRight, Mic, Square } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { useAreas, useCreateTask, useDeleteTask, useProjects } from '../lib/api'
import { fromInputs, today } from '../lib/dates'
import { cn, newId } from '../lib/tasks'
import { useAddSheet } from '../lib/useSheets'
import { cancelListening, NO_SPEECH_HINT, onSpeechText, startListening, stopListening, useSpeech } from '../lib/useSpeech'
import { AreaLabel } from './AreaHeading'
import { Chip } from './ui/Chip'
import { ProjectChips } from './ProjectChips'
import { Sheet } from './ui/Sheet'

type DueChoice = 'today' | 'tomorrow' | 'week' | 'custom' | null

const ymd = (d: Date) => format(d, 'yyyy-MM-dd')

function dueDate(choice: DueChoice, custom: string): string {
  const now = new Date()
  if (choice === 'today') return ymd(now)
  if (choice === 'tomorrow') return ymd(addDays(now, 1))
  if (choice === 'week') return ymd(addDays(now, 7))
  if (choice === 'custom') return custom
  return ''
}

/**
 * Lấy mặc định theo trang đang xem: Hôm nay → hạn hôm nay; Lịch → ngày đang chọn trên lịch;
 * khu vực / project → gắn sẵn vào đó.
 */
function useContextDefaults() {
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const { data: projects } = useProjects()
  const parts = pathname.split('/').filter(Boolean)
  let area: string | null = null
  let project: string | null = null
  if (parts[0] === 'area') area = parts[1] ?? null
  if (parts[0] === 'project') {
    project = parts[1] ?? null
    area = projects?.find((p) => p.id === project)?.area_id ?? null
  }
  let due: DueChoice = parts[0] === 'today' || parts.length === 0 ? 'today' : null
  let custom = ''
  if (parts[0] === 'upcoming') {
    const now = today()
    const day = params.get('day') ?? ymd(now)
    if (day === ymd(now)) due = 'today'
    else if (day === ymd(addDays(now, 1))) due = 'tomorrow'
    else {
      due = 'custom'
      custom = day
    }
  }
  return { area, project, due, custom }
}

export function AddSheet() {
  const add = useAddSheet()
  return (
    <Sheet
      open={add.isOpen}
      onOpenChange={(o) => {
        if (o) return
        cancelListening() // đóng bảng thì thôi nghe
        add.close()
      }}
      title="Thêm việc"
    >
      {add.isOpen && <AddBody />}
    </Sheet>
  )
}

function AddBody() {
  const defaults = useContextDefaults()
  const { data: areas } = useAreas()
  const { data: projects } = useProjects()
  const create = useCreateTask()
  const del = useDeleteTask()

  const [title, setTitle] = useState('')
  const [due, setDue] = useState<DueChoice>(defaults.due)
  const [custom, setCustom] = useState(defaults.custom)
  const [areaId, setAreaId] = useState<string | null>(defaults.area)
  const [projectId, setProjectId] = useState<string | null>(defaults.project)
  const [urgent, setUrgent] = useState(false)
  const [heavy, setHeavy] = useState(false)
  const [more, setMore] = useState(false)
  const [time, setTime] = useState('')
  const [notes, setNotes] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  // Nói để thêm việc: chữ nghe được nối vào sau chữ đã có trong ô lúc bắt đầu nói
  const speech = useSpeech()
  // Mở bảng không phải bằng nút 🎤 → bỏ chữ cũ còn sót của lần nói trước
  const listeningAtOpen = useRef(speech.listening)
  useEffect(() => {
    if (!listeningAtOpen.current) cancelListening()
  }, [])
  useEffect(() => onSpeechText(setTitle), [])

  function toggleMic() {
    if (speech.listening) return stopListening()
    if (!startListening(title.trim())) {
      inputRef.current?.focus()
      toast(NO_SPEECH_HINT)
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    let text = title.trim()
    if (!text) return
    cancelListening()
    // Phím tắt: gõ "!" (hoặc !1 !2 !3 như trước) = Gấp
    let isUrgent = urgent
    text = text.replace(/(^|\s)![1-3]?(?=\s|$)/g, (_m, sp) => {
      isUrgent = true
      return sp
    })
    text = text.replace(/\s+/g, ' ').trim()
    if (!text) return

    const date = dueDate(due, custom) || (time ? ymd(new Date()) : '')
    const id = newId()
    create
      .mutateAsync({
        id,
        title: text,
        area_id: areaId,
        project_id: projectId,
        notes: notes.trim() || null,
        // chỉ gửi khi được chọn (cột is_heavy cần chạy SQL mới có)
        ...(isUrgent && { is_urgent: true }),
        ...(heavy && { is_heavy: true }),
        ...fromInputs(date, time),
      })
      .catch(() => toast.error('Không lưu được việc, thử lại nhé'))

    // Việc hiện ngay (optimistic); sẵn sàng thêm việc tiếp theo
    setTitle('')
    setNotes('')
    setTime('')
    setUrgent(false)
    setHeavy(false)
    inputRef.current?.focus()
    toast(`Đã thêm “${text}”`, { action: { label: 'Hoàn tác', onClick: () => del.mutate(id) } })
  }

  const customLabel = custom ? format(new Date(custom + 'T00:00'), 'dd/MM') : 'Chọn…'

  return (
    <form onSubmit={submit}>
      <div className="relative">
        <input
          ref={inputRef}
          // đang nghe thì không bật bàn phím che màn hình
          autoFocus={!speech.listening}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={speech.listening ? 'Đang nghe… cứ nói đi' : 'Việc cần làm?'}
          enterKeyHint="done"
          aria-label="Việc cần làm"
          className="w-full rounded-[10px] border-[1.5px] border-brand bg-canvas py-3 pr-13 pl-3.5 text-base font-medium outline-none placeholder:font-normal placeholder:text-cap"
        />
        <button
          type="button"
          onClick={toggleMic}
          aria-label={speech.listening ? 'Dừng nghe' : 'Nói để thêm việc'}
          aria-pressed={speech.listening}
          className={cn(
            'absolute top-1/2 right-1 flex size-11 -translate-y-1/2 items-center justify-center rounded-lg',
            speech.listening ? 'animate-pulse bg-brand text-on-brand' : 'text-cap hover:text-ink',
          )}
        >
          {speech.listening ? <Square size={16} fill="currentColor" /> : <Mic size={20} />}
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {(
          [
            ['today', 'Hôm nay'],
            ['tomorrow', 'Ngày mai'],
            ['week', 'Tuần sau'],
          ] as const
        ).map(([k, label]) => (
          <Chip key={k} selected={due === k} onClick={() => setDue(due === k ? null : k)}>
            {label}
          </Chip>
        ))}
        <label className={cn('chip relative cursor-pointer', due === 'custom' && 'border-brand bg-brand font-semibold text-on-brand')}>
          📅 {customLabel}
          <input
            type="date"
            aria-label="Chọn ngày"
            value={custom}
            onChange={(e) => {
              setCustom(e.target.value)
              setDue(e.target.value ? 'custom' : null)
            }}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
        </label>
      </div>

      <div className="mt-2 flex flex-wrap gap-2">
        {areas?.map((a) => (
          <Chip
            key={a.id}
            selected={areaId === a.id}
            onClick={() => {
              setAreaId(areaId === a.id ? null : a.id)
              setProjectId(null)
            }}
          >
            <AreaLabel area={a} plain={areaId === a.id} />
          </Chip>
        ))}
      </div>
      {areaId && (
        <ProjectChips
          className="mt-2"
          projects={projects?.filter((p) => !p.archived && p.area_id === areaId) ?? []}
          value={projectId}
          onChange={setProjectId}
        />
      )}

      <div className="mt-2 flex flex-wrap gap-2">
        <Chip selected={urgent} onClick={() => setUrgent(!urgent)}>
          🔥 Gấp
        </Chip>
        <Chip selected={heavy} onClick={() => setHeavy(!heavy)}>
          🏋️ Việc nặng
        </Chip>
      </div>

      <button
        type="button"
        onClick={() => setMore(!more)}
        aria-expanded={more}
        className="mt-3.5 flex min-h-11 items-center gap-1 text-sm font-medium text-cap"
      >
        <ChevronRight size={14} className={cn('transition-transform', more && 'rotate-90')} /> Thêm chi tiết
        {!more && <span className="font-normal"> · giờ, ghi chú</span>}
      </button>

      {more && (
        <div className="mb-1 space-y-2.5">
          <div className="flex items-center gap-2">
            <label className="label w-12 shrink-0">Giờ</label>
            <input type="time" className="input" value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
          <textarea className="input min-h-20" placeholder="Ghi chú, link…" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
      )}

      <button type="submit" className="btn-primary mt-3 h-12 w-full text-base" disabled={!title.trim()}>
        Thêm việc
      </button>
    </form>
  )
}
