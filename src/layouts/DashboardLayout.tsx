import { useEffect, useState, useRef } from "react"
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom"
import { 
  LayoutDashboard, 
  Settings, 
  Users, 
  FileText, 
  Database,
  Bell,
  ChevronDown,
  Plus,
  LogOut,
  Folder,
  FolderOpen,
  ChevronRight,
  BarChart3,
  QrCode,
  Contact,
  BookOpen,
  CheckSquare,
  Edit2,
  Trash2,
  UserPlus
} from "lucide-react"

interface WorkspaceItem {
  id?: string
  _id?: string
  name: string
  owner_id: string
}

export default function DashboardLayout() {
  const location = useLocation()
  const navigate = useNavigate()

  const getHeaderDetails = () => {
    const path = location.pathname
    if (path === "/" || path.startsWith("/dashboard")) {
      return { title: "Workspace Dashboard", subtitle: "Overview of your workspace statistics, active sessions, and data records." }
    }
    if (path.startsWith("/forms")) {
      if (path === "/forms") return { title: "Forms Analytics", subtitle: "Overview of active forms, response telemetry, and submission trends." }
      return { title: "Form Builder", subtitle: "Design fields, configure validation rules, and review submitted responses." }
    }
    if (path.startsWith("/qrcodes")) return { title: "QR Codes Generator", subtitle: "Generate QR codes, customize logo overlays, and trace scan logs." }
    if (path.startsWith("/cards")) {
      if (path.includes("/dashboard")) return { title: "Business Cards Analytics", subtitle: "Aggregated tracking metrics for digital profiles and scan telemetry." }
      return { title: "Business Card Designer", subtitle: "Configure digital business profile cards, QR configurations, and visitor records." }
    }
    if (path.startsWith("/documents")) return { title: "Notes & Documentations", subtitle: "Collaborative rich text documentation, folder organization, and discussions." }
    if (path.startsWith("/tasks")) return { title: "Workspace Task Tracker", subtitle: "Organize project tasks, track sprint progress, and assign members." }
    if (path.startsWith("/assets")) return { title: "Workspace Assets Manager", subtitle: "Manage documents, images, templates, and set access permissions." }
    if (path.startsWith("/members")) return { title: "Share Workspace", subtitle: "Invite new team members, assign access roles, and manage permissions." }
    if (path.startsWith("/settings")) return { title: "Workspace Settings", subtitle: "Configure general settings, custom domains, and database integrations." }
    return { title: "DCollect Console", subtitle: "Manage your digital records and automated workspace flows." }
  }

  const header = getHeaderDetails()

  const [workspaceName, setWorkspaceName] = useState("Loading...")
  const [workspaces, setWorkspaces] = useState<WorkspaceItem[]>([])
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [headerActions, setHeaderActions] = useState<React.ReactNode | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const [sidebarForms, setSidebarForms] = useState<any[]>([])
  const [expandedForms, setExpandedForms] = useState<Record<string, boolean>>({})
  const [isFormsExpanded, setIsFormsExpanded] = useState(true)

  const [sidebarQRs, setSidebarQRs] = useState<any[]>([])
  const [expandedQRs, setExpandedQRs] = useState<Record<string, boolean>>({})
  const [isQRsExpanded, setIsQRsExpanded] = useState(true)

  const [sidebarCards, setSidebarCards] = useState<any[]>([])
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({})
  const [isCardsExpanded, setIsCardsExpanded] = useState(true)

  const navItems = [
    { name: "Forms", path: "/forms", icon: FileText },
    { name: "QR Codes", path: "/qrcodes", icon: QrCode },
    { name: "Business Cards", path: "/cards", icon: Contact },
    { name: "Documentation", path: "/documents", icon: BookOpen },
    { name: "Task Tracker", path: "/tasks", icon: CheckSquare },
    { name: "Asset Manager", path: "/assets", icon: Folder },
    { name: "Share Workspace", path: "/members", icon: Users },
    { name: "Settings", path: "/settings", icon: Settings },
  ]

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const fetchWorkspacesList = async () => {
    const token = localStorage.getItem("token")
    if (!token) { navigate("/login"); return }
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/workspaces/`, { headers: { "Authorization": `Bearer ${token}` } })
      if (!response.ok) throw new Error("Failed to fetch workspace")
      const data = await response.json()
      setWorkspaces(data || [])
      let activeWsId = ""
      if (data && data.length > 0) {
        const savedId = localStorage.getItem("workspaceId")
        const activeWs = data.find((ws: any) => (ws.id || ws._id) === savedId) || data[0]
        setWorkspaceName(activeWs.name)
        activeWsId = activeWs.id || activeWs._id
        localStorage.setItem("workspaceId", activeWsId)
      }
      if (activeWsId) {
        const formsRes = await fetch(`${import.meta.env.VITE_API_URL}/forms/workspace/${activeWsId}?page=1&limit=100`, { headers: { Authorization: `Bearer ${token}` } })
        if (formsRes.ok) {
          const formsData = await formsRes.json()
          setSidebarForms(formsData.items || [])
          const expanded: Record<string, boolean> = {}
          formsData.items?.forEach((f: any) => { expanded[f.id || f._id] = true })
          setExpandedForms(expanded)
        }
        const qrsRes = await fetch(`${import.meta.env.VITE_API_URL}/qrcodes/workspace/${activeWsId}?page=1&limit=100`, { headers: { Authorization: `Bearer ${token}` } })
        if (qrsRes.ok) {
          const qrsData = await qrsRes.json()
          setSidebarQRs(qrsData.items || [])
          const expandedQ: Record<string, boolean> = {}
          qrsData.items?.forEach((q: any) => { expandedQ[q.id || q._id] = true })
          setExpandedQRs(expandedQ)
        }
        const cardsRes = await fetch(`${import.meta.env.VITE_API_URL}/cards/workspace/${activeWsId}?page=1&limit=100`, { headers: { Authorization: `Bearer ${token}` } })
        if (cardsRes.ok) {
          const cardsData = await cardsRes.json()
          setSidebarCards(cardsData.items || [])
          const expandedC: Record<string, boolean> = {}
          cardsData.items?.forEach((c: any) => { expandedC[c.id || c._id] = true })
          setExpandedCards(expandedC)
        }
      }
      const userRes = await fetch(`${import.meta.env.VITE_API_URL}/auth/me`, { method: "POST", headers: { Authorization: `Bearer ${token}` } })
      if (userRes.ok) setCurrentUser(await userRes.json())
    } catch (err) { console.error(err) }
  }

  useEffect(() => { fetchWorkspacesList() }, [navigate])

  const handleSelectWorkspace = (ws: any) => {
    localStorage.setItem("workspaceId", ws.id || ws._id)
    setWorkspaceName(ws.name)
    setIsDropdownOpen(false)
    window.location.reload()
  }

  const handleSelectAndNavigate = (ws: any, path: string) => {
    localStorage.setItem("workspaceId", ws.id || ws._id)
    setWorkspaceName(ws.name)
    setIsDropdownOpen(false)
    window.location.href = path
  }

  const handleDeleteWorkspace = async (ws: any) => {
    if (!confirm(`Are you sure you want to delete workspace "${ws.name}"? This action is permanent and deletes all associated records.`)) return
    const token = localStorage.getItem("token")
    try {
      const wsId = ws.id || ws._id
      const response = await fetch(`${import.meta.env.VITE_API_URL}/workspaces/${wsId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      })
      if (!response.ok) throw new Error("Failed to delete workspace")
      
      const activeId = localStorage.getItem("workspaceId")
      if (activeId === wsId) {
        localStorage.removeItem("workspaceId")
      }
      setIsDropdownOpen(false)
      window.location.reload()
    } catch (err) {
      console.error(err)
      alert("Failed to delete workspace.")
    }
  }

  const handleCreateWorkspace = async () => {
    const name = prompt("Enter new workspace name:")
    if (!name || name.trim() === "") return
    const token = localStorage.getItem("token")
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/workspaces/`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: name.trim() })
      })
      if (!response.ok) throw new Error("Failed to create workspace")
      const newWs = await response.json()
      localStorage.setItem("workspaceId", newWs.id || newWs._id)
      setWorkspaceName(newWs.name)
      setIsDropdownOpen(false)
      window.location.reload()
    } catch (err) { console.error(err); alert("Failed to create workspace.") }
  }

  const handleLogout = () => {
    localStorage.removeItem("token")
    localStorage.removeItem("workspaceId")
    window.location.reload()
  }

  const renderNavItem = (itemName: string) => {
    const item = navItems.find(n => n.name === itemName)
    if (!item) return null
    const isActive = location.pathname.startsWith(item.path)

    if (item.name === "Forms") {
      return (
        <div key="forms-group" className="space-y-1">
          <div className={`flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive ? "bg-blue-50 text-blue-700 font-semibold" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}>
            <Link to="/forms" className="flex items-center flex-1">
              <FileText className={`mr-3 h-4 w-4 ${isActive ? "text-blue-600" : "text-slate-400"}`} />
              <span>Forms</span>
            </Link>
            <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); setIsFormsExpanded(!isFormsExpanded) }} className="p-1 hover:bg-slate-200/50 rounded transition-colors text-slate-400 hover:text-slate-700">
              {isFormsExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>
          </div>
          {isFormsExpanded && (
            <div className="pl-4 border-l border-slate-100 ml-5 space-y-1 py-1">
              <Link to="/dashboard" className={`flex items-center px-2 py-1.5 rounded text-xs font-semibold transition-colors ${location.pathname === "/dashboard" || location.pathname === "/" ? "bg-slate-100 text-blue-700 font-bold" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"}`}>
                <LayoutDashboard className="mr-2 h-3.5 w-3.5 text-slate-400" /><span>Forms Dashboard</span>
              </Link>
              <div className="border-t border-slate-100 my-1" />
              {sidebarForms.map((formObj: any) => {
                const fid = formObj.id || formObj._id
                const isExp = expandedForms[fid] ?? true
                return (
                  <div key={fid} className="space-y-1">
                    <button onClick={() => setExpandedForms(prev => ({ ...prev, [fid]: !isExp }))} className="w-full flex items-center justify-between py-1 px-2 rounded hover:bg-slate-50 text-slate-600 hover:text-slate-950 transition-colors text-left">
                      <div className="flex items-center text-xs font-semibold truncate space-x-1.5">
                        {isExp ? <FolderOpen className="w-3.5 h-3.5 text-blue-500 shrink-0" /> : <Folder className="w-3.5 h-3.5 text-blue-400 shrink-0" />}
                        <span className="truncate max-w-[130px]">{formObj.title || formObj.name}</span>
                      </div>
                      {isExp ? <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" /> : <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />}
                    </button>
                    {isExp && (
                      <div className="pl-5 space-y-1">
                        <Link to={`/forms/${fid}?tab=fields`} className={`flex items-center px-2 py-1 rounded text-[11px] font-medium transition-colors ${location.pathname === `/forms/${fid}` && location.search.includes("tab=fields") ? "bg-slate-100 text-blue-700 font-bold" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"}`}>
                          <BarChart3 className="mr-1.5 h-3 w-3 text-slate-400" /><span>Details</span>
                        </Link>
                        <Link to={`/forms/${fid}?tab=submissions`} className={`flex items-center px-2 py-1 rounded text-[11px] font-medium transition-colors ${location.pathname === `/forms/${fid}` && (location.search.includes("tab=submissions") || location.search === "") ? "bg-slate-100 text-blue-700 font-bold" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"}`}>
                          <Database className="mr-1.5 h-3 w-3 text-slate-400" /><span>Records</span>
                        </Link>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )
    }

    if (item.name === "QR Codes") {
      return (
        <div key="qrcodes-group" className="space-y-1">
          <div className={`flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive ? "bg-blue-50 text-blue-700 font-semibold" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}>
            <Link to="/qrcodes" className="flex items-center flex-1">
              <QrCode className={`mr-3 h-4 w-4 ${isActive ? "text-blue-600" : "text-slate-400"}`} />
              <span>QR Codes</span>
            </Link>
            <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); setIsQRsExpanded(!isQRsExpanded) }} className="p-1 hover:bg-slate-200/50 rounded transition-colors text-slate-400 hover:text-slate-700">
              {isQRsExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>
          </div>
          {isQRsExpanded && (
            <div className="pl-4 border-l border-slate-100 ml-5 space-y-1 py-1">
              <Link to="/qrcodes/dashboard" className={`flex items-center px-2 py-1.5 rounded text-xs font-semibold transition-colors ${location.pathname === "/qrcodes/dashboard" ? "bg-slate-100 text-blue-700 font-bold" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"}`}>
                <LayoutDashboard className="mr-2 h-3.5 w-3.5 text-slate-400" /><span>QR Dashboard</span>
              </Link>
              <div className="border-t border-slate-100 my-1" />
              {sidebarQRs.map((qrObj: any) => {
                const qid = qrObj.id || qrObj._id
                const isExp = expandedQRs[qid] ?? true
                return (
                  <div key={qid} className="space-y-1">
                    <button onClick={() => setExpandedQRs(prev => ({ ...prev, [qid]: !isExp }))} className="w-full flex items-center justify-between py-1 px-2 rounded hover:bg-slate-50 text-slate-600 hover:text-slate-950 transition-colors text-left">
                      <div className="flex items-center text-xs font-semibold truncate space-x-1.5">
                        {isExp ? <FolderOpen className="w-3.5 h-3.5 text-blue-500 shrink-0" /> : <Folder className="w-3.5 h-3.5 text-blue-400 shrink-0" />}
                        <span className="truncate max-w-[130px]">{qrObj.name}</span>
                      </div>
                      {isExp ? <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" /> : <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />}
                    </button>
                    {isExp && (
                      <div className="pl-5 space-y-1">
                        <Link to={`/qrcodes/${qid}`} className={`flex items-center px-2 py-1 rounded text-[11px] font-medium transition-colors ${location.pathname === `/qrcodes/${qid}` ? "bg-slate-100 text-blue-700 font-bold" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"}`}>
                          <BarChart3 className="mr-1.5 h-3 w-3 text-slate-400" /><span>Details</span>
                        </Link>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )
    }

    if (item.name === "Business Cards") {
      return (
        <div key="cards-group" className="space-y-1">
          <div className={`flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive ? "bg-blue-50 text-blue-700 font-semibold" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}>
            <Link to="/cards" className="flex items-center flex-1">
              <Contact className={`mr-3 h-4 w-4 ${isActive ? "text-blue-600" : "text-slate-400"}`} />
              <span>Business Cards</span>
            </Link>
            <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); setIsCardsExpanded(!isCardsExpanded) }} className="p-1 hover:bg-slate-200/50 rounded transition-colors text-slate-400 hover:text-slate-700">
              {isCardsExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>
          </div>
          {isCardsExpanded && (
            <div className="pl-4 border-l border-slate-100 ml-5 space-y-1 py-1">
              <Link to="/cards/dashboard" className={`flex items-center px-2 py-1.5 rounded text-xs font-semibold transition-colors ${location.pathname === "/cards/dashboard" ? "bg-slate-100 text-blue-700 font-bold" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"}`}>
                <LayoutDashboard className="mr-2 h-3.5 w-3.5 text-slate-400" /><span>Cards Dashboard</span>
              </Link>
              <div className="border-t border-slate-100 my-1" />
              {sidebarCards.map((cardObj: any) => {
                const cid = cardObj.id || cardObj._id
                const isExp = expandedCards[cid] ?? true
                return (
                  <div key={cid} className="space-y-1">
                    <button onClick={() => setExpandedCards(prev => ({ ...prev, [cid]: !isExp }))} className="w-full flex items-center justify-between py-1 px-2 rounded hover:bg-slate-50 text-slate-600 hover:text-slate-950 transition-colors text-left">
                      <div className="flex items-center text-xs font-semibold truncate space-x-1.5">
                        {isExp ? <FolderOpen className="w-3.5 h-3.5 text-blue-500 shrink-0" /> : <Folder className="w-3.5 h-3.5 text-blue-400 shrink-0" />}
                        <span className="truncate max-w-[130px]">{cardObj.name}</span>
                      </div>
                      {isExp ? <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" /> : <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />}
                    </button>
                    {isExp && (
                      <div className="pl-5 space-y-1">
                        <Link to={`/cards/${cid}`} className={`flex items-center px-2 py-1 rounded text-[11px] font-medium transition-colors ${location.pathname === `/cards/${cid}` ? "bg-slate-100 text-blue-700 font-bold" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"}`}>
                          <BarChart3 className="mr-1.5 h-3 w-3 text-slate-400" /><span>Details</span>
                        </Link>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )
    }

    return (
      <Link key={item.name} to={item.path} className={`flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive ? "bg-blue-50 text-blue-700 font-semibold" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}>
        <item.icon className={`mr-3 h-4 w-4 ${isActive ? "text-blue-600" : "text-slate-400"}`} />
        <span>{item.name === "Task Tracker" ? "Tasks Manager" : item.name === "Asset Manager" ? "Asset Management" : item.name}</span>
      </Link>
    )
  }

  return (
    <div className="flex h-screen w-full bg-slate-50 text-slate-900 font-sans overflow-hidden">

      {/* Sidebar */}
      <aside className="w-64 flex flex-col border-r border-slate-200 bg-white h-full shrink-0 overflow-hidden">

        {/* Brand */}
        <div className="h-14 flex items-center px-4 border-b border-slate-200 shrink-0">
          <div className="w-6 h-6 bg-blue-600 rounded-md mr-2 flex items-center justify-center text-white font-bold text-xs">D</div>
          <span className="font-semibold text-sm">DCollect</span>
        </div>

        {/* Workspace Selector */}
        <div className="p-3 border-b border-slate-100 shrink-0 relative" ref={dropdownRef}>
          <button onClick={() => setIsDropdownOpen(!isDropdownOpen)} className="w-full flex items-center justify-between px-3 py-2 text-sm border border-slate-200 rounded-md shadow-sm bg-white hover:bg-slate-50 transition-colors text-left">
            <div className="flex items-center min-w-0">
              <div className="h-5 w-5 rounded bg-blue-600 flex items-center justify-center text-white font-bold text-[10px] shrink-0 mr-2">
                {workspaceName ? workspaceName[0].toUpperCase() : "D"}
              </div>
              <span className="font-semibold truncate text-slate-700 text-xs">{workspaceName}</span>
            </div>
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          {isDropdownOpen && (
            <div className="absolute left-3 right-3 top-[56px] bg-white border border-slate-200 rounded-lg shadow-lg z-50 py-2">
              <div className="max-h-[260px] overflow-y-auto divide-y divide-slate-100">
                <div className="py-1">
                  <p className="px-3 py-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">My Workspaces</p>
                  {workspaces.filter(ws => ws.owner_id === (currentUser?.id || currentUser?._id)).map((ws) => (
                    <div key={ws.id || ws._id} className="flex items-center justify-between px-3 py-1 hover:bg-slate-50 rounded-md transition-colors group">
                      <button onClick={() => handleSelectWorkspace(ws)} className="flex-1 text-left text-xs text-slate-700 font-semibold truncate py-1">
                        {ws.name}
                      </button>
                      <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => handleSelectAndNavigate(ws, "/members")} title="Share / Collaborators" className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors">
                          <UserPlus className="w-3 h-3" />
                        </button>
                        <button onClick={() => handleSelectAndNavigate(ws, "/settings")} title="Workspace Settings" className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors">
                          <Edit2 className="w-3 h-3" />
                        </button>
                        <button onClick={() => handleDeleteWorkspace(ws)} title="Delete Workspace" className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {workspaces.filter(ws => ws.owner_id === (currentUser?.id || currentUser?._id)).length === 0 && (
                    <p className="px-4 py-1 text-[10px] text-slate-400 italic">No workspaces owned</p>
                  )}
                </div>
                <div className="py-1">
                  <p className="px-3 py-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">Shared with Me</p>
                  {workspaces.filter(ws => ws.owner_id !== (currentUser?.id || currentUser?._id)).map((ws) => (
                    <div key={ws.id || ws._id} className="flex items-center justify-between px-3 py-1 hover:bg-slate-50 rounded-md transition-colors group">
                      <button onClick={() => handleSelectWorkspace(ws)} className="flex-1 text-left text-xs text-slate-700 font-semibold truncate py-1">
                        {ws.name}
                      </button>
                      <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => handleSelectAndNavigate(ws, "/members")} title="View Members" className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors">
                          <UserPlus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {workspaces.filter(ws => ws.owner_id !== (currentUser?.id || currentUser?._id)).length === 0 && (
                    <p className="px-4 py-1 text-[10px] text-slate-400 italic">No shared workspaces</p>
                  )}
                </div>
              </div>
              <div className="border-t border-slate-100 pt-1.5 px-1">
                <button onClick={handleCreateWorkspace} className="w-full flex items-center space-x-2 px-2.5 py-2 text-xs font-semibold text-blue-600 hover:bg-blue-50 rounded-md transition-colors">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Workspace</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto p-3 min-h-0">
          <nav className="space-y-4">

            {/* Sales & Engagement */}
            <div className="space-y-0.5">
              <p className="px-2 text-[9px] font-extrabold text-slate-400 uppercase tracking-widest mb-1.5">Sales & Engagement</p>
              {renderNavItem("Forms")}
              {renderNavItem("QR Codes")}
              {renderNavItem("Business Cards")}
            </div>

            {/* Work Management */}
            <div className="space-y-0.5">
              <p className="px-2 text-[9px] font-extrabold text-slate-400 uppercase tracking-widest mb-1.5">Work Management</p>
              {renderNavItem("Task Tracker")}
              {renderNavItem("Documentation")}
            </div>

            {/* Assets */}
            <div className="space-y-0.5">
              <p className="px-2 text-[9px] font-extrabold text-slate-400 uppercase tracking-widest mb-1.5">Assets</p>
              {renderNavItem("Asset Manager")}
            </div>

            {/* Workspace */}
            <div className="space-y-0.5">
              <p className="px-2 text-[9px] font-extrabold text-slate-400 uppercase tracking-widest mb-1.5">Workspace</p>
              {renderNavItem("Share Workspace")}
              {renderNavItem("Settings")}
            </div>

          </nav>
        </div>

        {/* Logout */}
        <div className="p-3 border-t border-slate-100 shrink-0 bg-white">
          <button onClick={handleLogout} className="w-full flex items-center px-3 py-2 rounded-md text-sm font-semibold text-red-600 hover:bg-red-50 hover:text-red-700 transition-colors">
            <LogOut className="mr-3 h-4 w-4 text-red-500" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Topbar */}
        <header className="h-14 flex items-center justify-between px-6 border-b border-slate-200 bg-white shrink-0">
          <div className="flex flex-col justify-center min-w-0">
            <h1 className="text-sm font-bold text-slate-900 leading-tight truncate">{header.title}</h1>
            <p className="text-[10px] text-slate-400 font-medium truncate max-w-lg md:max-w-xl lg:max-w-2xl">{header.subtitle}</p>
          </div>
          <div className="flex items-center space-x-4 shrink-0">
            {headerActions && (
              <div className="flex items-center space-x-2 mr-2 border-r border-slate-200 pr-4">
                {headerActions}
              </div>
            )}
            <button className="text-slate-400 hover:text-slate-600 transition-colors">
              <Bell className="h-5 w-5" />
            </button>
            <div className="h-8 w-8 rounded-full bg-slate-200 border border-slate-300 overflow-hidden cursor-pointer">
              {currentUser?.avatar ? (
                <img src={currentUser.avatar} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser?.name || "user"}`} alt="Avatar" />
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-auto p-6">
          <Outlet context={{ setHeaderActions }} />
        </div>
      </main>
    </div>
  )
}
