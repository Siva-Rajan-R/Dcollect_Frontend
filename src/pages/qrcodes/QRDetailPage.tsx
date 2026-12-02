import { useEffect, useState, useRef } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { CustomSelect } from "@/components/ui/select"
import { appAlert, appConfirm } from "@/components/ui/popup"
import { 
  ChevronLeft, 
  Copy, 
  Check, 
  Trash2, 
  Download, 
  Save, 
  Settings, 
  Activity, 
  Globe, 
  Users, 
  ExternalLink,
  Edit3
} from "lucide-react"
import QRCodeStyling from "qr-code-styling"

export default function QRDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [loading, setLoading] = useState(true)
  const [qrCodeData, setQrCodeData] = useState<any>(null)
  const [analytics, setAnalytics] = useState<any>(null)
  const [copied, setCopied] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [savingSettings, setSavingSettings] = useState(false)
  const [saveSuccessMsg, setSaveSuccessMsg] = useState("")

  const [isEditingMetadata, setIsEditingMetadata] = useState(false)
  const [editName, setEditName] = useState("")
  const [editTargetUrl, setEditTargetUrl] = useState("")

  // QR branding states (localized overrides)
  const [qrDotsColor, setQrDotsColor] = useState("#2563eb")
  const [qrDotsType, setQrDotsType] = useState("rounded")
  const [qrCornersColor, setQrCornersColor] = useState("#1e40af")
  const [qrCornersType, setQrCornersType] = useState("extra-rounded")
  const [qrBgColor, setQrBgColor] = useState("#ffffff")

  const qrCanvasRef = useRef<HTMLDivElement>(null)
  const [qrCodeInstance, setQrCodeInstance] = useState<QRCodeStyling | null>(null)

  const fetchData = async () => {
    if (!id) return
    const token = localStorage.getItem("token")
    try {
      // 1. Fetch QR Details
      const qrRes = await fetch(`${import.meta.env.VITE_API_URL}/qrcodes/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (!qrRes.ok) throw new Error("Failed to fetch QR details")
      const qrData = await qrRes.json()
      setQrCodeData(qrData)
      setEditName(qrData.name)
      setEditTargetUrl(qrData.target_url)

      const branding = qrData.branding || {}
      setQrDotsColor(branding.dots_color || "#2563eb")
      setQrDotsType(branding.dots_type || "rounded")
      setQrCornersColor(branding.corners_color || "#1e40af")
      setQrCornersType(branding.corners_type || "extra-rounded")
      setQrBgColor(branding.bg_color || "#ffffff")

      // 2. Fetch Analytics
      const analyticsRes = await fetch(`${import.meta.env.VITE_API_URL}/qrcodes/${id}/analytics`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (analyticsRes.ok) {
        const analyticsData = await analyticsRes.json()
        setAnalytics(analyticsData)
      }
    } catch (err) {
      console.error(err)
      await appAlert("Error loading QR Code details.", { title: "Error", variant: "error" })
      navigate("/qrcodes")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [id])

  // Instantiate and render styled QR Code
  useEffect(() => {
    if (loading || !qrCodeData) return
    
    const redirectUrl = `${import.meta.env.VITE_API_URL.replace("/api/v1", "")}/qrcodes/r/${qrCodeData.short_id}`

    const qrCode = new QRCodeStyling({
      width: 180,
      height: 180,
      type: "svg",
      data: redirectUrl,
      dotsOptions: {
        color: qrDotsColor,
        type: qrDotsType as any
      },
      cornersSquareOptions: {
        color: qrCornersColor,
        type: qrCornersType as any
      },
      backgroundOptions: {
        color: qrBgColor
      }
    })

    if (qrCanvasRef.current) {
      qrCanvasRef.current.innerHTML = ""
      qrCode.append(qrCanvasRef.current)
    }
    setQrCodeInstance(qrCode)
  }, [loading, qrCodeData, qrDotsColor, qrDotsType, qrCornersColor, qrCornersType, qrBgColor])

  const copyRedirectLink = () => {
    if (!qrCodeData) return
    const redirectUrl = `${import.meta.env.VITE_API_URL.replace("/api/v1", "")}/qrcodes/r/${qrCodeData.short_id}`
    navigator.clipboard.writeText(redirectUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const downloadQR = () => {
    if (qrCodeInstance) {
      qrCodeInstance.download({ name: `${qrCodeData?.name || "qrcode"}-custom`, extension: "png" })
    }
  }

  const handleUpdateBranding = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return
    setSavingSettings(true)
    setSaveSuccessMsg("")
    const token = localStorage.getItem("token")
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/qrcodes/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          branding: {
            dots_color: qrDotsColor,
            dots_type: qrDotsType,
            corners_color: qrCornersColor,
            corners_type: qrCornersType,
            bg_color: qrBgColor
          }
        })
      })
      if (res.ok) {
        setSaveSuccessMsg("Branding parameters updated successfully!")
      } else {
        await appAlert("Failed to update branding settings.", { title: "Error", variant: "error" })
      }
    } catch (err) {
      console.error(err)
    } finally {
      setSavingSettings(false)
    }
  }

  const handleSaveMetadata = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id || editName.trim() === "" || editTargetUrl.trim() === "") return
    setSavingSettings(true)
    const token = localStorage.getItem("token")
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/qrcodes/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: editName.trim(),
          target_url: editTargetUrl.trim()
        })
      })
      if (res.ok) {
        const updated = await res.json()
        setQrCodeData(updated)
        setIsEditingMetadata(false)
        setSaveSuccessMsg("QR Details updated successfully!")
        setTimeout(() => setSaveSuccessMsg(""), 3000)
        // If name changed, reload page to sync sidebar forms/QR list
        if (updated.name !== qrCodeData.name) {
          setTimeout(() => window.location.reload(), 300)
        }
      } else {
        await appAlert("Failed to update QR details.", { title: "Error", variant: "error" })
      }
    } catch (err) {
      console.error(err)
    } finally {
      setSavingSettings(false)
    }
  }

  const handleDeleteQR = async () => {
    if (!id || !(await appConfirm("Are you sure you want to delete this QR Code? This action cannot be undone.", { title: "Delete QR Code", confirmText: "Delete" }))) return
    setDeleting(true)
    const token = localStorage.getItem("token")
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/qrcodes/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        // Reload layout to sync sidebar tree
        navigate("/qrcodes")
        setTimeout(() => window.location.reload(), 300)
      } else {
        await appAlert("Failed to delete QR Code.", { title: "Error", variant: "error" })
      }
    } catch (err) {
      console.error(err)
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return <div className="text-center py-12 text-slate-500">Loading details...</div>
  }

  const redirectUrl = `${import.meta.env.VITE_API_URL.replace("/api/v1", "")}/qrcodes/r/${qrCodeData?.short_id}`

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center space-x-3 w-full sm:w-auto">
          <Button 
            variant="outline" 
            size="icon" 
            onClick={() => navigate("/qrcodes")} 
            className="border-slate-200 shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          
          {isEditingMetadata ? (
            <form onSubmit={handleSaveMetadata} className="flex flex-col sm:flex-row items-end sm:items-center gap-2 w-full">
              <div className="space-y-1 w-full sm:w-60">
                <Input 
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="QR Name"
                  className="h-9 border-slate-200 font-semibold text-slate-900"
                />
              </div>
              <div className="space-y-1 w-full sm:w-80">
                <Input 
                  required
                  type="url"
                  value={editTargetUrl}
                  onChange={(e) => setEditTargetUrl(e.target.value)}
                  placeholder="Target URL"
                  className="h-9 border-slate-200 text-xs text-slate-700"
                />
              </div>
              <div className="flex space-x-1 shrink-0">
                <Button 
                  type="submit"
                  size="sm"
                  className="bg-blue-600 hover:bg-blue-700 text-white h-9 px-3"
                >
                  Save
                </Button>
                <Button 
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditName(qrCodeData.name)
                    setEditTargetUrl(qrCodeData.target_url)
                    setIsEditingMetadata(false)
                  }}
                  className="border-slate-200 h-9 px-3"
                >
                  Cancel
                </Button>
              </div>
            </form>
          ) : (
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-lg font-bold tracking-tight text-slate-900">{qrCodeData?.name}</span>
                <button
                  onClick={() => setIsEditingMetadata(true)}
                  className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 transition-colors"
                  title="Edit name and url"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-slate-500 flex items-center mt-0.5">
                Target URL: 
                <a 
                  href={qrCodeData?.target_url} 
                  target="_blank" 
                  rel="noreferrer" 
                  className="text-blue-600 hover:underline inline-flex items-center ml-1.5 font-medium"
                >
                  {qrCodeData?.target_url} <ExternalLink className="w-3 h-3 ml-0.5" />
                </a>
              </p>
            </div>
          )}
        </div>
        <Button 
          variant="outline" 
          disabled={deleting}
          onClick={handleDeleteQR}
          className="border-red-200 text-red-600 hover:bg-red-50"
        >
          <Trash2 className="w-4 h-4 mr-2" /> Delete QR Code
        </Button>
      </div>

      {/* Overview Analytics Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="shadow-sm border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Scans</CardTitle>
            <Activity className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-slate-900">{analytics?.total_scans || 0}</div>
            <p className="text-[10px] text-slate-400 mt-1">Total redirect link hits</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Unique Scans</CardTitle>
            <Users className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-slate-900">{analytics?.unique_scans || 0}</div>
            <p className="text-[10px] text-slate-400 mt-1">Deduplicated unique IP visitors</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Redirect Link</CardTitle>
            <Globe className="w-4 h-4 text-indigo-500" />
          </CardHeader>
          <CardContent className="space-y-1">
            <div className="flex items-center space-x-1.5">
              <span className="text-[11px] font-mono font-bold bg-slate-100 px-2 py-0.5 rounded text-slate-700 max-w-[200px] truncate">
                {redirectUrl}
              </span>
              <button
                onClick={copyRedirectLink}
                className="p-1.5 hover:bg-slate-100 rounded text-slate-500 hover:text-slate-700 transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
            <p className="text-[9px] text-slate-400">Share this short URL to collect scans analytics</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Grid: QR branding & Telemetry details */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Style Customizer */}
        <Card className="md:col-span-2 shadow-sm border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center space-x-3 pb-3 border-b border-slate-100">
            <div className="p-2 bg-slate-50 rounded-lg text-slate-500">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold">QR Code Branding Settings</CardTitle>
              <CardDescription>Configure localized custom styles for this QR code.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleUpdateBranding} className="space-y-5">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Dots Color</label>
                    <div className="flex items-center space-x-2">
                      <input 
                        type="color" 
                        value={qrDotsColor}
                        onChange={(e) => setQrDotsColor(e.target.value)}
                        className="w-10 h-10 border border-slate-200 rounded cursor-pointer p-0"
                      />
                      <Input 
                        value={qrDotsColor}
                        onChange={(e) => setQrDotsColor(e.target.value)}
                        className="text-xs font-semibold text-slate-700"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Dots Style</label>
                    <CustomSelect 
                      value={qrDotsType}
                      onChange={(val) => setQrDotsType(val)}
                      options={[
                        { value: "rounded", label: "Rounded Dots" },
                        { value: "dots", label: "Dotted Circle" },
                        { value: "classy", label: "Classy Curved" },
                        { value: "classy-rounded", label: "Classy Rounded" },
                        { value: "square", label: "Square Blocks" },
                        { value: "extra-rounded", label: "Extra Rounded" }
                      ]}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Corners Color</label>
                    <div className="flex items-center space-x-2">
                      <input 
                        type="color" 
                        value={qrCornersColor}
                        onChange={(e) => setQrCornersColor(e.target.value)}
                        className="w-10 h-10 border border-slate-200 rounded cursor-pointer p-0"
                      />
                      <Input 
                        value={qrCornersColor}
                        onChange={(e) => setQrCornersColor(e.target.value)}
                        className="text-xs font-semibold text-slate-700"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Corners Style</label>
                    <CustomSelect 
                      value={qrCornersType}
                      onChange={(val) => setQrCornersType(val)}
                      options={[
                        { value: "extra-rounded", label: "Extra Rounded" },
                        { value: "dot", label: "Circular Dot" },
                        { value: "square", label: "Square Border" },
                        { value: "outround", label: "Outround Corner" },
                        { value: "round", label: "Round Corner" }
                      ]}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Background Color</label>
                    <div className="flex items-center space-x-2">
                      <input 
                        type="color" 
                        value={qrBgColor}
                        onChange={(e) => setQrBgColor(e.target.value)}
                        className="w-10 h-10 border border-slate-200 rounded cursor-pointer p-0"
                      />
                      <Input 
                        value={qrBgColor}
                        onChange={(e) => setQrBgColor(e.target.value)}
                        className="text-xs font-semibold text-slate-700"
                      />
                    </div>
                  </div>
                </div>

                {/* Styled output and download options */}
                <div className="flex flex-col items-center justify-center bg-slate-50 border border-slate-100 rounded-lg p-6 relative">
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-4">Branded Output</p>
                  <div 
                    ref={qrCanvasRef}
                    className="p-3 bg-white rounded-xl shadow-sm border border-slate-200 flex items-center justify-center shrink-0"
                  />
                  <Button 
                    type="button"
                    onClick={downloadQR}
                    className="mt-6 bg-slate-900 hover:bg-slate-800 text-white w-full flex items-center justify-center shadow-sm"
                  >
                    <Download className="w-4 h-4 mr-2" /> Download QR Code (PNG)
                  </Button>
                </div>
              </div>

              {saveSuccessMsg && (
                <p className="text-sm text-emerald-600 font-semibold flex items-center">
                  <Check className="w-4 h-4 mr-1" /> {saveSuccessMsg}
                </p>
              )}

              <Button 
                type="submit" 
                disabled={savingSettings}
                className="bg-blue-600 hover:bg-blue-700 text-white flex items-center"
              >
                <Save className="w-4 h-4 mr-2" />
                {savingSettings ? "Saving..." : "Save Branding Settings"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Scan Countries demographics */}
        <Card className="shadow-sm border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Location Breakdown</CardTitle>
            <CardDescription>Scanning location countries demographics.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {(!analytics?.top_countries || analytics.top_countries.length === 0) ? (
              <div className="text-center py-12 text-slate-400 text-xs">
                No location scan data registered yet.
              </div>
            ) : (
              <div className="space-y-3">
                {analytics.top_countries.map((c: any, index: number) => {
                  const maxCount = analytics.top_countries[0]?.count || 1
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

      {/* Scanner IP log list */}
      <Card className="shadow-sm border-slate-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base font-semibold">Scan Activity Logs</CardTitle>
          <CardDescription>Recent redirect hits with resolved IP and country information.</CardDescription>
        </CardHeader>
        <CardContent>
          {(!analytics?.scans || analytics.scans.length === 0) ? (
            <div className="text-center py-8 text-slate-400 text-sm">
              No scans recorded yet. Share your redirect link to start collecting statistics.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 text-xs uppercase tracking-wider font-semibold">
                    <th className="py-2.5 px-2">IP Address</th>
                    <th className="py-2.5 px-2">Country / Region</th>
                    <th className="py-2.5 px-2">City</th>
                    <th className="py-2.5 px-2">Date Scanned</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 text-slate-700">
                  {analytics.scans.map((scan: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-2.5 px-2 font-mono text-xs text-slate-800">{scan.ip_address}</td>
                      <td className="py-2.5 px-2">
                        <div className="flex items-center space-x-1.5">
                          <span className="text-xs bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-semibold">
                            {scan.country_code}
                          </span>
                          <span className="font-semibold text-slate-900">{scan.country}</span>
                          <span className="text-xs text-slate-400">({scan.region})</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-slate-600">{scan.city}</td>
                      <td className="py-2.5 px-2 text-slate-500 text-xs">
                        {new Date(scan.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
