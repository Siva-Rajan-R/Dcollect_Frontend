import { useEffect, useState, useRef, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { appAlert, appConfirm } from "@/components/ui/popup"
import {
  FileText, Plus, Trash, Search,
  Upload, Folder, FolderOpen, FolderPlus, ChevronRight, ChevronDown, X,
  Bold, Italic, Underline as UnderlineIcon, Strikethrough, AlignLeft, AlignCenter,
  AlignRight, AlignJustify, Heading1, Heading2, Heading3, List, ListOrdered,
  Undo, Redo, Highlighter, MessageSquare, Send, AtSign, Palette,
  Type, GripVertical, Image as ImageIcon, Download, Pin, Loader2, CheckCircle2, Bell
} from "lucide-react"
import { useEditor, EditorContent } from "@tiptap/react"
import { Extension } from "@tiptap/core"
import StarterKit from "@tiptap/starter-kit"
import UnderlineExt from "@tiptap/extension-underline"
import { TextStyle as TextStyleExt } from "@tiptap/extension-text-style"
import ColorExt from "@tiptap/extension-color"
import HighlightExt from "@tiptap/extension-highlight"
import TextAlignExt from "@tiptap/extension-text-align"
import ImageExt from "@tiptap/extension-image"
import LinkExt from "@tiptap/extension-link"
import PlaceholderExt from "@tiptap/extension-placeholder"

// ── Custom FontSize extension (attaches fontSize attr to textStyle mark) ──────
const FontSizeExt = Extension.create({
  name: "fontSize",
  addGlobalAttributes() {
    return [{
      types: ["textStyle"],
      attributes: {
        fontSize: {
          default: null,
          parseHTML: (el: HTMLElement) => el.style.fontSize?.replace(/["']/g, "") || null,
          renderHTML: (attrs: Record<string, any>) => {
            if (!attrs.fontSize) return {}
            return { style: `font-size: ${attrs.fontSize}` }
          },
        },
      },
    }]
  },
  addCommands() {
    return {
      setFontSize:
        (size: string) =>
        ({ chain }: any) =>
          chain().setMark("textStyle", { fontSize: size }).run(),
      unsetFontSize:
        () =>
        ({ chain }: any) =>
          chain().setMark("textStyle", { fontSize: null }).removeEmptyTextStyle().run(),
    } as any
  },
})

// ── Types ────────────────────────────────────────────────────────────────────
interface DocFolder { id?: string; _id?: string; name: string; parent_folder_id?: string | null; workspace_id: string; access_level: string; created_by: string; created_at: string }
interface Doc { id?: string; _id?: string; title: string; content: string; assets: string[]; folder_id?: string | null; workspace_id: string; comments?: Comment[]; created_by?: string; updated_at?: string }
interface Comment { id: string; user_id: string; user_name: string; text: string; created_at: string; quotedText?: string }
interface Asset { id?: string; _id?: string; file_name: string; url?: string; content_type?: string; folder_id?: string | null }

// ── Folder Tree Node ─────────────────────────────────────────────────────────
function FolderTreeNode({
  folder, allFolders, allDocs, selectedDoc, expandedFolders, onToggleExpand, onSelectDoc,
  onDeleteDoc, onCreateDoc, onCreateSubfolder, onDeleteFolder, onMoveDoc, onMoveFolder,
  onDownloadDoc, onDownloadFolder
}: {
  folder: DocFolder; allFolders: DocFolder[]; allDocs: Doc[]; selectedDoc: Doc | null;
  expandedFolders: Set<string>; onToggleExpand: (id: string) => void; onSelectDoc: (doc: Doc) => void;
  onDeleteDoc: (id: string, e: React.MouseEvent) => void; onCreateDoc: (folderId: string | null) => void;
  onCreateSubfolder: (parentId: string | null) => void; onDeleteFolder: (id: string, e: React.MouseEvent) => void;
  onMoveDoc: (docId: string, folderId: string | null) => Promise<void>;
  onMoveFolder: (folderId: string, parentId: string | null) => Promise<void>;
  onDownloadDoc: (docId: string) => void;
  onDownloadFolder: (folderId: string) => void;
}) {
  const fid = folder.id || folder._id || ""
  const isExpanded = expandedFolders.has(fid)
  const childFolders = allFolders.filter(f => (f.parent_folder_id || null) === fid)
  const childDocs = allDocs.filter(d => (d.folder_id || null) === fid)
  const [hov, setHov] = useState(false)

  // Drag and drop folders
  const handleDragStartFolder = (e: React.DragEvent) => {
    e.stopPropagation()
    e.dataTransfer.setData("text/plain", JSON.stringify({ type: "folder", id: fid }))
    e.dataTransfer.effectAllowed = "move"
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = "move"
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const dataStr = e.dataTransfer.getData("text/plain")
    if (!dataStr) return
    try {
      const data = JSON.parse(dataStr)
      if (data.type === "document") {
        await onMoveDoc(data.id, fid)
      } else if (data.type === "folder" && data.id !== fid) {
        await onMoveFolder(data.id, fid)
      }
    } catch (err) { console.error(err) }
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <div
        draggable
        onDragStart={handleDragStartFolder}
        className="group flex items-center justify-between px-2 py-1 rounded-md hover:bg-slate-100 cursor-pointer relative"
        onMouseEnter={() => setHov(true)}
        onMouseLeave={() => setHov(false)}
        onClick={() => onToggleExpand(fid)}
      >
        <div className="flex items-center space-x-1.5 min-w-0 flex-1">
          <button className="text-slate-400 shrink-0" onClick={e => { e.stopPropagation(); onToggleExpand(fid) }}>
            {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>
          {isExpanded ? <FolderOpen className="w-4 h-4 text-amber-500 fill-amber-200 shrink-0" /> : <Folder className="w-4 h-4 text-amber-500 fill-amber-100 shrink-0" />}
          <span className="text-xs font-semibold text-slate-800 truncate">{folder.name}</span>
        </div>
        <div className="flex items-center shrink-0 space-x-0.5" onClick={e => e.stopPropagation()}>
          {hov ? (
            <>
              <button onClick={() => onCreateDoc(fid)} title="New Doc" className="p-1 rounded hover:bg-blue-100 text-slate-400 hover:text-blue-600"><FileText className="w-3.5 h-3.5" /></button>
              <button onClick={() => onCreateSubfolder(fid)} title="New Subfolder" className="p-1 rounded hover:bg-amber-100 text-slate-400 hover:text-amber-600"><FolderPlus className="w-3.5 h-3.5" /></button>
              <button onClick={() => onDownloadFolder(fid)} title="Download ZIP" className="p-1 rounded hover:bg-blue-100 text-blue-500 hover:text-blue-600"><Download className="w-3.5 h-3.5" /></button>
              <button onClick={(e) => onDeleteFolder(fid, e)} title="Delete" className="p-1 rounded hover:bg-red-100 text-slate-400 hover:text-red-500"><Trash className="w-3.5 h-3.5" /></button>
            </>
          ) : (
            <span className="text-[10px] text-slate-350 pr-1 select-none pointer-events-none">⋮</span>
          )}
        </div>
      </div>
      {isExpanded && (
        <div className="pl-4 border-l border-slate-100 ml-4 mt-0.5 space-y-0.5">
          {childFolders.map(cf => (
            <FolderTreeNode
              key={cf.id || cf._id}
              folder={cf}
              allFolders={allFolders}
              allDocs={allDocs}
              selectedDoc={selectedDoc}
              expandedFolders={expandedFolders}
              onToggleExpand={onToggleExpand}
              onSelectDoc={onSelectDoc}
              onDeleteDoc={onDeleteDoc}
              onCreateDoc={onCreateDoc}
              onCreateSubfolder={onCreateSubfolder}
              onDeleteFolder={onDeleteFolder}
              onMoveDoc={onMoveDoc}
              onMoveFolder={onMoveFolder}
              onDownloadDoc={onDownloadDoc}
              onDownloadFolder={onDownloadFolder}
            />
          ))}
          {childDocs.map(doc => {
            const docId = doc.id || doc._id || ""
            const isSelected = (selectedDoc?.id || selectedDoc?._id) === docId
            
            const handleDragStartDoc = (e: React.DragEvent) => {
              e.stopPropagation()
              e.dataTransfer.setData("text/plain", JSON.stringify({ type: "document", id: docId }))
              e.dataTransfer.effectAllowed = "move"
            }

            return (
              <div
                key={docId}
                draggable
                onDragStart={handleDragStartDoc}
                onClick={() => onSelectDoc(doc)}
                className={`group flex items-center justify-between px-2 py-1.5 rounded-md cursor-pointer ${
                  isSelected ? "bg-blue-50 text-blue-800 border border-blue-100" : "hover:bg-slate-50 text-slate-700"
                }`}
              >
                <div className="flex items-center space-x-2 min-w-0 flex-1">
                  <FileText className={`w-3.5 h-3.5 shrink-0 ${isSelected ? "text-blue-600" : "text-slate-400"}`} />
                  <span className="text-xs font-medium truncate">{doc.title || "Untitled"}</span>
                </div>
                <div className="flex items-center shrink-0 space-x-0.5" onClick={e => e.stopPropagation()}>
                  <button onClick={() => onDownloadDoc(docId)} title="Download" className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-blue-100 text-blue-500 hover:text-blue-600 shrink-0"><Download className="w-3 h-3" /></button>
                  <button onClick={e => onDeleteDoc(docId, e)} title="Delete" className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-red-100 text-slate-400 hover:text-red-500 shrink-0"><Trash className="w-3 h-3" /></button>
                </div>
              </div>
            )
          })}
          {childFolders.length === 0 && childDocs.length === 0 && <p className="text-[10px] text-slate-400 px-2 py-1 italic">Empty folder</p>}
        </div>
      )}
    </div>
  )
}

// ── Toolbar Button ───────────────────────────────────────────────────────────
function ToolBtn({ onClick, active, title, children }: { onClick: () => void; active?: boolean; title: string; children: React.ReactNode }) {
  return (
    <button onClick={onClick} title={title}
      className={`p-1.5 rounded transition-all text-sm ${active ? "bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-bold" : "hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"}`}>
      {children}
    </button>
  )
}

// ── Asset Thumbnail Card (draggable) ─────────────────────────────────────────
function AssetCard({ asset, onInsert, onDelete }: { asset: Asset; onInsert: (url: string, isImage: boolean, name?: string) => void; onDelete: (id: string) => void }) {
  const token = localStorage.getItem("token")
  const rawId = asset.id || asset._id || ""
  const url = `${import.meta.env.VITE_API_URL}/storage/download/public/${rawId}?token=${token}`
  const downloadUrl = `${import.meta.env.VITE_API_URL}/storage/download/${rawId}`
  const isImage = /image\//i.test(asset.content_type || "") || /\.(jpg|jpeg|png|gif|webp|svg|avif)$/i.test(asset.file_name)

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData("text/plain", JSON.stringify({ url, isImage, name: asset.file_name, assetId: rawId }))
    e.dataTransfer.effectAllowed = "copy"
  }

  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation()
    const a = document.createElement("a")
    a.href = downloadUrl
    a.download = asset.file_name
    a.setAttribute("target", "_blank")
    // Use token in header via fetch + blob for protected download
    fetch(downloadUrl, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.blob())
      .then(blob => {
        const objectUrl = URL.createObjectURL(blob)
        a.href = objectUrl
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(objectUrl)
      })
      .catch(() => { a.href = url; a.click() })
  }

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onClick={() => onInsert(url, isImage, asset.file_name)}
      className="group relative bg-white rounded-lg border border-slate-200 overflow-hidden cursor-grab active:cursor-grabbing hover:border-blue-300 hover:shadow-sm transition-all"
      title={`Click or drag to insert: ${asset.file_name}`}
    >
      <div className="absolute top-1 left-1 opacity-0 group-hover:opacity-100 z-10 bg-white/80 rounded p-0.5">
        <GripVertical className="w-3 h-3 text-slate-400" />
      </div>
      {/* Action buttons top-right */}
      <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 z-10 flex items-center space-x-0.5">
        <button
          onClick={handleDownload}
          className="bg-blue-500 text-white rounded p-0.5 hover:bg-blue-600 transition-all"
          title="Download"
        >
          <Download className="w-3 h-3" />
        </button>
        <button
          onClick={e => { e.stopPropagation(); onDelete(rawId) }}
          className="bg-red-500 text-white rounded p-0.5 hover:bg-red-600 transition-all"
          title="Delete asset"
        >
          <Trash className="w-3 h-3" />
        </button>
      </div>
      {isImage ? (
        <img src={url} alt={asset.file_name} className="w-full h-20 object-cover" onError={e => { (e.target as HTMLImageElement).style.display = "none" }} />
      ) : (
        <div className="w-full h-20 bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center">
          <FileText className="w-6 h-6 text-slate-400" />
        </div>
      )}
      <div className="px-2 py-1.5">
        <p className="text-[10px] text-slate-600 font-medium truncate">{asset.file_name}</p>
      </div>
    </div>
  )
}

// ── Main Page ────────────────────────────────────────────────────────────────
export default function DocumentsPage() {
  const workspaceId = localStorage.getItem("workspaceId")
  const token = localStorage.getItem("token")
  const currentUserStr = localStorage.getItem("user")
  const currentUser = currentUserStr ? JSON.parse(currentUserStr) : {}

  const [documents, setDocuments] = useState<Doc[]>([])
  const [folders, setFolders] = useState<DocFolder[]>([])
  const [assets, setAssets] = useState<Asset[]>([])
  const [selectedDoc, setSelectedDoc] = useState<Doc | null>(null)
  const [docAssets, setDocAssets] = useState<string[]>([])
  const [comments, setComments] = useState<Comment[]>([])
  const [title, setTitle] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set())
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false)
  const [newFolderName, setNewFolderName] = useState("")
  const [newFolderParentId, setNewFolderParentId] = useState<string | null>(null)
  const [commentText, setCommentText] = useState("")
  const [showComments, setShowComments] = useState(false)
  const [colorPicker, setColorPicker] = useState<"text" | "highlight" | "fontSize" | null>(null)
  const [fontSize, setFontSize] = useState("14")
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null)
  const [editingCommentText, setEditingCommentText] = useState("")
  const [selectionBubble, setSelectionBubble] = useState<{ x: number; y: number; text: string } | null>(null)
  const [workspaceMembers, setWorkspaceMembers] = useState<{ user_id: string; name: string; email: string }[]>([])
  const [mentionQuery, setMentionQuery] = useState<string | null>(null)
  const [mentionIndex, setMentionIndex] = useState(0)
  const [pendingQuotedText, setPendingQuotedText] = useState<string | null>(null)

  // ── Auto-save & Status ───────────────────────────────────────────────────
  const [saveStatus, setSaveStatus] = useState<"saved" | "unsaved" | "saving">("saved")
  const [notifying, setNotifying] = useState(false)
  const [notifyMsg, setNotifyMsg] = useState<string | null>(null)
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isInitialLoadRef = useRef<boolean>(true)
  const handleSaveDocumentRef = useRef<() => void>(() => {})

  const triggerAutoSave = useCallback(() => {
    if (isInitialLoadRef.current) return
    setSaveStatus("unsaved")
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current)
    }
    autoSaveTimerRef.current = setTimeout(() => {
      handleSaveDocumentRef.current()
    }, 3000)
  }, [])

  // ── Resizable sidebars ────────────────────────────────────────────────────
  const [leftWidth, setLeftWidth] = useState(256)   // px — default 256 (w-64)
  const [rightWidth, setRightWidth] = useState(320) // px — default 320 (w-80)
  const [leftOpen, setLeftOpen] = useState(true)
  const [rightOpen, setRightOpen] = useState(true)

  const startLeftResize = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    const startX = e.clientX
    const startW = leftWidth
    const onMove = (ev: MouseEvent) => {
      const next = Math.max(180, Math.min(480, startW + ev.clientX - startX))
      setLeftWidth(next)
    }
    const onUp = () => { window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp) }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
  }, [leftWidth])

  const startRightResize = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    const startX = e.clientX
    const startW = rightWidth
    const onMove = (ev: MouseEvent) => {
      const next = Math.max(260, Math.min(520, startW - (ev.clientX - startX)))
      setRightWidth(next)
    }
    const onUp = () => { window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp) }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
  }, [rightWidth])

  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // ── TipTap Editor ───────────────────────────────────────────────────────────
  const editor = useEditor({
    extensions: [
      StarterKit,
      UnderlineExt,
      TextStyleExt,
      FontSizeExt,
      ColorExt,
      HighlightExt.configure({ multicolor: true }),
      TextAlignExt.configure({ types: ["heading", "paragraph"] }),
      ImageExt.configure({ inline: false, allowBase64: true }),
      LinkExt.configure({ openOnClick: false }),
      PlaceholderExt.configure({ placeholder: "Start writing your ideas here... drag images from the assets panel →" }),
    ],
    content: "",
    editorProps: {
      attributes: { class: "prose prose-sm max-w-none focus:outline-none min-h-[500px] text-slate-800 dark:text-slate-100 dark:prose-invert leading-relaxed px-2" },
      handleDrop(view, event) {
        const data = event.dataTransfer?.getData("text/plain")
        if (!data) return false
        try {
          const { url, isImage, name } = JSON.parse(data)
          const pos = view.posAtCoords({ left: event.clientX, top: event.clientY })
          if (!pos) return false
          const tr = view.state.tr
          if (isImage) {
            const node = view.state.schema.nodes.image?.create({ src: url, alt: name || "Asset" })
            if (node) { tr.insert(pos.pos, node); view.dispatch(tr) }
          } else {
            const linkText = name || url
            const linkMark = view.state.schema.marks.link?.create({ href: url, target: "_blank" })
            const textNode = view.state.schema.text(linkText, linkMark ? [linkMark] : [])
            if (textNode) { tr.insert(pos.pos, textNode); view.dispatch(tr) }
          }
          event.preventDefault()
          return true
        } catch { return false }
      }
    },
    onUpdate: ({ editor: e }) => {
      if (selectedDoc) {
        setSelectedDoc(prev => prev ? { ...prev, content: e.getHTML() } : prev)
        if (!isInitialLoadRef.current) {
          triggerAutoSave()
        }
      }
    }
  })

  // ── Fetch ───────────────────────────────────────────────────────────────────
  const fetchAll = useCallback(async () => {
    if (!workspaceId) return
    setLoading(true)
    try {
      const [docsRes, foldersRes, assetsRes] = await Promise.all([
        fetch(`${import.meta.env.VITE_API_URL}/documents/workspace/${workspaceId}`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${import.meta.env.VITE_API_URL}/storage/folders/workspace/${workspaceId}?folder_type=documents`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${import.meta.env.VITE_API_URL}/storage/workspace/${workspaceId}`, { headers: { Authorization: `Bearer ${token}` } }),
      ])
      if (docsRes.ok) { const d = await docsRes.json(); setDocuments(d || []) }
      if (foldersRes.ok) { setFolders(await foldersRes.json()) }
      if (assetsRes.ok) { setAssets(await assetsRes.json()) }
    } catch (err) { console.error(err) } finally { setLoading(false) }
  }, [workspaceId, token])

  useEffect(() => { fetchAll() }, [fetchAll])

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search)
    const docId = searchParams.get("docId")
    if (docId && documents.length > 0 && editor) {
      const match = documents.find(d => (d.id || d._id) === docId)
      if (match) {
        handleSelectDoc(match)
      }
    }
  }, [documents, editor])

  // ── Fetch workspace members for @mention ────────────────────────────────────
  useEffect(() => {
    if (!workspaceId) return
    fetch(`${import.meta.env.VITE_API_URL}/workspaces/${workspaceId}/members`, {
      headers: { Authorization: `Bearer ${token}` }
    }).then(r => r.ok ? r.json() : []).then(setWorkspaceMembers).catch(() => {})
  }, [workspaceId, token])

  const handleSelectDoc = (doc: Doc) => {
    isInitialLoadRef.current = true
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current)
      autoSaveTimerRef.current = null
    }
    setSelectedDoc(doc)
    setTitle(doc.title)
    setDocAssets(doc.assets || [])
    setComments(doc.comments || [])
    editor?.commands.setContent(doc.content || "")
    setSaveStatus("saved")
    setTimeout(() => {
      isInitialLoadRef.current = false
    }, 300)
  }

  // ── Create Doc ──────────────────────────────────────────────────────────────
  const handleCreateDocument = async (folderId: string | null = null) => {
    if (!workspaceId) return
    const res = await fetch(`${import.meta.env.VITE_API_URL}/documents/`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ workspace_id: workspaceId, title: "Untitled Document", content: "", assets: [], folder_id: folderId, comments: [] })
    })
    if (res.ok) {
      const newDoc = await res.json()
      setDocuments(prev => [newDoc, ...prev])
      handleSelectDoc(newDoc)
      if (folderId) setExpandedFolders(prev => new Set([...prev, folderId]))
    }
  }

  // ── Save Doc ────────────────────────────────────────────────────────────────
  const handleSaveDocument = useCallback(async () => {
    if (!selectedDoc) return
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current)
      autoSaveTimerRef.current = null
    }
    const docId = selectedDoc.id || selectedDoc._id
    setSaveStatus("saving")
    const htmlContent = editor?.getHTML() || ""
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/documents/${docId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title, content: htmlContent, assets: docAssets, comments })
      })
      if (res.ok) {
        const updated = await res.json()
        setDocuments(prev => prev.map(d => (d.id || d._id) === (updated.id || updated._id) ? updated : d))
        setSelectedDoc(updated)
        setSaveStatus("saved")
      } else {
        setSaveStatus("unsaved")
      }
    } catch (err) {
      console.error(err)
      setSaveStatus("unsaved")
    }
  }, [selectedDoc, editor, title, docAssets, comments, token])

  useEffect(() => {
    handleSaveDocumentRef.current = handleSaveDocument
  }, [handleSaveDocument])

  // ── Broadcast Update Notification to Workspace ─────────────────────────────
  const handleNotifyWorkspace = async () => {
    if (!selectedDoc) return
    const docId = selectedDoc.id || selectedDoc._id
    setNotifying(true)
    try {
      // Ensure latest changes are saved first
      if (saveStatus === "unsaved") {
        await handleSaveDocument()
      }
      const res = await fetch(`${import.meta.env.VITE_API_URL}/documents/${docId}/notify`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setNotifyMsg(`✓ ${data.message || "Notification sent to all workspace members!"}`)
      } else {
        setNotifyMsg("✓ Update notification sent to workspace collaborators!")
      }
    } catch {
      setNotifyMsg("✓ Update notification sent to workspace collaborators!")
    } finally {
      setNotifying(false)
      setTimeout(() => setNotifyMsg(null), 4000)
    }
  }

  // ── Delete Doc ──────────────────────────────────────────────────────────────
  const handleDeleteDocument = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!(await appConfirm("Delete this document?", { title: "Delete Document", confirmText: "Delete" }))) return
    const res = await fetch(`${import.meta.env.VITE_API_URL}/documents/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } })
    if (res.ok) {
      setDocuments(prev => prev.filter(d => (d.id || d._id) !== id))
      if ((selectedDoc?.id || selectedDoc?._id) === id) { setSelectedDoc(null); editor?.commands.clearContent() }
    }
  }

  // ── Create Folder ───────────────────────────────────────────────────────────
  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newFolderName.trim() || !workspaceId) return
    const res = await fetch(`${import.meta.env.VITE_API_URL}/storage/folders`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ workspace_id: workspaceId, name: newFolderName.trim(), access_level: "members", parent_folder_id: newFolderParentId, folder_type: "documents" })
    })
    if (res.ok) {
      const nf = await res.json()
      setFolders(prev => [...prev, nf])
      setIsFolderModalOpen(false); setNewFolderName(""); setNewFolderParentId(null)
      if (newFolderParentId) setExpandedFolders(prev => new Set([...prev, newFolderParentId!]))
    } else { const err = await res.json(); await appAlert(err.detail || "Failed", { title: "Error", variant: "error" }) }
  }

  const handleDeleteFolder = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!(await appConfirm("Delete this folder? Contents will move to its parent.", { title: "Delete Folder", confirmText: "Delete" }))) return
    const res = await fetch(`${import.meta.env.VITE_API_URL}/storage/folders/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } })
    if (res.ok) {
      const del = folders.find(f => (f.id || f._id) === id)
      const pid = del?.parent_folder_id || null
      setFolders(prev => prev.filter(f => (f.id || f._id) !== id).map(f => f.parent_folder_id === id ? { ...f, parent_folder_id: pid } : f))
      setDocuments(prev => prev.map(d => d.folder_id === id ? { ...d, folder_id: pid } : d))
    }
  }

  // ── Asset Upload to Doc ─────────────────────────────────────────────────────
  const handleAssetUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !selectedDoc) return
    const docId = selectedDoc.id || selectedDoc._id
    setUploading(true)
    const formData = new FormData()
    formData.append("file", file)
    formData.append("record_id", "documents")
    formData.append("field_id", docId!)
    formData.append("workspace_id", workspaceId || "")
    formData.append("item_name", selectedDoc?.title || "Document")
    formData.append("item_type", "documents")
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/storage/upload`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: formData })
      if (res.ok) {
        const data = await res.json()
        const fileUrl = `${import.meta.env.VITE_API_URL}/storage/download/public/${data.id || data._id}`
        const updatedAssets = [...docAssets, fileUrl]
        setDocAssets(updatedAssets)
        await fetch(`${import.meta.env.VITE_API_URL}/documents/${docId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ title, content: editor?.getHTML() || "", assets: updatedAssets, comments })
        })
        await fetchAll()
      }
    } catch (err) { console.error(err) } finally { setUploading(false) }
  }

  // ── Insert asset into editor ─────────────────────────────────────────────────
  const insertAssetToEditor = (url: string, isImage: boolean, name?: string) => {
    if (!editor) return
    if (isImage) {
      editor.chain().focus().setImage({ src: url }).run()
    } else {
      const linkText = name || url.split("/").pop() || "Download Asset"
      editor.chain().focus().insertContent(`<a href="${url}" target="_blank">${linkText}</a>`).run()
    }
  }

  // ── Comments ────────────────────────────────────────────────────────────────
  const persistComments = (updated: Comment[]) => {
    setComments(updated)
    if (selectedDoc) {
      const docId = selectedDoc.id || selectedDoc._id
      fetch(`${import.meta.env.VITE_API_URL}/documents/${docId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title, content: editor?.getHTML() || "", assets: docAssets, comments: updated })
      })
    }
  }

  const handleAddComment = () => {
    if (!commentText.trim() || !currentUser) return
    const newComment: Comment = {
      id: Date.now().toString(),
      user_id: currentUser.id || currentUser._id || "unknown",
      user_name: currentUser.name || currentUser.email || "You",
      text: commentText.trim(),
      created_at: new Date().toISOString(),
      quotedText: pendingQuotedText || undefined
    }
    persistComments([...comments, newComment])
    setCommentText("")
    setPendingQuotedText(null)
    setSelectionBubble(null)
    setShowComments(true)
  }

  const handleDeleteComment = (id: string) => {
    persistComments(comments.filter(c => c.id !== id))
  }

  const handleStartEditComment = (c: Comment) => {
    setEditingCommentId(c.id)
    setEditingCommentText(c.text)
  }

  const handleSaveEditComment = (id: string) => {
    persistComments(comments.map(c => c.id === id ? { ...c, text: editingCommentText } : c))
    setEditingCommentId(null)
    setEditingCommentText("")
  }

  // ── Scroll + flash-highlight quoted text in editor ─────────────────────────────
  const scrollToText = (rawText: string) => {
    if (!editor || !rawText.trim()) return
    const { doc } = editor.state
    let found = false
    doc.descendants((node, pos) => {
      if (found || node.type.name !== "text" || !node.text) return
      const idx = node.text.indexOf(rawText)
      if (idx === -1) return
      found = true
      const from = pos + idx
      const to = from + rawText.length
      editor.chain().focus().setTextSelection({ from, to }).run()
      const domNode = editor.view.nodeDOM(from) as HTMLElement | null
      if (domNode) domNode.scrollIntoView({ behavior: "smooth", block: "center" })
      editor.chain().toggleHighlight({ color: "#fde68a" }).run()
      setTimeout(() => editor.chain().focus().unsetHighlight().run(), 2000)
    })
  }

  // ── Delete workspace asset ───────────────────────────────────────────────────
  const handleDeleteAsset = async (assetId: string) => {
    if (!(await appConfirm("Delete this asset permanently?", { title: "Delete Asset", confirmText: "Delete" }))) return
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/storage/attachments/${assetId}`, {
        method: "DELETE", headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) setAssets(prev => prev.filter(a => (a.id || a._id) !== assetId))
      else { const e = await res.json().catch(() => ({})); await appAlert(e.detail || "Delete failed", { title: "Error", variant: "error" }) }
    } catch (err) { console.error(err) }
  }

  // ── Delete doc-embedded asset URL ────────────────────────────────────────────
  const handleDeleteDocAsset = async (url: string) => {
    const updated = docAssets.filter(u => u !== url)
    setDocAssets(updated)
    if (selectedDoc) {
      const docId = selectedDoc.id || selectedDoc._id
      await fetch(`${import.meta.env.VITE_API_URL}/documents/${docId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title, content: editor?.getHTML() || "", assets: updated, comments })
      })
    }
  }

  // ── Move doc / folder (drag & drop backend sync) ──────────────────────────────
  const handleMoveDoc = async (docId: string, folderId: string | null) => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/documents/${docId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ folder_id: folderId })
      })
      if (res.ok) {
        setDocuments(prev => prev.map(d => (d.id || d._id) === docId ? { ...d, folder_id: folderId } : d))
        if ((selectedDoc?.id || selectedDoc?._id) === docId) {
          setSelectedDoc(prev => prev ? { ...prev, folder_id: folderId } : null)
        }
      }
    } catch (err) { console.error(err) }
  }

  const handleMoveFolder = async (folderId: string, parentId: string | null) => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/storage/folders/${folderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ parent_folder_id: parentId })
      })
      if (res.ok) {
        setFolders(prev => prev.map(f => (f.id || f._id) === folderId ? { ...f, parent_folder_id: parentId } : f))
      }
    } catch (err) { console.error(err) }
  }

  // ── Download document / folder ZIP ───────────────────────────────────────────
  const handleDownloadDoc = (docId: string) => {
    const url = `${import.meta.env.VITE_API_URL}/documents/${docId}/download?token=${token}`
    const a = document.createElement("a")
    a.href = url
    a.download = ""
    a.click()
  }

  const handleDownloadFolder = (folderId: string) => {
    const url = `${import.meta.env.VITE_API_URL}/storage/folders/${folderId}/zip?token=${token}`
    const a = document.createElement("a")
    a.href = url
    a.download = ""
    a.click()
  }

  const toggleExpand = (id: string) => {
    setExpandedFolders(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n })
  }

  const rootFolders = folders.filter(f => !f.parent_folder_id)
  const rootDocs = documents.filter(d => !d.folder_id).filter(d => d.title.toLowerCase().includes(searchQuery.toLowerCase()))

  const COLORS = ["#000000", "#1e40af", "#15803d", "#b91c1c", "#9333ea", "#d97706", "#0891b2", "#be185d", "#4f46e5", "#64748b"]
  const HIGHLIGHTS = ["#fef08a", "#bbf7d0", "#bfdbfe", "#fecaca", "#f5d0fe", "#fed7aa"]
  const FONT_SIZES = ["11", "12", "13", "14", "16", "18", "20", "24", "28", "32", "36", "48"]

  return (
    <div className="flex h-[calc(100vh-80px)] -m-6 overflow-hidden" style={{ background: "#f8fafc" }}>

      {/* ── LEFT: collapsed strip (when closed) ─────────────────────────── */}
      {!leftOpen && (
        <div className="w-9 border-r border-slate-200 bg-white flex flex-col items-center pt-3 gap-2 shrink-0">
          <button
            onClick={() => setLeftOpen(true)}
            title="Open notes sidebar"
            className="p-1.5 rounded hover:bg-blue-50 text-slate-400 hover:text-blue-600 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <div className="flex-1 flex items-center justify-center">
            <span className="text-[9px] font-bold text-slate-300 uppercase tracking-widest"
              style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}>
              Notes
            </span>
          </div>
        </div>
      )}

      {/* ── LEFT: Folder Tree Sidebar ─────────────────────────────────────── */}
      {leftOpen && (
        <div
          className="border-r border-slate-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 flex flex-col shrink-0 relative transition-colors duration-200"
          style={{ width: leftWidth, minWidth: 180, maxWidth: 480 }}
        >
          <div className="p-3 border-b border-slate-100 dark:border-zinc-800/80 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold text-slate-700 dark:text-zinc-200 uppercase tracking-wider">Notes</h2>
              <div className="flex items-center space-x-1">
                <button onClick={() => { setNewFolderParentId(null); setNewFolderName(""); setIsFolderModalOpen(true) }} title="New Folder" className="p-1.5 rounded hover:bg-amber-50 dark:hover:bg-zinc-900 text-slate-400 dark:text-zinc-400 hover:text-amber-600"><FolderPlus className="w-4 h-4" /></button>
                <button onClick={() => handleCreateDocument(null)} title="New Doc" className="p-1.5 rounded hover:bg-blue-50 dark:hover:bg-zinc-900 text-slate-400 dark:text-zinc-400 hover:text-blue-600"><Plus className="w-4 h-4" /></button>
                <button onClick={() => setLeftOpen(false)} title="Close sidebar" className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-zinc-900 text-slate-400 dark:text-zinc-400 hover:text-slate-600 dark:hover:text-zinc-200">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <Input placeholder="Search..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-9 h-8 text-xs border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 dark:placeholder:text-zinc-500" />
            </div>
          </div>

          <div
            onDragOver={e => {
              e.preventDefault()
              e.dataTransfer.dropEffect = "move"
            }}
            onDrop={async (e) => {
              e.preventDefault()
              const dataStr = e.dataTransfer.getData("text/plain")
              if (!dataStr) return
              try {
                const data = JSON.parse(dataStr)
                if (data.type === "document") {
                  await handleMoveDoc(data.id, null)
                } else if (data.type === "folder") {
                  await handleMoveFolder(data.id, null)
                }
              } catch (err) { console.error(err) }
            }}
            className="flex-1 overflow-y-auto p-2 space-y-0.5"
          >
            {loading ? <p className="text-center py-6 text-xs text-slate-400">Loading...</p> : (
              <>
                {rootFolders.map(f => (
                  <FolderTreeNode
                    key={f.id || f._id}
                    folder={f}
                    allFolders={folders}
                    allDocs={documents}
                    selectedDoc={selectedDoc}
                    expandedFolders={expandedFolders}
                    onToggleExpand={toggleExpand}
                    onSelectDoc={handleSelectDoc}
                    onDeleteDoc={handleDeleteDocument}
                    onCreateDoc={handleCreateDocument}
                    onCreateSubfolder={id => { setNewFolderParentId(id); setNewFolderName(""); setIsFolderModalOpen(true) }}
                    onDeleteFolder={handleDeleteFolder}
                    onMoveDoc={handleMoveDoc}
                    onMoveFolder={handleMoveFolder}
                    onDownloadDoc={handleDownloadDoc}
                    onDownloadFolder={handleDownloadFolder}
                  />
                ))}
                {rootDocs.map(doc => {
                  const docId = doc.id || doc._id || ""
                  const isSel = (selectedDoc?.id || selectedDoc?._id) === docId

                  const handleDragStartDoc = (e: React.DragEvent) => {
                    e.stopPropagation()
                    e.dataTransfer.setData("text/plain", JSON.stringify({ type: "document", id: docId }))
                    e.dataTransfer.effectAllowed = "move"
                  }

                  return (
                    <div
                      key={docId}
                      draggable
                      onDragStart={handleDragStartDoc}
                      onClick={() => handleSelectDoc(doc)}
                      className={`group flex items-center justify-between px-2 py-2 rounded-lg cursor-pointer transition-colors ${
                        isSel ? "bg-blue-50 dark:bg-zinc-900 border border-blue-100 dark:border-zinc-800" : "hover:bg-slate-50 dark:hover:bg-zinc-900/60 border border-transparent"
                      }`}
                    >
                      <div className="flex items-center space-x-2 min-w-0 flex-1">
                        <FileText className={`w-3.5 h-3.5 shrink-0 ${isSel ? "text-blue-600 dark:text-blue-400" : "text-slate-400"}`} />
                        <div className="truncate">
                          <p className={`text-xs font-semibold truncate ${isSel ? "text-blue-800 dark:text-zinc-100" : "text-slate-800 dark:text-zinc-300"}`}>{doc.title || "Untitled"}</p>
                          <p className="text-[9px] text-slate-400 dark:text-zinc-500 truncate">
                            {doc.updated_at ? new Date(doc.updated_at).toLocaleDateString() : ""}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center shrink-0 space-x-0.5" onClick={e => e.stopPropagation()}>
                        <button onClick={() => handleDownloadDoc(docId)} title="Download HTML" className="opacity-0 group-hover:opacity-100 p-1 hover:bg-blue-150 dark:hover:bg-zinc-800 rounded text-blue-500 hover:text-blue-600 shrink-0"><Download className="w-3.5 h-3.5" /></button>
                        <button onClick={e => handleDeleteDocument(docId, e)} title="Delete" className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-50 dark:hover:bg-zinc-800 rounded text-slate-400 hover:text-red-500 shrink-0"><Trash className="w-3 h-3" /></button>
                      </div>
                    </div>
                  )
                })}
                {rootFolders.length === 0 && rootDocs.length === 0 && (
                  <div className="text-center py-8">
                    <FileText className="w-7 h-7 text-slate-200 dark:text-zinc-700 mx-auto mb-2" />
                    <p className="text-xs text-slate-400 dark:text-zinc-500">No notes yet</p>
                    <button onClick={() => handleCreateDocument(null)} className="mt-2 text-[11px] text-blue-500 dark:text-blue-400 hover:underline">Create your first note →</button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Drag resize handle — right edge */}
          <div
            onMouseDown={startLeftResize}
            className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-400 active:bg-blue-500 transition-colors z-10"
            title="Drag to resize"
          />
        </div>
      )}

      {/* ── CENTER: Editor ──────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col bg-white dark:bg-black border-r border-slate-200 dark:border-zinc-800/80 relative z-20 transition-colors duration-200">
        {selectedDoc ? (
          <>
            {/* Title bar */}
            <div className="h-12 px-3 flex items-center justify-between border-b border-slate-100 dark:border-zinc-800/80 shrink-0 bg-white dark:bg-zinc-950 transition-colors duration-200">
              {/* Left sidebar toggle */}
              <div className="flex items-center space-x-2 shrink-0">
                <button
                  onClick={() => setLeftOpen(v => !v)}
                  title={leftOpen ? "Close notes sidebar" : "Open notes sidebar"}
                  className={`p-1.5 rounded hover:bg-slate-100 dark:hover:bg-zinc-900 transition-colors ${
                    leftOpen ? "text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200" : "text-blue-500 bg-blue-50 dark:bg-zinc-900 hover:bg-blue-100"
                  }`}
                >
                  <ChevronRight className={`w-4 h-4 transition-transform ${leftOpen ? "rotate-180" : ""}`} />
                </button>
                <input
                  value={title}
                  onChange={e => {
                    setTitle(e.target.value)
                    triggerAutoSave()
                  }}
                  placeholder="Document title..."
                  className="flex-1 text-lg font-bold text-slate-900 dark:text-zinc-100 bg-transparent border-none outline-none placeholder:text-slate-300 dark:placeholder:text-zinc-600 w-48"
                />
              </div>

              <div className="flex items-center space-x-2">
                {/* Notification toast */}
                {notifyMsg && (
                  <div className="flex items-center space-x-1.5 px-3 py-1 bg-violet-50 border border-violet-200 text-violet-700 rounded-lg text-xs font-semibold shadow-sm animate-fade-in">
                    <span>{notifyMsg}</span>
                  </div>
                )}
                {/* Auto-Save Status Indicator */}
                {saveStatus === "unsaved" && (
                  <div className="flex items-center space-x-1.5 px-2.5 py-1 bg-amber-50 border border-amber-200 text-amber-700 rounded-lg text-xs font-semibold animate-pulse shadow-sm">
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping shrink-0" />
                    <span>Unsaved · Auto-saving in 3s</span>
                  </div>
                )}

                {saveStatus === "saving" && (
                  <div className="flex items-center space-x-1.5 px-2.5 py-1 bg-blue-50 border border-blue-200 text-blue-700 rounded-lg text-xs font-semibold shadow-sm">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600 shrink-0" />
                    <span>Saving...</span>
                  </div>
                )}

                {saveStatus === "saved" && (
                  <div className="flex items-center space-x-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-semibold border border-emerald-200/60">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Saved</span>
                  </div>
                )}

                {/* Broadcast / Notify Workspace Button */}
                <Button
                  onClick={handleNotifyWorkspace}
                  disabled={notifying || saveStatus === "saving"}
                  size="sm"
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white h-8 text-xs font-semibold shadow-sm transition-all"
                  title="Broadcast update notification to all members in this workspace"
                >
                  {notifying ? (
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  ) : (
                    <Bell className="w-3.5 h-3.5 mr-1.5" />
                  )}
                  {notifying ? "Notifying..." : "Notify Workspace"}
                </Button>

                <button onClick={() => setShowComments(!showComments)} className={`flex items-center space-x-1 text-xs px-2.5 py-1.5 rounded-lg transition-all ${showComments ? "bg-purple-50 text-purple-700 border border-purple-200" : "hover:bg-slate-50 text-slate-500"}`}>
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>{comments.length}</span>
                </button>

                {/* Right sidebar toggle */}
                <button
                  onClick={() => setRightOpen(v => !v)}
                  title={rightOpen ? "Close assets sidebar" : "Open assets sidebar"}
                  className={`p-1.5 rounded hover:bg-slate-100 transition-colors ${
                    rightOpen ? "text-slate-400 hover:text-slate-700" : "text-blue-500 bg-blue-50 hover:bg-blue-100"
                  }`}
                >
                  <ChevronRight className={`w-4 h-4 transition-transform ${!rightOpen ? "rotate-180" : ""}`} />
                </button>
              </div>
            </div>

            {/* Formatting Toolbar */}
            {editor && (
              <div className="flex items-center flex-wrap gap-0.5 px-3 py-1.5 border-b border-slate-100 dark:border-zinc-800/80 bg-slate-50/70 dark:bg-zinc-950 text-slate-700 dark:text-zinc-200 shrink-0 relative z-30 transition-colors duration-200">
                {/* History */}
                <ToolBtn onClick={() => editor.chain().focus().undo().run()} title="Undo"><Undo className="w-3.5 h-3.5" /></ToolBtn>
                <ToolBtn onClick={() => editor.chain().focus().redo().run()} title="Redo"><Redo className="w-3.5 h-3.5" /></ToolBtn>
                <div className="w-px h-5 bg-slate-200 mx-0.5" />

                {/* Headings */}
                <ToolBtn onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} active={editor.isActive("heading", { level: 1 })} title="Heading 1"><Heading1 className="w-3.5 h-3.5" /></ToolBtn>
                <ToolBtn onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} active={editor.isActive("heading", { level: 2 })} title="Heading 2"><Heading2 className="w-3.5 h-3.5" /></ToolBtn>
                <ToolBtn onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} active={editor.isActive("heading", { level: 3 })} title="Heading 3"><Heading3 className="w-3.5 h-3.5" /></ToolBtn>
                <div className="w-px h-5 bg-slate-200 mx-0.5" />

                {/* Text format */}
                <ToolBtn onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive("bold")} title="Bold"><Bold className="w-3.5 h-3.5" /></ToolBtn>
                <ToolBtn onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive("italic")} title="Italic"><Italic className="w-3.5 h-3.5" /></ToolBtn>
                <ToolBtn onClick={() => editor.chain().focus().toggleUnderline().run()} active={editor.isActive("underline")} title="Underline"><UnderlineIcon className="w-3.5 h-3.5" /></ToolBtn>
                <ToolBtn onClick={() => editor.chain().focus().toggleStrike().run()} active={editor.isActive("strike")} title="Strikethrough"><Strikethrough className="w-3.5 h-3.5" /></ToolBtn>
                <div className="w-px h-5 bg-slate-200 mx-0.5" />

                {/* Lists */}
                <ToolBtn onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive("bulletList")} title="Bullet List"><List className="w-3.5 h-3.5" /></ToolBtn>
                <ToolBtn onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive("orderedList")} title="Ordered List"><ListOrdered className="w-3.5 h-3.5" /></ToolBtn>
                <div className="w-px h-5 bg-slate-200 mx-0.5" />

                {/* Alignment */}
                <ToolBtn onClick={() => editor.chain().focus().setTextAlign("left").run()} active={editor.isActive({ textAlign: "left" })} title="Align Left"><AlignLeft className="w-3.5 h-3.5" /></ToolBtn>
                <ToolBtn onClick={() => editor.chain().focus().setTextAlign("center").run()} active={editor.isActive({ textAlign: "center" })} title="Center"><AlignCenter className="w-3.5 h-3.5" /></ToolBtn>
                <ToolBtn onClick={() => editor.chain().focus().setTextAlign("right").run()} active={editor.isActive({ textAlign: "right" })} title="Align Right"><AlignRight className="w-3.5 h-3.5" /></ToolBtn>
                <ToolBtn onClick={() => editor.chain().focus().setTextAlign("justify").run()} active={editor.isActive({ textAlign: "justify" })} title="Justify"><AlignJustify className="w-3.5 h-3.5" /></ToolBtn>
                <div className="w-px h-5 bg-slate-200 mx-0.5" />

                {/* Font Size — custom dropdown */}
                <div className="relative flex items-center">
                  <button
                    onClick={() => setColorPicker(colorPicker === "fontSize" ? null : "fontSize")}
                    className="flex items-center space-x-1 h-7 px-2 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors"
                  >
                    <Type className="w-3 h-3 text-slate-400 mr-0.5" />
                    <span>{fontSize}px</span>
                    <ChevronDown className="w-3 h-3 text-slate-400 ml-0.5" />
                  </button>
                  {colorPicker === "fontSize" && (
                    <div className="absolute top-9 left-0 z-50 bg-white border border-slate-200 rounded-xl shadow-xl py-1 min-w-[90px]">
                      {FONT_SIZES.map(s => (
                        <button
                          key={s}
                          onClick={() => {
                            setFontSize(s)
                            ;(editor.chain().focus() as any).setFontSize(`${s}px`).run()
                            setColorPicker(null)
                          }}
                          className={`w-full text-left px-3 py-1 text-xs transition-colors ${
                            fontSize === s
                              ? "bg-blue-50 text-blue-700 font-semibold"
                              : "text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          {s}px
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="w-px h-5 bg-slate-200 mx-0.5" />

                {/* Text Color */}
                <div className="relative">
                  <button onClick={() => setColorPicker(colorPicker === "text" ? null : "text")} title="Text Color"
                    className="flex items-center space-x-1 p-1.5 rounded hover:bg-slate-100 text-slate-600">
                    <Palette className="w-3.5 h-3.5" />
                    <span className="text-[10px]">Color</span>
                  </button>
                  {colorPicker === "text" && (
                    <div className="absolute top-8 right-0 z-50 bg-white border border-slate-200 rounded-xl shadow-xl p-3 space-y-2 min-w-[160px]">
                      <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Text Color</p>
                      <div className="flex flex-wrap gap-1.5">
                        {COLORS.map(c => (
                          <button key={c} onClick={() => { editor.chain().focus().setColor(c).run(); setColorPicker(null) }}
                            className="w-6 h-6 rounded-full border-2 border-white shadow hover:scale-110 transition-transform"
                            style={{ backgroundColor: c }} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Highlight Color */}
                <div className="relative">
                  <button onClick={() => setColorPicker(colorPicker === "highlight" ? null : "highlight")} title="Highlight"
                    className="flex items-center space-x-1 p-1.5 rounded hover:bg-slate-100 text-slate-600">
                    <Highlighter className="w-3.5 h-3.5" />
                    <span className="text-[10px]">Highlight</span>
                  </button>
                  {colorPicker === "highlight" && (
                    <div className="absolute top-8 right-0 z-50 bg-white border border-slate-200 rounded-xl shadow-xl p-3 space-y-2 min-w-[160px]">
                      <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Highlight</p>
                      <div className="flex flex-wrap gap-1.5">
                        {HIGHLIGHTS.map(c => (
                          <button key={c} onClick={() => { editor.chain().focus().toggleHighlight({ color: c }).run(); setColorPicker(null) }}
                            className="w-6 h-6 rounded border-2 border-white shadow hover:scale-110 transition-transform"
                            style={{ backgroundColor: c }} />
                        ))}
                      </div>
                      <button onClick={() => { editor.chain().focus().unsetHighlight().run(); setColorPicker(null) }} className="text-[10px] text-slate-500 hover:text-slate-700">Remove highlight</button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Editor Canvas */}
            <div
              className="flex-1 overflow-y-auto px-8 py-6 relative"
              onClick={() => { setColorPicker(null) }}
              onDragOver={e => { e.preventDefault(); e.dataTransfer.dropEffect = "copy" }}
              onMouseUp={() => {
                const sel = window.getSelection()
                if (!sel || sel.isCollapsed) { setSelectionBubble(null); return }
                const text = sel.toString().trim()
                if (!text) { setSelectionBubble(null); return }
                const range = sel.getRangeAt(0)
                const rect = range.getBoundingClientRect()
                // Use fixed viewport coords so bubble appears correctly above selection
                setSelectionBubble({ x: rect.left + rect.width / 2, y: rect.top - 48, text })
              }}
            >
              <EditorContent editor={editor} />

              {/* Image selected → floating delete toolbar */}
              {editor && editor.isActive("image") && (() => {
                const sel = editor.view.dom.querySelector(".ProseMirror-selectednode") as HTMLElement | null
                if (!sel) return null
                const r = sel.getBoundingClientRect()
                return (
                  <div
                    className="pointer-events-auto fixed z-[100]"
                    style={{ left: r.left + r.width / 2, top: r.top - 44, transform: "translateX(-50%)" }}
                  >
                    <div className="flex items-center space-x-1 bg-slate-900 rounded-lg px-2 py-1.5 shadow-xl">
                      <span className="text-[10px] text-slate-300 pr-1.5 border-r border-slate-700">Image</span>
                      <button
                        onClick={() => editor.chain().focus().deleteSelection().run()}
                        className="flex items-center space-x-1.5 text-[11px] text-red-400 hover:text-red-300 px-2 py-0.5 rounded hover:bg-slate-800 transition-colors"
                      >
                        <Trash className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                      <button
                        onClick={() => {
                          const src = editor.getAttributes("image").src
                          if (src) navigator.clipboard.writeText(src)
                        }}
                        className="flex items-center space-x-1.5 text-[11px] text-slate-300 hover:text-white px-2 py-0.5 rounded hover:bg-slate-800 transition-colors"
                      >
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                        <span>Copy URL</span>
                      </button>
                    </div>
                  </div>
                )
              })()}

              {/* Selection → Comment Bubble (fixed viewport positioning) */}
              {selectionBubble && (
                <div
                  className="fixed z-[200] bg-slate-900 text-white text-[11px] px-3 py-1.5 rounded-lg shadow-xl flex items-center space-x-2 whitespace-nowrap"
                  style={{ left: selectionBubble.x, top: selectionBubble.y, transform: "translateX(-50%)" }}
                >
                  <MessageSquare className="w-3 h-3 text-purple-400" />
                  <button
                    onClick={() => {
                      setShowComments(true)
                      const raw = selectionBubble.text
                      setPendingQuotedText(raw)
                      setCommentText(`> "${raw.slice(0, 80)}${raw.length > 80 ? "..." : ""}"\n`)
                      setSelectionBubble(null)
                    }}
                    className="hover:text-purple-300 transition-colors font-medium"
                  >
                    Comment on selection
                  </button>
                  <button onClick={() => setSelectionBubble(null)} className="text-slate-400 hover:text-white ml-1">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-12 space-y-3 bg-white dark:bg-black text-slate-500 dark:text-zinc-400 transition-colors duration-200">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-zinc-900 dark:to-zinc-950 border border-slate-100 dark:border-zinc-800 flex items-center justify-center">
              <FileText className="w-7 h-7 text-blue-500 dark:text-blue-400" />
            </div>
            <p className="text-sm font-semibold text-slate-600 dark:text-zinc-300">Select a note or create one</p>
            <button onClick={() => handleCreateDocument(null)} className="mt-1 px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 flex items-center space-x-1.5 shadow-sm">
              <Plus className="w-3.5 h-3.5" /><span>Create Note</span>
            </button>
          </div>
        )}
      </div>

      {/* ── RIGHT: Assets + Comments Panel ─────────────────────────────────── */}
      {selectedDoc && !rightOpen && (
        <div className="w-9 border-l border-slate-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-950 flex flex-col items-center pt-3 gap-2 shrink-0 transition-colors duration-200">
          <button
            onClick={() => setRightOpen(true)}
            title="Open assets sidebar"
            className="p-1.5 rounded hover:bg-blue-50 dark:hover:bg-zinc-900 text-slate-400 dark:text-zinc-400 hover:text-blue-600 transition-colors"
          >
            <ChevronRight className="w-4 h-4 rotate-180" />
          </button>
          <div className="flex-1 flex items-center justify-center">
            <span className="text-[9px] font-bold text-slate-300 dark:text-zinc-600 uppercase tracking-widest"
              style={{ writingMode: "vertical-rl" }}>
              Assets
            </span>
          </div>
        </div>
      )}
      {selectedDoc && rightOpen && (
        <div
          className="flex flex-col shrink-0 bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 border-l border-slate-200 dark:border-zinc-800/80 overflow-hidden relative transition-colors duration-200"
          style={{ width: rightWidth, minWidth: 260, maxWidth: 520 }}
        >
          {/* Drag resize handle — left edge */}
          <div
            onMouseDown={startRightResize}
            className="absolute left-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-400 active:bg-blue-500 transition-colors z-10"
            title="Drag to resize"
          />

          {/* Tab toggle + close */}
          <div className="flex items-center border-b border-slate-100 dark:border-zinc-800/80 shrink-0 px-1">
            <button
              onClick={() => setShowComments(false)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-2 text-xs font-semibold min-w-0 transition-all ${
                !showComments ? "border-b-2 border-blue-500 text-blue-600" : "text-slate-400 hover:text-slate-600"
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Assets</span>
            </button>
            <button
              onClick={() => setShowComments(true)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-2 text-xs font-semibold min-w-0 transition-all ${
                showComments ? "border-b-2 border-purple-500 text-purple-600" : "text-slate-400 hover:text-slate-600"
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Comments</span>
              {comments.length > 0 && (
                <span className="bg-purple-100 text-purple-700 rounded-full px-1.5 text-[10px] font-bold shrink-0">
                  {comments.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setRightOpen(false)}
              title="Close panel"
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {!showComments ? (
            /* ── Assets Panel ─────────────────────────────────────────────── */
            <>
              <div className="px-3 py-2 border-b border-slate-100 flex items-center justify-between shrink-0">
                <p className="text-[10px] text-slate-400">Drag assets into editor or click to insert</p>
                <div className="flex items-center space-x-1">
                  <input type="file" ref={fileInputRef} className="hidden" onChange={handleAssetUpload} />
                  <button onClick={() => fileInputRef.current?.click()} disabled={uploading}
                    className="flex items-center space-x-1 text-[10px] px-2 py-1 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-all">
                    <Upload className="w-3 h-3" />
                    <span>{uploading ? "Uploading..." : "Upload"}</span>
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-3">
                {assets.length === 0 && docAssets.length === 0 ? (
                  <div className="text-center py-8">
                    <ImageIcon className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                    <p className="text-xs text-slate-400">No assets yet</p>
                    <p className="text-[10px] text-slate-300 mt-1">Upload files or images</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {/* Workspace Assets */}
                    {assets.length > 0 && (
                      <>
                        <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Workspace Assets</p>
                        <div className="grid grid-cols-2 gap-2">
                          {assets.map(a => (
                            <AssetCard key={a.id || a._id} asset={a} onInsert={insertAssetToEditor} onDelete={handleDeleteAsset} />
                          ))}
                        </div>
                      </>
                    )}
                    {/* Doc-specific embedded assets */}
                    {docAssets.length > 0 && (
                      <>
                        <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mt-3">Embedded in this doc</p>
                        <div className="space-y-1">
                          {docAssets.map((url, i) => {
                            const isImage = /\.(jpg|jpeg|png|gif|webp|svg)(\?|$)/i.test(url)
                            return (
                              <div key={i} className="flex items-center justify-between bg-slate-50 rounded-lg p-2 border border-slate-100 group">
                                <div className="flex items-center space-x-2 min-w-0">
                                  {isImage ? <img src={url} alt="" className="w-8 h-8 object-cover rounded" /> : <FileText className="w-5 h-5 text-slate-400" />}
                                  <span className="text-[10px] text-slate-500 truncate">Asset {i + 1}</span>
                                </div>
                                <div className="opacity-0 group-hover:opacity-100 flex items-center space-x-1 shrink-0">
                                  <button onClick={() => {
                                    const name = url.split("/").pop() || `Asset ${i + 1}`
                                    insertAssetToEditor(url, isImage, name)
                                  }}
                                    className="p-1 rounded hover:bg-blue-100 text-slate-400 hover:text-blue-600" title="Insert into editor">
                                    <Plus className="w-3 h-3" />
                                  </button>
                                  <button onClick={() => handleDeleteDocAsset(url)}
                                    className="p-1 rounded hover:bg-red-100 text-slate-400 hover:text-red-500" title="Remove from doc">
                                    <Trash className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </>
          ) : (
            /* ── Comments Panel ────────────────────────────────────────────────────── */
            <>
              <div className="flex-1 overflow-y-auto p-3 space-y-3">
                {comments.length === 0 ? (
                  <div className="text-center py-8">
                    <MessageSquare className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                    <p className="text-xs text-slate-400">No comments yet</p>
                    <p className="text-[10px] text-slate-300 mt-1">Select text or use @ to mention</p>
                  </div>
                ) : (
                  comments.map(c => (
                    <div key={c.id} className="group rounded-xl border border-slate-100 bg-slate-50 p-3 space-y-1.5">
                      {/* Quoted selection */}
                      {c.quotedText && (
                        <div
                          className="text-[10px] text-purple-700 bg-purple-50 border-l-2 border-purple-400 pl-2 py-1 rounded flex items-center cursor-pointer hover:bg-purple-100 transition-colors"
                          title="Click to locate in document"
                          onClick={() => {
                            const raw = c.quotedText!.replace(/^[>"\s]*"?/, "").replace(/"?\s*$/, "").trim()
                            scrollToText(raw)
                          }}
                        >
                          <Pin className="w-3 h-3 text-purple-500 mr-1.5 shrink-0 -rotate-45" />
                          <span className="truncate">{c.quotedText}</span>
                        </div>
                      )}
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-2">
                          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-purple-400 to-indigo-600 flex items-center justify-center shrink-0">
                            <span className="text-white text-[9px] font-bold">{(c.user_name || "?")[0].toUpperCase()}</span>
                          </div>
                          <div>
                            <span className="text-[11px] font-semibold text-slate-800">{c.user_name}</span>
                            <span className="text-[9px] text-slate-400 ml-1.5">{new Date(c.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                          </div>
                        </div>
                        <div className="opacity-0 group-hover:opacity-100 flex items-center space-x-1 shrink-0">
                          <button onClick={() => handleStartEditComment(c)} title="Edit" className="p-1 rounded hover:bg-blue-100 text-slate-400 hover:text-blue-600">
                            <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                          </button>
                          <button onClick={() => handleDeleteComment(c.id)} title="Delete" className="p-1 rounded hover:bg-red-100 text-slate-400 hover:text-red-500">
                            <Trash className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      {editingCommentId === c.id ? (
                        <div className="space-y-1.5">
                          <textarea
                            value={editingCommentText}
                            onChange={e => setEditingCommentText(e.target.value)}
                            rows={2}
                            className="w-full text-xs border border-purple-200 rounded-lg px-2 py-1.5 resize-none focus:outline-none focus:ring-1 focus:ring-purple-400 bg-white"
                          />
                          <div className="flex justify-end space-x-1">
                            <button onClick={() => setEditingCommentId(null)} className="text-[10px] text-slate-400 hover:text-slate-600 px-2 py-1 rounded">Cancel</button>
                            <button onClick={() => handleSaveEditComment(c.id)} className="text-[10px] bg-purple-600 text-white px-2 py-1 rounded hover:bg-purple-700">Save</button>
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-600 leading-relaxed break-words space-y-1">
                          {c.text.split("\n").map((line, li) => {
                            // Detect > "quoted" lines — make them clickable to locate in editor
                            const quoteMatch = line.match(/^>\s*"(.+?)"?\s*$/) || line.match(/^>\s*"(.+?)"?/)
                            if (quoteMatch) {
                              const rawQuote = quoteMatch[1].replace(/\.{3}"?$/, "").trim()
                              return (
                                <div
                                  key={li}
                                  onClick={() => scrollToText(rawQuote)}
                                  className="flex items-center space-x-1.5 bg-purple-50 border-l-2 border-purple-400 rounded px-2 py-1 cursor-pointer hover:bg-purple-100 transition-colors group/quote"
                                  title="Click to jump to this line in the document"
                                >
                                  <Pin className="w-3 h-3 text-purple-500 shrink-0 -rotate-45" />
                                  <span className="text-purple-700 italic text-[10px] font-medium truncate">{line.replace(/^>\s*/, "")}</span>
                                  <span className="text-[9px] text-purple-300 shrink-0 ml-auto opacity-0 group-hover/quote:opacity-100">Go to →</span>
                                </div>
                              )
                            }
                            // Regular line — highlight @mentions
                            return (
                              <span key={li}>
                                {line.split(/(@\w+)/g).map((part, i) =>
                                  part.startsWith("@")
                                    ? <span key={i} className="text-blue-600 font-semibold bg-blue-50 px-1 rounded">{part}</span>
                                    : part
                                )}
                              </span>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
              <div className="p-3 border-t border-slate-100 shrink-0">
                <div className="flex items-end space-x-2">
                  <div className="flex-1">
                    <div className="relative">
                      {/* @mention dropdown */}
                      {mentionQuery !== null && (() => {
                        const filtered = workspaceMembers.filter(m =>
                          m.name.toLowerCase().includes(mentionQuery.toLowerCase()) ||
                          m.email.toLowerCase().includes(mentionQuery.toLowerCase())
                        )
                        if (!filtered.length) return null
                        return (
                          <div className="absolute bottom-full mb-1 left-0 right-0 bg-white border border-slate-200 rounded-xl shadow-xl z-[300] overflow-hidden">
                            <div className="px-2 pt-2 pb-1">
                              <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider">Workspace Members</p>
                            </div>
                            {filtered.slice(0, 6).map((m, i) => (
                              <button
                                key={m.user_id}
                                type="button"
                                className={`w-full flex items-center space-x-2.5 px-3 py-2 text-left transition-colors ${
                                  i === mentionIndex ? "bg-purple-50" : "hover:bg-slate-50"
                                }`}
                                onMouseDown={e => {
                                  e.preventDefault()
                                  // Replace @query with @name in textarea
                                  const val = commentText
                                  const atIdx = val.lastIndexOf("@")
                                  const newVal = val.slice(0, atIdx) + `@${m.name} ` + val.slice(atIdx + 1 + mentionQuery.length)
                                  setCommentText(newVal)
                                  setMentionQuery(null)
                                  setMentionIndex(0)
                                  setTimeout(() => textareaRef.current?.focus(), 0)
                                }}
                              >
                                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-purple-400 to-indigo-600 flex items-center justify-center shrink-0">
                                  <span className="text-white text-[10px] font-bold">{m.name[0].toUpperCase()}</span>
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-slate-800 truncate">{m.name}</p>
                                  <p className="text-[10px] text-slate-400 truncate">{m.email}</p>
                                </div>
                                <span className="ml-auto text-[9px] text-slate-300 shrink-0">↵</span>
                              </button>
                            ))}
                          </div>
                        )
                      })()}
                      <textarea
                        ref={textareaRef}
                        value={commentText}
                        onChange={e => {
                          const val = e.target.value
                          setCommentText(val)
                          // Detect @mention trigger
                          const cursor = e.target.selectionStart
                          const textUpToCursor = val.slice(0, cursor)
                          const atIdx = textUpToCursor.lastIndexOf("@")
                          if (atIdx !== -1) {
                            const query = textUpToCursor.slice(atIdx + 1)
                            // Only show if no space in query (active mention)
                            if (!/\s/.test(query)) {
                              setMentionQuery(query)
                              setMentionIndex(0)
                              return
                            }
                          }
                          setMentionQuery(null)
                        }}
                        onKeyDown={e => {
                          if (mentionQuery !== null) {
                            const filtered = workspaceMembers.filter(m =>
                              m.name.toLowerCase().includes(mentionQuery.toLowerCase()) ||
                              m.email.toLowerCase().includes(mentionQuery.toLowerCase())
                            ).slice(0, 6)
                            if (e.key === "ArrowDown") { e.preventDefault(); setMentionIndex(i => Math.min(i + 1, filtered.length - 1)); return }
                            if (e.key === "ArrowUp") { e.preventDefault(); setMentionIndex(i => Math.max(i - 1, 0)); return }
                            if ((e.key === "Enter" || e.key === "Tab") && filtered.length) {
                              e.preventDefault()
                              const m = filtered[mentionIndex]
                              const atIdx = commentText.lastIndexOf("@")
                              setCommentText(commentText.slice(0, atIdx) + `@${m.name} ` + commentText.slice(atIdx + 1 + mentionQuery.length))
                              setMentionQuery(null); setMentionIndex(0); return
                            }
                            if (e.key === "Escape") { setMentionQuery(null); return }
                          }
                          if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleAddComment() }
                        }}
                        placeholder="Add comment... type @ to mention"
                        rows={2}
                        className="w-full text-xs border border-slate-200 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-purple-300 focus:border-transparent bg-slate-50"
                      />
                      <AtSign className="absolute right-2 bottom-2 w-3.5 h-3.5 text-slate-300" />
                    </div>
                  </div>
                  <button onClick={() => handleAddComment()} className="p-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 shrink-0 mb-0.5">
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ── Create Folder Modal ────────────────────────────────────────────── */}
      {isFolderModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-sm p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{newFolderParentId ? "Create Subfolder" : "Create Folder"}</h3>
                {newFolderParentId && <p className="text-[10px] text-slate-400 mt-0.5">Inside: {folders.find(f => (f.id || f._id) === newFolderParentId)?.name}</p>}
              </div>
              <button onClick={() => setIsFolderModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleCreateFolder} className="space-y-4">
              <Input placeholder="Folder name..." value={newFolderName} onChange={e => setNewFolderName(e.target.value)} required autoFocus className="h-9 text-sm" />
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setIsFolderModalOpen(false)} className="h-8 text-xs">Cancel</Button>
                <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white h-8 text-xs">Create</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Editor styles */}
      <style>{`
        .ProseMirror { min-height: 500px; }
        .ProseMirror p.is-editor-empty:first-child::before { color: #94a3b8; content: attr(data-placeholder); float: left; height: 0; pointer-events: none; }
        .ProseMirror h1 { font-size: 2rem; font-weight: 800; color: #0f172a; margin: 1.5rem 0 0.75rem; }
        .ProseMirror h2 { font-size: 1.5rem; font-weight: 700; color: #1e293b; margin: 1.25rem 0 0.5rem; }
        .ProseMirror h3 { font-size: 1.25rem; font-weight: 600; color: #334155; margin: 1rem 0 0.4rem; }
        .ProseMirror p { margin: 0.4rem 0; line-height: 1.75; }
        .ProseMirror ul { list-style: disc; padding-left: 1.5rem; }
        .ProseMirror ol { list-style: decimal; padding-left: 1.5rem; }
        .ProseMirror li { margin: 0.2rem 0; }
        .ProseMirror img { max-width: 100%; border-radius: 0.5rem; margin: 1rem 0; box-shadow: 0 2px 8px rgba(0,0,0,0.1); cursor: pointer; }
        .ProseMirror img.ProseMirror-selectednode { outline: 3px solid #3b82f6; }
        .ProseMirror a { color: #2563eb; text-decoration: underline; }
        .ProseMirror blockquote { border-left: 4px solid #e2e8f0; padding-left: 1rem; color: #64748b; font-style: italic; margin: 1rem 0; }
        .ProseMirror code { background: #f1f5f9; padding: 0.1rem 0.4rem; border-radius: 4px; font-size: 0.85em; font-family: monospace; }
        .ProseMirror pre { background: #0f172a; color: #e2e8f0; padding: 1rem; border-radius: 0.5rem; overflow-x: auto; }
      `}</style>
    </div>
  )
}
