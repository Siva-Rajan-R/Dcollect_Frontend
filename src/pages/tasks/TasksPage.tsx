import { useEffect, useState } from "react"
import { useOutletContext } from "react-router-dom"
import DatePicker from "react-datepicker"
import "react-datepicker/dist/react-datepicker.css"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { CustomSelect } from "@/components/ui/select"
import { appConfirm } from "@/components/ui/popup"
import { 
  Plus, 
  Trash, 
  Check, 
  Clock, 
  AlertCircle,
  Calendar as CalendarIcon,
  X,
  FileText,
  Folder,
  Paperclip,
  Sparkles,
  Bug,
  Flag,
  QrCode,
  Contact,
  ClipboardList,
  ListTodo,
  User,
  Search,
  Users,
  History,
  MessageSquare,
  Activity,
  Settings
} from "lucide-react"

interface Member {
  user_id: string
  name: string
  email: string
}

interface DocumentItem {
  id?: string
  _id?: string
  title: string
}

interface FolderItem {
  id?: string
  _id?: string
  name: string
  folder_type?: string
}

interface AssetItem {
  id?: string
  _id?: string
  file_name: string
}

interface QRItem {
  id?: string
  _id?: string
  name: string
  short_id: string
}

interface CardItem {
  id?: string
  _id?: string
  name: string
  short_id: string
}

interface FormItem {
  id?: string
  _id?: string
  name: string
}

interface ChecklistItem {
  id: string
  title: string
  done: boolean
}

interface ActivityLogItem {
  user_name: string
  text: string
  timestamp: string
}

interface TaskItem {
  id: string
  _id?: string
  title: string
  description?: string
  status: string
  priority: string
  task_type: string
  due_date?: string
  due_time?: string
  start_date?: string
  estimated_hours?: number
  actual_hours?: number
  time_spent?: number
  parent_task_id?: string | null
  checklists?: ChecklistItem[]
  assigned_to_user_id?: string | null
  assigned_to_user_ids?: string[]
  connected_document_ids?: string[]
  connected_folder_ids?: string[]
  connected_asset_ids?: string[]
  connected_qr_ids?: string[]
  connected_card_ids?: string[]
  connected_form_ids?: string[]
  custom_fields?: Array<{ key: string; value: string }>
  activity_log?: ActivityLogItem[]
}

export default function TasksPage() {
  const workspaceId = localStorage.getItem("workspaceId")
  const token = localStorage.getItem("token")
  const { setHeaderActions } = useOutletContext<any>()

  const [tasks, setTasks] = useState<TaskItem[]>([])
  const [members, setMembers] = useState<Member[]>([])
  
  // Linked Resource Lists
  const [documentsList, setDocumentsList] = useState<DocumentItem[]>([])
  const [foldersList, setFoldersList] = useState<FolderItem[]>([])
  const [assetsList, setAssetList] = useState<AssetItem[]>([])
  const [qrsList, setQrsList] = useState<QRItem[]>([])
  const [cardsList, setCardsList] = useState<CardItem[]>([])
  const [formsList, setFormsList] = useState<FormItem[]>([])

  const [loading, setLoading] = useState(true)
  const [activeView, setActiveView] = useState<"board" | "list" | "calendar">("board")
  
  // Right side drawers state
  const [isCreateDrawerOpen, setIsCreateDrawerOpen] = useState(false)
  const [selectedTask, setSelectedTask] = useState<TaskItem | null>(null)

  // DB-persistent Task Types & Priorities with colors
  const [prioritiesList, setPrioritiesList] = useState<Array<{ name: string; color: string }>>([
    { name: "low", color: "#94a3b8" },
    { name: "medium", color: "#3b82f6" },
    { name: "high", color: "#f59e0b" },
    { name: "critical", color: "#f97316" },
    { name: "urgent", color: "#ef4444" }
  ])
  const [taskTypesList, setTaskTypesList] = useState<Array<{ name: string; color: string }>>([
    { name: "task", color: "#3b82f6" },
    { name: "bug", color: "#ef4444" },
    { name: "feature", color: "#a855f7" },
    { name: "milestone", color: "#10b981" },
    { name: "documentation", color: "#6366f1" },
    { name: "personal", color: "#ec4899" }
  ])
  
  // Dynamic creation prompt states
  const [newCustomOptionType, setNewCustomOptionType] = useState<"priority" | "type" | null>(null)
  const [customOptionValue, setCustomOptionValue] = useState("")
  const [customOptionColor, setCustomOptionColor] = useState("#3b82f6")

  // Searchable selector popup state
  const [selectorTarget, setSelectorTarget] = useState<"docs" | "assets" | "qrs" | "cards" | "forms" | "members" | null>(null)
  const [selectorSearchQuery, setSelectorSearchQuery] = useState("")
  const [showSelectedOnly, setShowSelectedOnly] = useState(false)

  // Creation Form State
  const [newTitle, setNewTitle] = useState("")
  const [newDesc, setNewDesc] = useState("")
  const [newPriority, setNewPriority] = useState("medium")
  const [newType, setNewType] = useState("task")
  const [newDueDate, setNewDueDate] = useState("")
  const [newDueTime, setNewDueTime] = useState("")
  const [newStartDate, setNewStartDate] = useState("")
  const [newEstHours, setNewEstHours] = useState(0)
  const [newAssignees, setNewAssignees] = useState<string[]>([])
  const [newConnectedDocs, setNewConnectedDocs] = useState<string[]>([])
  const [newConnectedFolders, setNewConnectedFolders] = useState<string[]>([])
  const [newConnectedAssets, setNewConnectedAssets] = useState<string[]>([])
  const [newConnectedQRs, setNewConnectedQRs] = useState<string[]>([])
  const [newConnectedCards, setNewConnectedCards] = useState<string[]>([])
  const [newConnectedForms, setNewConnectedForms] = useState<string[]>([])
  const [newCustomFields, setNewCustomFields] = useState<Array<{ key: string; value: string }>>([])

  // Edit Form State
  const [editTitle, setEditTitle] = useState("")
  const [editDesc, setEditDesc] = useState("")
  const [editPriority, setEditPriority] = useState("medium")
  const [editType, setEditType] = useState("task")
  const [editStatus, setEditStatus] = useState("todo")
  const [editDueDate, setEditDueDate] = useState("")
  const [editDueTime, setEditDueTime] = useState("")
  const [editStartDate, setEditStartDate] = useState("")
  const [editEstHours, setEditEstHours] = useState(0)
  const [editActHours, setEditActHours] = useState(0)
  const [editAssignees, setEditAssignees] = useState<string[]>([])
  const [editConnectedDocs, setEditConnectedDocs] = useState<string[]>([])
  const [editConnectedFolders, setEditConnectedFolders] = useState<string[]>([])
  const [editConnectedAssets, setEditConnectedAssets] = useState<string[]>([])
  const [editConnectedQRs, setEditConnectedQRs] = useState<string[]>([])
  const [editConnectedCards, setEditConnectedCards] = useState<string[]>([])
  const [editConnectedForms, setEditConnectedForms] = useState<string[]>([])
  const [editChecklists, setEditChecklists] = useState<ChecklistItem[]>([])
  const [newChecklistItemTitle, setNewChecklistItemTitle] = useState("")
  const [editCustomFields, setEditCustomFields] = useState<Array<{ key: string; value: string }>>([])
  
  // Custom Status / Activity Updates Feed State
  const [editActivityLog, setEditActivityLog] = useState<ActivityLogItem[]>([])
  const [newActivityText, setNewActivityText] = useState("")
  const [activityTab, setActivityTab] = useState<"all" | "work" | "status" | "edits">("all")

  // Helpers for key-value input
  const [customKeyInput, setCustomKeyInput] = useState("")
  const [customValInput, setCustomValInput] = useState("")

  const statusOptions = [
    { value: "todo", label: "Todo" },
    { value: "in_progress", label: "In Progress" },
    { value: "done", label: "Done" }
  ]

  const handleResourceClick = (e: React.MouseEvent, type: string, id: string) => {
    e.stopPropagation()
    if (type === "document") {
      window.location.href = `/documents?docId=${id}`
    } else if (type === "folder") {
      window.location.href = `/assets`
    } else if (type === "asset") {
      window.open(`${import.meta.env.VITE_API_URL}/storage/download/public/${id}?token=${token}`, "_blank")
    } else if (type === "qr") {
      window.location.href = `/qrcodes`
    } else if (type === "card") {
      window.location.href = `/cards`
    } else if (type === "form") {
      window.location.href = `/forms`
    }
  }

  // JWT Helper to read user name synchronously
  const getLoggedInUserName = () => {
    if (!token) return "Workspace Member"
    try {
      const payload = JSON.parse(atob(token.split(".")[1]))
      const userIdOrEmail = payload.sub
      const matchedMember = members.find(m => m.user_id === userIdOrEmail || m.email === userIdOrEmail)
      return matchedMember ? (matchedMember.name || matchedMember.email) : (userIdOrEmail || "Workspace Member")
    } catch (e) {
      return "Workspace Member"
    }
  }

  const fetchResources = async () => {
    if (!workspaceId) return
    try {
      const docsRes = await fetch(`${import.meta.env.VITE_API_URL}/documents/workspace/${workspaceId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (docsRes.ok) setDocumentsList(await docsRes.json())

      const foldersRes = await fetch(`${import.meta.env.VITE_API_URL}/storage/folders/workspace/${workspaceId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (foldersRes.ok) setFoldersList(await foldersRes.json())

      const assetsRes = await fetch(`${import.meta.env.VITE_API_URL}/storage/workspace/${workspaceId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (assetsRes.ok) setAssetList(await assetsRes.json())

      const qrsRes = await fetch(`${import.meta.env.VITE_API_URL}/qrcodes/workspace/${workspaceId}?page=1&limit=100`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (qrsRes.ok) {
        const data = await qrsRes.json()
        setQrsList(data.items || [])
      }

      const cardsRes = await fetch(`${import.meta.env.VITE_API_URL}/cards/workspace/${workspaceId}?page=1&limit=100`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (cardsRes.ok) {
        const data = await cardsRes.json()
        setCardsList(data.items || [])
      }

      const formsRes = await fetch(`${import.meta.env.VITE_API_URL}/forms/workspace/${workspaceId}?page=1&limit=100`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (formsRes.ok) {
        const data = await formsRes.json()
        setFormsList(data.items || [])
      }
    } catch (err) {
      console.error("Error loading linked resources:", err)
    }
  }

  const fetchData = async () => {
    if (!workspaceId) return
    setLoading(true)
    try {
      const tasksRes = await fetch(`${import.meta.env.VITE_API_URL}/tasks/workspace/${workspaceId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (tasksRes.ok) setTasks(await tasksRes.json())

      const membersRes = await fetch(`${import.meta.env.VITE_API_URL}/workspaces/${workspaceId}/members`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (membersRes.ok) setMembers(await membersRes.json())

      // Fetch persistent custom task types & priorities
      const optsRes = await fetch(`${import.meta.env.VITE_API_URL}/workspaces/${workspaceId}/task-options`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (optsRes.ok) {
        const optsData = await optsRes.json()
        if (optsData.task_types && optsData.task_types.length > 0) setTaskTypesList(optsData.task_types)
        if (optsData.task_priorities && optsData.task_priorities.length > 0) setPrioritiesList(optsData.task_priorities)
      }

      await fetchResources()
    } catch (err) {
      console.error("Error fetching data:", err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [workspaceId])

  useEffect(() => {
    setHeaderActions(
      <div className="flex items-center space-x-2">
        <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200/60 mr-2">
          <button onClick={() => setActiveView("board")} className={`px-2 py-1 text-[10px] font-bold rounded-md transition-all ${activeView === "board" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>Board</button>
          <button onClick={() => setActiveView("list")} className={`px-2 py-1 text-[10px] font-bold rounded-md transition-all ${activeView === "list" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>List</button>
          <button onClick={() => setActiveView("calendar")} className={`px-2 py-1 text-[10px] font-bold rounded-md transition-all ${activeView === "calendar" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>Calendar</button>
        </div>

        <Button 
          onClick={() => {
            setIsCreateDrawerOpen(true)
            setSelectedTask(null)
            setNewTitle("")
            setNewDesc("")
            setNewPriority("medium")
            setNewType("task")
            setNewDueDate("")
            setNewDueTime("")
            setNewStartDate("")
            setNewEstHours(0)
            setNewAssignees([])
            setNewConnectedDocs([])
            setNewConnectedFolders([])
            setNewConnectedAssets([])
            setNewConnectedQRs([])
            setNewConnectedCards([])
            setNewConnectedForms([])
            setNewCustomFields([])
          }} 
          className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm h-8 text-xs font-semibold"
        >
          <Plus className="w-3.5 h-3.5 mr-1.5" /> Add New Task
        </Button>
      </div>
    )
    return () => setHeaderActions(null)
  }, [setHeaderActions, activeView])

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTitle.trim() || !workspaceId) return
    try {
      const userName = getLoggedInUserName()
      const nowStr = new Date().toISOString()
      const initialLogs = [{
        user_name: userName,
        text: `created the task`,
        timestamp: nowStr
      }]

      const res = await fetch(`${import.meta.env.VITE_API_URL}/tasks/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          workspace_id: workspaceId,
          title: newTitle,
          description: newDesc,
          priority: newPriority,
          status: "todo",
          task_type: newType,
          assigned_to_user_ids: newAssignees,
          assigned_to_user_id: newAssignees[0] || null,
          due_date: newDueDate || null,
          due_time: newDueTime || null,
          start_date: newStartDate || null,
          estimated_hours: Number(newEstHours),
          connected_document_ids: newConnectedDocs,
          connected_folder_ids: newConnectedFolders,
          connected_asset_ids: newConnectedAssets,
          connected_qr_ids: newConnectedQRs,
          connected_card_ids: newConnectedCards,
          connected_form_ids: newConnectedForms,
          custom_fields: newCustomFields,
          activity_log: initialLogs,
          checklists: []
        })
      })
      if (res.ok) {
        const task = await res.json()
        setTasks(prev => [...prev, task])
        setIsCreateDrawerOpen(false)
        setNewCustomFields([])
      }
    } catch (err) {
      console.error("Error creating task:", err)
    }
  }

  const handleOpenEditModal = (task: TaskItem) => {
    setSelectedTask(task)
    setIsCreateDrawerOpen(false)
    setEditTitle(task.title)
    setEditDesc(task.description || "")
    setEditPriority(task.priority)
    setEditType(task.task_type || "task")
    setEditStatus(task.status)
    setEditDueDate(task.due_date || "")
    setEditDueTime(task.due_time || "")
    setEditStartDate(task.start_date || "")
    setEditEstHours(task.estimated_hours || 0)
    setEditActHours(task.actual_hours || 0)
    setEditAssignees(task.assigned_to_user_ids || (task.assigned_to_user_id ? [task.assigned_to_user_id] : []))
    setEditConnectedDocs(task.connected_document_ids || [])
    setEditConnectedFolders(task.connected_folder_ids || [])
    setEditConnectedAssets(task.connected_asset_ids || [])
    setEditConnectedQRs(task.connected_qr_ids || [])
    setEditConnectedCards(task.connected_card_ids || [])
    setEditConnectedForms(task.connected_form_ids || [])
    setEditChecklists(task.checklists || [])
    setEditCustomFields(task.custom_fields || [])
    setEditActivityLog(task.activity_log || [])
    setNewActivityText("")
  }

  const handleUpdateTask = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!selectedTask) return
    const taskId = selectedTask.id || selectedTask._id
    
    // Auto audit comparison
    const newLogs: ActivityLogItem[] = []
    const userName = getLoggedInUserName()
    const nowStr = new Date().toISOString()

    if (selectedTask.title !== editTitle) {
      newLogs.push({ user_name: userName, text: `edited task name from "${selectedTask.title}" to "${editTitle}"`, timestamp: nowStr })
    }
    if ((selectedTask.description || "") !== editDesc) {
      newLogs.push({ user_name: userName, text: `edited description details`, timestamp: nowStr })
    }
    if (selectedTask.status !== editStatus) {
      newLogs.push({ user_name: userName, text: `changed status from "${selectedTask.status}" to "${editStatus}"`, timestamp: nowStr })
    }
    if (selectedTask.priority !== editPriority) {
      newLogs.push({ user_name: userName, text: `edited priority from "${selectedTask.priority}" to "${editPriority}"`, timestamp: nowStr })
    }
    if ((selectedTask.task_type || "task") !== editType) {
      newLogs.push({ user_name: userName, text: `edited task type from "${selectedTask.task_type || "task"}" to "${editType}"`, timestamp: nowStr })
    }
    if (JSON.stringify((selectedTask.assigned_to_user_ids || []).sort()) !== JSON.stringify([...editAssignees].sort())) {
      newLogs.push({ user_name: userName, text: `edited task assignees list`, timestamp: nowStr })
    }
    if (JSON.stringify((selectedTask.connected_document_ids || []).sort()) !== JSON.stringify([...editConnectedDocs].sort())) {
      newLogs.push({ user_name: userName, text: `edited connected documents list`, timestamp: nowStr })
    }
    if (JSON.stringify((selectedTask.connected_asset_ids || []).sort()) !== JSON.stringify([...editConnectedAssets].sort())) {
      newLogs.push({ user_name: userName, text: `edited connected assets list`, timestamp: nowStr })
    }

    const finalLogs = [...editActivityLog, ...newLogs]

    const bodyPayload = {
      title: editTitle,
      description: editDesc,
      priority: editPriority,
      status: editStatus,
      task_type: editType,
      assigned_to_user_ids: editAssignees,
      assigned_to_user_id: editAssignees[0] || null,
      due_date: editDueDate || null,
      due_time: editDueTime || null,
      start_date: editStartDate || null,
      estimated_hours: Number(editEstHours),
      actual_hours: Number(editActHours),
      connected_document_ids: editConnectedDocs,
      connected_folder_ids: editConnectedFolders,
      connected_asset_ids: editConnectedAssets,
      connected_qr_ids: editConnectedQRs,
      connected_card_ids: editConnectedCards,
      connected_form_ids: editConnectedForms,
      checklists: editChecklists,
      custom_fields: editCustomFields,
      activity_log: finalLogs
    }

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/tasks/${taskId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(bodyPayload)
      })
      if (res.ok) {
        const updated = await res.json()
        setTasks(prev => prev.map(t => (t.id || t._id) === taskId ? updated : t))
        setSelectedTask(null) // Close drawer
      }
    } catch (err) {
      console.error("Error updating task:", err)
    }
  }

  const handlePostActivityUpdate = () => {
    if (!newActivityText.trim() || !selectedTask) return
    const userName = getLoggedInUserName()

    const newLogItem: ActivityLogItem = {
      user_name: userName,
      text: newActivityText.trim(),
      timestamp: new Date().toISOString()
    }
    const updatedLog = [...editActivityLog, newLogItem]
    setEditActivityLog(updatedLog)
    setNewActivityText("")

    const taskId = selectedTask.id || selectedTask._id
    setTasks(prev => prev.map(t => (t.id || t._id) === taskId ? { ...t, activity_log: updatedLog } : t))
  }

  // Checklist Actions
  const handleAddChecklistItem = () => {
    if (!newChecklistItemTitle.trim()) return
    const newItem: ChecklistItem = {
      id: Date.now().toString(),
      title: newChecklistItemTitle.trim(),
      done: false
    }
    const updatedChecklist = [...editChecklists, newItem]
    setEditChecklists(updatedChecklist)
    setNewChecklistItemTitle("")
    if (selectedTask) {
      const taskId = selectedTask.id || selectedTask._id
      setTasks(prev => prev.map(t => (t.id || t._id) === taskId ? { ...t, checklists: updatedChecklist } : t))
    }
  }

  const handleToggleChecklistItem = (itemId: string) => {
    const updatedChecklist = editChecklists.map(item => 
      item.id === itemId ? { ...item, done: !item.done } : item
    )
    setEditChecklists(updatedChecklist)
    if (selectedTask) {
      const taskId = selectedTask.id || selectedTask._id
      setTasks(prev => prev.map(t => (t.id || t._id) === taskId ? { ...t, checklists: updatedChecklist } : t))
    }
  }

  const handleRemoveChecklistItem = (itemId: string) => {
    const updatedChecklist = editChecklists.filter(item => item.id !== itemId)
    setEditChecklists(updatedChecklist)
    if (selectedTask) {
      const taskId = selectedTask.id || selectedTask._id
      setTasks(prev => prev.map(t => (t.id || t._id) !== taskId ? { ...t, checklists: updatedChecklist } : t))
    }
  }

  const handleQuickStatusChange = async (taskId: string, newStatus: string) => {
    try {
      const userName = getLoggedInUserName()
      const nowStr = new Date().toISOString()
      const currentTask = tasks.find(t => (t.id || t._id) === taskId)
      const currentLogs = currentTask?.activity_log || []
      const newLogs = [...currentLogs, {
        user_name: userName,
        text: `changed status from "${currentTask?.status || 'todo'}" to "${newStatus}"`,
        timestamp: nowStr
      }]

      const res = await fetch(`${import.meta.env.VITE_API_URL}/tasks/${taskId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus, activity_log: newLogs })
      })
      if (res.ok) {
        const updated = await res.json()
        setTasks(prev => prev.map(t => (t.id || t._id) === taskId ? updated : t))
      }
    } catch (err) {
      console.error("Error changing status:", err)
    }
  }

  const handleDeleteTask = async (taskId: string) => {
    if (!(await appConfirm("Are you sure you want to delete this task?", { title: "Delete Task", confirmText: "Delete" }))) return
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/tasks/${taskId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        setTasks(prev => prev.filter(t => (t.id || t._id) !== taskId))
        if (selectedTask && (selectedTask.id || selectedTask._id) === taskId) {
          setSelectedTask(null)
        }
      }
    } catch (err) {
      console.error("Error deleting task:", err)
    }
  }

  const handleToggleSelection = (list: string[], setList: React.Dispatch<React.SetStateAction<string[]>>, id: string) => {
    if (list.includes(id)) {
      setList(prev => prev.filter(item => item !== id))
    } else {
      setList(prev => [...prev, id])
    }
  }

  const getTaskTypeIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case "bug": return <Bug className="w-3.5 h-3.5 text-rose-500 shrink-0" />
      case "feature": return <Sparkles className="w-3.5 h-3.5 text-blue-500 shrink-0" />
      case "milestone": return <Flag className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
      case "documentation": return <FileText className="w-3.5 h-3.5 text-purple-500 shrink-0" />
      case "personal": return <User className="w-3.5 h-3.5 text-slate-500 shrink-0" />
      default: return <ListTodo className="w-3.5 h-3.5 text-blue-500 shrink-0" />
    }
  }

  const handleAddNewOption = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!customOptionValue.trim()) return
    const val = customOptionValue.trim().toLowerCase()
    const color = customOptionColor || "#3b82f6"
    const isPriority = newCustomOptionType === "priority"
    const endpoint = isPriority ? "priorities" : "types"

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/workspaces/${workspaceId}/task-options/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name: val, color })
      })
      if (res.ok) {
        const data = await res.json()
        if (isPriority && data.task_priorities) {
          setPrioritiesList(data.task_priorities)
          if (selectedTask) setEditPriority(val)
          else setNewPriority(val)
        } else if (!isPriority && data.task_types) {
          setTaskTypesList(data.task_types)
          if (selectedTask) setEditType(val)
          else setNewType(val)
        }
      }
    } catch (err) {
      console.error("Error saving custom task option:", err)
    }

    setNewCustomOptionType(null)
    setCustomOptionValue("")
    setCustomOptionColor("#3b82f6")
  }

  // Filter logs for separate activity tabs
  const getFilteredLogs = () => {
    if (activityTab === "work") {
      // Show user typed posts only
      return editActivityLog.filter(log => 
        !log.text.startsWith("edited task name") && 
        !log.text.startsWith("edited description") && 
        !log.text.startsWith("changed status") && 
        !log.text.startsWith("edited priority") && 
        !log.text.startsWith("edited task type") && 
        !log.text.startsWith("edited task assignees") && 
        !log.text.startsWith("edited connected") && 
        !log.text.startsWith("created the task")
      )
    }
    if (activityTab === "status") {
      // Show status transitions only
      return editActivityLog.filter(log => log.text.includes("changed status"))
    }
    if (activityTab === "edits") {
      // Show edits to other parameters only
      return editActivityLog.filter(log => 
        log.text.startsWith("edited task name") || 
        log.text.startsWith("edited description") || 
        log.text.startsWith("edited priority") || 
        log.text.startsWith("edited task type") || 
        log.text.startsWith("edited task assignees") || 
        log.text.startsWith("edited connected") || 
        log.text.startsWith("created the task")
      )
    }
    return editActivityLog
  }

  const todoTasks = tasks.filter(t => t.status === "todo")
  const inProgressTasks = tasks.filter(t => t.status === "in_progress")
  const doneTasks = tasks.filter(t => t.status === "done")

  return (
    <div className="space-y-6 max-w-7xl mx-auto relative min-h-screen">
      {loading ? (
        <div className="text-center py-12 text-slate-500 font-semibold">Loading Workspace Task Tracker...</div>
      ) : (
        <>
          {activeView === "board" && (
            <div className="grid gap-6 md:grid-cols-3">
              {/* TODO */}
              <div className="space-y-4">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center">
                    <AlertCircle className="w-3.5 h-3.5 text-blue-500 mr-1.5" /> Todo ({todoTasks.length})
                  </span>
                </div>
                <div className="space-y-3 min-h-[600px] bg-slate-50 rounded-2xl p-3.5 border border-dashed border-slate-200/80">
                  {todoTasks.map(task => (
                    <TaskCard 
                      key={task.id || task._id} 
                      task={task} 
                      members={members}
                      documentsList={documentsList}
                      foldersList={foldersList}
                      assetsList={assetsList}
                      qrsList={qrsList}
                      cardsList={cardsList}
                      formsList={formsList}
                      onQuickStatusChange={handleQuickStatusChange}
                      onDelete={handleDeleteTask}
                      onOpenEdit={handleOpenEditModal}
                      getTaskTypeIcon={getTaskTypeIcon}
                      prioritiesList={prioritiesList}
                      taskTypesList={taskTypesList}
                    />
                  ))}
                </div>
              </div>

              {/* IN PROGRESS */}
              <div className="space-y-4">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center">
                    <Clock className="w-3.5 h-3.5 text-amber-500 mr-1.5" /> In Progress ({inProgressTasks.length})
                  </span>
                </div>
                <div className="space-y-3 min-h-[600px] bg-slate-50 rounded-2xl p-3.5 border border-dashed border-slate-200/80">
                  {inProgressTasks.map(task => (
                    <TaskCard 
                      key={task.id || task._id} 
                      task={task} 
                      members={members}
                      documentsList={documentsList}
                      foldersList={foldersList}
                      assetsList={assetsList}
                      qrsList={qrsList}
                      cardsList={cardsList}
                      formsList={formsList}
                      onQuickStatusChange={handleQuickStatusChange}
                      onDelete={handleDeleteTask}
                      onOpenEdit={handleOpenEditModal}
                      getTaskTypeIcon={getTaskTypeIcon}
                      prioritiesList={prioritiesList}
                      taskTypesList={taskTypesList}
                    />
                  ))}
                </div>
              </div>

              {/* DONE */}
              <div className="space-y-4">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center">
                    <Check className="w-3.5 h-3.5 text-emerald-500 mr-1.5" /> Done ({doneTasks.length})
                  </span>
                </div>
                <div className="space-y-3 min-h-[600px] bg-slate-50 rounded-2xl p-3.5 border border-dashed border-slate-200/80">
                  {doneTasks.map(task => (
                    <TaskCard 
                      key={task.id || task._id} 
                      task={task} 
                      members={members}
                      documentsList={documentsList}
                      foldersList={foldersList}
                      assetsList={assetsList}
                      qrsList={qrsList}
                      cardsList={cardsList}
                      formsList={formsList}
                      onQuickStatusChange={handleQuickStatusChange}
                      onDelete={handleDeleteTask}
                      onOpenEdit={handleOpenEditModal}
                      getTaskTypeIcon={getTaskTypeIcon}
                      prioritiesList={prioritiesList}
                      taskTypesList={taskTypesList}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeView === "list" && (
            <Card className="bg-white border-slate-200 shadow-sm overflow-hidden rounded-2xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider">
                      <th className="px-5 py-3.5">Task Info</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5">Priority</th>
                      <th className="px-5 py-3.5">Due Date</th>
                      <th className="px-5 py-3.5">Logged Hours</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                    {tasks.map(t => {
                      const taskId = t.id || t._id || ""
                      return (
                        <tr key={taskId} onClick={() => handleOpenEditModal(t)} className="hover:bg-slate-50/70 transition-colors cursor-pointer">
                          <td className="px-5 py-3.5 flex items-center space-x-2.5 min-w-[280px]">
                            {getTaskTypeIcon(t.task_type)}
                            <div>
                              <p className="font-bold text-slate-900">{t.title}</p>
                              <p className="text-[10px] text-slate-450 truncate max-w-xs">{t.description || "No description"}</p>
                            </div>
                          </td>
                          <td className="px-5 py-3.5">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              t.status === "done" ? "bg-emerald-50 text-emerald-700" :
                              t.status === "in_progress" ? "bg-amber-50 text-amber-700" : "bg-blue-50 text-blue-700"
                            }`}>
                              {t.status}
                            </span>
                          </td>
                          <td className="px-5 py-3.5">
                            {(() => {
                              const pOpt = prioritiesList.find(p => p.name.toLowerCase() === (t.priority || "").toLowerCase()) || { name: t.priority || "medium", color: "#3b82f6" }
                              return (
                                <span 
                                  className="px-2.5 py-0.5 rounded-full border text-[9px] uppercase font-extrabold"
                                  style={{ backgroundColor: `${pOpt.color}18`, color: pOpt.color, borderColor: `${pOpt.color}40` }}
                                >
                                  {t.priority}
                                </span>
                              )
                            })()}
                          </td>
                          <td className="px-5 py-3.5 text-slate-550 font-medium">
                            {t.due_date ? `${t.due_date} ${t.due_time || ""}` : "-"}
                          </td>
                          <td className="px-5 py-3.5 text-slate-550 font-medium">
                            {t.actual_hours ? `${t.actual_hours}h` : "0h"} <span className="text-slate-350">/ {t.estimated_hours ? `${t.estimated_hours}h` : "0h"}</span>
                          </td>
                          <td className="px-5 py-3.5 text-right" onClick={e => e.stopPropagation()}>
                            <div className="flex items-center justify-end space-x-2">
                              <button onClick={() => handleDeleteTask(taskId)} className="p-1 hover:bg-red-50 rounded text-slate-400 hover:text-red-500"><Trash className="w-3.5 h-3.5" /></button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {activeView === "calendar" && (
            <Card className="bg-white border-slate-200 shadow-sm p-6 rounded-2xl">
              <div className="space-y-4">
                <div className="flex items-center space-x-2 text-slate-800 pb-2 border-b border-slate-100">
                  <CalendarIcon className="w-5 h-5 text-blue-500" />
                  <h3 className="font-bold text-sm">Task Calendar Schedule</h3>
                </div>
                <div className="grid gap-3 pt-2">
                  {tasks.filter(t => t.due_date).map(t => {
                    const pOpt = prioritiesList.find(p => p.name.toLowerCase() === (t.priority || "").toLowerCase()) || { name: t.priority || "medium", color: "#3b82f6" }
                    return (
                      <div key={t.id || t._id} onClick={() => handleOpenEditModal(t)} className="flex items-center justify-between p-3 rounded-xl border border-slate-100 hover:border-blue-200 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition-all">
                        <div className="flex items-center space-x-3 min-w-0">
                          {getTaskTypeIcon(t.task_type)}
                          <div>
                            <p className="text-xs font-bold text-slate-900">{t.title}</p>
                            <span className="text-[10px] text-slate-400 font-medium">Due: {t.due_date} {t.due_time || ""}</span>
                          </div>
                        </div>
                        <span 
                          className="px-2.5 py-0.5 rounded-full border text-[9px] uppercase font-extrabold"
                          style={{ backgroundColor: `${pOpt.color}18`, color: pOpt.color, borderColor: `${pOpt.color}40` }}
                        >
                          {t.priority}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </Card>
          )}
        </>
      )}

      {/* CREATE TASK DRAWER */}
      {isCreateDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-xl bg-white h-screen shadow-2xl flex flex-col relative animate-in slide-in-from-right duration-250 border-l border-slate-200/80">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between shrink-0">
              <h3 className="text-base font-bold text-slate-900 flex items-center">
                <Plus className="w-5 h-5 mr-1.5 text-blue-600" /> Create Workspace Task
              </h3>
              <Button onClick={() => setIsCreateDrawerOpen(false)} variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                <X className="w-4 h-4" />
              </Button>
            </div>

            <form onSubmit={handleCreateTask} className="flex-1 overflow-y-auto pb-36">
              <div className="p-6 space-y-6">
                {/* Title & Type */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="col-span-2 space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Task Title</label>
                    <Input 
                      placeholder="e.g. Implement webhook callbacks" 
                      value={newTitle} 
                      onChange={e => setNewTitle(e.target.value)}
                      required
                      className="h-9 text-xs border-slate-200"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Task Type</label>
                      <button type="button" onClick={() => setNewCustomOptionType("type")} className="text-[9px] text-blue-650 font-bold hover:underline">+ Create Own</button>
                    </div>
                    <CustomSelect value={newType} onChange={setNewType} options={taskTypesList.map(t => ({ value: t.name, label: t.name.toUpperCase() }))} />
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-505 uppercase tracking-wider">Description</label>
                  <textarea 
                    placeholder="Provide details on scope, requirements, or deliverables..." 
                    value={newDesc} 
                    onChange={e => setNewDesc(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2.5 min-h-[90px] focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>

                {/* Dates & Hours */}
                <div className="grid grid-cols-4 gap-3">
                  <div className="space-y-1">
                    <div className="h-4 flex items-center justify-between">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Priority</label>
                      <button type="button" onClick={() => setNewCustomOptionType("priority")} className="text-[9px] text-blue-655 font-bold hover:underline">+ Custom</button>
                    </div>
                    <CustomSelect value={newPriority} onChange={setNewPriority} options={prioritiesList.map(p => ({ value: p.name, label: p.name.toUpperCase() }))} />
                  </div>

                  <div className="space-y-1">
                    <div className="h-4 flex items-center">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Start Date</label>
                    </div>
                    <DatePicker
                      selected={newStartDate ? new Date(newStartDate) : null}
                      onChange={(date: Date | null) => {
                        if (date) {
                          const offset = date.getTimezoneOffset()
                          const localDate = new Date(date.getTime() - (offset * 60 * 1000))
                          setNewStartDate(localDate.toISOString().split("T")[0])
                        } else {
                          setNewStartDate("")
                        }
                      }}
                      dateFormat="yyyy-MM-dd"
                      popperPlacement="bottom-end"
                      className="flex h-9 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 outline-none"
                      placeholderText="YYYY-MM-DD"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="h-4 flex items-center">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Due Date</label>
                    </div>
                    <DatePicker
                      selected={newDueDate ? new Date(newDueDate) : null}
                      onChange={(date: Date | null) => {
                        if (date) {
                          const offset = date.getTimezoneOffset()
                          const localDate = new Date(date.getTime() - (offset * 60 * 1000))
                          setNewDueDate(localDate.toISOString().split("T")[0])
                        } else {
                          setNewDueDate("")
                        }
                      }}
                      dateFormat="yyyy-MM-dd"
                      popperPlacement="bottom-end"
                      className="flex h-9 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 outline-none"
                      placeholderText="YYYY-MM-DD"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="h-4 flex items-center">
                      <label className="text-[10px] font-bold text-slate-505 uppercase tracking-wider">Est. Hours</label>
                    </div>
                    <Input type="number" value={newEstHours} onChange={e => setNewEstHours(Number(e.target.value))} className="h-9 text-xs border-slate-200" />
                  </div>
                </div>

                {/* Member SearchSelect */}
                <div className="p-4 rounded-xl border border-slate-200/70 bg-slate-50/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Assign Members</label>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="sm"
                      onClick={() => setSelectorTarget("members")}
                      className="text-[10px] h-7 border-slate-250 bg-white"
                    >
                      <Users className="w-3.5 h-3.5 mr-1.5 text-slate-500" /> Choose Assignees ({newAssignees.length})
                    </Button>
                  </div>
                  {newAssignees.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {newAssignees.map(uid => {
                        const member = members.find(m => m.user_id === uid)
                        return (
                          <span key={uid} className="inline-flex items-center text-[10px] font-bold bg-white text-slate-700 border border-slate-200/80 rounded-full px-3 py-1 shadow-sm">
                            {member ? member.name : "Member"}
                          </span>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="text-[10px] text-slate-400 italic">No members assigned yet.</p>
                  )}
                </div>

                {/* Connected Resources Selector */}
                <div className="p-4 rounded-xl border border-slate-200/70 bg-slate-50/50 space-y-3">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Connected Resources</label>
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => setSelectorTarget("docs")} className="text-[10px] h-8 border-slate-250 bg-white hover:bg-slate-50">
                      <FileText className="w-3.5 h-3.5 mr-1.5 text-blue-500" /> Choose Docs ({newConnectedDocs.length + newConnectedFolders.length})
                    </Button>

                    <Button type="button" variant="outline" size="sm" onClick={() => setSelectorTarget("assets")} className="text-[10px] h-8 border-slate-250 bg-white hover:bg-slate-50">
                      <Paperclip className="w-3.5 h-3.5 mr-1.5 text-emerald-500" /> Choose Assets ({newConnectedAssets.length})
                    </Button>

                    <Button type="button" variant="outline" size="sm" onClick={() => setSelectorTarget("forms")} className="text-[10px] h-8 border-slate-250 bg-white hover:bg-slate-50">
                      <ClipboardList className="w-3.5 h-3.5 mr-1.5 text-pink-500" /> Choose Forms ({newConnectedForms.length})
                    </Button>

                    <Button type="button" variant="outline" size="sm" onClick={() => setSelectorTarget("qrs")} className="text-[10px] h-8 border-slate-250 bg-white hover:bg-slate-50">
                      <QrCode className="w-3.5 h-3.5 mr-1.5 text-indigo-500" /> Choose QR Codes ({newConnectedQRs.length})
                    </Button>

                    <Button type="button" variant="outline" size="sm" onClick={() => setSelectorTarget("cards")} className="text-[10px] h-8 border-slate-250 bg-white hover:bg-slate-50">
                      <Contact className="w-3.5 h-3.5 mr-1.5 text-purple-500" /> Choose Cards ({newConnectedCards.length})
                    </Button>
                  </div>

                  {(() => {
                    const docs = newConnectedDocs.map(id => documentsList.find(d => (d.id || d._id) === id)).filter(Boolean)
                    const folders = newConnectedFolders.map(id => foldersList.find(f => (f.id || f._id) === id)).filter(Boolean)
                    const assets = newConnectedAssets.map(id => assetsList.find(a => (a.id || a._id) === id)).filter(Boolean)
                    const qrs = newConnectedQRs.map(id => qrsList.find(q => (q.id || q._id) === id)).filter(Boolean)
                    const cards = newConnectedCards.map(id => cardsList.find(c => (c.id || c._id) === id)).filter(Boolean)
                    const forms = newConnectedForms.map(id => formsList.find(f => (f.id || f._id) === id)).filter(Boolean)

                    const allItems = [
                      ...docs.map((d: any) => ({ id: d.id || d._id, type: "document", label: d.title, icon: <FileText className="w-3 h-3 mr-1 text-blue-500" />, style: "bg-blue-50/60 hover:bg-blue-100/80 text-blue-700 border-blue-200/50" })),
                      ...folders.map((f: any) => ({ id: f.id || f._id, type: "folder", label: f.name, icon: <Folder className="w-3 h-3 mr-1 text-amber-500" />, style: "bg-amber-50/60 hover:bg-amber-100/80 text-amber-700 border-amber-200/50" })),
                      ...assets.map((a: any) => ({ id: a.id || a._id, type: "asset", label: a.file_name, icon: <Paperclip className="w-3 h-3 mr-1 text-emerald-500" />, style: "bg-emerald-50/60 hover:bg-emerald-100/80 text-emerald-700 border-emerald-200/50" })),
                      ...qrs.map((q: any) => ({ id: q.id || q._id, type: "qr", label: q.name, icon: <QrCode className="w-3 h-3 mr-1 text-indigo-500" />, style: "bg-indigo-50/60 hover:bg-indigo-100/80 text-indigo-700 border-indigo-200/50" })),
                      ...cards.map((c: any) => ({ id: c.id || c._id, type: "card", label: c.name, icon: <Contact className="w-3 h-3 mr-1 text-purple-500" />, style: "bg-purple-50/60 hover:bg-purple-100/80 text-purple-700 border-purple-200/50" })),
                      ...forms.map((f: any) => ({ id: f.id || f._id, type: "form", label: f.name, icon: <ClipboardList className="w-3 h-3 mr-1 text-pink-500" />, style: "bg-pink-50/60 hover:bg-pink-100/80 text-pink-700 border-pink-200/50" }))
                    ]

                    if (allItems.length === 0) return null

                    return (
                      <div className="pt-2 border-t border-slate-200/50 space-y-1.5">
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Linked Resources (Click to Open/View)</p>
                        <div className="flex flex-wrap gap-1.5">
                          {allItems.map((item, idx) => (
                            <div 
                              key={idx} 
                              onClick={(e) => handleResourceClick(e, item.type, item.id || "")}
                              className={`inline-flex items-center text-[10px] font-semibold px-2.5 py-1 rounded-lg border transition-all cursor-pointer shadow-sm ${item.style}`}
                            >
                              {item.icon}
                              <span>{item.label}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  })()}
                </div>

                {/* Custom Fields */}
                <div className="p-4 rounded-xl border border-slate-200/70 bg-slate-50/50 space-y-4">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Custom Fields</label>
                  {newCustomFields.length > 0 && (
                    <div className="grid grid-cols-2 gap-2 max-h-[120px] overflow-y-auto">
                      {newCustomFields.map((cf, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs p-1.5 bg-white rounded-lg border border-slate-200/60 font-semibold text-slate-800 shadow-sm">
                          <span className="truncate"><span className="text-slate-455 font-bold">{cf.key}:</span> {cf.value}</span>
                          <button type="button" onClick={() => setNewCustomFields(prev => prev.filter((_, i) => i !== idx))} className="text-red-500 hover:bg-red-50 p-1 rounded-md"><Trash className="w-3 h-3" /></button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex space-x-2">
                    <Input placeholder="Key" value={customKeyInput} onChange={e => setCustomKeyInput(e.target.value)} className="h-8 text-xs border-slate-200" />
                    <Input placeholder="Value" value={customValInput} onChange={e => setCustomValInput(e.target.value)} className="h-8 text-xs border-slate-200" />
                    <Button 
                      type="button" 
                      onClick={() => {
                        if (customKeyInput.trim() && customValInput.trim()) {
                          setNewCustomFields(prev => [...prev, { key: customKeyInput.trim(), value: customValInput.trim() }])
                          setCustomKeyInput("")
                          setCustomValInput("")
                        }
                      }} 
                      className="bg-slate-800 text-white hover:bg-slate-900 h-8 text-xs px-3 font-bold"
                    >
                      Add
                    </Button>
                  </div>
                </div>
              </div>

              {/* Fixed drawer footer */}
              <div className="absolute bottom-0 left-0 right-0 p-4 bg-slate-50 border-t border-slate-200/80 flex items-center justify-end space-x-2 shrink-0 z-20 shadow-md">
                <Button type="button" onClick={() => setIsCreateDrawerOpen(false)} variant="outline" size="sm" className="h-9 text-xs">Cancel</Button>
                <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white h-9 text-xs font-bold shadow-md">Create Task</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT/DETAIL TASK DRAWER */}
      {selectedTask && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-xl bg-white h-screen shadow-2xl flex flex-col relative animate-in slide-in-from-right duration-250 border-l border-slate-200/80">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div className="space-y-0.5">
                <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                  {getTaskTypeIcon(editType)}
                  <span>Task Details</span>
                </h3>
                <p className="text-[9px] text-slate-400 font-mono">ID: {selectedTask.id || selectedTask._id}</p>
              </div>
              <Button onClick={() => setSelectedTask(null)} variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                <X className="w-4 h-4" />
              </Button>
            </div>

            <form onSubmit={handleUpdateTask} className="flex-1 overflow-y-auto pb-36">
              <div className="p-6 space-y-6">
                {/* Title & Type */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="col-span-2 space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Task Title</label>
                    <Input value={editTitle} onChange={e => setEditTitle(e.target.value)} required className="h-9 text-xs border-slate-200" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Task Type</label>
                      <button type="button" onClick={() => setNewCustomOptionType("type")} className="text-[9px] text-blue-655 font-bold hover:underline">+ Create Own</button>
                    </div>
                    <CustomSelect value={editType} onChange={setEditType} options={taskTypesList.map(t => ({ value: t.name, label: t.name.toUpperCase() }))} />
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Description</label>
                  <textarea 
                    value={editDesc} 
                    onChange={e => setEditDesc(e.target.value)}
                    placeholder="Provide details on scope or deliverables..."
                    className="w-full text-xs border border-slate-200 rounded-lg p-2.5 min-h-[90px] focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>

                {/* Dates, Priority, Status */}
                <div className="grid grid-cols-4 gap-3">
                  <div className="space-y-1">
                    <div className="h-4 flex items-center">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Status</label>
                    </div>
                    <CustomSelect 
                      value={editStatus} 
                      onChange={async (val) => {
                        setEditStatus(val)
                        if (selectedTask) {
                          const taskId = selectedTask.id || selectedTask._id || ""
                          await handleQuickStatusChange(taskId, val)
                          const userName = getLoggedInUserName()
                          const nowStr = new Date().toISOString()
                          const newLog = {
                            user_name: userName,
                            text: `changed status from "${selectedTask.status}" to "${val}"`,
                            timestamp: nowStr
                          }
                          setEditActivityLog(prev => [...prev, newLog])
                        }
                      }}
                      options={statusOptions} 
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="h-4 flex items-center justify-between">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Priority</label>
                      <button type="button" onClick={() => setNewCustomOptionType("priority")} className="text-[9px] text-blue-655 font-bold hover:underline">+ Custom</button>
                    </div>
                    <CustomSelect value={editPriority} onChange={setEditPriority} options={prioritiesList.map(p => ({ value: p.name, label: p.name.toUpperCase() }))} />
                  </div>

                  <div className="space-y-1">
                    <div className="h-4 flex items-center">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Start Date</label>
                    </div>
                    <DatePicker
                      selected={editStartDate ? new Date(editStartDate) : null}
                      onChange={(date: Date | null) => {
                        if (date) {
                          const offset = date.getTimezoneOffset()
                          const localDate = new Date(date.getTime() - (offset * 60 * 1000))
                          setEditStartDate(localDate.toISOString().split("T")[0])
                        } else {
                          setEditStartDate("")
                        }
                      }}
                      dateFormat="yyyy-MM-dd"
                      popperPlacement="bottom-end"
                      className="flex h-9 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 outline-none"
                      placeholderText="YYYY-MM-DD"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="h-4 flex items-center">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Due Date</label>
                    </div>
                    <DatePicker
                      selected={editDueDate ? new Date(editDueDate) : null}
                      onChange={(date: Date | null) => {
                        if (date) {
                          const offset = date.getTimezoneOffset()
                          const localDate = new Date(date.getTime() - (offset * 60 * 1000))
                          setEditDueDate(localDate.toISOString().split("T")[0])
                        } else {
                          setEditDueDate("")
                        }
                      }}
                      dateFormat="yyyy-MM-dd"
                      popperPlacement="bottom-end"
                      className="flex h-9 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 outline-none"
                      placeholderText="YYYY-MM-DD"
                    />
                  </div>
                </div>

                {/* Estimations & Time Logs */}
                <div className="grid grid-cols-2 gap-3 border-t border-slate-50 pt-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-505 uppercase tracking-wider block">Est. Hours</label>
                    <Input type="number" step="0.1" value={editEstHours} onChange={e => setEditEstHours(Number(e.target.value))} className="h-9 text-xs border-slate-200" />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-505 uppercase tracking-wider block">Logged Hours</label>
                    <Input type="number" step="0.1" value={editActHours} onChange={e => setEditActHours(Number(e.target.value))} className="h-9 text-xs border-slate-200" />
                  </div>
                </div>

                {/* Member SearchSelect */}
                <div className="p-4 rounded-xl border border-slate-200/70 bg-slate-50/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Assign Members</label>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="sm"
                      onClick={() => setSelectorTarget("members")}
                      className="text-[10px] h-7 border-slate-250 bg-white"
                    >
                      <Users className="w-3.5 h-3.5 mr-1.5 text-slate-500" /> Choose Assignees ({editAssignees.length})
                    </Button>
                  </div>
                  {editAssignees.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {editAssignees.map(uid => {
                        const member = members.find(m => m.user_id === uid)
                        return (
                          <span key={uid} className="inline-flex items-center text-[10px] font-bold bg-white text-slate-700 border border-slate-200/80 rounded-full px-3 py-1 shadow-sm">
                            {member ? member.name : "Member"}
                          </span>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="text-[10px] text-slate-400 italic">No members assigned yet.</p>
                  )}
                </div>

                {/* Connected Resources Selector */}
                <div className="p-4 rounded-xl border border-slate-200/70 bg-slate-50/50 space-y-3">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Connected Resources</label>
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => setSelectorTarget("docs")} className="text-[10px] h-8 border-slate-250 bg-white hover:bg-slate-50">
                      <FileText className="w-3.5 h-3.5 mr-1.5 text-blue-500" /> Choose Docs ({editConnectedDocs.length + editConnectedFolders.length})
                    </Button>

                    <Button type="button" variant="outline" size="sm" onClick={() => setSelectorTarget("assets")} className="text-[10px] h-8 border-slate-250 bg-white hover:bg-slate-50">
                      <Paperclip className="w-3.5 h-3.5 mr-1.5 text-emerald-500" /> Choose Assets ({editConnectedAssets.length})
                    </Button>

                    <Button type="button" variant="outline" size="sm" onClick={() => setSelectorTarget("forms")} className="text-[10px] h-8 border-slate-250 bg-white hover:bg-slate-50">
                      <ClipboardList className="w-3.5 h-3.5 mr-1.5 text-pink-500" /> Choose Forms ({editConnectedForms.length})
                    </Button>

                    <Button type="button" variant="outline" size="sm" onClick={() => setSelectorTarget("qrs")} className="text-[10px] h-8 border-slate-250 bg-white hover:bg-slate-50">
                      <QrCode className="w-3.5 h-3.5 mr-1.5 text-indigo-500" /> Choose QR Codes ({editConnectedQRs.length})
                    </Button>

                    <Button type="button" variant="outline" size="sm" onClick={() => setSelectorTarget("cards")} className="text-[10px] h-8 border-slate-250 bg-white hover:bg-slate-50">
                      <Contact className="w-3.5 h-3.5 mr-1.5 text-purple-500" /> Choose Cards ({editConnectedCards.length})
                    </Button>
                  </div>

                  {(() => {
                    const docs = editConnectedDocs.map(id => documentsList.find(d => (d.id || d._id) === id)).filter(Boolean)
                    const folders = editConnectedFolders.map(id => foldersList.find(f => (f.id || f._id) === id)).filter(Boolean)
                    const assets = editConnectedAssets.map(id => assetsList.find(a => (a.id || a._id) === id)).filter(Boolean)
                    const qrs = editConnectedQRs.map(id => qrsList.find(q => (q.id || q._id) === id)).filter(Boolean)
                    const cards = editConnectedCards.map(id => cardsList.find(c => (c.id || c._id) === id)).filter(Boolean)
                    const forms = editConnectedForms.map(id => formsList.find(f => (f.id || f._id) === id)).filter(Boolean)

                    const allItems = [
                      ...docs.map((d: any) => ({ id: d.id || d._id, type: "document", label: d.title, icon: <FileText className="w-3 h-3 mr-1 text-blue-500" />, style: "bg-blue-50/60 hover:bg-blue-100/80 text-blue-700 border-blue-200/50" })),
                      ...folders.map((f: any) => ({ id: f.id || f._id, type: "folder", label: f.name, icon: <Folder className="w-3 h-3 mr-1 text-amber-500" />, style: "bg-amber-50/60 hover:bg-amber-100/80 text-amber-700 border-amber-200/50" })),
                      ...assets.map((a: any) => ({ id: a.id || a._id, type: "asset", label: a.file_name, icon: <Paperclip className="w-3 h-3 mr-1 text-emerald-500" />, style: "bg-emerald-50/60 hover:bg-emerald-100/80 text-emerald-700 border-emerald-200/50" })),
                      ...qrs.map((q: any) => ({ id: q.id || q._id, type: "qr", label: q.name, icon: <QrCode className="w-3 h-3 mr-1 text-indigo-500" />, style: "bg-indigo-50/60 hover:bg-indigo-100/80 text-indigo-700 border-indigo-200/50" })),
                      ...cards.map((c: any) => ({ id: c.id || c._id, type: "card", label: c.name, icon: <Contact className="w-3 h-3 mr-1 text-purple-500" />, style: "bg-purple-50/60 hover:bg-purple-100/80 text-purple-700 border-purple-200/50" })),
                      ...forms.map((f: any) => ({ id: f.id || f._id, type: "form", label: f.name, icon: <ClipboardList className="w-3 h-3 mr-1 text-pink-500" />, style: "bg-pink-50/60 hover:bg-pink-100/80 text-pink-700 border-pink-200/50" }))
                    ]

                    if (allItems.length === 0) return null

                    return (
                      <div className="pt-2 border-t border-slate-200/50 space-y-1.5">
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Linked Resources (Click to Open/View)</p>
                        <div className="flex flex-wrap gap-1.5">
                          {allItems.map((item, idx) => (
                            <div 
                              key={idx} 
                              onClick={(e) => handleResourceClick(e, item.type, item.id || "")}
                              className={`inline-flex items-center text-[10px] font-semibold px-2.5 py-1 rounded-lg border transition-all cursor-pointer shadow-sm ${item.style}`}
                            >
                              {item.icon}
                              <span>{item.label}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  })()}
                </div>

                {/* Subtask Checklist Widget */}
                <div className="p-4 rounded-xl border border-slate-200/70 bg-slate-50/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold text-slate-505 uppercase tracking-wider flex items-center">
                      <ListTodo className="w-3.5 h-3.5 mr-1 text-slate-400" /> Subtask Checklist
                    </label>
                    <span className="text-[10px] font-bold text-slate-400 bg-white border border-slate-200 px-2 py-0.5 rounded-full shadow-sm">
                      {editChecklists.filter(i => i.done).length} / {editChecklists.length} done
                    </span>
                  </div>

                  {editChecklists.length > 0 && (
                    <div className="space-y-2 max-h-[160px] overflow-y-auto bg-white p-2 rounded-lg border border-slate-200/60 shadow-sm">
                      {editChecklists.map(item => (
                        <div key={item.id} className="flex items-center justify-between text-xs py-1 group">
                          <label className="flex items-center space-x-2.5 cursor-pointer select-none flex-1 truncate">
                            <input type="checkbox" checked={item.done} onChange={() => handleToggleChecklistItem(item.id)} className="rounded border-slate-350 text-blue-600 focus:ring-blue-500" />
                            <span className={`truncate ${item.done ? "line-through text-slate-400 font-medium" : "text-slate-800 font-bold"}`}>{item.title}</span>
                          </label>
                          <button type="button" onClick={() => handleRemoveChecklistItem(item.id)} className="text-slate-350 hover:text-red-500 p-0.5 rounded opacity-0 group-hover:opacity-100 transition-all"><Trash className="w-3.5 h-3.5" /></button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex space-x-2">
                    <Input placeholder="Add subtask item..." value={newChecklistItemTitle} onChange={e => setNewChecklistItemTitle(e.target.value)} className="h-8 text-xs border-slate-200" onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); handleAddChecklistItem() } }} />
                    <Button type="button" onClick={handleAddChecklistItem} className="bg-slate-800 hover:bg-slate-900 text-white h-8 text-xs px-3 font-semibold">Add</Button>
                  </div>
                </div>

                {/* Custom Fields */}
                <div className="p-4 rounded-xl border border-slate-200/70 bg-slate-50/50 space-y-4">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Custom Fields</label>
                  {editCustomFields.length > 0 && (
                    <div className="grid grid-cols-2 gap-2 max-h-[120px] overflow-y-auto">
                      {editCustomFields.map((cf, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs p-1.5 bg-white rounded-lg border border-slate-200/60 font-semibold text-slate-800 shadow-sm">
                          <span className="truncate"><span className="text-slate-455 font-bold">{cf.key}:</span> {cf.value}</span>
                          <button type="button" onClick={() => setEditCustomFields(prev => prev.filter((_, i) => i !== idx))} className="text-red-500 hover:bg-red-50 p-1 rounded-md"><Trash className="w-3 h-3" /></button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex space-x-2">
                    <Input placeholder="Key" value={customKeyInput} onChange={e => setCustomKeyInput(e.target.value)} className="h-8 text-xs border-slate-200" />
                    <Input placeholder="Value" value={customValInput} onChange={e => setCustomValInput(e.target.value)} className="h-8 text-xs border-slate-200" />
                    <Button 
                      type="button" 
                      onClick={() => {
                        if (customKeyInput.trim() && customValInput.trim()) {
                          setEditCustomFields(prev => [...prev, { key: customKeyInput.trim(), value: customValInput.trim() }])
                          setCustomKeyInput("")
                          setCustomValInput("")
                        }
                      }} 
                      className="bg-slate-800 text-white hover:bg-slate-900 h-8 text-xs px-3 font-bold"
                    >
                      Add
                    </Button>
                  </div>
                </div>

                {/* Audit & Activity Logs */}
                <div className="p-4 rounded-xl border border-slate-200/70 bg-slate-50/50 space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center">
                      <History className="w-3.5 h-3.5 mr-1.5 text-slate-400" /> Activity History & Updates
                  </label>
                    <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200/40 text-[9px] font-bold">
                      <button type="button" onClick={() => setActivityTab("all")} className={`px-2 py-0.5 rounded transition-all ${activityTab === "all" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500"}`}>All</button>
                      <button type="button" onClick={() => setActivityTab("work")} className={`px-2 py-0.5 rounded transition-all ${activityTab === "work" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500"}`}>Work</button>
                      <button type="button" onClick={() => setActivityTab("status")} className={`px-2 py-0.5 rounded transition-all ${activityTab === "status" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500"}`}>Statuses</button>
                      <button type="button" onClick={() => setActivityTab("edits")} className={`px-2 py-0.5 rounded transition-all ${activityTab === "edits" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500"}`}>Edits</button>
                    </div>
                  </div>
                  
                  {getFilteredLogs().length > 0 ? (
                    <div className="space-y-3 max-h-[220px] overflow-y-auto p-3 bg-white rounded-lg border border-slate-200/60 shadow-inner">
                      {getFilteredLogs().map((log, idx) => {
                        const isManualPost = !log.text.startsWith("edited task name") && 
                                             !log.text.startsWith("edited description") && 
                                             !log.text.startsWith("changed status") && 
                                             !log.text.startsWith("edited priority") && 
                                             !log.text.startsWith("edited task type") && 
                                             !log.text.startsWith("edited task assignees") && 
                                             !log.text.startsWith("edited connected") && 
                                             !log.text.startsWith("created the task")

                        const isStatusChange = log.text.includes("changed status")

                        return (
                          <div key={idx} className="text-xs space-y-0.5 border-b border-slate-50 pb-2 last:border-0 last:pb-0">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-800 flex items-center">
                                {isManualPost ? (
                                  <MessageSquare className="w-3 h-3 mr-1 text-blue-500 shrink-0" />
                                ) : isStatusChange ? (
                                  <Activity className="w-3 h-3 mr-1 text-amber-500 shrink-0" />
                                ) : (
                                  <Settings className="w-3 h-3 mr-1 text-purple-500 shrink-0" />
                                )}
                                {log.user_name}
                              </span>
                              <span className="text-[10px] text-slate-400 font-medium">{new Date(log.timestamp).toLocaleString()}</span>
                            </div>
                            <p className="text-slate-550 pl-4">{isManualPost ? `posted: "${log.text}"` : log.text}</p>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="text-[10px] text-slate-400 italic">No updates in this tab.</p>
                  )}

                  <div className="flex space-x-2 pt-1 border-t border-slate-200/50">
                    <Input 
                      placeholder="What are you currently doing on this task right now?"
                      value={newActivityText}
                      onChange={e => setNewActivityText(e.target.value)}
                      className="h-8 text-xs border-slate-200 flex-1"
                    />
                    <Button 
                      type="button" 
                      onClick={handlePostActivityUpdate}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-bold h-8 text-xs px-3"
                    >
                      Post Status
                    </Button>
                  </div>
                </div>
              </div>

              {/* FIXED DRAWER BASE FOOTER */}
              <div className="absolute bottom-0 left-0 right-0 p-4 bg-slate-50 border-t border-slate-200/80 flex items-center justify-between shrink-0 z-20 shadow-md">
                <Button 
                  type="button" 
                  onClick={() => {
                    const taskId = selectedTask.id || selectedTask._id || ""
                    handleDeleteTask(taskId)
                  }} 
                  variant="outline" 
                  size="sm" 
                  className="h-9 text-xs text-red-650 hover:bg-red-50 hover:text-red-750 border-red-200 font-bold"
                >
                  <Trash className="w-3.5 h-3.5 mr-1.5" /> Delete Task
                </Button>
                
                <div className="flex items-center space-x-2">
                  <Button type="button" onClick={() => setSelectedTask(null)} variant="outline" size="sm" className="h-9 text-xs">
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white h-9 text-xs font-bold shadow-md">
                    Save Changes
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SEARCHABLE SELECTOR POPUPS */}
      {selectorTarget && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
          <Card className="max-w-md w-full bg-white shadow-2xl border border-slate-200/80 rounded-2xl max-h-[80vh] flex flex-col">
            <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-slate-100 shrink-0">
              <CardTitle className="text-sm font-bold text-slate-900">
                Choose {selectorTarget === "docs" ? "Documents & Folders" : selectorTarget.toUpperCase()}
              </CardTitle>
              <Button onClick={() => { setSelectorTarget(null); setSelectorSearchQuery(""); setShowSelectedOnly(false) }} variant="ghost" size="icon" className="h-7 w-7 rounded-full">
                <X className="w-3.5 h-3.5" />
              </Button>
            </CardHeader>
            <div className="p-4 border-b border-slate-50 shrink-0 space-y-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
                <Input 
                  placeholder={`Search ${selectorTarget}...`} 
                  value={selectorSearchQuery}
                  onChange={e => setSelectorSearchQuery(e.target.value)}
                  className="pl-9 h-9 text-xs"
                />
              </div>
              <div className="flex items-center space-x-2">
                <input 
                  type="checkbox" 
                  id="showSelectedOnly" 
                  checked={showSelectedOnly} 
                  onChange={e => setShowSelectedOnly(e.target.checked)} 
                  className="rounded text-blue-600 focus:ring-blue-500 h-3.5 w-3.5" 
                />
                <label htmlFor="showSelectedOnly" className="text-[10px] font-bold text-slate-500 cursor-pointer select-none">
                  Show Chosen Only
                </label>
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-2 font-semibold text-xs text-slate-700">
              {/* Members/Assignees Searchable List */}
              {selectorTarget === "members" && (
                <div className="space-y-1">
                  {members
                    .filter(m => m.name.toLowerCase().includes(selectorSearchQuery.toLowerCase()))
                    .filter(m => {
                      if (!showSelectedOnly) return true
                      return selectedTask ? editAssignees.includes(m.user_id) : newAssignees.includes(m.user_id)
                    })
                    .map(m => {
                      const isChecked = selectedTask ? editAssignees.includes(m.user_id) : newAssignees.includes(m.user_id)
                      return (
                        <label key={m.user_id} className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer select-none block">
                          <input 
                            type="checkbox" 
                            checked={isChecked}
                            onChange={() => {
                              if (selectedTask) handleToggleSelection(editAssignees, setEditAssignees, m.user_id)
                              else handleToggleSelection(newAssignees, setNewAssignees, m.user_id)
                            }}
                            className="rounded text-blue-600 focus:ring-blue-500"
                          />
                          <User className="w-4 h-4 text-slate-500 shrink-0" />
                          <span className="truncate">{m.name}</span>
                        </label>
                      )
                    })}
                </div>
              )}

              {/* Documents & Doc Folders Selector */}
              {selectorTarget === "docs" && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <p className="text-[9px] font-bold text-slate-405 uppercase tracking-wider">Folders</p>
                    {foldersList
                      .filter(f => f.name.toLowerCase().includes(selectorSearchQuery.toLowerCase()))
                      .filter(f => {
                        if (!showSelectedOnly) return true
                        const fid = f.id || f._id || ""
                        return selectedTask ? editConnectedFolders.includes(fid) : newConnectedFolders.includes(fid)
                      })
                      .map(f => {
                        const fid = f.id || f._id || ""
                        const isChecked = selectedTask ? editConnectedFolders.includes(fid) : newConnectedFolders.includes(fid)
                        return (
                          <label key={fid} className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer select-none block">
                            <input 
                              type="checkbox" 
                              checked={isChecked}
                              onChange={() => {
                                if (selectedTask) handleToggleSelection(editConnectedFolders, setEditConnectedFolders, fid)
                                else handleToggleSelection(newConnectedFolders, setNewConnectedFolders, fid)
                              }}
                              className="rounded text-blue-600 focus:ring-blue-500"
                            />
                            <Folder className="w-4 h-4 text-amber-500 shrink-0" />
                            <span className="truncate">{f.name}</span>
                          </label>
                        )
                      })}
                  </div>
                  <div className="space-y-1.5 border-t border-slate-50 pt-3">
                    <p className="text-[9px] font-bold text-slate-450 uppercase tracking-wider">Notes / Documents</p>
                    {documentsList
                      .filter(d => d.title.toLowerCase().includes(selectorSearchQuery.toLowerCase()))
                      .filter(d => {
                        if (!showSelectedOnly) return true
                        const docId = d.id || d._id || ""
                        return selectedTask ? editConnectedDocs.includes(docId) : newConnectedDocs.includes(docId)
                      })
                      .map(d => {
                        const docId = d.id || d._id || ""
                        const isChecked = selectedTask ? editConnectedDocs.includes(docId) : newConnectedDocs.includes(docId)
                        return (
                          <label key={docId} className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer select-none block">
                            <input 
                              type="checkbox" 
                              checked={isChecked}
                              onChange={() => {
                                if (selectedTask) handleToggleSelection(editConnectedDocs, setEditConnectedDocs, docId)
                                else handleToggleSelection(newConnectedDocs, setNewConnectedDocs, docId)
                              }}
                              className="rounded text-blue-600"
                            />
                            <FileText className="w-4 h-4 text-blue-500 shrink-0" />
                            <span className="truncate">{d.title}</span>
                          </label>
                        )
                      })}
                  </div>
                </div>
              )}

              {/* Assets Selector */}
              {selectorTarget === "assets" && (
                <div className="space-y-1">
                  {assetsList
                    .filter(a => a.file_name.toLowerCase().includes(selectorSearchQuery.toLowerCase()))
                    .filter(a => {
                      if (!showSelectedOnly) return true
                      const assetId = a.id || a._id || ""
                      return selectedTask ? editConnectedAssets.includes(assetId) : newConnectedAssets.includes(assetId)
                    })
                    .map(a => {
                      const assetId = a.id || a._id || ""
                      const isChecked = selectedTask ? editConnectedAssets.includes(assetId) : newConnectedAssets.includes(assetId)
                      return (
                        <label key={assetId} className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer select-none block">
                          <input 
                            type="checkbox" 
                            checked={isChecked}
                            onChange={() => {
                              if (selectedTask) handleToggleSelection(editConnectedAssets, setEditConnectedAssets, assetId)
                              else handleToggleSelection(newConnectedAssets, setNewConnectedAssets, assetId)
                            }}
                            className="rounded text-blue-600 focus:ring-blue-500"
                          />
                          <Paperclip className="w-4 h-4 text-emerald-500 shrink-0" />
                          <span className="truncate">{a.file_name}</span>
                        </label>
                      )
                    })}
                </div>
              )}

              {/* Forms Selector */}
              {selectorTarget === "forms" && (
                <div className="space-y-1">
                  {formsList
                    .filter(f => f.name.toLowerCase().includes(selectorSearchQuery.toLowerCase()))
                    .filter(f => {
                      if (!showSelectedOnly) return true
                      const formId = f.id || f._id || ""
                      return selectedTask ? editConnectedForms.includes(formId) : newConnectedForms.includes(formId)
                    })
                    .map(f => {
                      const formId = f.id || f._id || ""
                      const isChecked = selectedTask ? editConnectedForms.includes(formId) : newConnectedForms.includes(formId)
                      return (
                        <label key={formId} className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer select-none block">
                          <input 
                            type="checkbox" 
                            checked={isChecked}
                            onChange={() => {
                              if (selectedTask) handleToggleSelection(editConnectedForms, setEditConnectedForms, formId)
                              else handleToggleSelection(newConnectedForms, setNewConnectedForms, formId)
                            }}
                            className="rounded text-blue-600 focus:ring-blue-500"
                          />
                          <ClipboardList className="w-4 h-4 text-pink-500 shrink-0" />
                          <span className="truncate">{f.name}</span>
                        </label>
                      )
                    })}
                </div>
              )}

              {/* QR Codes Selector */}
              {selectorTarget === "qrs" && (
                <div className="space-y-1">
                  {qrsList
                    .filter(q => q.name.toLowerCase().includes(selectorSearchQuery.toLowerCase()))
                    .filter(q => {
                      if (!showSelectedOnly) return true
                      const qrId = q.id || q._id || ""
                      return selectedTask ? editConnectedQRs.includes(qrId) : newConnectedQRs.includes(qrId)
                    })
                    .map(q => {
                      const qrId = q.id || q._id || ""
                      const isChecked = selectedTask ? editConnectedQRs.includes(qrId) : newConnectedQRs.includes(qrId)
                      return (
                        <label key={qrId} className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer select-none block">
                          <input 
                            type="checkbox" 
                            checked={isChecked}
                            onChange={() => {
                              if (selectedTask) handleToggleSelection(editConnectedQRs, setEditConnectedQRs, qrId)
                              else handleToggleSelection(newConnectedQRs, setNewConnectedQRs, qrId)
                            }}
                            className="rounded text-blue-600 focus:ring-blue-500"
                          />
                          <QrCode className="w-4 h-4 text-indigo-500 shrink-0" />
                          <span className="truncate">{q.name}</span>
                        </label>
                      )
                    })}
                </div>
              )}

              {/* Business Cards Selector */}
              {selectorTarget === "cards" && (
                <div className="space-y-1">
                  {cardsList
                    .filter(c => c.name.toLowerCase().includes(selectorSearchQuery.toLowerCase()))
                    .filter(c => {
                      if (!showSelectedOnly) return true
                      const cardId = c.id || c._id || ""
                      return selectedTask ? editConnectedCards.includes(cardId) : newConnectedCards.includes(cardId)
                    })
                    .map(c => {
                      const cardId = c.id || c._id || ""
                      const isChecked = selectedTask ? editConnectedCards.includes(cardId) : newConnectedCards.includes(cardId)
                      return (
                        <label key={cardId} className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer select-none block">
                          <input 
                            type="checkbox" 
                            checked={isChecked}
                            onChange={() => {
                              if (selectedTask) handleToggleSelection(editConnectedCards, setEditConnectedCards, cardId)
                              else handleToggleSelection(newConnectedCards, setNewConnectedCards, cardId)
                            }}
                            className="rounded text-blue-600 focus:ring-blue-500"
                          />
                          <Contact className="w-4 h-4 text-purple-500 shrink-0" />
                          <span className="truncate">{c.name}</span>
                        </label>
                      )
                    })}
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-100 flex justify-end shrink-0">
              <Button onClick={() => { setSelectorTarget(null); setSelectorSearchQuery(""); setShowSelectedOnly(false) }} className="bg-blue-600 text-white hover:bg-blue-700 h-8 text-xs font-bold px-4">
                Apply Selection
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* DYNAMIC OPTION CREATOR POPUP */}
      {newCustomOptionType && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <Card className="max-w-sm w-full bg-white dark:bg-zinc-950 shadow-2xl border border-slate-200 dark:border-zinc-800 rounded-2xl overflow-hidden">
            <CardHeader className="pb-3 border-b border-slate-100 dark:border-zinc-800 flex flex-row items-center justify-between font-bold text-xs">
              <CardTitle className="text-xs font-bold text-slate-900 dark:text-zinc-100">
                Create Custom {newCustomOptionType === "priority" ? "Priority" : "Task Type"}
              </CardTitle>
              <button onClick={() => { setNewCustomOptionType(null); setCustomOptionValue(""); setCustomOptionColor("#3b82f6") }} className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200"><X className="w-4 h-4" /></button>
            </CardHeader>
            <form onSubmit={handleAddNewOption}>
              <CardContent className="p-4 space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider block">Option Name</label>
                  <Input 
                    placeholder={newCustomOptionType === "priority" ? "e.g. blockers" : "e.g. design_review"}
                    value={customOptionValue}
                    onChange={e => setCustomOptionValue(e.target.value)}
                    required
                    className="h-9 text-xs dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-100"
                  />
                </div>

                {/* Color Selection */}
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider block">Select Badge Color</label>
                  <div className="flex flex-wrap gap-2 items-center">
                    {[
                      "#3b82f6", "#ef4444", "#f59e0b", "#10b981", 
                      "#a855f7", "#ec4899", "#06b6d4", "#6366f1", 
                      "#f97316", "#64748b"
                    ].map(hex => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setCustomOptionColor(hex)}
                        className={`w-6 h-6 rounded-full border-2 transition-all ${customOptionColor === hex ? "border-slate-900 dark:border-white scale-110 shadow-sm" : "border-transparent opacity-80 hover:opacity-100"}`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                    <div className="relative flex items-center ml-1">
                      <input 
                        type="color" 
                        value={customOptionColor} 
                        onChange={e => setCustomOptionColor(e.target.value)}
                        className="w-6 h-6 rounded cursor-pointer border-none bg-transparent p-0"
                        title="Choose custom color"
                      />
                    </div>
                  </div>
                </div>

                {/* Live Preview */}
                {customOptionValue.trim() && (
                  <div className="p-3 bg-slate-50 dark:bg-zinc-900 rounded-xl border border-slate-200/60 dark:border-zinc-800 space-y-1">
                    <span className="text-[9px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider block">Preview Badge</span>
                    <span 
                      className="inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border uppercase tracking-wider shadow-xs"
                      style={{ backgroundColor: `${customOptionColor}20`, color: customOptionColor, borderColor: `${customOptionColor}50` }}
                    >
                      {customOptionValue.trim()}
                    </span>
                  </div>
                )}

                <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
                  <Button type="button" variant="outline" size="sm" onClick={() => { setNewCustomOptionType(null); setCustomOptionValue(""); setCustomOptionColor("#3b82f6") }} className="h-8 text-[11px] border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300">Cancel</Button>
                  <Button type="submit" className="bg-blue-600 text-white hover:bg-blue-700 h-8 text-[11px] font-bold shadow-sm">Save Option</Button>
                </div>
              </CardContent>
            </form>
          </Card>
        </div>
      )}
    </div>
  )
}

function TaskCard({ 
  task, members, documentsList, foldersList, assetsList, qrsList, cardsList, formsList,
  onQuickStatusChange, onDelete, onOpenEdit, getTaskTypeIcon, prioritiesList = [], taskTypesList = []
}: any) {
  
  const connectedDocs = (task.connected_document_ids || []).map((id: string) => {
    return documentsList.find((d: any) => (d.id || d._id) === id)
  }).filter(Boolean)

  const connectedFolders = (task.connected_folder_ids || []).map((id: string) => {
    return foldersList.find((f: any) => (f.id || f._id) === id)
  }).filter(Boolean)

  const connectedAssets = (task.connected_asset_ids || []).map((id: string) => {
    return assetsList.find((a: any) => (a.id || a._id) === id)
  }).filter(Boolean)

  const connectedQRs = (task.connected_qr_ids || []).map((id: string) => {
    return qrsList.find((q: any) => (q.id || q._id) === id)
  }).filter(Boolean)

  const connectedCards = (task.connected_card_ids || []).map((id: string) => {
    return cardsList.find((c: any) => (c.id || c._id) === id)
  }).filter(Boolean)

  const connectedForms = (task.connected_form_ids || []).map((id: string) => {
    return formsList.find((f: any) => (f.id || f._id) === id)
  }).filter(Boolean)

  const assignees = (task.assigned_to_user_ids || (task.assigned_to_user_id ? [task.assigned_to_user_id] : [])).map((id: string) => {
    return members.find((m: any) => m.user_id === id)
  }).filter(Boolean)

  const checklists = task.checklists || []
  const doneChecklists = checklists.filter((i: any) => i.done).length

  const token = localStorage.getItem("token")

  const handleResourceClick = (e: React.MouseEvent, type: string, id: string) => {
    e.stopPropagation()
    if (type === "document") {
      window.location.href = `/documents?docId=${id}`
    } else if (type === "folder") {
      window.location.href = `/assets`
    } else if (type === "asset") {
      window.open(`${import.meta.env.VITE_API_URL}/storage/download/public/${id}?token=${token}`, "_blank")
    } else if (type === "qr") {
      window.location.href = `/qrcodes`
    } else if (type === "card") {
      window.location.href = `/cards`
    } else if (type === "form") {
      window.location.href = `/forms`
    }
  }

  const priorityOpt = (prioritiesList || []).find((p: any) => p.name.toLowerCase() === (task.priority || "").toLowerCase()) || { name: task.priority || "medium", color: "#3b82f6" }
  const typeOpt = (taskTypesList || []).find((t: any) => t.name.toLowerCase() === (task.task_type || "").toLowerCase()) || { name: task.task_type || "task", color: "#3b82f6" }

  return (
    <Card 
      onClick={() => onOpenEdit(task)}
      className="border-slate-200 shadow-sm bg-white dark:bg-zinc-950 hover:border-slate-355 transition-all cursor-pointer relative hover:shadow-md rounded-xl"
    >
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-2">
            <span 
              className="text-[9px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wider flex items-center space-x-1"
              style={{ backgroundColor: `${typeOpt.color}18`, color: typeOpt.color, borderColor: `${typeOpt.color}40` }}
            >
              {getTaskTypeIcon(task.task_type)}
              <span>{task.task_type}</span>
            </span>
            <span 
              className="text-[9px] font-bold px-2.5 py-0.5 rounded-full border uppercase tracking-wider"
              style={{ backgroundColor: `${priorityOpt.color}18`, color: priorityOpt.color, borderColor: `${priorityOpt.color}40` }}
            >
              {task.priority}
            </span>
          </div>
          <div className="flex items-center space-x-1" onClick={e => e.stopPropagation()}>
            <button 
              onClick={() => onDelete(task.id || task._id)}
              className="p-1 hover:bg-red-50/50 rounded text-slate-400 hover:text-red-650 transition-colors"
            >
              <Trash className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <p className="text-xs font-bold text-slate-900 leading-snug">{task.title}</p>
          {task.description && (
            <p className="text-[11px] text-slate-500 whitespace-pre-line truncate max-h-12">{task.description}</p>
          )}
        </div>

        {checklists.length > 0 && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[9px] text-slate-450 font-bold">
              <span>CHECKLIST PROGRESS</span>
              <span>{Math.round((doneChecklists / checklists.length) * 100)}%</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-1">
              <div className="bg-blue-600 h-1 rounded-full transition-all" style={{ width: `${(doneChecklists / checklists.length) * 100}%` }} />
            </div>
          </div>
        )}

        {(() => {
          const allItems = [
            ...connectedDocs.map((d: any) => ({ id: d.id || d._id, type: "document", label: d.title, icon: <FileText className="w-2.5 h-2.5 mr-0.5 shrink-0" />, color: "bg-blue-50/50 hover:bg-blue-100 text-blue-700 border-blue-100/50" })),
            ...connectedFolders.map((f: any) => ({ id: f.id || f._id, type: "folder", label: f.name, icon: <Folder className="w-2.5 h-2.5 mr-0.5 shrink-0" />, color: "bg-amber-50/50 hover:bg-amber-100 text-amber-700 border-amber-100/50" })),
            ...connectedAssets.map((a: any) => ({ id: a.id || a._id, type: "asset", label: a.file_name, icon: <Paperclip className="w-2.5 h-2.5 mr-0.5 shrink-0" />, color: "bg-emerald-50/50 hover:bg-emerald-100 text-emerald-700 border-emerald-100/50" })),
            ...connectedQRs.map((q: any) => ({ id: q.id || q._id, type: "qr", label: q.name, icon: <QrCode className="w-2.5 h-2.5 mr-0.5 shrink-0" />, color: "bg-indigo-50/50 hover:bg-indigo-100 text-indigo-700 border-indigo-100/50" })),
            ...connectedCards.map((c: any) => ({ id: c.id || c._id, type: "card", label: c.name, icon: <Contact className="w-2.5 h-2.5 mr-0.5 shrink-0" />, color: "bg-purple-50/50 hover:bg-purple-100 text-purple-700 border-purple-100/50" })),
            ...connectedForms.map((f: any) => ({ id: f.id || f._id, type: "form", label: f.name, icon: <ClipboardList className="w-2.5 h-2.5 mr-0.5 shrink-0" />, color: "bg-pink-50/50 hover:bg-pink-100 text-pink-700 border-pink-100/50" }))
          ]

          if (allItems.length === 0) return null

          const visibleItems = allItems.slice(0, 3)
          const remainingCount = allItems.length - 3

          return (
            <div className="space-y-1.5 pt-1.5 border-t border-slate-50">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Connected Resources</p>
              <div className="flex flex-wrap gap-1">
                {visibleItems.map((item, idx) => (
                  <div 
                    key={idx} 
                    onClick={(e) => handleResourceClick(e, item.type, item.id || "")} 
                    className={`inline-flex items-center text-[9px] font-semibold px-1.5 py-0.5 rounded border truncate max-w-[125px] transition-all cursor-pointer ${item.color}`}
                  >
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </div>
                ))}
                {remainingCount > 0 && (
                  <button 
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onOpenEdit(task) // Trigger opening task sidebar drawer for full visibility
                    }}
                    className="inline-flex items-center text-[9px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded border border-slate-200 transition-all"
                  >
                    +{remainingCount} more
                  </button>
                )}
              </div>
            </div>
          )
        })()}

        {(task.due_date || task.start_date) && (
          <div className="flex flex-wrap gap-1">
            {task.start_date && (
              <div className="flex items-center text-[10px] font-semibold text-slate-550 bg-slate-50 px-2 py-0.5 rounded w-fit border border-slate-100">
                <CalendarIcon className="w-3 h-3 text-slate-400 mr-1 shrink-0" />
                <span>Start: {task.start_date}</span>
              </div>
            )}
            {task.due_date && (
              <div className="flex items-center text-[10px] font-semibold text-slate-550 bg-slate-50 px-2 py-0.5 rounded w-fit border border-slate-100">
                <CalendarIcon className="w-3 h-3 text-slate-400 mr-1 shrink-0" />
                <span>Due: {task.due_date} {task.due_time || ""}</span>
              </div>
            )}
          </div>
        )}

        <div className="border-t border-slate-50 pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2" onClick={e => e.stopPropagation()}>
          <div className="flex items-center -space-x-1.5 overflow-hidden">
            {assignees.length === 0 ? (
              <span className="text-[10px] text-slate-400 italic">Unassigned</span>
            ) : (
              assignees.slice(0, 4).map((assignee: any) => (
                <div 
                  key={assignee.user_id} 
                  title={assignee.name}
                  className="h-5 w-5 rounded-full border border-white bg-slate-100 flex items-center justify-center text-[9px] font-bold text-slate-600 overflow-hidden"
                >
                  <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${assignee.name}`} alt={assignee.name} />
                </div>
              ))
            )}
            {assignees.length > 4 && (
              <div className="h-5 w-5 rounded-full border border-white bg-slate-200 flex items-center justify-center text-[8px] font-bold text-slate-600">
                +{assignees.length - 4}
              </div>
            )}
          </div>

          <CustomSelect
            value={task.status}
            onChange={(val) => onQuickStatusChange(task.id || task._id, val)}
            options={[
              { value: "todo", label: "Todo" },
              { value: "in_progress", label: "In Progress" },
              { value: "done", label: "Done" }
            ]}
            className="max-w-[120px] h-7 text-[10px]"
          />
        </div>
      </CardContent>
    </Card>
  )
}
