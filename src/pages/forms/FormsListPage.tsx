import { useEffect, useState } from "react"
import { useNavigate, useOutletContext } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FileText, Plus, Globe, Lock, Search, X, Database, Users } from "lucide-react"

interface FormItem {
  id: string
  name: string
  description?: string
  settings?: {
    is_public?: boolean
  }
  created_at: string
}

export default function FormsListPage() {
  const navigate = useNavigate()
  const { setHeaderActions } = useOutletContext<any>()
  const [forms, setForms] = useState<FormItem[]>([])
  const [formStats, setFormStats] = useState<{ total_forms: number; total_records: number; total_members: number }>({
    total_forms: 0,
    total_records: 0,
    total_members: 0,
  })
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")

  const workspaceId = localStorage.getItem("workspaceId")
  const [workspaceName, setWorkspaceName] = useState<string>("")
  const [userRole, setUserRole] = useState<string>("Owner")

  useEffect(() => {
    if (userRole !== "Viewer") {
      setHeaderActions(
        <Button 
          className="bg-blue-600 hover:bg-blue-700 text-white flex items-center shadow-sm h-8 text-xs font-semibold"
          onClick={() => navigate("/forms/new")}
        >
          <Plus className="mr-1.5 h-3.5 w-3.5" /> Create Form
        </Button>
      )
    } else {
      setHeaderActions(null)
    }
    return () => setHeaderActions(null)
  }, [setHeaderActions, userRole, navigate])

  useEffect(() => {
    if (!workspaceId) return
    async function fetchWorkspaceDetails() {
      try {
        const token = localStorage.getItem("token")
        
        let wsOwnerId = ""
        // Fetch workspace name
        const res = await fetch(`${import.meta.env.VITE_API_URL}/workspaces/${workspaceId}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (res.ok) {
          const data = await res.json()
          setWorkspaceName(data.name)
          wsOwnerId = data.owner_id
        }

        // Fetch current user
        const userRes = await fetch(`${import.meta.env.VITE_API_URL}/auth/me`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` }
        })
        if (!userRes.ok) return
        const userData = await userRes.json()
        const currentUserId = userData.id || userData._id

        if (wsOwnerId && String(wsOwnerId) === String(currentUserId)) {
          setUserRole("Owner")
          return
        }

        // Fetch members to check role
        const membersRes = await fetch(`${import.meta.env.VITE_API_URL}/workspaces/${workspaceId}/members`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (membersRes.ok) {
          const membersData = await membersRes.json()
          const myRecord = membersData.find((m: any) => String(m.user_id) === String(currentUserId))
          if (myRecord) {
            setUserRole(myRecord.role)
          }
        }
      } catch (err) {
        console.error(err)
      }
    }
    fetchWorkspaceDetails()
  }, [workspaceId])

  useEffect(() => {
    async function fetchForms() {
      setLoading(true)
      try {
        const token = localStorage.getItem("token")
        let activeWsId = workspaceId

        if (!activeWsId) {
          const wsRes = await fetch(`${import.meta.env.VITE_API_URL}/workspaces/`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          })
          if (wsRes.ok) {
            const wsData = await wsRes.json()
            if (wsData && wsData.length > 0) {
              activeWsId = wsData[0].id
              localStorage.setItem("workspaceId", activeWsId || "")
            }
          }
        }

        if (!activeWsId) {
          setLoading(false)
          return
        }

        const [res, statsRes] = await Promise.all([
          fetch(`${import.meta.env.VITE_API_URL}/forms/workspace/${activeWsId}?page=1&limit=100`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${import.meta.env.VITE_API_URL}/workspaces/${activeWsId}/stats`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ])
        if (!res.ok) throw new Error("Failed to fetch forms")
        const data = await res.json()
        setForms(data.items || [])
        if (statsRes.ok) {
          const sData = await statsRes.json()
          setFormStats({
            total_forms: sData.total_forms ?? (data.items || []).length,
            total_records: sData.total_records ?? 0,
            total_members: sData.total_members ?? 0,
          })
        }
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    fetchForms()
  }, [workspaceId])

  const filteredForms = forms.filter((f) => {
    const q = searchQuery.toLowerCase().trim()
    if (!q) return true
    return (
      f.name.toLowerCase().includes(q) ||
      (f.description || "").toLowerCase().includes(q)
    )
  })

  const handleAddNew = () => {
    navigate("/forms/new")
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="shadow-xs border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Forms</CardTitle>
            <FileText className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{formStats.total_forms}</div>
            <p className="text-[11px] text-slate-500 mt-1">Active workspace forms</p>
          </CardContent>
        </Card>

        <Card className="shadow-xs border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Records</CardTitle>
            <Database className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{formStats.total_records}</div>
            <p className="text-[11px] text-slate-500 mt-1">Collected form submissions</p>
          </CardContent>
        </Card>

        <Card className="shadow-xs border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">Team Members</CardTitle>
            <Users className="h-4 w-4 text-indigo-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{formStats.total_members}</div>
            <p className="text-[11px] text-slate-500 mt-1">Collaborators in workspace</p>
          </CardContent>
        </Card>
      </div>

      {/* Top Toolbar: Search + Create */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search forms by name or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-8 h-9 text-xs border-slate-200"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        {userRole !== "Viewer" && (
          <Button
            size="sm"
            onClick={handleAddNew}
            className="bg-blue-600 hover:bg-blue-700 text-white h-9 text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Create Form
          </Button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <p className="text-slate-500">Loading forms...</p>
        </div>
      ) : filteredForms.length === 0 ? (
        <Card className="border-dashed border-2 border-slate-200">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
            <div className="p-4 bg-slate-50 rounded-full text-slate-400 mb-4">
              <FileText className="w-8 h-8" />
            </div>
            <CardTitle className="text-lg font-semibold text-slate-900">
              {searchQuery ? "No matching forms found" : "No forms created yet"}
            </CardTitle>
            <CardDescription className="max-w-xs mt-2 text-slate-500">
              {searchQuery
                ? "Try adjusting your search query."
                : "Create a custom form to begin collecting data from your users."}
            </CardDescription>
            {searchQuery ? (
              <Button variant="outline" className="mt-4 text-xs" onClick={() => setSearchQuery("")}>
                Clear Search
              </Button>
            ) : userRole !== "Viewer" ? (
              <Button className="mt-6 bg-blue-600 hover:bg-blue-700 text-white" onClick={handleAddNew}>
                Create your first form
              </Button>
            ) : (
              <p className="text-sm text-slate-400 mt-4">You do not have permission to create forms in this workspace.</p>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredForms.map((form: any) => {
              const isPublic = form.settings?.is_public ?? true
              const formId = form.id || form._id
              return (
                <Card 
                  key={formId} 
                  className="shadow-sm border-slate-200 hover:border-blue-300 hover:shadow-md cursor-pointer transition-all flex flex-col justify-between"
                  onClick={() => navigate(`/forms/${formId}`)}
                >
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start">
                      <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-[10px] bg-blue-50 text-blue-700 font-semibold px-2 py-0.5 rounded-full border border-blue-200">
                          {workspaceName || "Workspace"}
                        </span>
                        <div className={`flex items-center space-x-1 text-xs font-semibold px-2 py-0.5 rounded-full ${
                          isPublic ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-700"
                        }`}>
                          {isPublic ? (
                            <>
                              <Globe className="w-3.5 h-3.5" />
                              <span>Public</span>
                            </>
                          ) : (
                            <>
                              <Lock className="w-3.5 h-3.5" />
                              <span>Private</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <CardTitle className="text-base font-semibold text-slate-900 mt-4 truncate">
                      {form.name}
                    </CardTitle>
                    {form.description && (
                      <CardDescription className="text-slate-500 text-xs line-clamp-2 mt-1.5">
                        {form.description}
                      </CardDescription>
                    )}
                  </CardHeader>
                  <CardContent className="pt-0 pb-4 flex justify-between items-center border-t border-slate-100 mt-4 text-xs text-slate-400">
                    <span>Created: {new Date(form.created_at).toLocaleDateString()}</span>
                    <Button variant="ghost" size="sm" className="h-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50">
                      View Details
                    </Button>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
