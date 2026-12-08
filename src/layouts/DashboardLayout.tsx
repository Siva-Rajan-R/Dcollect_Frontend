import { useEffect, useState, useRef, type KeyboardEvent, type PointerEvent } from "react"
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom"
import { appAlert, appConfirm, appPrompt } from "@/components/ui/popup"
import { BrandLogo } from "@/components/BrandLogo"
import { ThemeToggle } from "@/components/ThemeProvider"
import { 
  Settings, 
  Users, 
  FileText, 
  Bell,
  ChevronDown,
  Plus,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  Folder,
  QrCode,
  Contact,
  BookOpen,
  CheckSquare,
  Edit2,
  Trash2,
  UserPlus,
  X,
  ExternalLink,
  Radio,
  Check,
  Receipt,
  Mail
} from "lucide-react"

interface NotificationItem {
  id?: string
  _id?: string
  workspace_id: string
  title: string
  message: string
  type: string
  link?: string
  sender_name?: string
  read: boolean
  created_at: string
}

interface WorkspaceItem {
  id?: string
  _id?: string
  name: string
  owner_id: string
}

interface SignedInUser {
  id?: string
  _id?: string
  email: string
}

const sidebarId = "dashboard-sidebar"
const minSidebarWidth = 216
const maxSidebarWidth = 360
const sidebarWidthKey = "dcollect.sidebarWidth"
const sidebarCollapsedKey = "dcollect.sidebarCollapsed"

const clampSidebarWidth = (width: number) => Math.min(maxSidebarWidth, Math.max(minSidebarWidth, Math.round(width)))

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
    if (path.startsWith("/invoices")) return { title: "Sales & Invoicing", subtitle: "Create customizable professional invoices, track payment status, and dispatch directly to client emails." }
    if (path.startsWith("/emails")) return { title: "Email Automation & Campaigns", subtitle: "Send bulk personalized emails, attach customized invoices, and manage multi-channel email delivery." }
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
  const [currentUser, setCurrentUser] = useState<SignedInUser | null>(null)
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [headerActions, setHeaderActions] = useState<React.ReactNode | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const savedWidth = Number(localStorage.getItem(sidebarWidthKey) || 256)
    return Number.isFinite(savedWidth) ? clampSidebarWidth(savedWidth) : 256
  })
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => localStorage.getItem(sidebarCollapsedKey) === "true")
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const resizeDrag = useRef<{ pointerId: number; startX: number; startWidth: number; width: number } | null>(null)
  const mobileToggleRef = useRef<HTMLButtonElement>(null)
  const mobileCloseRef = useRef<HTMLButtonElement>(null)
  const restoreMobileFocus = useRef(false)

  useEffect(() => {
    if (!mobileSidebarOpen) {
      if (restoreMobileFocus.current) {
        restoreMobileFocus.current = false
        mobileToggleRef.current?.focus()
      }
      return
    }
    mobileCloseRef.current?.focus()
    const desktop = window.matchMedia("(min-width: 48rem)")
    const handleBreakpoint = (event: MediaQueryListEvent) => {
      if (event.matches) setMobileSidebarOpen(false)
    }
    desktop.addEventListener("change", handleBreakpoint)
    return () => desktop.removeEventListener("change", handleBreakpoint)
  }, [mobileSidebarOpen])

  function closeMobileSidebar() {
    if (!mobileSidebarOpen) return
    restoreMobileFocus.current = true
    setMobileSidebarOpen(false)
  }

  function toggleSidebar() {
    const collapsed = !sidebarCollapsed
    setSidebarCollapsed(collapsed)
    setIsDropdownOpen(false)
    localStorage.setItem(sidebarCollapsedKey, String(collapsed))
  }

  function startSidebarResize(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || resizeDrag.current) return
    event.currentTarget.focus()
    event.currentTarget.setPointerCapture(event.pointerId)
    resizeDrag.current = { pointerId: event.pointerId, startX: event.clientX, startWidth: sidebarWidth, width: sidebarWidth }
  }

  function resizeSidebar(event: PointerEvent<HTMLDivElement>) {
    const drag = resizeDrag.current
    if (drag?.pointerId !== event.pointerId) return
    drag.width = clampSidebarWidth(drag.startWidth + event.clientX - drag.startX)
    setSidebarWidth(drag.width)
  }

  function finishSidebarResize(event: PointerEvent<HTMLDivElement>) {
    const drag = resizeDrag.current
    if (drag?.pointerId !== event.pointerId) return
    resizeDrag.current = null
    localStorage.setItem(sidebarWidthKey, String(drag.width))
  }

  function resizeSidebarWithKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    const targetWidths: Record<string, number> = {
      ArrowLeft: sidebarWidth - 16,
      ArrowRight: sidebarWidth + 16,
      Home: minSidebarWidth,
      End: maxSidebarWidth,
    }
    const targetWidth = targetWidths[event.key]
    if (typeof targetWidth !== "number") return
    event.preventDefault()
    const width = clampSidebarWidth(targetWidth)
    setSidebarWidth(width)
    localStorage.setItem(sidebarWidthKey, String(width))
  }

  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [isNotifOpen, setIsNotifOpen] = useState(false)
  const [activeToast, setActiveToast] = useState<NotificationItem | null>(null)
  const notifRef = useRef<HTMLDivElement>(null)

  const navItems = [
    { name: "Forms", path: "/forms", icon: FileText },
    { name: "QR Codes", path: "/qrcodes", icon: QrCode },
    { name: "Business Cards", path: "/cards", icon: Contact },
    { name: "Sales & Invoices", path: "/invoices", icon: Receipt },
    { name: "Email Automation", path: "/emails", icon: Mail },
    { name: "Documentation", path: "/documents", icon: BookOpen },
    { name: "Task Tracker", path: "/tasks", icon: CheckSquare },
    { name: "Asset Manager", path: "/assets", icon: Folder },
    { name: "Share Workspace", path: "/members", icon: Users },
    { name: "Settings", path: "/settings", icon: Settings },
  ]

  // ── Click outside handlers ───────────────────────────────────────────────────
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false)
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setIsNotifOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  // ── WebSocket Real-time Notification Engine ────────────────────────────────
  useEffect(() => {
    const wsId = localStorage.getItem("workspaceId")
    const token = localStorage.getItem("token")
    if (!wsId) return

    let socket: WebSocket | null = null
    let pingInterval: any = null
    let reconnectTimeout: any = null
    let isDisposed = false

    const connectWebSocket = () => {
      if (isDisposed) return

      try {
        const rawApiUrl = import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1"
        const cleanApiUrl = rawApiUrl.replace(/\/+$/, "")
        const wsProtocol = window.location.protocol === "https:" || cleanApiUrl.startsWith("https") ? "wss" : "ws"
        const host = cleanApiUrl.replace(/^https?:\/\//, "")
        const basePath = host.endsWith("/api/v1") ? host : `${host}/api/v1`
        const wsUrl = `${wsProtocol}://${basePath}/notifications/ws/workspace/${wsId}?token=${encodeURIComponent(token || "")}`

        socket = new WebSocket(wsUrl)

        socket.onopen = () => {
          if (isDisposed) return
          if (pingInterval) clearInterval(pingInterval)
          pingInterval = setInterval(() => {
            if (socket && socket.readyState === WebSocket.OPEN) {
              socket.send("ping")
            }
          }, 15000)
        }

        socket.onmessage = (event) => {
          if (isDisposed) return
          try {
            if (event.data === "pong") return
            const data = JSON.parse(event.data)
            if (data.event === "notification" && data.data) {
              const notif = data.data
              setNotifications(prev => {
                const notifId = notif.id || notif._id
                if (prev.some(n => (n.id || n._id) === notifId)) return prev
                return [notif, ...prev]
              })
              setActiveToast(notif)
              setTimeout(() => setActiveToast(null), 6000)
            }
          } catch {
            // Non-JSON or keep-alive message
          }
        }

        socket.onclose = () => {
          if (isDisposed) return
          if (pingInterval) clearInterval(pingInterval)
          // Attempt auto-reconnect after 3 seconds
          reconnectTimeout = setTimeout(connectWebSocket, 3000)
        }
      } catch (err) {
        console.error("WS connection error:", err)
        if (!isDisposed) {
          reconnectTimeout = setTimeout(connectWebSocket, 5000)
        }
      }
    }

    connectWebSocket()

    return () => {
      isDisposed = true
      if (reconnectTimeout) clearTimeout(reconnectTimeout)
      if (pingInterval) clearInterval(pingInterval)
      if (socket) socket.close()
    }
  }, [workspaceName])

  // ── Fetch Past Notifications ────────────────────────────────────────────────
  useEffect(() => {
    const wsId = localStorage.getItem("workspaceId")
    const token = localStorage.getItem("token")
    if (!wsId || !token) return

    fetch(`${import.meta.env.VITE_API_URL}/notifications/workspace/${wsId}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.ok ? res.json() : [])
      .then(data => setNotifications(data || []))
      .catch(() => {})
  }, [workspaceName])

  const markAsRead = async (id: string) => {
    const token = localStorage.getItem("token")
    setNotifications(prev => prev.map(n => ((n.id || n._id) === id ? { ...n, read: true } : n)))
    await fetch(`${import.meta.env.VITE_API_URL}/notifications/${id}/read`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` }
    }).catch(() => {})
  }

  const markAllAsRead = async () => {
    const wsId = localStorage.getItem("workspaceId")
    const token = localStorage.getItem("token")
    if (!wsId || !token) return
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
    await fetch(`${import.meta.env.VITE_API_URL}/notifications/workspace/${wsId}/read-all`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` }
    }).catch(() => {})
  }

  const unreadCount = notifications.filter(n => !n.read).length

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) { navigate("/login"); return }
    const controller = new AbortController()
    const options = { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal }

    async function loadWorkspaces() {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL}/workspaces/`, options)
        if (!response.ok) throw new Error("Failed to fetch workspace")
        const data: WorkspaceItem[] = (await response.json()) || []
        setWorkspaces(data)
        const savedId = localStorage.getItem("workspaceId")
        const activeWs = data.find(ws => (ws.id || ws._id) === savedId) || data[0]
        if (activeWs) {
          setWorkspaceName(activeWs.name)
          const activeId = activeWs.id || activeWs._id
          if (activeId) localStorage.setItem("workspaceId", activeId)
        }
      } catch (err) {
        if (!controller.signal.aborted) console.error(err)
      }
    }

    async function loadSignedInUser() {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL}/auth/me`, { ...options, method: "POST" })
        if (response.ok) setCurrentUser(await response.json())
      } catch (err) {
        if (!controller.signal.aborted) console.error(err)
      }
    }

    void loadWorkspaces()
    void loadSignedInUser()
    return () => controller.abort()
  }, [navigate])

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
    if (!(await appConfirm(`Are you sure you want to delete workspace "${ws.name}"? This action is permanent and deletes all associated records.`, { title: "Delete Workspace", confirmText: "Delete Workspace" }))) return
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
      await appAlert("Failed to delete workspace.", { title: "Error", variant: "error" })
    }
  }

  const handleCreateWorkspace = async () => {
    const name = await appPrompt("Enter new workspace name:", { title: "Create Workspace", placeholder: "e.g. Acme Team", confirmText: "Create" })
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
    } catch (err) { console.error(err); await appAlert("Failed to create workspace.", { title: "Error", variant: "error" }) }
  }

  const handleLogout = async () => {
    const confirmed = await appConfirm("You’ll need to sign in again to access your workspace.", {
      title: "Log out?",
      confirmText: "Log out",
    })
    if (!confirmed) return

    localStorage.removeItem("token")
    localStorage.removeItem("workspaceId")
    window.location.reload()
  }

  const renderNavItem = (itemName: string) => {
    const item = navItems.find(n => n.name === itemName)
    if (!item) return null
    const isActive = location.pathname.startsWith(item.path)

    if (item.name === "Forms") {
      const isSubActive = location.pathname.startsWith("/forms") || location.pathname === "/dashboard" || location.pathname.startsWith("/records")
      return (
        <div key="forms-group" className="space-y-1">
          <div className={`flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-colors ${isSubActive ? "bg-blue-50 text-blue-700 font-semibold dark:bg-zinc-900 dark:text-blue-400 border border-transparent dark:border-zinc-800" : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-900/80 hover:text-slate-900 dark:hover:text-zinc-100"}`}>
            <Link to="/forms" className="flex items-center flex-1">
              <FileText className={`mr-3 h-4 w-4 ${isSubActive ? "text-blue-600 dark:text-blue-400" : "text-slate-400 dark:text-zinc-500"}`} />
              <span>Forms</span>
            </Link>
            <Link to="/forms/new" title="Create New Form" className="p-1 hover:bg-blue-100 dark:hover:bg-zinc-800 text-blue-600 dark:text-blue-400 rounded transition-colors">
              <Plus className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )
    }

    if (item.name === "QR Codes") {
      const isSubActive = location.pathname.startsWith("/qrcodes")
      return (
        <div key="qrcodes-group" className="space-y-1">
          <div className={`flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-colors ${isSubActive ? "bg-blue-50 text-blue-700 font-semibold dark:bg-zinc-900 dark:text-blue-400 border border-transparent dark:border-zinc-800" : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-900/80 hover:text-slate-900 dark:hover:text-zinc-100"}`}>
            <Link to="/qrcodes" className="flex items-center flex-1">
              <QrCode className={`mr-3 h-4 w-4 ${isSubActive ? "text-blue-600 dark:text-blue-400" : "text-slate-400 dark:text-zinc-500"}`} />
              <span>QR Codes</span>
            </Link>
            <Link to="/qrcodes?create=true" title="Create New QR Code" className="p-1 hover:bg-blue-100 dark:hover:bg-zinc-800 text-blue-600 dark:text-blue-400 rounded transition-colors">
              <Plus className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )
    }

    if (item.name === "Business Cards") {
      const isSubActive = location.pathname.startsWith("/cards")
      return (
        <div key="cards-group" className="space-y-1">
          <div className={`flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-colors ${isSubActive ? "bg-blue-50 text-blue-700 font-semibold dark:bg-zinc-900 dark:text-blue-400 border border-transparent dark:border-zinc-800" : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-900/80 hover:text-slate-900 dark:hover:text-zinc-100"}`}>
            <Link to="/cards" className="flex items-center flex-1">
              <Contact className={`mr-3 h-4 w-4 ${isSubActive ? "text-blue-600 dark:text-blue-400" : "text-slate-400 dark:text-zinc-500"}`} />
              <span>Business Cards</span>
            </Link>
            <Link to="/cards?create=true" title="Create New Business Card" className="p-1 hover:bg-blue-100 dark:hover:bg-zinc-800 text-blue-600 dark:text-blue-400 rounded transition-colors">
              <Plus className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )
    }

    if (item.name === "Sales & Invoices") {
      const isSubActive = location.pathname.startsWith("/invoices")
      return (
        <div key="invoices-group" className="space-y-1">
          <div className={`flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-colors ${isSubActive ? "bg-blue-50 text-blue-700 font-semibold dark:bg-zinc-900 dark:text-blue-400 border border-transparent dark:border-zinc-800" : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-900/80 hover:text-slate-900 dark:hover:text-zinc-100"}`}>
            <Link to="/invoices" className="flex items-center flex-1">
              <Receipt className={`mr-3 h-4 w-4 ${isSubActive ? "text-blue-600 dark:text-blue-400" : "text-slate-400 dark:text-zinc-500"}`} />
              <span>Sales & Invoices</span>
            </Link>
            <Link to="/invoices/new" title="Create New Invoice" className="p-1 hover:bg-blue-100 dark:hover:bg-zinc-800 text-blue-600 dark:text-blue-400 rounded transition-colors">
              <Plus className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )
    }

    if (item.name === "Email Automation") {
      const isSubActive = location.pathname.startsWith("/emails")
      return (
        <div key="emails-group" className="space-y-1">
          <div className={`flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-colors ${isSubActive ? "bg-blue-50 text-blue-700 font-semibold dark:bg-zinc-900 dark:text-blue-400 border border-transparent dark:border-zinc-800" : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-900/80 hover:text-slate-900 dark:hover:text-zinc-100"}`}>
            <Link to="/emails" className="flex items-center flex-1">
              <Mail className={`mr-3 h-4 w-4 ${isSubActive ? "text-blue-600 dark:text-blue-400" : "text-slate-400 dark:text-zinc-500"}`} />
              <span>Email Automation</span>
            </Link>
            <Link to="/emails/campaigns/new" title="New Bulk Campaign" className="p-1 hover:bg-blue-100 dark:hover:bg-zinc-800 text-blue-600 dark:text-blue-400 rounded transition-colors">
              <Plus className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )
    }

    return (
      <Link key={item.name} to={item.path} className={`flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive ? "bg-blue-50 text-blue-700 font-semibold dark:bg-zinc-900 dark:text-blue-400 border border-transparent dark:border-zinc-800" : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-900/80 hover:text-slate-900 dark:hover:text-zinc-100"}`}>
        <item.icon className={`mr-3 h-4 w-4 ${isActive ? "text-blue-600 dark:text-blue-400" : "text-slate-400 dark:text-zinc-500"}`} />
        <span>{item.name === "Task Tracker" ? "Tasks Manager" : item.name === "Asset Manager" ? "Asset Management" : item.name}</span>
      </Link>
    )
  }

  return (
    <div className="theme-surface flex h-screen w-full bg-slate-50 dark:bg-black text-slate-900 dark:text-zinc-100 font-sans overflow-hidden transition-colors duration-200">

      {/* Sidebar */}
      {mobileSidebarOpen && (
        <button type="button" aria-label="Close navigation overlay" tabIndex={-1} onClick={closeMobileSidebar} className="fixed inset-0 z-40 bg-black/50 md:hidden" />
      )}
      <aside
        id={sidebarId}
        aria-label="Workspace sidebar"
        style={{ width: `min(${sidebarWidth}px, calc(100vw - 3rem))` }}
        onKeyDown={event => { if (event.key === "Escape") closeMobileSidebar() }}
        className={`fixed inset-y-0 left-0 z-50 h-full shrink-0 flex-col overflow-hidden border-r border-slate-200 bg-white transition-colors duration-200 dark:border-zinc-800/80 dark:bg-zinc-950 md:relative md:z-auto ${mobileSidebarOpen ? "flex" : "hidden"} ${sidebarCollapsed ? "md:hidden" : "md:flex"}`}
      >

        {/* Brand */}
        <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-4 dark:border-zinc-800/80">
          <BrandLogo />
          <button ref={mobileCloseRef} type="button" onClick={closeMobileSidebar} aria-label="Close sidebar" className="cursor-pointer rounded-md p-2 text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring md:hidden">
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>

        {/* Workspace Selector */}
        <div className="p-3 border-b border-slate-100 dark:border-zinc-800/80 shrink-0 relative" ref={dropdownRef}>
          <button onClick={() => setIsDropdownOpen(!isDropdownOpen)} className="w-full flex items-center justify-between px-3 py-2 text-sm border border-slate-200 dark:border-zinc-800 rounded-md shadow-sm bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800/80 transition-colors text-left">
            <div className="flex items-center min-w-0">
              <div className="h-5 w-5 rounded bg-blue-600 flex items-center justify-center text-white font-bold text-[10px] shrink-0 mr-2">
                {workspaceName ? workspaceName[0].toUpperCase() : "D"}
              </div>
              <span className="font-semibold truncate text-slate-700 dark:text-zinc-200 text-xs">{workspaceName}</span>
            </div>
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          {isDropdownOpen && (
            <div className="absolute left-3 right-3 top-[56px] bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-lg shadow-lg z-50 py-2">
              <div className="max-h-[260px] overflow-y-auto divide-y divide-slate-100 dark:divide-zinc-800">
                <div className="py-1">
                  <p className="px-3 py-1 text-[9px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">My Workspaces</p>
                  {workspaces.filter(ws => String(ws.owner_id) === String(currentUser?.id || currentUser?._id)).map((ws) => (
                    <div key={ws.id || ws._id} className="flex items-center justify-between px-3 py-1 hover:bg-slate-50 dark:hover:bg-zinc-900 rounded-md transition-colors group">
                      <button onClick={() => handleSelectWorkspace(ws)} className="flex-1 text-left text-xs text-slate-700 dark:text-zinc-200 font-semibold truncate py-1">
                        {ws.name}
                      </button>
                      <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => handleSelectAndNavigate(ws, "/members")} title="Share / Collaborators" className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-zinc-800 rounded transition-colors">
                          <UserPlus className="w-3 h-3" />
                        </button>
                        <button onClick={() => handleSelectAndNavigate(ws, "/settings")} title="Workspace Settings" className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-zinc-800 rounded transition-colors">
                          <Edit2 className="w-3 h-3" />
                        </button>
                        <button onClick={() => handleDeleteWorkspace(ws)} title="Delete Workspace" className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-zinc-800 rounded transition-colors">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {workspaces.filter(ws => String(ws.owner_id) === String(currentUser?.id || currentUser?._id)).length === 0 && (
                    <p className="px-4 py-1 text-[10px] text-slate-400 italic">No workspaces owned</p>
                  )}
                </div>
                <div className="py-1">
                  <p className="px-3 py-1 text-[9px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">Shared with Me</p>
                  {workspaces.filter(ws => String(ws.owner_id) !== String(currentUser?.id || currentUser?._id)).map((ws) => (
                    <div key={ws.id || ws._id} className="flex items-center justify-between px-3 py-1 hover:bg-slate-50 dark:hover:bg-zinc-900 rounded-md transition-colors group">
                      <button onClick={() => handleSelectWorkspace(ws)} className="flex-1 text-left text-xs text-slate-700 dark:text-zinc-200 font-semibold truncate py-1">
                        {ws.name}
                      </button>
                      <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => handleSelectAndNavigate(ws, "/members")} title="View Members" className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-zinc-800 rounded transition-colors">
                          <UserPlus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {workspaces.filter(ws => String(ws.owner_id) !== String(currentUser?.id || currentUser?._id)).length === 0 && (
                    <p className="px-4 py-1 text-[10px] text-slate-400 italic">No shared workspaces</p>
                  )}
                </div>
              </div>
              <div className="border-t border-slate-100 dark:border-zinc-800 pt-1.5 px-1">
                <button onClick={handleCreateWorkspace} className="w-full flex items-center space-x-2 px-2.5 py-2 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-zinc-900 rounded-md transition-colors">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Workspace</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto p-3 min-h-0">
          <nav className="space-y-4" onClick={event => {
            if (event.target instanceof Element && event.target.closest("a")) closeMobileSidebar()
          }}>

            {/* Sales & Engagement */}
            <div className="space-y-0.5">
              <p className="px-2 text-[9px] font-extrabold text-slate-400 dark:text-zinc-500 uppercase tracking-widest mb-1.5">Sales & Engagement</p>
              {renderNavItem("Forms")}
              {renderNavItem("QR Codes")}
              {renderNavItem("Business Cards")}
              {renderNavItem("Sales & Invoices")}
              {renderNavItem("Email Automation")}
            </div>

            {/* Work Management */}
            <div className="space-y-0.5">
              <p className="px-2 text-[9px] font-extrabold text-slate-400 dark:text-zinc-500 uppercase tracking-widest mb-1.5">Work Management</p>
              {renderNavItem("Task Tracker")}
              {renderNavItem("Documentation")}
            </div>

            {/* Assets */}
            <div className="space-y-0.5">
              <p className="px-2 text-[9px] font-extrabold text-slate-400 dark:text-zinc-500 uppercase tracking-widest mb-1.5">Assets</p>
              {renderNavItem("Asset Manager")}
            </div>

            {/* Workspace */}
            <div className="space-y-0.5">
              <p className="px-2 text-[9px] font-extrabold text-slate-400 dark:text-zinc-500 uppercase tracking-widest mb-1.5">Workspace</p>
              {renderNavItem("Share Workspace")}
              {renderNavItem("Settings")}
            </div>

          </nav>
        </div>

        {/* Logout */}
        <div className="p-3 border-t border-slate-100 dark:border-zinc-800/80 shrink-0 bg-white dark:bg-zinc-950 transition-colors duration-200">
          {currentUser?.email && (
            <div className="min-w-0 px-3 pb-1.5">
              <p className="text-xs text-muted-foreground">Signed in as</p>
              <p className="truncate text-xs font-medium text-foreground" title={currentUser.email}>{currentUser.email}</p>
            </div>
          )}
          <button type="button" onClick={handleLogout} className="w-full flex cursor-pointer items-center px-3 py-2 rounded-md text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-zinc-900 transition-colors">
            <LogOut className="mr-3 h-4 w-4 text-red-500 dark:text-red-400" />
            <span>Logout</span>
          </button>
        </div>
        <div
          role="separator"
          aria-label="Resize sidebar"
          aria-orientation="vertical"
          aria-controls={sidebarId}
          aria-valuemin={minSidebarWidth}
          aria-valuemax={maxSidebarWidth}
          aria-valuenow={sidebarWidth}
          aria-valuetext={`${sidebarWidth} pixels`}
          tabIndex={0}
          title="Drag to resize sidebar"
          onPointerDown={startSidebarResize}
          onPointerMove={resizeSidebar}
          onLostPointerCapture={finishSidebarResize}
          onKeyDown={resizeSidebarWithKeyboard}
          className="group absolute inset-y-0 right-0 z-10 hidden w-2 touch-none cursor-col-resize select-none justify-center focus-visible:outline-none md:flex"
        >
          <span className="h-full w-0.5 bg-transparent group-hover:bg-blue-400 group-focus-visible:bg-blue-500 group-active:bg-blue-600" />
        </div>
      </aside>

      {/* Main Content */}
      <main inert={mobileSidebarOpen} className="flex-1 flex flex-col min-w-0 overflow-hidden bg-slate-50 dark:bg-black transition-colors duration-200">

        {/* Topbar */}
        <header className="flex min-h-14 shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-slate-200 bg-white px-3 py-2 transition-colors duration-200 dark:border-zinc-800/80 dark:bg-zinc-950 md:flex-nowrap md:px-6">
          <div className="order-1 flex min-w-0 flex-1 items-center gap-2">
            <button ref={mobileToggleRef} type="button" onClick={() => setMobileSidebarOpen(true)} aria-label="Open sidebar" aria-expanded={mobileSidebarOpen} aria-controls={sidebarId} className="shrink-0 cursor-pointer rounded-md p-2 text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring md:hidden">
              <Menu aria-hidden="true" className="size-5" />
            </button>
            <button type="button" onClick={toggleSidebar} aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!sidebarCollapsed} aria-controls={sidebarId} className="hidden shrink-0 cursor-pointer rounded-md p-2 text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring md:inline-flex">
              {sidebarCollapsed ? <PanelLeftOpen aria-hidden="true" className="size-5" /> : <PanelLeftClose aria-hidden="true" className="size-5" />}
            </button>
            <div className="flex min-w-0 flex-col justify-center">
              <h1 className="truncate text-sm font-bold leading-tight text-slate-900 dark:text-zinc-100">{header.title}</h1>
              <p className="max-w-lg truncate text-[10px] font-medium text-slate-400 dark:text-zinc-400 md:max-w-xl lg:max-w-2xl">{header.subtitle}</p>
            </div>
          </div>
          {headerActions && (
            <div className="order-3 flex min-w-0 basis-full items-center gap-2 overflow-x-auto md:order-2 md:basis-auto md:border-r md:border-border md:pr-4">
              {headerActions}
            </div>
          )}
          <div className="order-2 flex shrink-0 items-center space-x-3 md:order-3">

            <ThemeToggle />
            {/* Real-time Notification Center */}
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => setIsNotifOpen(!isNotifOpen)}
                className="relative text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-50 transition-colors"
                title="Notifications"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white rounded-full text-[9px] font-extrabold flex items-center justify-center animate-pulse shadow-sm">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Dropdown Panel */}
              {isNotifOpen && (
                <div className="absolute right-0 top-10 w-80 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2">
                  <div className="px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 flex items-center justify-between text-white">
                    <div className="flex items-center space-x-2">
                      <Bell className="w-4 h-4" />
                      <h3 className="text-xs font-bold uppercase tracking-wider">Notifications</h3>
                      {unreadCount > 0 && (
                        <span className="bg-white/20 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllAsRead}
                        className="text-[10px] font-semibold text-blue-100 hover:text-white underline flex items-center gap-1"
                      >
                        <Check className="w-3 h-3" /> Mark all as read
                      </button>
                    )}
                  </div>

                  <div className="max-h-[360px] overflow-y-auto divide-y divide-slate-100 dark:divide-zinc-800">
                    {notifications.length === 0 ? (
                      <div className="py-10 text-center text-slate-400 dark:text-zinc-500 space-y-2">
                        <Bell className="w-8 h-8 mx-auto text-slate-200 dark:text-zinc-700" />
                        <p className="text-xs font-semibold">No notifications yet</p>
                        <p className="text-[10px] text-slate-300 dark:text-zinc-600">Real-time updates will appear here</p>
                      </div>
                    ) : (
                      notifications.map(n => {
                        const notifId = n.id || n._id || ""
                        const isMention = n.type === "mention"
                        const isComment = n.type === "comment"
                        const isTask = n.type === "task_update" || n.type === "task_assigned"
                        const isRole = n.type === "role_change" || n.type === "permission_change"

                        let badgeLabel = ""
                        let badgeStyle = ""
                        if (isMention) { badgeLabel = "@Mention"; badgeStyle = "bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800" }
                        else if (isComment) { badgeLabel = "Comment"; badgeStyle = "bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800" }
                        else if (isTask) { badgeLabel = n.type === "task_assigned" ? "Assigned" : "Task"; badgeStyle = "bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800" }
                        else if (isRole) { badgeLabel = n.type === "role_change" ? "Role Change" : "Permission"; badgeStyle = "bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800" }

                        return (
                          <div
                            key={notifId}
                            onClick={() => {
                              markAsRead(notifId)
                              if (n.link) navigate(n.link)
                            }}
                            className={`p-3.5 transition-colors cursor-pointer hover:bg-slate-50 dark:hover:bg-zinc-900 flex items-start space-x-3 ${
                              !n.read ? "bg-blue-50/40 dark:bg-zinc-900/60" : ""
                            }`}
                          >
                            <div className={`p-2 rounded-xl shrink-0 mt-0.5 ${
                              !n.read ? "bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-400" : "bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500"
                            }`}>
                              <Radio className="w-4 h-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-1">
                                <div className="flex items-center space-x-1.5 min-w-0">
                                  {badgeLabel && (
                                    <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider shrink-0 ${badgeStyle}`}>
                                      {badgeLabel}
                                    </span>
                                  )}
                                  <p className={`text-xs font-bold truncate ${!n.read ? "text-slate-900 dark:text-zinc-100" : "text-slate-700 dark:text-zinc-300"}`}>
                                    {n.title}
                                  </p>
                                </div>
                                {!n.read && <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0 ml-1" />}
                              </div>
                              <p className="text-xs text-slate-500 dark:text-zinc-400 line-clamp-2 mt-1">{n.message}</p>
                              <div className="flex items-center justify-between mt-1.5 text-[9px] text-slate-400 dark:text-zinc-500">
                                <span>{n.sender_name ? `From: ${n.sender_name}` : "System"}</span>
                                <span>{n.created_at ? new Date(n.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}</span>
                              </div>
                            </div>
                          </div>
                        )
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

          </div>
        </header>

        {/* Real-time Floating Toast Overlay */}
        {activeToast && (
          <div className="fixed bottom-5 right-5 z-[999] max-w-sm bg-zinc-950 text-white rounded-2xl shadow-2xl p-4 border border-zinc-800 animate-in slide-in-from-bottom-5 duration-300 flex items-start space-x-3">
            <div className={`p-2 rounded-xl text-white shrink-0 mt-0.5 ${
              activeToast.type === "mention" ? "bg-gradient-to-br from-purple-500 to-indigo-600" :
              activeToast.type === "comment" ? "bg-gradient-to-br from-emerald-500 to-teal-600" :
              activeToast.type === "task_assigned" || activeToast.type === "task_update" ? "bg-gradient-to-br from-amber-500 to-orange-600" :
              activeToast.type === "role_change" || activeToast.type === "permission_change" ? "bg-gradient-to-br from-indigo-500 to-purple-600" :
              "bg-gradient-to-br from-blue-500 to-indigo-600"
            }`}>
              <Bell className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-1.5 truncate">
                  {activeToast.type && (
                    <span className="text-[8px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700 shrink-0">
                      {activeToast.type === "mention" ? "@Mention" : activeToast.type === "comment" ? "Comment" : activeToast.type === "role_change" ? "Role" : activeToast.type === "permission_change" ? "Permission" : "Alert"}
                    </span>
                  )}
                  <h4 className="text-xs font-bold text-white truncate">{activeToast.title}</h4>
                </div>
                <button onClick={() => setActiveToast(null)} className="text-slate-400 hover:text-white p-0.5 ml-2 shrink-0">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs text-slate-300 mt-1 line-clamp-2">{activeToast.message}</p>
              {activeToast.link && (
                <button
                  onClick={() => {
                    if (activeToast.id || activeToast._id) markAsRead(activeToast.id || activeToast._id || "")
                    navigate(activeToast.link!)
                    setActiveToast(null)
                  }}
                  className="mt-2 text-[11px] font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1"
                >
                  <span>View Details</span> <ExternalLink className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Page Content */}
        <div className="flex-1 overflow-auto p-6">
          <Outlet context={{ setHeaderActions }} />
        </div>
      </main>
    </div>
  )
}
