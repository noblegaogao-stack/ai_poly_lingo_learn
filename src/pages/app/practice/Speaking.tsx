import { Button } from '@/components/Button'
import { Panel } from '@/components/Panel'
import { authedFetch } from '@/stores/authStore'
import { useMeStore } from '@/stores/meStore'
import { ChevronLeft, Mic, Square, Upload } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('READ_FAILED'))
    reader.readAsDataURL(blob)
  })
}

export default function SpeakingPractice() {
  const lang = useMeStore((s) => s.me?.preferences.primaryLanguage ?? 'en')
  const prompt = useMemo(() => {
    if (lang === 'ja') return 'はじめまして。よろしくお願いします。'
    if (lang === 'ko') return '안녕하세요. 만나서 반가워요.'
    return "Hi, I'm Alex. Nice to meet you."
  }, [lang])

  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<BlobPart[]>([])
  const [recording, setRecording] = useState(false)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null)
  const [uploading, setUploading] = useState(false)
  const [status, setStatus] = useState<string | null>(null)

  async function start() {
    setStatus(null)
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    const rec = new MediaRecorder(stream)
    recorderRef.current = rec
    chunksRef.current = []
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data)
    }
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop())
      const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
      setAudioBlob(blob)
      const url = URL.createObjectURL(blob)
      setAudioUrl(url)
    }
    rec.start()
    setRecording(true)
  }

  function stop() {
    recorderRef.current?.stop()
    setRecording(false)
  }

  async function submit() {
    if (!audioBlob) return
    setUploading(true)
    setStatus(null)
    try {
      const audioBase64 = await blobToBase64(audioBlob)
      await authedFetch('/api/practice/speaking/submit', {
        method: 'POST',
        body: JSON.stringify({
          promptId: `prompt_${lang}_1`,
          language: lang,
          durationMs: 30_000,
          audioBase64,
        }),
      })
      setStatus('已提交并记录进度。')
    } catch {
      setStatus('提交失败，请重试。')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="grid gap-4">
      <Panel className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs text-white/55">口语跟读</div>
            <div className="mt-1 font-['Fraunces'] text-xl tracking-tight">录音 · 回放 · 提交</div>
          </div>
          <Link
            to="/app/practice"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3 text-sm text-white/80 hover:bg-white/8"
          >
            <ChevronLeft className="h-4 w-4" />
            返回
          </Link>
        </div>
      </Panel>

      <Panel className="p-5">
        <div className="text-xs text-white/55">跟读句</div>
        <div className="mt-2 rounded-2xl border border-white/10 bg-white/4 p-4 text-lg text-white/90">
          {prompt}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {!recording ? (
            <Button onClick={() => void start()}>
              <Mic className="h-4 w-4" />
              开始录音
            </Button>
          ) : (
            <Button variant="danger" onClick={() => stop()}>
              <Square className="h-4 w-4" />
              停止
            </Button>
          )}
          <Button variant="ghost" disabled={!audioBlob || uploading} onClick={() => void submit()}>
            <Upload className="h-4 w-4" />
            提交
          </Button>
          <div className="text-xs text-white/55">
            提示：Demo 先记录上传与学习事件，评分可后续接入服务。
          </div>
        </div>

        {audioUrl ? (
          <div className="mt-4 rounded-2xl border border-white/10 bg-white/4 p-4">
            <div className="text-xs text-white/55">回放</div>
            <audio className="mt-3 w-full" controls src={audioUrl} />
          </div>
        ) : null}

        {status ? (
          <div className="mt-4 rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-sm text-white/75">
            {status}
          </div>
        ) : null}
      </Panel>
    </div>
  )
}

