import { useEffect, useState } from "react"
import { useNavigate, useOutletContext } from "react-router-dom"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Plus, Users, FileText, Database, Calendar } from "lucide-react"

interface ActiveForm {
  id: string
  name: string
  submissions_count: number
}

interface RecentSubmission {
  id: string
  form_name: string
  created_at: string
  data: Record<string, any>
}

interface StatsData {
  total_forms: number
  total_records: number
  total_members: number
  active_forms: ActiveForm[]
  recent_submissions: RecentSubmission[]
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const { setHeaderActions } = useOutletContext<any>()
  const [stats, setStats] = useState<StatsData | null>(null)
  const [loading, setLoading] = useState(true)

  const workspaceId = localStorage.getItem("workspaceId")

  useEffect(() => {
    setHeaderActions(
      <Button 
        className="bg-blue-600 hover:bg-blue-700 text-white flex items-center shadow-sm h-8 text-xs font-semibold" 
        onClick={() => navigate("/forms/new")}
      >
        <Plus className="mr-1.5 h-3.5 w-3.5" /> New Form
      </Button>
    )
    return () => setHeaderActions(null)
  }, [setHeaderActions, navigate])

  useEffect(() => {
    async function fetchStats() {
      setLoading(true)
      try {
        const token = localStorage.getItem("token")
        let activeWsId = workspaceId

        // Dynamically fetch workspace first if not in localStorage
        if (!activeWsId) {
          const wsRes = await fetch(`${import.meta.env.VITE_API_URL}/workspaces/`, {
            headers: { Authorization: `Bearer ${token}` }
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

        const res = await fetch(`${import.meta.env.VITE_API_URL}/workspaces/${activeWsId}/stats`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (!res.ok) throw new Error("Failed to fetch stats")
        const data = await res.json()
        setStats(data)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    fetchStats()
  }, [workspaceId])

  const statsItems = [
    { title: "Total Forms", value: stats?.total_forms ?? 0, icon: FileText },
    { title: "Total Records", value: stats?.total_records ?? 0, icon: Database },
    { title: "Team Members", value: stats?.total_members ?? 0, icon: Users },
  ]

  if (loading) {
    return <div className="text-center py-12 text-slate-500">Loading dashboard...</div>
  }

  return (
    <div className="space-y-8">
      

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {statsItems.map((stat) => (
          <Card key={stat.title} className="shadow-sm border-slate-200 bg-white">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-semibold text-slate-500">
                {stat.title}
              </CardTitle>
              <stat.icon className="h-4 w-4 text-slate-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{stat.value}</div>
              <p className="text-xs text-slate-400 mt-1.5">Real-time workspace statistics</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
        {/* Recent Submissions */}
        <Card className="col-span-4 shadow-sm border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Recent Submissions</CardTitle>
            <CardDescription>Most recent responses collected across all forms.</CardDescription>
          </CardHeader>
          <CardContent>
            {!stats?.recent_submissions || stats.recent_submissions.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <Database className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm font-medium">No submissions yet</p>
                <p className="text-xs mt-1">Create a public form and collect responses.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {stats.recent_submissions.map((sub) => {
                  // Grab first few values from submission data
                  const dataPreview = Object.values(sub.data).slice(0, 2).join(", ")
                  return (
                    <div key={sub.id} className="flex items-start justify-between p-3 border border-slate-100 rounded-lg hover:bg-slate-50 transition-colors">
                      <div className="flex items-start space-x-3">
                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 text-xs font-semibold border border-slate-200 mt-0.5">
                          {sub.form_name.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            New submission in <span className="text-blue-600">{sub.form_name}</span>
                          </p>
                          {dataPreview && (
                            <p className="text-xs text-slate-500 mt-0.5 italic line-clamp-1">
                              "{dataPreview}"
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="text-xs text-slate-400 whitespace-nowrap ml-4 flex items-center space-x-1">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{new Date(sub.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
        
        {/* Active Forms */}
        <Card className="col-span-3 shadow-sm border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Active Forms</CardTitle>
            <CardDescription>Forms with the highest collection activity.</CardDescription>
          </CardHeader>
          <CardContent>
            {!stats?.active_forms || stats.active_forms.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm font-medium">No forms active</p>
                <p className="text-xs mt-1">Create a form to view its status here.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {stats.active_forms.map((f) => (
                  <div 
                    key={f.id} 
                    className="flex items-center justify-between p-3 border border-slate-100 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors"
                    onClick={() => navigate(`/forms/${f.id}`)}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-blue-50 text-blue-600 rounded-md">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{f.name}</p>
                        <p className="text-xs text-slate-500">{f.submissions_count} submissions</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" className="h-8 text-blue-600 hover:bg-blue-50">
                      View
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
