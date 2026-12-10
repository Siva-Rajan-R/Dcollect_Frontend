import { useEffect, useState, useRef } from "react"
import { useOutletContext } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { CustomSelect } from "@/components/ui/select"
import { usePopup } from "@/components/ui/popup"
import { 
  Folder, 
  FolderPlus, 
  File, 
  Upload, 
  Trash, 
  Copy, 
  Check, 
  Globe, 
  Users, 
  Lock, 
  MoreVertical,
  ChevronRight,
  Download,
  Search,
  ArrowLeft,
  Layers,
  ClipboardList,
  Contact,
  BookOpen,
  User,
  Cpu,
  Eye,
  Play,
  Music,
  FileText,
  FileSpreadsheet,
  FileArchive,
  FileCode,
  X,
  HardDrive
} from "lucide-react"

export default function AssetsPage() {
  const { appAlert, appConfirm } = usePopup()
  const accessOptions = [
    { value: "public", label: "Public (Anyone can view)" },
    { value: "members", label: "Workspace Members (Auth required)" },
    { value: "owner", label: "Owner-Only (Private)" },
  ]

  const workspaceId = localStorage.getItem("workspaceId")
  const token = localStorage.getItem("token")
  const { setHeaderActions } = useOutletContext<any>()

  const [folders, setFolders] = useState<any[]>([])
  const [files, setFiles] = useState<any[]>([])
  const [currentFolder, setCurrentFolder] = useState<any>(null) // null represents Root
  
  const [searchQuery, setSearchQuery] = useState("")
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // File Preview Modal State
  const [previewFile, setPreviewFile] = useState<any>(null)
  const [previewContent, setPreviewContent] = useState<string | null>(null)
  const [previewContentLoading, setPreviewContentLoading] = useState(false)

  // Folder Creation modal
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false)
  const [folderName, setFolderName] = useState("")
  const [folderAccess, setFolderAccess] = useState("members")

  // Permission settings modal
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false)
  const [selectedItem, setSelectedItem] = useState<any>(null) // folder or file
  const [selectedItemType, setSelectedItemType] = useState<"folder" | "file">("folder")
  const [editName, setEditName] = useState("")
  const [editAccess, setEditAccess] = useState("")
  
  // Category tabs state: "all" | "forms" | "cards" | "docs" | "user"
  const [activeTab, setActiveTab] = useState<"all" | "forms" | "cards" | "docs" | "user">("all")

  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setHeaderActions(
      <div className="flex items-center space-x-2">
        <Button 
          onClick={() => setIsFolderModalOpen(true)} 
          variant="outline" 
          size="sm" 
          className="h-8 text-xs border-slate-200"
        >
          <FolderPlus className="w-3.5 h-3.5 mr-1.5 text-slate-500" /> New Folder
        </Button>

        <Button 
          onClick={() => fileInputRef.current?.click()} 
          disabled={uploading}
          className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm h-8 text-xs font-semibold"
        >
          <Upload className="w-3.5 h-3.5 mr-1.5" /> {uploading ? "Uploading..." : "Upload Asset"}
        </Button>
      </div>
    )
    return () => setHeaderActions(null)
  }, [setHeaderActions, uploading])

  const fetchData = async () => {
    if (!workspaceId) return
    setLoading(true)
    try {
      // Fetch Folders (assets only)
      const foldersRes = await fetch(`${import.meta.env.VITE_API_URL}/storage/folders/workspace/${workspaceId}?folder_type=assets`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (foldersRes.ok) {
        const foldersData = await foldersRes.json()
        setFolders(foldersData || [])
      }

      // Fetch Files
      const filesRes = await fetch(`${import.meta.env.VITE_API_URL}/storage/workspace/${workspaceId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (filesRes.ok) {
        const filesData = await filesRes.json()
        setFiles(filesData || [])
      }
    } catch (err) {
      console.error("Error fetching assets:", err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [workspaceId])

  // Format bytes helper
  const formatBytes = (bytes?: number) => {
    if (!bytes || bytes <= 0) return "0 B"
    const k = 1024
    const sizes = ["B", "KB", "MB", "GB", "TB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
  }

  // Calculate recursive Folder stats (Total Size & File Count)
  const getFolderStats = (folderId: string) => {
    const getSubfolderIds = (parentId: string): string[] => {
      const children = folders.filter(f => (f.parent_folder_id || null) === parentId)
      let ids: string[] = []
      for (const child of children) {
        const cid = child.id || child._id
        ids.push(cid)
        ids = ids.concat(getSubfolderIds(cid))
      }
      return ids
    }
    const targetIds = [folderId, ...getSubfolderIds(folderId)]
    const folderFiles = files.filter(f => targetIds.includes(f.folder_id))
    const totalBytes = folderFiles.reduce((acc, f) => acc + (Number(f.size) || 0), 0)
    return {
      count: folderFiles.length,
      totalSize: totalBytes,
      formattedSize: formatBytes(totalBytes)
    }
  }

  // Helper to determine file classification
  const getFileMeta = (file: any) => {
    const fileName = (file.file_name || "").toLowerCase()
    const mime = (file.mime_type || "").toLowerCase()
    const ext = fileName.split(".").pop() || ""

    const isImage = mime.startsWith("image/") || ["png", "jpg", "jpeg", "webp", "svg", "gif", "ico", "bmp"].includes(ext)
    const isVideo = mime.startsWith("video/") || ["mp4", "webm", "ogg", "mov", "mkv"].includes(ext)
    const isAudio = mime.startsWith("audio/") || ["mp3", "wav", "ogg", "m4a", "aac", "flac"].includes(ext)
    const isPdf = mime === "application/pdf" || ext === "pdf"
    const isCodeOrText = mime.startsWith("text/") || ["json", "js", "ts", "tsx", "jsx", "py", "html", "css", "csv", "md", "xml", "sql", "txt", "yaml", "yml"].includes(ext)
    const isSpreadsheet = ["xlsx", "xls", "csv"].includes(ext) || mime.includes("spreadsheet") || mime.includes("excel")
    const isArchive = ["zip", "rar", "7z", "tar", "gz"].includes(ext) || mime.includes("zip") || mime.includes("archive")

    return { ext, isImage, isVideo, isAudio, isPdf, isCodeOrText, isSpreadsheet, isArchive }
  }

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!folderName.trim() || !workspaceId) return
    const parentId = currentFolder ? (currentFolder.id || currentFolder._id) : null
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/storage/folders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          workspace_id: workspaceId,
          name: folderName,
          access_level: folderAccess,
          parent_folder_id: parentId,
          folder_type: "assets"
        })
      })
      if (res.ok) {
        const newFolder = await res.json()
        setFolders(prev => [...prev, newFolder])
        setIsFolderModalOpen(false)
        setFolderName("")
        setFolderAccess("members")
      } else {
        const err = await res.json()
        await appAlert(err.detail || "Failed to create folder", { title: "Error", variant: "error" })
      }
    } catch (err) {
      console.error("Error creating folder:", err)
    }
  }

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !workspaceId) return
    setUploading(true)
    const formData = new FormData()
    formData.append("file", file)
    formData.append("record_id", workspaceId)
    formData.append("field_id", "assets")
    
    // Save under current folder and inherit access level
    if (currentFolder) {
      formData.append("folder_id", currentFolder.id || currentFolder._id)
      formData.append("access_level", currentFolder.access_level || "members")
    } else {
      formData.append("access_level", "members")
    }

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/storage/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      })
      if (res.ok) {
        const newFile = await res.json()
        // If size came back as 0, fallback to local file.size
        if (!newFile.size && file.size) {
          newFile.size = file.size
        }
        setFiles(prev => [...prev, newFile])
      }
    } catch (err) {
      console.error("Error uploading file:", err)
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  const handleSavePermissionSettings = async () => {
    if (!selectedItem) return
    const id = selectedItem.id || selectedItem._id
    try {
      if (selectedItemType === "folder") {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/storage/folders/${id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            name: editName,
            access_level: editAccess
          })
        })
        if (res.ok) {
          const updated = await res.json()
          setFolders(prev => prev.map(f => (f.id || f._id) === id ? updated : f))
          
          // Cascading access levels to child files of folder locally
          if (editAccess !== (selectedItem.access_level || "members")) {
            setFiles(prev => prev.map(f => f.folder_id === id ? { ...f, access_level: editAccess } : f))
          }
          
          if (currentFolder && (currentFolder.id || currentFolder._id) === id) {
            setCurrentFolder(updated)
          }
        } else {
          const error = await res.json().catch(() => null)
          throw new Error(error?.detail || "Could not save folder settings.")
        }
      } else {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/storage/attachments/${id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            access_level: editAccess
          })
        })
        if (res.ok) {
          const updated = await res.json()
          setFiles(prev => prev.map(f => (f.id || f._id) === id ? updated : f))
        } else {
          const error = await res.json().catch(() => null)
          throw new Error(error?.detail || "Could not save asset access.")
        }
      }
      setIsSettingsModalOpen(false)
    } catch (err) {
      void appAlert(err instanceof Error ? err.message : "Could not save access settings.", { title: "Access settings", variant: "error" })
    }
  }

  const handleDeleteFolder = async (id: string) => {
    if (!(await appConfirm("Are you sure you want to delete this folder? Files inside will be moved to Root.", { title: "Delete Folder", confirmText: "Delete" }))) return
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/storage/folders/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        setFolders(prev => prev.filter(f => (f.id || f._id) !== id))
        setFiles(prev => prev.map(f => f.folder_id === id ? { ...f, folder_id: null } : f))
        if (currentFolder && (currentFolder.id || currentFolder._id) === id) {
          setCurrentFolder(null)
        }
      }
    } catch (err) {
      console.error("Error deleting folder:", err)
    }
  }

  const handleDeleteFile = async (id: string) => {
    if (!(await appConfirm("Are you sure you want to delete this file permanently?", { title: "Delete File", confirmText: "Delete" }))) return
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/storage/attachments/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        setFiles(prev => prev.filter(f => (f.id || f._id) !== id))
        if (previewFile && (previewFile.id || previewFile._id) === id) {
          setPreviewFile(null)
        }
      }
    } catch (err) {
      console.error("Error deleting file:", err)
    }
  }

  const openSettingsModal = (item: any, type: "folder" | "file") => {
    setSelectedItem(item)
    setSelectedItemType(type)
    setEditName(item.name || item.file_name || "")
    setEditAccess(item.access_level || "members")
    setIsSettingsModalOpen(true)
  }

  // Generate secure shareable link WITHOUT embedding user's auth token
  const copyFileLink = (id: string) => {
    const url = `${import.meta.env.VITE_API_URL}/storage/download/public/${id}`
    navigator.clipboard.writeText(url)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  // Open Preview Modal
  const openPreviewModal = (file: any) => {
    setPreviewFile(file)
    setPreviewContent(null)
    const { isCodeOrText } = getFileMeta(file)
    if (isCodeOrText) {
      setPreviewContentLoading(true)
      const fid = file.id || file._id
      const previewUrl = `${import.meta.env.VITE_API_URL}/storage/download/public/${fid}?token=${token}`
      fetch(previewUrl)
        .then(res => res.text())
        .then(text => {
          setPreviewContent(text)
          setPreviewContentLoading(false)
        })
        .catch(() => {
          setPreviewContent("Failed to load file contents.")
          setPreviewContentLoading(false)
        })
    }
  }

  const renderAccessBadge = (access: string) => {
    switch (access) {
      case "public":
        return (
          <span className="inline-flex items-center text-[9px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-100 uppercase tracking-wider">
            <Globe className="w-2.5 h-2.5 mr-1" /> Public
          </span>
        )
      case "owner":
        return (
          <span className="inline-flex items-center text-[9px] font-bold bg-red-50 text-red-700 px-2 py-0.5 rounded-full border border-red-100 uppercase tracking-wider">
            <Lock className="w-2.5 h-2.5 mr-1" /> Owner
          </span>
        )
      default:
        return (
          <span className="inline-flex items-center text-[9px] font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-100 uppercase tracking-wider">
            <Users className="w-2.5 h-2.5 mr-1" /> Members
          </span>
        )
    }
  }

  // Dynamic breadcrumb path of folders
  const getBreadcrumbsPath = () => {
    if (!currentFolder) return []
    const path = []
    let curr = currentFolder
    while (curr) {
      path.unshift(curr)
      const pId = curr.parent_folder_id
      curr = pId ? folders.find(f => (f.id || f._id) === pId) : null
    }
    return path
  }

  const getCategoryOfFolder = (folderName: string): "forms" | "cards" | "docs" | "user" => {
    const lower = folderName.toLowerCase()
    if (lower.includes("form") || lower.startsWith("form_") || lower.includes("record")) return "forms"
    if (lower.includes("card") || lower.includes("business card") || lower.includes("biz")) return "cards"
    if (lower.includes("doc") || lower.includes("documentation") || lower.includes("note")) return "docs"
    return "user"
  }

  const getCategoryOfFile = (file: any): "forms" | "cards" | "docs" | "user" => {
    if (file.folder_id) {
      const parent = folders.find(f => (f.id || f._id) === file.folder_id)
      if (parent) return getCategoryOfFolder(parent.name)
    }
    const itemType = (file.item_type || file.record_id || "").toLowerCase()
    if (itemType.includes("form")) return "forms"
    if (itemType.includes("card") || itemType.includes("business")) return "cards"
    if (itemType.includes("doc")) return "docs"
    return "user"
  }

  const currentFolderId = currentFolder ? (currentFolder.id || currentFolder._id) : null

  const filteredFolders = folders.filter(f => {
    const matchesSearch = f.name.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesParent = (f.parent_folder_id || null) === (currentFolderId || null)
    if (!matchesSearch || !matchesParent) return false

    if (activeTab === "forms") return getCategoryOfFolder(f.name) === "forms"
    if (activeTab === "cards") return getCategoryOfFolder(f.name) === "cards"
    if (activeTab === "docs") return getCategoryOfFolder(f.name) === "docs"
    if (activeTab === "user") return getCategoryOfFolder(f.name) === "user"
    return true
  })

  const filteredFiles = files.filter(f => {
    const matchesSearch = f.file_name.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesFolder = f.folder_id === currentFolderId
    if (!matchesSearch || !matchesFolder) return false

    if (activeTab === "forms") return getCategoryOfFile(f) === "forms"
    if (activeTab === "cards") return getCategoryOfFile(f) === "cards"
    if (activeTab === "docs") return getCategoryOfFile(f) === "docs"
    if (activeTab === "user") return getCategoryOfFile(f) === "user"
    return true
  })

  const isSystemFolder = (f: any) => {
    const name = (f.name || "").toLowerCase()
    const systemKeywords = ["form", "documentation", "business card", "note", "qr", "card"]
    return systemKeywords.some(kw => name.includes(kw))
  }

  const systemFolders = filteredFolders.filter(isSystemFolder)
  const userFolders = filteredFolders.filter(f => !isSystemFolder(f))

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        onChange={handleUploadFile}
      />

      {/* Category Tabs */}
      <div className="flex items-center space-x-1 bg-white p-1 rounded-xl shadow-sm border border-slate-200 max-w-2xl">
        {[
          { id: "all", label: "All Assets", icon: Layers },
          { id: "forms", label: "Forms", icon: ClipboardList },
          { id: "cards", label: "BS Cards", icon: Contact },
          { id: "docs", label: "Documentations", icon: BookOpen },
          { id: "user", label: "User Uploads", icon: User }
        ].map(tab => {
          const IconComp = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as any)
                setCurrentFolder(null)
              }}
              className={`flex-1 py-1.5 px-2.5 text-xs font-semibold rounded-lg flex items-center justify-center space-x-1.5 transition-all ${
                activeTab === tab.id
                  ? "bg-blue-50 text-blue-600 shadow-sm"
                  : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
              }`}
            >
              <IconComp className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* Directory path breadcrumbs & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center space-x-1.5 text-xs font-semibold text-slate-600 flex-wrap">
          <button 
            onClick={() => setCurrentFolder(null)}
            className="hover:text-blue-600 flex items-center transition-colors"
          >
            Root
          </button>
          {getBreadcrumbsPath().map((folder, index, arr) => {
            const fid = folder.id || folder._id
            const isLast = index === arr.length - 1
            return (
              <div key={fid} className="flex items-center space-x-1.5">
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                {isLast ? (
                  <span className="text-slate-900 font-bold">{folder.name}</span>
                ) : (
                  <button 
                    onClick={() => setCurrentFolder(folder)}
                    className="hover:text-blue-600 transition-colors"
                  >
                    {folder.name}
                  </button>
                )}
              </div>
            )
          })}
        </div>

        <div className="relative max-w-xs w-full">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <Input 
            placeholder="Search assets..." 
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="pl-9 h-9 text-xs border-slate-200"
          />
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-500">Loading assets catalog...</div>
      ) : (
        <div className="space-y-6">
          {/* Back button if inside folder */}
          {currentFolder && (
            <div className="flex items-center justify-between bg-slate-100/70 p-3 rounded-xl border border-slate-200">
              <Button 
                onClick={() => setCurrentFolder(null)} 
                variant="ghost" 
                size="sm" 
                className="text-xs text-slate-600 hover:bg-white font-medium"
              >
                <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to Root
              </Button>
              <div className="flex items-center space-x-3 text-xs">
                <span className="font-bold text-slate-900">{currentFolder.name}</span>
                <span className="text-slate-500">&bull;</span>
                <span className="text-slate-500 font-medium">
                  {getFolderStats(currentFolder.id || currentFolder._id).formattedSize} ({getFolderStats(currentFolder.id || currentFolder._id).count} files)
                </span>
                {renderAccessBadge(currentFolder.access_level)}
              </div>
            </div>
          )}

          {/* System Folders Block */}
          {systemFolders.length > 0 && (
            <div className="space-y-3 bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center space-x-1.5 text-slate-500">
                  <Cpu className="w-4 h-4 text-indigo-500" />
                  <h2 className="text-xs font-bold uppercase tracking-widest">System Auto-Generated Folders</h2>
                </div>
                <span className="text-[10px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-semibold">Automatic Flow</span>
              </div>
              <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
                {systemFolders.map(folder => {
                  const fid = folder.id || folder._id
                  const stats = getFolderStats(fid)
                  return (
                    <Card 
                      key={fid} 
                      className="border-slate-200/80 hover:border-blue-200 shadow-xs bg-white cursor-pointer hover:bg-blue-50/10 group transition-all"
                      onClick={() => setCurrentFolder(folder)}
                    >
                      <CardContent className="p-3.5 flex items-center justify-between space-x-2">
                        <div className="flex items-center min-w-0 space-x-3">
                          <Folder className="w-7 h-7 text-indigo-500 shrink-0 fill-indigo-500/10" />
                          <div className="truncate">
                            <p className="text-xs font-bold text-slate-950 truncate">{folder.name}</p>
                            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                              {renderAccessBadge(folder.access_level)}
                              <span className="text-[10px] text-slate-400 font-medium whitespace-nowrap">
                                {stats.formattedSize}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center shrink-0">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={(e) => {
                              e.stopPropagation()
                              openSettingsModal(folder, "folder")
                            }}
                            className="h-7 w-7 text-slate-400 hover:text-slate-650 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDeleteFolder(fid)
                            }}
                            className="h-7 w-7 text-slate-400 hover:text-red-650 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Trash className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </div>
          )}

          {/* User Folders Block with Folder Size */}
          {userFolders.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center space-x-1.5 text-slate-500">
                  <User className="w-4 h-4 text-amber-500" />
                  <h2 className="text-xs font-bold uppercase tracking-widest">Your Folders</h2>
                </div>
                <span className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full font-semibold">User Created</span>
              </div>
              <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
                {userFolders.map(folder => {
                  const fid = folder.id || folder._id
                  const stats = getFolderStats(fid)
                  return (
                    <Card 
                      key={fid} 
                      className="border-slate-200/80 hover:border-blue-200 shadow-xs bg-white cursor-pointer hover:bg-blue-50/10 group transition-all"
                      onClick={() => setCurrentFolder(folder)}
                    >
                      <CardContent className="p-3.5 flex items-center justify-between space-x-2">
                        <div className="flex items-center min-w-0 space-x-3">
                          <Folder className="w-7 h-7 text-amber-500 shrink-0 fill-amber-500/10" />
                          <div className="truncate">
                            <p className="text-xs font-bold text-slate-950 truncate">{folder.name}</p>
                            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                              {renderAccessBadge(folder.access_level)}
                              <span className="text-[10px] text-slate-500 font-semibold whitespace-nowrap bg-slate-100 px-1.5 py-0.5 rounded">
                                {stats.formattedSize}
                              </span>
                              <span className="text-[10px] text-slate-400 font-medium">
                                ({stats.count})
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center shrink-0">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={(e) => {
                              e.stopPropagation()
                              openSettingsModal(folder, "folder")
                            }}
                            className="h-7 w-7 text-slate-400 hover:text-slate-650 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDeleteFolder(fid)
                            }}
                            className="h-7 w-7 text-slate-400 hover:text-red-650 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Trash className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </div>
          )}

          {/* Files block with Rich Previews and File Sizes */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Files ({filteredFiles.length})</h2>
              {filteredFiles.length > 0 && (
                <span className="text-[11px] text-slate-450 font-medium">
                  Total: {formatBytes(filteredFiles.reduce((acc, f) => acc + (Number(f.size) || 0), 0))}
                </span>
              )}
            </div>
            
            {filteredFiles.length === 0 ? (
              <div className="text-center py-20 bg-slate-50 rounded-2xl border border-dashed border-slate-200 flex flex-col items-center justify-center space-y-2 text-slate-450">
                <File className="w-10 h-10 text-slate-350" />
                <p className="text-xs font-semibold">No assets found in this category</p>
                <p className="text-[10px] text-slate-400 font-medium">Click Upload Asset above to import files.</p>
              </div>
            ) : (
              <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
                {filteredFiles.map(file => {
                  const fid = file.id || file._id
                  // In-app authorized preview URL
                  const previewUrl = `${import.meta.env.VITE_API_URL}/storage/download/public/${fid}?token=${token}`
                  const { ext, isImage, isVideo, isAudio, isPdf, isCodeOrText, isSpreadsheet, isArchive } = getFileMeta(file)
                  
                  return (
                    <Card key={fid} className="border-slate-200 overflow-hidden shadow-xs bg-white group hover:border-slate-300 transition-all flex flex-col justify-between">
                      {/* Rich Media Thumbnail / Preview Area */}
                      <div 
                        onClick={() => openPreviewModal(file)}
                        className="aspect-[4/3] bg-slate-50 flex items-center justify-center border-b border-slate-100 relative overflow-hidden cursor-pointer select-none"
                      >
                        {isImage ? (
                          <img 
                            src={previewUrl} 
                            alt={file.file_name} 
                            className="w-full h-full object-cover transition-transform group-hover:scale-105 duration-300" 
                          />
                        ) : isVideo ? (
                          <div className="w-full h-full relative flex items-center justify-center bg-slate-900 overflow-hidden">
                            <video 
                              src={previewUrl} 
                              preload="metadata" 
                              className="w-full h-full object-cover opacity-85" 
                              muted 
                              playsInline 
                            />
                            <div className="absolute inset-0 bg-black/25 flex items-center justify-center group-hover:bg-black/10 transition-colors">
                              <div className="w-10 h-10 rounded-full bg-white/95 text-slate-900 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                                <Play className="w-4 h-4 fill-slate-900 ml-0.5 text-slate-900" />
                              </div>
                            </div>
                          </div>
                        ) : isAudio ? (
                          <div className="w-full h-full bg-gradient-to-br from-indigo-50 to-purple-100 flex flex-col items-center justify-center p-4 text-indigo-600">
                            <Music className="w-10 h-10 mb-2 text-indigo-500" />
                            <span className="text-[10px] font-bold uppercase tracking-wider bg-white/90 px-2 py-0.5 rounded-full border border-indigo-200 shadow-xs">
                              Audio Track
                            </span>
                          </div>
                        ) : isPdf ? (
                          <div className="w-full h-full bg-gradient-to-br from-rose-50 to-amber-50 flex flex-col items-center justify-center p-4 text-rose-600">
                            <FileText className="w-10 h-10 mb-2 text-rose-500" />
                            <span className="text-[10px] font-bold uppercase tracking-wider bg-white/90 px-2 py-0.5 rounded-full border border-rose-200 text-rose-700 shadow-xs">
                              PDF Document
                            </span>
                          </div>
                        ) : isSpreadsheet ? (
                          <div className="w-full h-full bg-gradient-to-br from-emerald-50 to-teal-50 flex flex-col items-center justify-center p-4 text-emerald-600">
                            <FileSpreadsheet className="w-10 h-10 mb-2 text-emerald-500" />
                            <span className="text-[10px] font-bold uppercase tracking-wider bg-white/90 px-2 py-0.5 rounded-full border border-emerald-200 text-emerald-700 shadow-xs">
                              Spreadsheet
                            </span>
                          </div>
                        ) : isCodeOrText ? (
                          <div className="w-full h-full bg-slate-900 flex flex-col items-center justify-center p-4 text-emerald-400 font-mono">
                            <FileCode className="w-10 h-10 mb-2 text-emerald-400" />
                            <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-800 text-emerald-300 px-2 py-0.5 rounded border border-slate-700">
                              {ext || "Code"}
                            </span>
                          </div>
                        ) : isArchive ? (
                          <div className="w-full h-full bg-gradient-to-br from-amber-50 to-orange-100 flex flex-col items-center justify-center p-4 text-amber-700">
                            <FileArchive className="w-10 h-10 mb-2 text-amber-600" />
                            <span className="text-[10px] font-bold uppercase tracking-wider bg-white/90 px-2 py-0.5 rounded-full border border-amber-200 shadow-xs">
                              Archive / ZIP
                            </span>
                          </div>
                        ) : (
                          <div className="w-full h-full bg-slate-100 flex flex-col items-center justify-center p-4 text-slate-500">
                            <File className="w-10 h-10 mb-2 text-slate-400" />
                            <span className="text-[10px] font-bold uppercase tracking-wider bg-white px-2 py-0.5 rounded border border-slate-200">
                              {ext || "File"}
                            </span>
                          </div>
                        )}
                        
                        {/* Access Badge Overlay */}
                        <div className="absolute top-2 right-2 bg-white/95 backdrop-blur px-1.5 py-0.5 rounded shadow-xs z-10">
                          {renderAccessBadge(file.access_level)}
                        </div>

                        {/* Quick View Button on Hover */}
                        <div className="absolute inset-0 bg-slate-900/30 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center z-10 pointer-events-none">
                          <span className="inline-flex items-center text-xs font-bold text-white bg-slate-900/80 px-3 py-1.5 rounded-full shadow-lg">
                            <Eye className="w-3.5 h-3.5 mr-1.5" /> Preview
                          </span>
                        </div>
                      </div>

                      <CardContent className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between bg-white">
                        <div className="space-y-1">
                          <p 
                            className="text-xs font-bold text-slate-900 truncate hover:text-blue-600 cursor-pointer" 
                            title={file.file_name}
                            onClick={() => openPreviewModal(file)}
                          >
                            {file.file_name}
                          </p>
                          <div className="flex items-center justify-between text-[10px] text-slate-500">
                            <span className="font-semibold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded font-mono">
                              {formatBytes(file.size)}
                            </span>
                            <span className="text-slate-400 font-mono uppercase tracking-wider">
                              {ext || file.mime_type.split("/")[1] || "FILE"}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between border-t border-slate-100 pt-2.5">
                          <div className="flex items-center space-x-0.5">
                            <Button 
                              onClick={() => openPreviewModal(file)} 
                              variant="ghost" 
                              size="icon" 
                              className="h-7 w-7 text-slate-400 hover:text-blue-600"
                              title="Preview Asset"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </Button>

                            <Button 
                              onClick={() => openSettingsModal(file, "file")} 
                              variant="ghost" 
                              size="icon" 
                              className="h-7 w-7 text-slate-400 hover:text-slate-700"
                              title="Permissions & Access"
                            >
                              <Lock className="w-3.5 h-3.5" />
                            </Button>
                            
                            <a 
                              href={previewUrl} 
                              download={file.file_name}
                              className="inline-flex items-center justify-center h-7 w-7 rounded-md hover:bg-slate-100 text-slate-400 hover:text-blue-600 transition-colors"
                              title="Download Asset"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </a>
                            
                            <Button 
                              onClick={() => copyFileLink(fid)} 
                              variant="ghost" 
                              size="icon" 
                              className="h-7 w-7 text-slate-400 hover:text-emerald-600"
                              title="Copy Shareable Link (No Token)"
                            >
                              {copiedId === fid ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            </Button>
                          </div>

                          <Button 
                            onClick={() => handleDeleteFile(fid)} 
                            variant="ghost" 
                            size="icon" 
                            className="h-7 w-7 text-slate-400 hover:text-red-650"
                            title="Delete File"
                          >
                            <Trash className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Live Interactive Preview Modal */}
      {previewFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center space-x-3 min-w-0">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg shrink-0">
                  <Eye className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-sm text-slate-900 truncate" title={previewFile.file_name}>
                    {previewFile.file_name}
                  </h3>
                  <div className="flex items-center space-x-2 text-xs text-slate-500 mt-0.5">
                    <span className="font-semibold text-slate-700 bg-slate-200/70 px-1.5 py-0.5 rounded text-[10px] font-mono">
                      {formatBytes(previewFile.size)}
                    </span>
                    <span>&bull;</span>
                    {renderAccessBadge(previewFile.access_level)}
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Button
                  onClick={() => copyFileLink(previewFile.id || previewFile._id)}
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs font-semibold"
                >
                  {copiedId === (previewFile.id || previewFile._id) ? (
                    <>
                      <Check className="w-3.5 h-3.5 mr-1 text-emerald-600" /> Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 mr-1" /> Copy Link
                    </>
                  )}
                </Button>

                <a
                  href={`${import.meta.env.VITE_API_URL}/storage/download/public/${previewFile.id || previewFile._id}?token=${token}`}
                  download={previewFile.file_name}
                  className="inline-flex items-center bg-blue-600 hover:bg-blue-700 text-white px-3 h-8 rounded-lg text-xs font-semibold shadow-xs transition-colors"
                >
                  <Download className="w-3.5 h-3.5 mr-1.5" /> Download
                </a>

                <Button
                  onClick={() => setPreviewFile(null)}
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1 bg-slate-900/5 flex items-center justify-center">
              {(() => {
                const fid = previewFile.id || previewFile._id
                const previewUrl = `${import.meta.env.VITE_API_URL}/storage/download/public/${fid}?token=${token}`
                const { isImage, isVideo, isAudio, isPdf, isCodeOrText } = getFileMeta(previewFile)

                if (isImage) {
                  return (
                    <div className="flex justify-center items-center w-full">
                      <img 
                        src={previewUrl} 
                        alt={previewFile.file_name} 
                        className="max-h-[70vh] max-w-full object-contain rounded-xl shadow-lg border border-slate-200/50 bg-white" 
                      />
                    </div>
                  )
                }

                if (isVideo) {
                  return (
                    <div className="w-full flex justify-center">
                      <video 
                        src={previewUrl} 
                        controls 
                        autoPlay 
                        className="max-h-[70vh] w-full rounded-xl shadow-2xl bg-black" 
                      />
                    </div>
                  )
                }

                if (isAudio) {
                  return (
                    <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl border border-slate-200 text-center space-y-4">
                      <div className="w-16 h-16 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto shadow-inner">
                        <Music className="w-8 h-8" />
                      </div>
                      <div>
                        <h4 className="font-bold text-base text-slate-900">{previewFile.file_name}</h4>
                        <p className="text-xs text-slate-400 mt-1 font-mono">{formatBytes(previewFile.size)}</p>
                      </div>
                      <audio src={previewUrl} controls autoPlay className="w-full" />
                    </div>
                  )
                }

                if (isPdf) {
                  return (
                    <iframe 
                      src={previewUrl} 
                      className="w-full h-[70vh] rounded-xl shadow-md border border-slate-200 bg-white"
                      title="PDF Preview"
                    />
                  )
                }

                if (isCodeOrText) {
                  return (
                    <div className="w-full max-h-[70vh] bg-slate-950 text-slate-100 p-4 rounded-xl font-mono text-xs overflow-auto border border-slate-800 shadow-2xl">
                      {previewContentLoading ? (
                        <div className="py-12 text-center text-slate-500">Loading document contents...</div>
                      ) : (
                        <pre className="whitespace-pre-wrap break-all leading-relaxed font-mono">
                          {previewContent || "No preview content available."}
                        </pre>
                      )}
                    </div>
                  )
                }

                return (
                  <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl border border-slate-200 text-center space-y-4">
                    <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                      <HardDrive className="w-8 h-8" />
                    </div>
                    <div>
                      <h4 className="font-bold text-base text-slate-900">{previewFile.file_name}</h4>
                      <p className="text-xs text-slate-500 mt-1">
                        File Type: <strong className="uppercase font-mono">{previewFile.mime_type || "Binary"}</strong> &bull; Size: <strong>{formatBytes(previewFile.size)}</strong>
                      </p>
                    </div>
                    <p className="text-xs text-slate-500 max-w-xs mx-auto">
                      This file format does not support in-browser streaming preview. Please download the file to inspect it.
                    </p>
                    <a
                      href={previewUrl}
                      download={previewFile.file_name}
                      className="inline-flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow-md transition-all"
                    >
                      <Download className="w-4 h-4 mr-2" /> Download {previewFile.file_name}
                    </a>
                  </div>
                )
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Create Folder Modal */}
      {isFolderModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <Card className="max-w-sm w-full shadow-2xl border-slate-200 bg-white">
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-base font-bold text-slate-900">Create Folder</CardTitle>
            </CardHeader>
            <form onSubmit={handleCreateFolder}>
              <CardContent className="p-5 space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Folder Name</label>
                  <Input 
                    placeholder="e.g. Logo Assets" 
                    value={folderName} 
                    onChange={e => setFolderName(e.target.value)}
                    required
                    className="h-9 text-xs border-slate-200"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Access Settings</label>
                  <CustomSelect
                    value={folderAccess}
                    onChange={setFolderAccess}
                    options={accessOptions}
                  />
                </div>

                <div className="flex items-center space-x-2 pt-2 justify-end border-t border-slate-50">
                  <Button type="button" onClick={() => setIsFolderModalOpen(false)} variant="outline" size="sm" className="h-8 text-xs">
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white h-8 text-xs">
                    Create
                  </Button>
                </div>
              </CardContent>
            </form>
          </Card>
        </div>
      )}

      {/* Permission Settings Modal */}
      {isSettingsModalOpen && selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <Card className="max-w-sm w-full shadow-2xl border-slate-200 bg-white">
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-base font-bold text-slate-900">
                Manage {selectedItemType === "folder" ? "Folder" : "File"} Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              {selectedItemType === "folder" && (
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Rename Folder</label>
                  <Input 
                    value={editName} 
                    onChange={e => setEditName(e.target.value)}
                    required
                    className="h-9 text-xs border-slate-200"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Access Settings</label>
                <CustomSelect
                  value={editAccess}
                  onChange={setEditAccess}
                  options={accessOptions}
                />
                {selectedItemType === "folder" && (
                  <p className="text-[9px] text-amber-600 font-semibold mt-1">
                    * Note: Changing folder settings cascades access rights to all child assets.
                  </p>
                )}
              </div>

              <div className="flex items-center space-x-2 pt-2 justify-end border-t border-slate-50">
                <Button type="button" onClick={() => setIsSettingsModalOpen(false)} variant="outline" size="sm" className="h-8 text-xs">
                  Cancel
                </Button>
                <Button onClick={handleSavePermissionSettings} className="bg-blue-600 hover:bg-blue-700 text-white h-8 text-xs">
                  Save Changes
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
