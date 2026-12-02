import { useEffect, useState } from "react"
import { Link, useNavigate, useOutletContext } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { CustomSelect } from "@/components/ui/select"
import { appAlert, appConfirm } from "@/components/ui/popup"
import { 
  Mail, 
  Send, 
  Plus, 
  Users, 
  Upload, 
  FileSpreadsheet, 
  CheckCircle2, 
  Trash2, 
  Eye, 
  Loader2,
  Receipt,
  Settings2,
  Clock,
  Repeat,
  ArrowRightLeft,
  FolderOpen,
  AlertCircle
} from "lucide-react"

export default function EmailCampaignsPage() {
  const navigate = useNavigate()
  const { setHeaderActions } = useOutletContext<any>()
  const workspaceId = localStorage.getItem("workspaceId")

  useEffect(() => {
    setHeaderActions(
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          onClick={() => navigate("/settings")}
          className="h-8 text-xs flex items-center gap-1.5"
        >
          <Settings2 className="w-3.5 h-3.5" /> Email Channels
        </Button>
        <Button
          onClick={() => navigate("/emails/campaigns/new")}
          className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 shadow-sm h-8 text-xs font-semibold"
        >
          <Plus className="w-3.5 h-3.5" /> New Bulk Campaign
        </Button>
      </div>
    )
    return () => setHeaderActions(null)
  }, [setHeaderActions, navigate])

  const [activeTab, setActiveTab] = useState<"campaigns" | "audience">("campaigns")
  const [campaigns, setCampaigns] = useState<any[]>([])
  const [recipients, setRecipients] = useState<any[]>([])
  const [groups, setGroups] = useState<{ group: string; count: number }[]>([])
  const [selectedGroupFilter, setSelectedGroupFilter] = useState<string>("all")
  const [loading, setLoading] = useState(true)

  // Modals & Forms
  const [showAddContact, setShowAddContact] = useState(false)
  const [showBulkImport, setShowBulkImport] = useState(false)
  const [bulkCsvText, setBulkCsvText] = useState("")
  const [bulkGroup, setBulkGroup] = useState("General")
  const [newContact, setNewContact] = useState({ name: "", email: "", company: "", phone: "", group: "General" })
  const [addContactError, setAddContactError] = useState<string | null>(null)
  
  // Move Group modal
  const [movingContact, setMovingContact] = useState<any | null>(null)
  const [targetGroupInput, setTargetGroupInput] = useState("")
  const [moveContactError, setMoveContactError] = useState<string | null>(null)
  const [movingLoading, setMovingLoading] = useState(false)

  const [importing, setImporting] = useState(false)
  const [selectedCampaign, setSelectedCampaign] = useState<any | null>(null)

  const token = localStorage.getItem("token")

  const fetchData = async () => {
    if (!workspaceId) return
    setLoading(true)
    try {
      const [campRes, recRes, grpRes] = await Promise.all([
        fetch(`${import.meta.env.VITE_API_URL}/emails/campaigns?workspace_id=${workspaceId}`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`${import.meta.env.VITE_API_URL}/emails/recipients?workspace_id=${workspaceId}`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`${import.meta.env.VITE_API_URL}/emails/recipients/groups?workspace_id=${workspaceId}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ])

      if (campRes.ok) {
        const data = await campRes.json()
        setCampaigns(data || [])
      }
      if (recRes.ok) {
        const data = await recRes.json()
        setRecipients(data || [])
      }
      if (grpRes.ok) {
        const data = await grpRes.json()
        const normalized = (data || []).map((g: any) => ({
          group: String(g.group || g.name || g._id || "General"),
          count: Number(g.count || 0)
        }))
        setGroups(normalized)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [workspaceId])

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!workspaceId || !newContact.email) return
    setAddContactError(null)
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/emails/recipients`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          ...newContact,
          group: newContact.group.trim() || "General",
          workspace_id: workspaceId
        })
      })

      if (res.ok) {
        setShowAddContact(false)
        setNewContact({ name: "", email: "", company: "", phone: "", group: selectedGroupFilter !== "all" ? selectedGroupFilter : "General" })
        fetchData()
      } else {
        const errData = await res.json()
        setAddContactError(errData.detail || "Failed to add recipient.")
      }
    } catch (err: any) {
      setAddContactError(err.message || "Network error adding contact.")
    }
  }

  const handleBulkImport = async () => {
    if (!bulkCsvText.trim() || !workspaceId) return
    setImporting(true)
    try {
      const targetGroup = bulkGroup.trim() || "General"
      const lines = bulkCsvText.trim().split("\n")
      const parsed = lines.map(line => {
        const parts = line.split(",").map(p => p.trim())
        return {
          email: parts[0] || "",
          name: parts[1] || "",
          company: parts[2] || "",
          group: targetGroup
        }
      }).filter(p => p.email.includes("@"))

      if (parsed.length === 0) {
        await appAlert("No valid email addresses found in text.", { title: "Invalid Input", variant: "warning" })
        setImporting(false)
        return
      }

      const res = await fetch(`${import.meta.env.VITE_API_URL}/emails/recipients/bulk`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          workspace_id: workspaceId,
          group: targetGroup,
          recipients: parsed
        })
      })

      if (res.ok) {
        const result = await res.json()
        await appAlert(`Bulk Import Complete!\nAdded: ${result.imported_count ?? result.imported ?? 0} contact(s)\nSkipped: ${result.skipped_count ?? result.skipped_duplicates ?? 0} duplicate(s) in group '${result.group || bulkGroup}'`, { title: "Bulk Import Complete", variant: "success" })
        setShowBulkImport(false)
        setBulkCsvText("")
        fetchData()
      } else {
        const err = await res.json()
        await appAlert(err.detail || "Bulk import failed.", { title: "Import Error", variant: "error" })
      }
    } catch (err) {
      console.error(err)
    } finally {
      setImporting(false)
    }
  }

  const handleMoveGroup = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!movingContact || !targetGroupInput.trim()) return
    setMoveContactError(null)
    setMovingLoading(true)

    const recipientId = movingContact.id || movingContact._id
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/emails/recipients/${recipientId}/group`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          target_group: targetGroupInput.trim()
        })
      })

      if (res.ok) {
        setMovingContact(null)
        setTargetGroupInput("")
        fetchData()
      } else {
        const err = await res.json()
        setMoveContactError(err.detail || "Failed to move contact to group.")
      }
    } catch (err: any) {
      setMoveContactError(err.message || "Network error moving contact.")
    } finally {
      setMovingLoading(false)
    }
  }

  const handleDeleteRecipient = async (id: string) => {
    if (!(await appConfirm("Remove this contact from the list?", { title: "Remove Contact", confirmText: "Remove" }))) return
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/emails/recipients/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        setRecipients(prev => prev.filter(r => (r.id || r._id) !== id))
        fetch(`${import.meta.env.VITE_API_URL}/emails/recipients/groups?workspace_id=${workspaceId}`, {
          headers: { Authorization: `Bearer ${token}` }
        }).then(r => r.json()).then(data => {
          const normalized = (data || []).map((g: any) => ({
            group: String(g.group || g.name || g._id || "General"),
            count: Number(g.count || 0)
          }))
          setGroups(normalized)
        })
      }
    } catch (err) {
      console.error(err)
    }
  }

  // Calculate metrics
  const totalEmailsSent = campaigns.reduce((acc, c) => acc + (c.stats?.sent || 0), 0)
  const totalEmailsFailed = campaigns.reduce((acc, c) => acc + (c.stats?.failed || 0), 0)
  const totalTargeted = totalEmailsSent + totalEmailsFailed
  const deliveryRate = totalTargeted > 0 ? Math.round((totalEmailsSent / totalTargeted) * 100) : 100

  // Filtered recipients by group
  const safeFilter = String(selectedGroupFilter || "all").toLowerCase()
  const filteredRecipients = safeFilter === "all" 
    ? recipients 
    : recipients.filter(r => String(r.group || "General").toLowerCase() === safeFilter)

  return (
    <div className="space-y-6">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="shadow-xs border-slate-200 bg-white">
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">Campaigns</CardTitle>
            <Mail className="w-4 h-4 text-slate-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{campaigns.length}</div>
            <p className="text-[11px] text-slate-500 mt-1">Dispatched & scheduled</p>
          </CardContent>
        </Card>

        <Card className="shadow-xs border-slate-200 bg-white">
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">Emails Delivered</CardTitle>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">{totalEmailsSent.toLocaleString()}</div>
            <p className="text-[11px] text-slate-500 mt-1">Successful deliveries</p>
          </CardContent>
        </Card>

        <Card className="shadow-xs border-slate-200 bg-white">
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">Delivery Rate</CardTitle>
            <Send className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{deliveryRate}%</div>
            <p className="text-[11px] text-slate-500 mt-1">Success percentage</p>
          </CardContent>
        </Card>

        <Card className="shadow-xs border-slate-200 bg-white">
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">Contact Groups</CardTitle>
            <Users className="w-4 h-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">{recipients.length}</div>
            <p className="text-[11px] text-slate-500 mt-1">Across {groups.length || 1} audience group(s)</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 space-x-6 text-sm font-semibold">
        <button
          onClick={() => setActiveTab("campaigns")}
          className={`pb-3 transition-colors flex items-center gap-2 ${
            activeTab === "campaigns"
              ? "border-b-2 border-blue-600 text-blue-600 font-bold"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <Mail className="w-4 h-4" /> Campaigns & Dispatch Logs ({campaigns.length})
        </button>
        <button
          onClick={() => setActiveTab("audience")}
          className={`pb-3 transition-colors flex items-center gap-2 ${
            activeTab === "audience"
              ? "border-b-2 border-blue-600 text-blue-600 font-bold"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <Users className="w-4 h-4" /> Audience & Contact Groups ({recipients.length})
        </button>
      </div>

      {/* TAB 1: CAMPAIGNS */}
      {activeTab === "campaigns" && (
        <Card className="shadow-xs border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Campaign Title</th>
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4">Recipients</th>
                  <th className="py-3 px-4">Invoices Attached</th>
                  <th className="py-3 px-4">Delivery & Schedule</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-500" />
                      Loading campaigns...
                    </td>
                  </tr>
                ) : campaigns.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500">
                      <Mail className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="font-semibold text-slate-700">No campaigns dispatched yet</p>
                      <p className="text-xs text-slate-400 mt-1">Compose your first email automation run.</p>
                      <Button 
                        onClick={() => navigate("/emails/campaigns/new")}
                        size="sm" 
                        className="mt-3 bg-blue-600 hover:bg-blue-700 text-white text-xs"
                      >
                        <Plus className="w-3.5 h-3.5 mr-1" /> New Bulk Campaign
                      </Button>
                    </td>
                  </tr>
                ) : (
                  campaigns.map((camp) => {
                    const id = camp.id || camp._id
                    const sent = camp.stats?.sent || 0
                    const failed = camp.stats?.failed || 0
                    const total = camp.recipients?.length || 0
                    const isScheduled = camp.send_type === "scheduled" || camp.status === "scheduled"

                    return (
                      <tr key={id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-slate-900">
                          {camp.title}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs truncate">
                          {camp.subject}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-semibold text-slate-700">
                          {sent} / {total} sent {failed > 0 && <span className="text-red-500">({failed} failed)</span>}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600">
                          {camp.attached_invoice_ids?.length ? (
                            <span className="inline-flex items-center gap-1 text-blue-600 font-medium">
                              <Receipt className="w-3.5 h-3.5" /> {camp.attached_invoice_ids.length} Invoice(s) (PDF)
                            </span>
                          ) : (
                            <span className="text-slate-400">None</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-col gap-1 items-start">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              camp.status === "completed" 
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : camp.status === "sending"
                                ? "bg-blue-50 text-blue-700 border border-blue-200"
                                : isScheduled
                                ? "bg-purple-50 text-purple-700 border border-purple-200"
                                : camp.status === "failed"
                                ? "bg-red-50 text-red-700 border border-red-200"
                                : "bg-slate-100 text-slate-700 border border-slate-200"
                            }`}>
                              {isScheduled ? "Scheduled" : camp.status}
                            </span>
                            {camp.scheduled_at && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-purple-600 font-medium">
                                <Clock className="w-3 h-3" /> {new Date(camp.scheduled_at).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                              </span>
                            )}
                            {camp.repeat_interval && camp.repeat_interval !== "none" && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                                <Repeat className="w-2.5 h-2.5" /> Repeat: {camp.repeat_interval}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => setSelectedCampaign(camp)}
                            className="h-8 text-xs text-blue-600 hover:text-blue-800"
                          >
                            <Eye className="w-3.5 h-3.5 mr-1" /> View Logs
                          </Button>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 2: AUDIENCE & CONTACTS */}
      {activeTab === "audience" && (
        <div className="space-y-4">
          {/* Top Actions & Group Filters */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-blue-600" /> Contact Audience Groups
                </h3>
                <p className="text-xs text-slate-500">
                  Organize contacts by groups (e.g. VIP Clients, Monthly Retainers). Duplicate emails are automatically blocked within the same group.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={() => setShowBulkImport(true)}
                  className="text-xs flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5 text-blue-600" /> Bulk Import
                </Button>
                <Button 
                  size="sm" 
                  onClick={() => {
                    setAddContactError(null)
                    setNewContact({ 
                      name: "", 
                      email: "", 
                      company: "", 
                      phone: "", 
                      group: selectedGroupFilter !== "all" ? selectedGroupFilter : "General" 
                    })
                    setShowAddContact(true)
                  }}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Contact
                </Button>
              </div>
            </div>

            {/* Group Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
              <span className="text-[11px] font-semibold text-slate-400 mr-1 uppercase tracking-wider">Group Filter:</span>
              <button
                onClick={() => setSelectedGroupFilter("all")}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                  selectedGroupFilter === "all"
                    ? "bg-blue-600 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                All Contacts ({recipients.length})
              </button>
              {groups.map((grp) => (
                <button
                  key={grp.group}
                  onClick={() => setSelectedGroupFilter(grp.group)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                    String(selectedGroupFilter || "").toLowerCase() === String(grp.group || "").toLowerCase()
                      ? "bg-blue-600 text-white shadow-xs"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <span>{grp.group}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    String(selectedGroupFilter || "").toLowerCase() === String(grp.group || "").toLowerCase() ? "bg-blue-700 text-white" : "bg-slate-200 text-slate-600"
                  }`}>
                    {grp.count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <Card className="shadow-xs border-slate-200 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs font-semibold uppercase tracking-wider">
                    <th className="py-3 px-4">Name</th>
                    <th className="py-3 px-4">Email Address</th>
                    <th className="py-3 px-4">Group</th>
                    <th className="py-3 px-4">Company</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRecipients.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-500">
                        <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="font-semibold text-slate-700">No contacts in this group</p>
                        <p className="text-xs text-slate-400 mt-1">Import contacts or add a new recipient to '{selectedGroupFilter}'.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredRecipients.map((rec) => {
                      const id = rec.id || rec._id
                      const groupName = rec.group || "General"

                      return (
                        <tr key={id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-medium text-slate-900">{rec.name || "—"}</td>
                          <td className="py-3 px-4 text-xs font-mono text-slate-700">{rec.email}</td>
                          <td className="py-3 px-4">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                              <FolderOpen className="w-3 h-3 text-blue-500" /> {groupName}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-500">{rec.company || "—"}</td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => {
                                  setMovingContact(rec)
                                  setTargetGroupInput(groupName)
                                  setMoveContactError(null)
                                }}
                                className="h-7 text-xs text-slate-600 hover:text-blue-600 px-2 flex items-center gap-1 border-slate-200"
                                title="Move to another group"
                              >
                                <ArrowRightLeft className="w-3 h-3 text-blue-500" /> Move Group
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                onClick={() => handleDeleteRecipient(id)}
                                className="h-7 w-7 p-0 text-slate-400 hover:text-red-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Move Contact Group Modal */}
      {movingContact && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <ArrowRightLeft className="w-4 h-4 text-blue-600" /> Move Contact to Group
              </h3>
              <button onClick={() => setMovingContact(null)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1">
              <div><span className="font-semibold text-slate-600">Contact:</span> {movingContact.name || "Unnamed"}</div>
              <div><span className="font-semibold text-slate-600">Email:</span> <code className="font-mono">{movingContact.email}</code></div>
              <div><span className="font-semibold text-slate-600">Current Group:</span> <span className="font-bold text-blue-600">{movingContact.group || "General"}</span></div>
            </div>

            {moveContactError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <span>{moveContactError}</span>
              </div>
            )}

            <form onSubmit={handleMoveGroup} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Destination Group</label>
                <CustomSelect
                  value={targetGroupInput}
                  onChange={(val) => setTargetGroupInput(val)}
                  options={groups.map((g) => ({
                    value: g.group,
                    label: g.group
                  }))}
                  placeholder="Select a group..."
                />
                <p className="text-[11px] text-slate-400">
                  Groups are managed in{" "}
                  <Link to="/settings" className="text-blue-600 hover:underline font-medium">
                    Settings → Email Configurations
                  </Link>
                  .
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setMovingContact(null)}>
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  size="sm" 
                  disabled={movingLoading || !targetGroupInput.trim()}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {movingLoading ? "Transferring..." : "Move to Group"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Single Contact Modal */}
      {showAddContact && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 text-base">Add New Contact</h3>

            {addContactError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <span>{addContactError}</span>
              </div>
            )}

            <form onSubmit={handleAddContact} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Contact Name</label>
                <Input 
                  placeholder="John Doe" 
                  required
                  value={newContact.name}
                  onChange={(e) => setNewContact({ ...newContact, name: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Email Address</label>
                <Input 
                  type="email"
                  placeholder="john@example.com" 
                  required
                  value={newContact.email}
                  onChange={(e) => setNewContact({ ...newContact, email: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Audience Group</label>
                <CustomSelect
                  value={newContact.group}
                  onChange={(val) => setNewContact({ ...newContact, group: val })}
                  options={groups.map((g) => ({
                    value: g.group,
                    label: g.group
                  }))}
                  placeholder="Select a group..."
                />
                <p className="text-[11px] text-slate-400">
                  Same email address cannot be added twice to the same group. Manage groups in{" "}
                  <Link to="/settings" className="text-blue-600 hover:underline font-medium">
                    Settings
                  </Link>
                  .
                </p>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Company (Optional)</label>
                <Input 
                  placeholder="Acme Inc" 
                  value={newContact.company}
                  onChange={(e) => setNewContact({ ...newContact, company: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowAddContact(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" className="bg-blue-600 hover:bg-blue-700 text-white">
                  Add Contact
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk CSV / Text Importer Modal */}
      {showBulkImport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-blue-600" /> Bulk Import Contacts
              </h3>
              <button onClick={() => setShowBulkImport(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Assign to Group</label>
              <CustomSelect
                value={bulkGroup}
                onChange={(val) => setBulkGroup(val)}
                options={groups.map((g) => ({
                  value: g.group,
                  label: g.group
                }))}
                placeholder="Select a group..."
              />
              <p className="text-[11px] text-slate-400">
                Contacts will be added to this group. Manage groups in{" "}
                <Link to="/settings" className="text-blue-600 hover:underline font-medium">
                  Settings
                </Link>
                .
              </p>
            </div>

            <p className="text-xs text-slate-500">
              Paste lines of email addresses or CSV data formatted as: <br />
              <code className="text-blue-600 bg-blue-50 px-1 py-0.5 rounded font-mono">email, name, company</code> (one per line).
            </p>

            <textarea 
              rows={6}
              placeholder="sarah@corp.com, Sarah Connor, Cyberdyne&#10;john@apex.com, John Smith, Apex Tech&#10;finance@client.org, Finance Desk, Client Org"
              value={bulkCsvText}
              onChange={(e) => setBulkCsvText(e.target.value)}
              className="w-full text-xs font-mono p-3 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500"
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setShowBulkImport(false)}>
                Cancel
              </Button>
              <Button 
                type="button" 
                size="sm" 
                disabled={importing || !bulkCsvText.trim()}
                onClick={handleBulkImport}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {importing ? "Importing..." : "Process Bulk Import"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Campaign Detailed Log Modal */}
      {selectedCampaign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 border border-slate-200 space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b pb-3 border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-base">{selectedCampaign.title}</h3>
                <p className="text-xs text-slate-500">Subject: {selectedCampaign.subject}</p>
                {selectedCampaign.scheduled_at && (
                  <p className="text-xs text-purple-600 font-medium mt-0.5">
                    Schedule: {new Date(selectedCampaign.scheduled_at).toLocaleString()} (Recurrence: {selectedCampaign.repeat_interval || "none"})
                  </p>
                )}
              </div>
              <button onClick={() => setSelectedCampaign(null)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <div className="overflow-auto flex-1">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b text-slate-600 font-bold">
                    <th className="p-2">Recipient</th>
                    <th className="p-2">Status</th>
                    <th className="p-2">Notes / Error</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedCampaign.recipients?.map((r: any, idx: number) => (
                    <tr key={idx}>
                      <td className="p-2 font-medium text-slate-800">
                        {r.name ? `${r.name} (${r.email})` : r.email}
                      </td>
                      <td className="p-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          r.status === "sent" ? "bg-emerald-50 text-emerald-700" : (r.status === "failed" ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-700")
                        }`}>
                          {r.status}
                        </span>
                      </td>
                      <td className="p-2 text-slate-500 text-[11px] max-w-xs truncate">
                        {r.error || (r.status === "sent" ? "Delivered successfully" : "Pending")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <Button size="sm" onClick={() => setSelectedCampaign(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
