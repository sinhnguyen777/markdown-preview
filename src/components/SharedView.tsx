import { useEffect, useState } from 'react'
import { supabase, type Doc } from '../lib/supabase'
import Preview from './Preview'
import { ThemeSelect, useTheme } from '../lib/theme'
import { ZoomIn, ZoomOut } from 'lucide-react'

export default function SharedView({ id }: { id: string }) {
  const [doc, setDoc] = useState<Doc | null>(null)
  const [state, setState] = useState<'loading' | 'ok' | 'missing'>('loading')
  const [zoom, setZoom] = useState(1)
  const { theme, setTheme, isDark } = useTheme()

  useEffect(() => {
    supabase
      .from('documents')
      .select('id,folder_id,title,content,is_public,updated_at')
      .eq('id', id)
      .eq('is_public', true)
      .maybeSingle()
      .then(({ data }) => {
        setDoc(data as Doc | null)
        setState(data ? 'ok' : 'missing')
      })
  }, [id])

  if (state === 'loading') return <div className="center muted">Đang tải…</div>
  if (state === 'missing' || !doc) return <div className="center muted">Tài liệu không tồn tại hoặc không được chia sẻ.</div>

  return (
    <div className="app">
      <div className="main">
      <header className="toolbar">
        <span className="logo">M↓</span>
        <h1 className="doc-title">{doc.title}</h1>
        <span className="spacer" />
        <div className="seg">
          <button title="Thu nhỏ" aria-label="Thu nhỏ" onClick={() => setZoom((z) => Math.max(0.4, +(z - 0.1).toFixed(2)))}><ZoomOut size={15} /></button>
          <button className="zoom-val" onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</button>
          <button title="Phóng to" aria-label="Phóng to" onClick={() => setZoom((z) => Math.min(3, +(z + 0.1).toFixed(2)))}><ZoomIn size={15} /></button>
        </div>
        <ThemeSelect theme={theme} setTheme={setTheme} />
        <a className="btn" href="/">Mở app</a>
      </header>
      <main className="shared">
        <Preview content={doc.content} zoom={zoom} dark={isDark} />
      </main>
      </div>
    </div>
  )
}
