import { useState } from 'react'
import { ChevronDown, ChevronRight, FilePlus2, FileText, FolderPlus, Folder as FolderIcon, FolderOpen, Globe, Pencil, Plus, Trash2 } from 'lucide-react'
import { ThemeSelect, type ThemeId } from '../lib/theme'
import type { Doc, Folder } from '../lib/supabase'

type Props = {
  folders: Folder[]
  docs: Doc[]
  activeDocId: string | null
  activeFolderId: string | null
  onSelectDoc: (id: string) => void
  onSelectFolder: (id: string | null) => void
  onNewDoc: (folderId: string | null) => void
  onNewFolder: (parentId: string | null) => void
  onRename: (kind: 'folder' | 'doc', id: string) => void
  onDelete: (kind: 'folder' | 'doc', id: string) => void
  onMoveDoc: (docId: string, folderId: string | null) => void
  theme: ThemeId
  setTheme: (t: ThemeId) => void
}

export default function Sidebar(p: Props) {
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const [dragOver, setDragOver] = useState<string | null>(null)

  const renderDoc = (d: Doc) => (
    <div
      key={d.id}
      className={'row doc' + (d.id === p.activeDocId ? ' active' : '')}
      draggable
      onDragStart={(e) => e.dataTransfer.setData('text/doc', d.id)}
      onClick={() => p.onSelectDoc(d.id)}
    >
      <FileText size={15} className="ico" />
      <span className="name">{d.title}</span>
      {d.is_public && <Globe size={13} className="pub" aria-label="Đang public" />}
      <span className="actions">
        <button title="Đổi tên" aria-label="Đổi tên" onClick={(e) => (e.stopPropagation(), p.onRename('doc', d.id))}><Pencil size={13} /></button>
        <button title="Xoá" aria-label="Xoá" onClick={(e) => (e.stopPropagation(), p.onDelete('doc', d.id))}><Trash2 size={13} /></button>
      </span>
    </div>
  )

  const renderFolder = (f: Folder): React.JSX.Element => {
    const isOpen = open[f.id] ?? true
    return (
      <div key={f.id}>
        <div
          className={'row folder' + (f.id === p.activeFolderId ? ' active' : '') + (dragOver === f.id ? ' drop' : '')}
          onClick={() => (setOpen({ ...open, [f.id]: !isOpen }), p.onSelectFolder(f.id))}
          onDragOver={(e) => (e.preventDefault(), setDragOver(f.id))}
          onDragLeave={() => setDragOver(null)}
          onDrop={(e) => {
            setDragOver(null)
            const id = e.dataTransfer.getData('text/doc')
            if (id) p.onMoveDoc(id, f.id)
          }}
        >
          {isOpen ? <ChevronDown size={14} className="chev" /> : <ChevronRight size={14} className="chev" />}
          {isOpen ? <FolderOpen size={15} className="ico" /> : <FolderIcon size={15} className="ico" />}
          <span className="name">{f.name}</span>
          <span className="actions">
            <button title="Tài liệu mới" aria-label="Tài liệu mới" onClick={(e) => (e.stopPropagation(), p.onNewDoc(f.id))}><FilePlus2 size={13} /></button>
            <button title="Thư mục con" aria-label="Thư mục con" onClick={(e) => (e.stopPropagation(), p.onNewFolder(f.id))}><FolderPlus size={13} /></button>
            <button title="Đổi tên" aria-label="Đổi tên" onClick={(e) => (e.stopPropagation(), p.onRename('folder', f.id))}><Pencil size={13} /></button>
            <button title="Xoá" aria-label="Xoá" onClick={(e) => (e.stopPropagation(), p.onDelete('folder', f.id))}><Trash2 size={13} /></button>
          </span>
        </div>
        {isOpen && (
          <div className="children">
            {p.folders.filter((c) => c.parent_id === f.id).map(renderFolder)}
            {p.docs.filter((d) => d.folder_id === f.id).map(renderDoc)}
          </div>
        )}
      </div>
    )
  }

  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="logo">M↓</span>
        <strong>Markdown</strong>
      </div>
      <div className="side-actions">
        <button className="btn primary grow" onClick={() => p.onNewDoc(p.activeFolderId)}>
          <Plus size={15} /> Tài liệu mới
        </button>
        <button className="btn icon" title="Thư mục mới" aria-label="Thư mục mới" onClick={() => p.onNewFolder(null)}>
          <FolderPlus size={16} />
        </button>
      </div>
      <div
        className={'tree' + (dragOver === 'root' ? ' drop' : '')}
        onDragOver={(e) => (e.preventDefault(), setDragOver('root'))}
        onDragLeave={() => setDragOver(null)}
        onDrop={(e) => {
          setDragOver(null)
          const id = e.dataTransfer.getData('text/doc')
          if (id) p.onMoveDoc(id, null)
        }}
      >
        {p.folders.filter((f) => f.parent_id === null).map(renderFolder)}
        {p.docs.filter((d) => d.folder_id === null).map(renderDoc)}
        {!p.folders.length && !p.docs.length && <p className="muted pad">Chưa có tài liệu nào.</p>}
      </div>
      <div className="side-foot">
        <span className="muted small">Giao diện</span>
        <ThemeSelect theme={p.theme} setTheme={p.setTheme} />
      </div>
    </aside>
  )
}
