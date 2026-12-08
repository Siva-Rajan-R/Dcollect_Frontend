import { useEffect, useState } from "react"
import { Link, useOutletContext } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { appAlert } from "@/components/ui/popup"
import { QrCode, Plus, Users, Target, Activity, ArrowUpRight, Check, Copy } from "lucide-react"

export default function QRDashboardPage() {
  const workspaceId = localStorage.getItem("workspaceId")
  const { setHeaderActions } = useOutletContext<any>()

  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<any>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newQrName, setNewQrName] = useState("")
  const [newQrTarget, setNewQrTarget] = useState("")
  const [creating, setCreating] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  useEffect(() => {
    setHeaderActions(
      <Button 
        onClick={() => setShowCreateModal(true)} 
        className="bg-blue-600 hover:bg-blue-700 text-white flex items-center shadow-sm h-8 text-xs font-semibold"
      >
        <Plus className="w-3.5 h-3.5 mr-1.5" /> Create QR Code
      </Button>
    )
    return () => setHeaderActions(null)
  }, [setHeaderActions])

  const fetchStats = async () => {
    if (!workspaceId) return
    const token = localStorage.getItem("token")
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/qrcodes/workspace/${workspaceId}/stats`, {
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

  const handleCreateQR = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!workspaceId || newQrName.trim() === "" || newQrTarget.trim() === "") return

    setCreating(true)
    const token = localStorage.getItem("token")
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/qrcodes/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: newQrName.trim(),
          target_url: newQrTarget.trim(),
          workspace_id: workspaceId
        })
      })
      if (res.ok) {
        await res.json()
        setShowCreateModal(false)
        setNewQrName("")
        setNewQrTarget("")
        // Reload stats and trigger sidebar updates
        fetchStats()
        // Wait 300ms then reload layout to update sidebar
        setTimeout(() => window.location.reload(), 300)
      } else {
        await appAlert("Failed to create QR Code. Please check target URL format.", { title: "Error", variant: "error" })
      }
    } catch (err) {
      console.error(err)
    } finally {
      setCreating(false)
    }
  }

  const copyToClipboard = (shortId: string) => {
    const redirectUrl = `${import.meta.env.VITE_API_URL.replace("/api/v1", "")}/qrcodes/r/${shortId}`
    navigator.clipboard.writeText(redirectUrl)
    setCopiedId(shortId)
    setTimeout(() => setCopiedId(null), 2000)
  }

  if (loading) {
    return <div className="text-center py-12 text-slate-500">Loading QR Codes Dashboard...</div>
  }

  const totalQRs = stats?.total_qrcodes || 0
  const totalScans = stats?.total_scans || 0
  const uniqueScans = stats?.unique_scans || 0
  const uniqueRatio = totalScans > 0 ? Math.round((uniqueScans / totalScans) * 100) : 0

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      

      {/* Grid Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="shadow-sm border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total QR Codes</CardTitle>
            <QrCode className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-slate-900">{totalQRs}</div>
            <p className="text-[10px] text-slate-400 mt-1">Unique active destinations</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Scans</CardTitle>
            <Activity className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-slate-900">{totalScans}</div>
            <p className="text-[10px] text-slate-400 mt-1">All redirection requests</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Unique Scans</CardTitle>
            <Users className="w-4 h-4 text-indigo-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-slate-900">{uniqueScans}</div>
            <p className="text-[10px] text-slate-400 mt-1">Deduplicated scanner IPs</p>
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
            <CardTitle className="text-base font-semibold">Trackable QR Codes</CardTitle>
            <CardDescription>Redirection links and scanner click through analytics.</CardDescription>
          </CardHeader>
          <CardContent>
            {(!stats?.qrcodes || stats.qrcodes.length === 0) ? (
              <div className="text-center py-12 text-slate-400 text-sm">
                No QR Codes created yet in this workspace. Click "Create QR Code" to begin.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 text-xs uppercase tracking-wider font-semibold">
                      <th className="py-3 px-2">Name</th>
                      <th className="py-3 px-2">Short Link</th>
                      <th className="py-3 px-2 text-right">Scans</th>
                      <th className="py-3 px-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-slate-700">
                    {stats.qrcodes.map((qr: any) => (
                      <tr key={qr.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-3 px-2 font-medium max-w-[200px] truncate">
                          <div>
                            <p className="font-semibold text-slate-900">{qr.name}</p>
                            <p className="text-[10px] text-slate-400 truncate mt-0.5">{qr.target_url}</p>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-slate-500 font-mono text-xs">
                          <div className="flex items-center space-x-1.5">
                            <span className="text-[11px] font-semibold bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">
                              /r/{qr.short_id}
                            </span>
                            <button
                              onClick={() => copyToClipboard(qr.short_id)}
                              className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 transition-all"
                            >
                              {copiedId === qr.short_id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-right font-semibold text-slate-900">{qr.scans_count}</td>
                        <td className="py-3 px-2 text-right">
                          <Link 
                            to={`/qrcodes/${qr.id}?tab=analytics`}
                            className="inline-flex items-center text-xs font-semibold text-blue-600 hover:text-blue-700 bg-blue-50/50 hover:bg-blue-50 px-2.5 py-1.5 rounded transition-all"
                          >
                            View Analytics <ArrowUpRight className="w-3 h-3 ml-1" />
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

        {/* Right side: Scanned Countries Demographic */}
        <Card className="shadow-sm border-slate-200 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Top Locations</CardTitle>
            <CardDescription>Most scanned countries across this workspace.</CardDescription>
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

      {/* Create QR Code Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-md w-full mx-4 overflow-hidden animate-in zoom-in-95 duration-200">
            <form onSubmit={handleCreateQR}>
              <div className="p-6 space-y-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Create Trackable QR Code</h3>
                  <p className="text-xs text-slate-500 mt-1">DCollect will provide a unique wrapper link to count scanner stats.</p>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">QR Code Name</label>
                    <Input 
                      required
                      placeholder="e.g. Summer Flyer campaign" 
                      value={newQrName}
                      onChange={(e) => setNewQrName(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Target URL</label>
                    <Input 
                      required
                      type="url"
                      placeholder="https://example.com/promo-landing" 
                      value={newQrTarget}
                      onChange={(e) => setNewQrTarget(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 px-6 py-4 flex justify-end space-x-2 border-t border-slate-100">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={creating}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {creating ? "Creating..." : "Create QR Code"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
