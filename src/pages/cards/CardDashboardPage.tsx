import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Contact, Activity, Users, Target, ArrowUpRight, Check, Copy } from "lucide-react"

export default function CardDashboardPage() {
  const workspaceId = localStorage.getItem("workspaceId")

  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<any>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const fetchStats = async () => {
    if (!workspaceId) return
    const token = localStorage.getItem("token")
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/cards/workspace/${workspaceId}/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setStats(data)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStats()
  }, [workspaceId])

  const copyToClipboard = (shortId: string) => {
    const redirectUrl = `${window.location.origin.replace("5173", "8000")}/cards/r/${shortId}`
    navigator.clipboard.writeText(redirectUrl)
    setCopiedId(shortId)
    setTimeout(() => setCopiedId(null), 2000)
  }

  if (loading) {
    return <div className="text-center py-12 text-slate-500">Loading Business Cards Dashboard...</div>
  }

  const totalCards = stats?.total_cards || 0
  const totalScans = stats?.total_scans || 0
  const uniqueScans = stats?.unique_scans || 0
  const uniqueRatio = totalScans > 0 ? Math.round((uniqueScans / totalScans) * 100) : 0

  return (
    <div className="space-y-6 max-w-6xl mx-auto">

      {/* Grid Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="shadow-sm border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Cards</CardTitle>
            <Contact className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-slate-900">{totalCards}</div>
            <p className="text-[10px] text-slate-400 mt-1">Digital business profiles</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Scans</CardTitle>
            <Activity className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-slate-900">{totalScans}</div>
            <p className="text-[10px] text-slate-400 mt-1">Scans of all profile QR codes</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Unique Scans</CardTitle>
            <Users className="w-4 h-4 text-indigo-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-slate-900">{uniqueScans}</div>
            <p className="text-[10px] text-slate-400 mt-1">Deduplicated visitor IPs</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Unique Scan Ratio</CardTitle>
            <Target className="w-4 h-4 text-violet-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-slate-900">{uniqueRatio}%</div>
            <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2">
              <div 
                className="bg-blue-600 h-1.5 rounded-full" 
                style={{ width: `${uniqueRatio}%` }}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Main List Table */}
        <Card className="md:col-span-2 shadow-sm border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Trackable Profiles</CardTitle>
            <CardDescription>Scanner click through rates across active card layouts.</CardDescription>
          </CardHeader>
          <CardContent>
            {(!stats?.cards || stats.cards.length === 0) ? (
              <div className="text-center py-12 text-slate-400 text-sm">
                No cards created yet in this workspace.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 text-xs uppercase tracking-wider font-semibold">
                      <th className="py-3 px-2">Contact Name</th>
                      <th className="py-3 px-2">Short Link</th>
                      <th className="py-3 px-2 text-right">Scans</th>
                      <th className="py-3 px-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-slate-700">
                    {stats.cards.map((card: any) => (
                      <tr key={card.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-3 px-2 font-medium">
                          <div>
                            <p className="font-semibold text-slate-900">{card.first_name} {card.last_name}</p>
                            <p className="text-[10px] text-slate-400 truncate mt-0.5">{card.title} {card.company ? `@ ${card.company}` : ""}</p>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-slate-500 font-mono text-xs">
                          <div className="flex items-center space-x-1.5">
                            <span className="text-[11px] font-semibold bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">
                              /r/{card.short_id}
                            </span>
                            <button
                              onClick={() => copyToClipboard(card.short_id)}
                              className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 transition-all"
                            >
                              {copiedId === card.short_id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-right font-semibold text-slate-900">{card.scans_count}</td>
                        <td className="py-3 px-2 text-right">
                          <Link 
                            to={`/cards/${card.id}`}
                            className="inline-flex items-center text-xs font-semibold text-blue-600 hover:text-blue-700 bg-blue-50/50 hover:bg-blue-50 px-2.5 py-1.5 rounded transition-all"
                          >
                            Details & Design <ArrowUpRight className="w-3 h-3 ml-1" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Demographics */}
        <Card className="shadow-sm border-slate-200 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Demographics</CardTitle>
            <CardDescription>Most scanned profile card locations.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {(!stats?.top_countries || stats.top_countries.length === 0) ? (
              <div className="text-center py-12 text-slate-400 text-xs">
                No location scan data registered yet.
              </div>
            ) : (
              <div className="space-y-3">
                {stats.top_countries.map((c: any, index: number) => {
                  const maxCount = stats.top_countries[0]?.count || 1
                  const pct = Math.round((c.count / maxCount) * 100)
                  return (
                    <div key={index} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-slate-700">
                        <span>{c.country}</span>
                        <span className="text-slate-900">{c.count} scans</span>
                      </div>
                      <div className="w-full bg-slate-50 rounded-full h-2">
                        <div 
                          className="bg-blue-500 h-2 rounded-full transition-all" 
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
