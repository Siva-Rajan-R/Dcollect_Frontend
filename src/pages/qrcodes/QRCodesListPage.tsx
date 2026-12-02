import { useEffect, useState } from "react"
import { Link, useOutletContext, useSearchParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { appAlert } from "@/components/ui/popup"
import { QrCode, Plus, Calendar, ArrowUpRight, Copy, Check, Globe, Search, X, Activity, Users, Target } from "lucide-react"

interface QRCodeItem {
  id: string
  _id?: string
  name: string
  target_url: string
  short_id: string
  created_at: string
}

export default function QRCodesListPage() {
  const workspaceId = localStorage.getItem("workspaceId")
  const [searchParams, setSearchParams] = useSearchParams()
  const { setHeaderActions } = useOutletContext<any>()

  const [qrcodes, setQrcodes] = useState<QRCodeItem[]>([])
  const [qrStats, setQrStats] = useState<{ total_qrcodes: number; total_scans: number; unique_scans: number }>({
    total_qrcodes: 0,
    total_scans: 0,
    unique_scans: 0,
  })
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newQrName, setNewQrName] = useState("")
  const [newQrTarget, setNewQrTarget] = useState("")
  const [creating, setCreating] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  useEffect(() => {
    if (searchParams.get("create") === "true") {
      setShowCreateModal(true)
      searchParams.delete("create")
      setSearchParams(searchParams, { replace: true })
    }
  }, [searchParams, setSearchParams])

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

  const fetchQRCodes = async () => {
    if (!workspaceId) return
    const token = localStorage.getItem("token")
    try {
      const [res, statsRes] = await Promise.all([
        fetch(`${import.meta.env.VITE_API_URL}/qrcodes/workspace/${workspaceId}?page=1&limit=100`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`${import.meta.env.VITE_API_URL}/qrcodes/workspace/${workspaceId}/stats`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ])
      if (res.ok) {
        const data = await res.json()
        setQrcodes(data.items || [])
      }
      if (statsRes.ok) {
        const sData = await statsRes.json()
        setQrStats({
          total_qrcodes: sData.total_qrcodes ?? 0,
          total_scans: sData.total_scans ?? 0,
          unique_scans: sData.unique_scans ?? 0,
        })
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchQRCodes()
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
        setShowCreateModal(false)
        setNewQrName("")
        setNewQrTarget("")
        fetchQRCodes()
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

  const copyToClipboard = (shortId: string, event: React.MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    const redirectUrl = `${import.meta.env.VITE_API_URL.replace("/api/v1", "")}/qrcodes/r/${shortId}`
    navigator.clipboard.writeText(redirectUrl)
    setCopiedId(shortId)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const filteredQRCodes = qrcodes.filter((qr) => {
    const q = searchQuery.toLowerCase().trim()
    if (!q) return true
    return (
      qr.name.toLowerCase().includes(q) ||
      qr.target_url.toLowerCase().includes(q) ||
      qr.short_id.toLowerCase().includes(q)
    )
  })

  if (loading) {
    return <div className="text-center py-12 text-slate-500">Loading QR Codes...</div>
  }

  const uniqueRatio = qrStats.total_scans > 0 ? Math.round((qrStats.unique_scans / qrStats.total_scans) * 100) : 0

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="shadow-xs border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total QR Codes</CardTitle>
            <QrCode className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{qrStats.total_qrcodes || qrcodes.length}</div>
            <p className="text-[11px] text-slate-500 mt-1">Unique active destinations</p>
          </CardContent>
        </Card>

        <Card className="shadow-xs border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Scans</CardTitle>
            <Activity className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{qrStats.total_scans}</div>
            <p className="text-[11px] text-slate-500 mt-1">All redirection requests</p>
          </CardContent>
        </Card>

        <Card className="shadow-xs border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">Unique Scans</CardTitle>
            <Users className="w-4 h-4 text-indigo-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{qrStats.unique_scans}</div>
            <p className="text-[11px] text-slate-500 mt-1">Deduplicated scanner IPs</p>
          </CardContent>
        </Card>

        <Card className="shadow-xs border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">Unique Scan Ratio</CardTitle>
            <Target className="w-4 h-4 text-violet-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{uniqueRatio}%</div>
            <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2">
              <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: `${uniqueRatio}%` }} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Toolbar: Search + Create */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search QR codes by name, URL, or code..."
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
        <Button
          size="sm"
          onClick={() => setShowCreateModal(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white h-9 text-xs font-semibold"
        >
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          Create QR Code
        </Button>
      </div>

      {filteredQRCodes.length === 0 ? (
        <Card className="text-center py-16 border-dashed border-slate-200 bg-white">
          <CardContent className="flex flex-col items-center justify-center space-y-4">
            <div className="p-4 bg-slate-50 text-slate-400 rounded-full">
              <QrCode className="w-10 h-10" />
            </div>
            <div>
              <CardTitle className="text-lg">
                {searchQuery ? "No matching QR Codes found" : "No QR Codes Yet"}
              </CardTitle>
              <CardDescription className="max-w-xs mx-auto mt-1">
                {searchQuery
                  ? "Try adjusting your search query."
                  : "Generate trackable QR redirection links to measure scans and resolve geographic demographics."}
              </CardDescription>
            </div>
            {searchQuery ? (
              <Button variant="outline" size="sm" onClick={() => setSearchQuery("")} className="text-xs">
                Clear Search
              </Button>
            ) : (
              <Button 
                onClick={() => setShowCreateModal(true)} 
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                Create Your First QR Code
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredQRCodes.map((qr) => {
            const qid = qr.id || qr._id

            return (
              <Card 
                key={qid}
                className="hover:shadow-md transition-shadow duration-200 border-slate-200 bg-white relative flex flex-col justify-between"
              >
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <div className="p-2 bg-blue-50 text-blue-600 rounded-lg shrink-0">
                      <QrCode className="w-5 h-5" />
                    </div>
                    <div className="flex space-x-1">
                      <button
                        onClick={(e) => copyToClipboard(qr.short_id, e)}
                        className="p-1.5 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 transition-colors"
                        title="Copy short link"
                      >
                        {copiedId === qr.short_id ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="mt-3">
                    <CardTitle className="text-base font-semibold text-slate-900 line-clamp-1">
                      {qr.name}
                    </CardTitle>
                    <CardDescription className="text-xs text-slate-500 flex items-center mt-1 truncate">
                      <Globe className="w-3.5 h-3.5 mr-1 text-slate-400 shrink-0" />
                      <span className="truncate max-w-[200px]" title={qr.target_url}>{qr.target_url}</span>
                    </CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="pt-0 pb-4 space-y-3">
                  <div className="flex items-center text-[10px] text-slate-400 space-x-1.5">
                    <Calendar className="w-3 h-3" />
                    <span>Created {new Date(qr.created_at).toLocaleDateString()}</span>
                  </div>
                  <div className="border-t border-slate-100 pt-3 flex justify-between items-center">
                    <span className="text-[10px] font-mono bg-slate-50 px-1.5 py-0.5 rounded text-slate-500">
                      /r/{qr.short_id}
                    </span>
                    <Link
                      to={`/qrcodes/${qid}`}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center"
                    >
                      View Details <ArrowUpRight className="w-3 h-3 ml-0.5" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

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
