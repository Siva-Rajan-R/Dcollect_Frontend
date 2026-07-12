import { useEffect, useState, useRef } from "react"
import { useOutletContext } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { CustomSelect } from "@/components/ui/select"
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
  Cpu
} from "lucide-react"

export default function AssetsPage() {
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
        alert(err.detail || "Failed to create folder")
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
    
    // Save under current folder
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
        setFiles(prev => [...prev, newFile])
      }
    } catch (err) {
      console.error("Error uploading file:", err)
    } finally {
      setUploading(false)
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
          setFiles(prev => prev.map(f => f.folder_id === id ? { ...f, access_level: editAccess } : f))
          
          if (currentFolder && (currentFolder.id || currentFolder._id) === id) {
            setCurrentFolder(updated)
          }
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
        }
      }
      setIsSettingsModalOpen(false)
    } catch (err) {
      console.error("Error updating settings:", err)
    }
  }

  const handleDeleteFolder = async (id: string) => {
    if (!confirm("Are you sure you want to delete this folder? Files inside will be moved to Root.")) return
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
    if (!confirm("Are you sure you want to delete this file permanently?")) return
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/storage/attachments/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        setFiles(prev => prev.filter(f => (f.id || f._id) !== id))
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

  const copyFileLink = (id: string) => {
    // Generate secure public download link
    const url = `${import.meta.env.VITE_API_URL}/storage/download/public/${id}?token=${token}`
    navigator.clipboard.writeText(url)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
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

  // Get dynamic breadcrumb path of folders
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

  // Helper to check if folder/file belongs to a specific category
  const getCategoryOfFolder = (folderName: string): "forms" | "cards" | "docs" | "user" => {
    const lower = folderName.toLowerCase()
    // System auto-generated folder matching patterns
    if (lower.includes("form") || lower.startsWith("form_") || lower.includes("record")) return "forms"
    if (lower.includes("card") || lower.includes("business card") || lower.includes("biz")) return "cards"
    if (lower.includes("doc") || lower.includes("documentation") || lower.includes("note")) return "docs"
    return "user"
  }

  const getCategoryOfFile = (file: any): "forms" | "cards" | "docs" | "user" => {
    // Determine by folder first if present
    if (file.folder_id) {
      const parent = folders.find(f => (f.id || f._id) === file.folder_id)
      if (parent) return getCategoryOfFolder(parent.name)
    }
    // Differentiate using item_type/record_id metadata
    const itemType = (file.item_type || file.record_id || "").toLowerCase()
    if (itemType.includes("form")) return "forms"
    if (itemType.includes("card") || itemType.includes("business")) return "cards"
    if (itemType.includes("doc")) return "docs"
    return "user"
  }

  // Filter folders and files based on Search, Current Directory & Category Tab
  const currentFolderId = currentFolder ? (currentFolder.id || currentFolder._id) : null

  const filteredFolders = folders.filter(f => {
    const matchesSearch = f.name.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesParent = (f.parent_folder_id || null) === (currentFolderId || null)
    if (!matchesSearch || !matchesParent) return false

    // Tab category filter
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

    // Tab category filter
    if (activeTab === "forms") return getCategoryOfFile(f) === "forms"
    if (activeTab === "cards") return getCategoryOfFile(f) === "cards"
    if (activeTab === "docs") return getCategoryOfFile(f) === "docs"
    if (activeTab === "user") return getCategoryOfFile(f) === "user"
    return true
  })

  // Separate Folders by Creator Source (System vs User Created)
  const isSystemFolder = (f: any) => {
    const name = (f.name || "").toLowerCase()
    // System automatically generates folders named after entities or containing brackets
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
                setCurrentFolder(null) // Return to root when switching categories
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
            <Button 
              onClick={() => setCurrentFolder(null)} 
              variant="ghost" 
              size="sm" 
              className="text-xs text-slate-500 hover:bg-slate-100"
            >
              <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to Root
            </Button>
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
                  return (
                    <Card 
                      key={fid} 
                      className="border-slate-200/80 hover:border-blue-200 shadow-sm bg-white cursor-pointer hover:bg-blue-50/10 group transition-all"
                      onClick={() => setCurrentFolder(folder)}
                    >
                      <CardContent className="p-4 flex items-center justify-between space-x-2">
                        <div className="flex items-center min-w-0 space-x-3">
                          <Folder className="w-7 h-7 text-indigo-500 shrink-0 fill-indigo-500/10" />
                          <div className="truncate">
                            <p className="text-xs font-bold text-slate-950 truncate">{folder.name}</p>
                            <div className="mt-1">{renderAccessBadge(folder.access_level)}</div>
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

          {/* User Folders Block */}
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
                  return (
                    <Card 
                      key={fid} 
                      className="border-slate-200/80 hover:border-blue-200 shadow-sm bg-white cursor-pointer hover:bg-blue-50/10 group transition-all"
                      onClick={() => setCurrentFolder(folder)}
                    >
                      <CardContent className="p-4 flex items-center justify-between space-x-2">
                        <div className="flex items-center min-w-0 space-x-3">
                          <Folder className="w-7 h-7 text-amber-500 shrink-0 fill-amber-500/10" />
                          <div className="truncate">
                            <p className="text-xs font-bold text-slate-950 truncate">{folder.name}</p>
                            <div className="mt-1">{renderAccessBadge(folder.access_level)}</div>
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

          {/* Files block */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest px-1">Files</h2>
            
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
                  const downloadUrl = `${import.meta.env.VITE_API_URL}/storage/download/public/${fid}?token=${token}`
                  const isImage = file.mime_type.startsWith("image/")
                  
                  return (
                    <Card key={fid} className="border-slate-200 overflow-hidden shadow-sm bg-white group hover:border-slate-300 transition-all flex flex-col justify-between">
                      {/* Image Preview or File Icon */}
                      <div className="aspect-[4/3] bg-slate-50 flex items-center justify-center border-b border-slate-100 relative overflow-hidden">
                        {isImage ? (
                          <img src={downloadUrl} alt={file.file_name} className="w-full h-full object-cover" />
                        ) : (
                          <File className="w-10 h-10 text-slate-450 fill-slate-50" />
                        )}
                        
                        <div className="absolute top-2 right-2 bg-white/95 backdrop-blur px-1.5 py-0.5 rounded shadow-sm">
                          {renderAccessBadge(file.access_level)}
                        </div>
                      </div>

                      <CardContent className="p-3.5 space-y-3 flex-1 flex flex-col justify-between bg-white">
                        <div className="space-y-1">
                          <p className="text-xs font-bold text-slate-900 truncate" title={file.file_name}>
                            {file.file_name}
                          </p>
                          <p className="text-[9px] text-slate-400 font-mono uppercase tracking-wider">{file.mime_type.split("/")[1] || "File"}</p>
                        </div>

                        <div className="flex items-center justify-between border-t border-slate-50 pt-3">
                          <div className="flex items-center space-x-1">
                            <Button 
                              onClick={() => openSettingsModal(file, "file")} 
                              variant="ghost" 
                              size="icon" 
                              className="h-7 w-7 text-slate-400 hover:text-slate-700"
                              title="Edit Access"
                            >
                              <Lock className="w-3.5 h-3.5" />
                            </Button>
                            
                            <a 
                              href={downloadUrl} 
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
                              title="Copy Shareable Link"
                            >
                              {copiedId === fid ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            </Button>
                          </div>

                          <Button 
                            onClick={() => handleDeleteFile(fid)} 
                            variant="ghost" 
                            size="icon" 
                            className="h-7 w-7 text-slate-400 hover:text-red-650"
                            title="Delete"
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
