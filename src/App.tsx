import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { markdown, markdownLanguage } from '@codemirror/lang-markdown'
import { languages } from '@codemirror/language-data'
import { EditorView } from '@codemirror/view'
import JSZip from 'jszip'
import { configured, supabase, type Doc, type Folder } from './lib/supabase'
import Preview from './components/Preview'
import Sidebar from './components/Sidebar'
import SharedView from './components/SharedView'
import { useTheme } from './lib/theme'
import Menu from './components/Menu'
import { Check, Code2, Columns2, Copy, Download, Eye, Globe, Link2, Maximize2, Share2, Upload, ZoomIn, ZoomOut } from 'lucide-react'

type View = 'split' | 'code' | 'preview'

const WELCOME = `# Xin chào 👋

Viết Markdown bên trái, xem kết quả bên phải.

## Sơ đồ (Mermaid)

\`\`\`mermaid
flowchart LR
  A[Upload] --> B{Hợp lệ?}
  B -- có --> C[Lưu Supabase]
  B -- không --> D[Báo lỗi]
\`\`\`

## ERD

\`\`\`mermaid
erDiagram
  USER ||--o{ DOCUMENT : owns
  FOLDER ||--o{ DOCUMENT : contains
  USER { uuid id PK }
  DOCUMENT { uuid id PK  text title  text content  bool is_public }
\`\`\`

| Cột | Mô tả |
| --- | --- |
| a | b |

Công thức: $E = mc^2$
`

function download(name: string, data: Blob | string, type = 'text/markdown') {
  const blob = typeof data === 'string' ? new Blob([data], { type }) : data
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}

const withMd = (t: string) => (/\.(md|markdown|txt)$/i.test(t) ? t : t + '.md')

function Workspace() {
  const [folders, setFolders] = useState<Folder[]>([])
  const [copied, setCopied] = useState(false)
  const [docs, setDocs] = useState<Doc[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [activeFolder, setActiveFolder] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [view, setView] = useState<View>('split')
  const [zoom, setZoom] = useState(1)
  const [status, setStatus] = useState('')
  const { theme, setTheme, isDark } = useTheme()
  const previewRef = useRef<HTMLDivElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const panesRef = useRef<HTMLElement>(null)
  const [sideW, setSideW] = useState(() => Number(localStorage.getItem('sideW')) || 272)
  const [editorPct, setEditorPct] = useState(() => Number(localStorage.getItem('editorPct')) || 50)
  const saveTimer = useRef<number | undefined>(undefined)

  const active = useMemo(() => docs.find((d) => d.id === activeId) ?? null, [docs, activeId])

  const load = useCallback(async () => {
    // Policy "public read" cho phép đọc tài liệu public của người khác, nên phải lọc theo chủ sở hữu
    const { data: auth } = await supabase.auth.getUser()
    const uid = auth.user?.id
    if (!uid) return setStatus('Chưa có phiên đăng nhập ẩn danh')
    const [f, d] = await Promise.all([
      supabase.from('folders').select('id,parent_id,name').eq('user_id', uid).order('name'),
      supabase.from('documents').select('id,folder_id,title,content,is_public,updated_at').eq('user_id', uid).order('title'),
    ])
    if (f.error || d.error) return setStatus((f.error ?? d.error)!.message)
    setFolders(f.data as Folder[])
    setDocs(d.data as Doc[])
    if (!d.data.length) {
      const { data } = await supabase
        .from('documents')
        .insert({ title: 'Welcome.md', content: WELCOME })
        .select('id,folder_id,title,content,is_public,updated_at')
        .single()
      if (data) (setDocs([data as Doc]), setActiveId(data.id), setDraft(data.content))
    } else {
      setActiveId(d.data[0].id)
      setDraft(d.data[0].content)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const patchDoc = async (id: string, patch: Partial<Doc>) => {
    setDocs((ds) => ds.map((d) => (d.id === id ? { ...d, ...patch } : d)))
    const { error } = await supabase
      .from('documents')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', id)
    setStatus(error ? error.message : 'Đã lưu')
  }

  const selectDoc = (id: string) => {
    window.clearTimeout(saveTimer.current)
    setActiveId(id)
    setDraft(docs.find((d) => d.id === id)?.content ?? '')
  }

  const onEdit = (value: string) => {
    setDraft(value)
    if (!activeId) return
    setStatus('Đang lưu…')
    window.clearTimeout(saveTimer.current)
    const id = activeId
    saveTimer.current = window.setTimeout(() => patchDoc(id, { content: value }), 800)
  }

  const createDoc = async (folderId: string | null, title = 'Untitled.md', content = '# ' + title + '\n') => {
    const { data, error } = await supabase
      .from('documents')
      .insert({ title: withMd(title), content, folder_id: folderId })
      .select('id,folder_id,title,content,is_public,updated_at')
      .single()
    if (error) return setStatus(error.message)
    setDocs((ds) => [...ds, data as Doc])
    selectDocFromData(data as Doc)
  }
  const selectDocFromData = (d: Doc) => (setActiveId(d.id), setDraft(d.content))

  const createFolder = async (parentId: string | null) => {
    const name = prompt('Tên thư mục')?.trim()
    if (!name) return
    const { data, error } = await supabase.from('folders').insert({ name, parent_id: parentId }).select('id,parent_id,name').single()
    if (error) return setStatus(error.message)
    setFolders((fs) => [...fs, data as Folder])
  }

  const rename = async (kind: 'folder' | 'doc', id: string) => {
    const cur = kind === 'doc' ? docs.find((d) => d.id === id)?.title : folders.find((f) => f.id === id)?.name
    const name = prompt('Tên mới', cur)?.trim()
    if (!name) return
    if (kind === 'doc') return patchDoc(id, { title: withMd(name) })
    const { error } = await supabase.from('folders').update({ name }).eq('id', id)
    if (error) return setStatus(error.message)
    setFolders((fs) => fs.map((f) => (f.id === id ? { ...f, name } : f)))
  }

  const remove = async (kind: 'folder' | 'doc', id: string) => {
    if (!confirm(kind === 'folder' ? 'Xoá thư mục này và mọi thứ bên trong?' : 'Xoá tài liệu này?')) return
    if (kind === 'doc') {
      const { error } = await supabase.from('documents').delete().eq('id', id)
      if (error) return setStatus(error.message)
      setDocs((ds) => ds.filter((d) => d.id !== id))
      if (id === activeId) (setActiveId(null), setDraft(''))
    } else {
      // documents.folder_id là "set null", nên xoá tài liệu trong cây trước để không bị mồ côi
      const ids = new Set([id])
      for (let grew = true; grew; ) {
        grew = false
        folders.forEach((f) => f.parent_id && ids.has(f.parent_id) && !ids.has(f.id) && (ids.add(f.id), (grew = true)))
      }
      await supabase.from('documents').delete().in('folder_id', [...ids])
      const { error } = await supabase.from('folders').delete().eq('id', id)
      if (error) return setStatus(error.message)
      await load()
    }
  }

  const moveDoc = (docId: string, folderId: string | null) => patchDoc(docId, { folder_id: folderId })

  const moveFolder = async (id: string, parentId: string | null) => {
    const cur = folders.find((f) => f.id === id)
    if (!cur || cur.parent_id === parentId) return
    // không cho kéo thư mục vào chính nó hoặc vào thư mục con của nó
    for (let p = parentId; p; p = folders.find((f) => f.id === p)?.parent_id ?? null) {
      if (p === id) return setStatus('Không thể chuyển thư mục vào chính nó hoặc thư mục con')
    }
    const { error } = await supabase.from('folders').update({ parent_id: parentId }).eq('id', id)
    if (error) return setStatus(error.message)
    setFolders((fs) => fs.map((f) => (f.id === id ? { ...f, parent_id: parentId } : f)))
  }

  // ---- Actions trên toolbar ----
  const upload = async (files: FileList | null) => {
    if (!files) return
    for (const f of Array.from(files)) await createDoc(activeFolder, f.name, await f.text())
  }

  const importUrl = async () => {
    const url = prompt('Dán URL file Markdown (vd: raw.githubusercontent.com/...)')?.trim()
    if (!url) return
    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error('HTTP ' + res.status)
      const name = decodeURIComponent(new URL(url).pathname.split('/').pop() || 'imported.md')
      await createDoc(activeFolder, name, await res.text())
    } catch (e) {
      setStatus('Import lỗi: ' + (e as Error).message + ' (server có thể chặn CORS)')
    }
  }

  const exportMd = () => active && download(active.title, draft)

  const exportHtml = () => {
    if (!active || !previewRef.current) return
    const css = 'body{font-family:system-ui,sans-serif;max-width:900px;margin:2rem auto;padding:0 1rem;line-height:1.6}pre{background:#f6f8fa;padding:12px;overflow:auto}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:4px 8px}'
    download(
      active.title.replace(/\.\w+$/, '') + '.html',
      `<!doctype html><meta charset="utf-8"><title>${active.title}</title><style>${css}</style>${previewRef.current.innerHTML}`,
      'text/html',
    )
  }

  const exportZip = async () => {
    const zip = new JSZip()
    const pathOf = (f: Folder): string => (f.parent_id ? pathOf(folders.find((x) => x.id === f.parent_id)!) + '/' : '') + f.name
    docs.forEach((d) => {
      const folder = folders.find((f) => f.id === d.folder_id)
      zip.file((folder ? pathOf(folder) + '/' : '') + d.title, d.id === activeId ? draft : d.content)
    })
    download('markdown-export.zip', await zip.generateAsync({ type: 'blob' }), 'application/zip')
  }

  const flashCopied = () => {
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const share = async () => {
    if (!active) return
    const next = !active.is_public
    await patchDoc(active.id, { is_public: next })
    if (next) {
      const link = `${location.origin}/s/${active.id}`
      await navigator.clipboard.writeText(link).then(flashCopied, () => {})
      setStatus('Đã bật public, link đã copy: ' + link)
    } else setStatus('Đã tắt chia sẻ')
  }

  const copyLink = async () => {
    if (!active?.is_public) return
    await navigator.clipboard.writeText(`${location.origin}/s/${active.id}`)
    flashCopied()
    setStatus('Đã copy link')
  }

  // Kéo thanh ngăn cách: `onMove` nhận toạ độ chuột, lưu giá trị cuối vào localStorage khi thả
  const startResize = (e: React.PointerEvent, onMove: (x: number) => void, save: () => void) => {
    e.preventDefault()
    document.body.classList.add('resizing')
    const move = (ev: PointerEvent) => onMove(ev.clientX)
    const up = () => {
      document.body.classList.remove('resizing')
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      save()
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
  const resizeSide = (e: React.PointerEvent) =>
    startResize(e, (x) => setSideW(clamp(x, 200, 520)), () => setSideW((w) => (localStorage.setItem('sideW', String(w)), w)))
  const resizePanes = (e: React.PointerEvent) =>
    startResize(
      e,
      (x) => {
        const r = panesRef.current!.getBoundingClientRect()
        setEditorPct(clamp(((x - r.left) / r.width) * 100, 20, 80))
      },
      () => setEditorPct((p) => (localStorage.setItem('editorPct', String(p)), p)),
    )

  const fullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : previewRef.current?.parentElement?.requestFullscreen())

  const editorExt = useMemo(() => [markdown({ base: markdownLanguage, codeLanguages: languages }), EditorView.lineWrapping], [])

  const stepZoom = (d: number) => setZoom((z) => Math.min(3, Math.max(0.4, +(z + d).toFixed(2))))
  const VIEWS: { id: View; label: string; Icon: typeof Code2 }[] = [
    { id: 'code', label: 'Code', Icon: Code2 },
    { id: 'split', label: 'Song song', Icon: Columns2 },
    { id: 'preview', label: 'Preview', Icon: Eye },
  ]

  return (
    <div className="app" style={{ ['--side-w' as string]: sideW + 'px', ['--editor-w' as string]: editorPct + '%' }}>
      <Sidebar
        folders={folders}
        docs={docs}
        activeDocId={activeId}
        activeFolderId={activeFolder}
        onSelectDoc={selectDoc}
        onSelectFolder={setActiveFolder}
        onNewDoc={(f) => createDoc(f)}
        onNewFolder={createFolder}
        onRename={rename}
        onDelete={remove}
        onMoveDoc={moveDoc}
        onMoveFolder={moveFolder}
        theme={theme}
        setTheme={setTheme}
      />
      <div className="resizer" role="separator" aria-orientation="vertical" aria-label="Kéo để đổi độ rộng thư mục" onPointerDown={resizeSide} onDoubleClick={() => (setSideW(272), localStorage.removeItem('sideW'))} />
      <div className="main">
        <header className="toolbar">
          <h1 className="doc-title">{active?.title ?? 'Chưa chọn tài liệu'}</h1>
          <div className="seg" role="radiogroup" aria-label="Chế độ xem">
            {VIEWS.map(({ id, label, Icon }) => (
              <button key={id} role="radio" aria-checked={view === id} className={view === id ? 'on' : ''} onClick={() => setView(id)} title={label}>
                <Icon size={15} />
                <span className="lbl">{label}</span>
              </button>
            ))}
          </div>
          <div className="seg">
            <button title="Thu nhỏ" aria-label="Thu nhỏ" onClick={() => stepZoom(-0.1)}><ZoomOut size={15} /></button>
            <button className="zoom-val" title="Về 100%" onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</button>
            <button title="Phóng to" aria-label="Phóng to" onClick={() => stepZoom(0.1)}><ZoomIn size={15} /></button>
          </div>
          <button className="btn icon" title="Toàn màn hình" aria-label="Toàn màn hình" onClick={fullscreen}><Maximize2 size={15} /></button>
          <span className="spacer" />
          <button className="btn" onClick={() => fileInput.current?.click()}><Upload size={15} /><span>Upload</span></button>
          <button className="btn" onClick={importUrl}><Link2 size={15} /><span>Import</span></button>
          <Menu label="Export" icon={<Download size={15} />}>
            {(close) => (
              <>
                <button role="menuitem" onClick={() => (exportMd(), close())}>File .md</button>
                <button role="menuitem" onClick={() => (exportHtml(), close())}>File .html</button>
                <button role="menuitem" onClick={() => (exportZip(), close())}>Tất cả (.zip)</button>
              </>
            )}
          </Menu>
          <button className={'btn primary' + (active?.is_public ? ' live' : '')} onClick={share} disabled={!active}>
            {active?.is_public ? <Globe size={15} /> : <Share2 size={15} />}
            <span>{active?.is_public ? 'Đang public' : 'Share'}</span>
          </button>
          {active?.is_public && (
            <button className={'btn' + (copied ? ' copied' : '')} title="Copy link chia sẻ" onClick={copyLink}>
              {copied ? <Check size={15} /> : <Copy size={15} />}
              <span>{copied ? 'Đã copy!' : 'Copy link'}</span>
            </button>
          )}
          <input ref={fileInput} type="file" accept=".md,.markdown,.txt" multiple hidden onChange={(e) => (upload(e.target.files), (e.target.value = ''))} />
        </header>

        <main ref={panesRef} className={'panes ' + view}>
          {view !== 'preview' && (
            <section className="pane editor">
              {active ? (
                <CodeMirror value={draft} height="100%" theme={isDark ? 'dark' : 'light'} extensions={editorExt} onChange={onEdit} basicSetup={{ foldGutter: false }} />
              ) : (
                <p className="muted pad">Chọn hoặc tạo tài liệu.</p>
              )}
            </section>
          )}
          {view === 'split' && (
            <div className="resizer" role="separator" aria-orientation="vertical" aria-label="Kéo để đổi độ rộng code và preview" onPointerDown={resizePanes} onDoubleClick={() => (setEditorPct(50), localStorage.removeItem('editorPct'))} />
          )}
          {view !== 'code' && (
            <section className="pane">
              <Preview ref={previewRef} content={draft} zoom={zoom} dark={isDark} />
            </section>
          )}
        </main>
        <footer className="status" aria-live="polite">{status}</footer>
      </div>
    </div>
  )
}

export default function App() {
  const [state, setState] = useState<'loading' | 'ready' | string>('loading')
  const shared = location.pathname.match(/^\/s\/([0-9a-f-]{36})$/i)

  // Không cần đăng nhập: mỗi trình duyệt tự có một phiên ẩn danh riêng để lưu tài liệu
  useEffect(() => {
    if (!configured || shared) return
    ;(async () => {
      const { data } = await supabase.auth.getSession()
      if (data.session) return setState('ready')
      const { error } = await supabase.auth.signInAnonymously()
      setState(error ? error.message : 'ready')
    })()
  }, [shared])

  if (!configured)
    return (
      <div className="center">
        <div>
          <h2>Chưa cấu hình Supabase</h2>
          <p>Copy <code>.env.example</code> thành <code>.env</code>, điền <code>VITE_SUPABASE_URL</code> và <code>VITE_SUPABASE_ANON_KEY</code>, rồi chạy lại <code>npm run dev</code>.</p>
        </div>
      </div>
    )
  if (shared) return <SharedView id={shared[1]} />
  if (state === 'loading') return <div className="center muted">Đang tải…</div>
  if (state !== 'ready')
    return (
      <div className="center">
        <div>
          <h2>Không tạo được phiên ẩn danh</h2>
          <p className="error">{state}</p>
          <p>Bật Authentication → Sign In / Providers → Anonymous Sign-Ins trong Supabase.</p>
        </div>
      </div>
    )
  return <Workspace />
}
