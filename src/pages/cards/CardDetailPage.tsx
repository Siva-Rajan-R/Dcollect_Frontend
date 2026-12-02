import { useEffect, useState, useRef } from "react"
import { useParams, useNavigate, Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { appAlert, appConfirm } from "@/components/ui/popup"
import { 
  ChevronLeft, 
  Copy, 
  Check, 
  Trash2, 
  Download, 
  Save, 
  Activity, 
  Globe, 
  Users, 
  Upload, 
  ExternalLink,
  Plus,
  Trash,
  RotateCw
} from "lucide-react"
import QRCodeStyling from "qr-code-styling"

export default function CardDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [loading, setLoading] = useState(true)
  const [cardData, setCardData] = useState<any>(null)
  const [analytics, setAnalytics] = useState<any>(null)
  const [copied, setCopied] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveSuccessMsg, setSaveSuccessMsg] = useState("")

  // Form states
  const [name, setName] = useState("")
  
  // Custom images
  const [frontImageUrl, setFrontImageUrl] = useState("")
  const [backImageUrl, setBackImageUrl] = useState("")

  // Custom fields
  const [customFields, setCustomFields] = useState<{ label: string; value: string }[]>([])


  const qrCanvasRef = useRef<HTMLDivElement>(null)
  const [qrCodeInstance, setQrCodeInstance] = useState<QRCodeStyling | null>(null)
  
  const frontInputRef = useRef<HTMLInputElement>(null)
  const backInputRef = useRef<HTMLInputElement>(null)

  const fetchData = async () => {
    if (!id) return
    const token = localStorage.getItem("token")
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/cards/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (!res.ok) throw new Error("Failed to fetch card details")
      const data = await res.json()
      setCardData(data)

      setName(data.name || "")
      setFrontImageUrl(data.front_image_url || "")
      setBackImageUrl(data.back_image_url || "")
      setCustomFields(data.custom_fields || [])

      const analyticsRes = await fetch(`${import.meta.env.VITE_API_URL}/cards/${id}/analytics`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (analyticsRes.ok) {
        const analyticsData = await analyticsRes.json()
        setAnalytics(analyticsData)
      }
    } catch (err) {
      console.error(err)
      await appAlert("Error loading business card details.", { title: "Error", variant: "error" })
      navigate("/cards")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [id])

  useEffect(() => {
    if (loading || !cardData) return
    const redirectUrl = `${window.location.origin.replace("5173", "8000")}/cards/r/${cardData.short_id}`

    const qrCode = new QRCodeStyling({
      width: 130,
      height: 130,
      type: "svg",
      data: redirectUrl,
      dotsOptions: {
        color: "#2563eb",
        type: "rounded"
      },
      cornersSquareOptions: {
        color: "#1e40af",
        type: "extra-rounded"
      },
      backgroundOptions: {
        color: "#ffffff"
      }
    })

    if (qrCanvasRef.current) {
      qrCanvasRef.current.innerHTML = ""
      qrCode.append(qrCanvasRef.current)
    }
    setQrCodeInstance(qrCode)
  }, [loading, cardData])

  const handleImageUpload = async (file: File | undefined, type: "front" | "back") => {
    if (!file || !id) return
    const token = localStorage.getItem("token")
    const workspaceId = localStorage.getItem("workspaceId")
    const formData = new FormData()
    formData.append("record_id", id)
    formData.append("field_id", type)
    formData.append("file", file)
    formData.append("workspace_id", workspaceId || "")
    if (cardData?.name) {
      formData.append("item_name", cardData.name)
      formData.append("item_type", "cards")
    }

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/storage/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      })
      if (res.ok) {
        const attachment = await res.json()
        const attachmentId = attachment.id || attachment._id
        if (!attachmentId) {
          console.error("No attachment ID found in upload response:", attachment)
          return
        }
        const downloadRes = await fetch(`${import.meta.env.VITE_API_URL}/storage/download/${attachmentId}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (downloadRes.ok) {
          const downloadData = await downloadRes.json()
          const resolvedUrl = (downloadData.url || "").replace("minio:9000", "localhost:9000").replace("127.0.0.1:9000", "localhost:9000")
          if (type === "front") {
            setFrontImageUrl(resolvedUrl)
          } else {
            setBackImageUrl(resolvedUrl)
          }
        }
      } else {
        await appAlert("Upload failed. Make sure storage service is running.", { title: "Upload Error", variant: "error" })
      }
    } catch (err) {
      console.error(err)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return
    setSaving(true)
    setSaveSuccessMsg("")
    const token = localStorage.getItem("token")
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/cards/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: name.trim(),
          first_name: name.trim(),
          last_name: "",
          front_image_url: frontImageUrl || undefined,
          back_image_url: backImageUrl || undefined,
          custom_fields: customFields.filter(f => f.label.trim() !== "" && f.value.trim() !== "")
        })
      })
      if (res.ok) {
        setSaveSuccessMsg("Business card details saved successfully!")
        setTimeout(() => setSaveSuccessMsg(""), 3000)
        if (name !== cardData?.name) {
          setTimeout(() => window.location.reload(), 300)
        }
      } else {
        await appAlert("Failed to update card details.", { title: "Error", variant: "error" })
      }
    } catch (err) {
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!id || !(await appConfirm("Are you sure you want to delete this business card? This will also remove all associated scan logs.", { title: "Delete Business Card", confirmText: "Delete" }))) return
    setDeleting(true)
    const token = localStorage.getItem("token")
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/cards/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        navigate("/cards")
        setTimeout(() => window.location.reload(), 300)
      } else {
        await appAlert("Failed to delete card.", { title: "Error", variant: "error" })
      }
    } catch (err) {
      console.error(err)
    } finally {
      setDeleting(false)
    }
  }

  const downloadQR = () => {
    if (qrCodeInstance) {
      qrCodeInstance.download({ name: `${name}-qr`, extension: "png" })
    }
  }

  const copyShortUrl = () => {
    const url = `${window.location.origin.replace("5173", "8000")}/cards/r/${cardData?.short_id}`
    navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const addCustomField = () => {
    setCustomFields([...customFields, { label: "", value: "" }])
  }

  const removeCustomField = (index: number) => {
    setCustomFields(customFields.filter((_, idx) => idx !== index))
  }

  const updateCustomField = (index: number, key: "label" | "value", val: string) => {
    const updated = [...customFields]
    updated[index][key] = val
    setCustomFields(updated)
  }

  if (loading) {
    return <div className="text-center py-12 text-slate-500">Loading details...</div>
  }

  const shortRedirectUrl = `${window.location.origin.replace("5173", "8000")}/cards/r/${cardData?.short_id}`

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center space-x-3">
          <Button 
            variant="outline" 
            size="icon" 
            onClick={() => navigate("/cards")} 
            className="border-slate-200"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <div>
            <span className="text-lg font-bold tracking-tight text-slate-900">{name}</span>
            <p className="text-sm text-slate-500 flex items-center mt-0.5">
              Target Public Link: 
              <Link 
                to={`/public/card/${id}`} 
                target="_blank" 
                className="text-blue-600 hover:underline inline-flex items-center ml-1.5 font-medium"
              >
                /public/card/{id} <ExternalLink className="w-3 h-3 ml-0.5" />
              </Link>
            </p>
          </div>
        </div>
        <Button 
          variant="outline" 
          disabled={deleting}
          onClick={handleDelete}
          className="border-red-200 text-red-600 hover:bg-red-50"
        >
          <Trash2 className="w-4 h-4 mr-2" /> Delete Card
        </Button>
      </div>

      {/* Analytics Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="shadow-sm border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total scans</CardTitle>
            <Activity className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-slate-900">{analytics?.total_scans || 0}</div>
            <p className="text-[10px] text-slate-400 mt-1">QR redirect url hits</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Unique Scans</CardTitle>
            <Users className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-slate-900">{analytics?.unique_scans || 0}</div>
            <p className="text-[10px] text-slate-400 mt-1">Deduplicated visitor IPs</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Short Redirect URL</CardTitle>
            <Globe className="w-4 h-4 text-indigo-500" />
          </CardHeader>
          <CardContent className="space-y-1">
            <div className="flex items-center space-x-1.5">
              <span className="text-[11px] font-mono font-bold bg-slate-100 px-2 py-0.5 rounded text-slate-700 max-w-[200px] truncate">
                {shortRedirectUrl}
              </span>
              <button
                onClick={copyShortUrl}
                className="p-1.5 hover:bg-slate-100 rounded text-slate-500 hover:text-slate-700 transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 grid-cols-1 lg:grid-cols-4 my-6">
        {/* Editor Form - Takes 3 columns on large screens */}
        <Card className="lg:col-span-3 shadow-sm border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Design & Parameters</CardTitle>
            <CardDescription>Upload card image templates (Front/Back) and customize details.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-6">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Business Card Name</label>
                <Input value={name} onChange={(e) => setName(e.target.value)} required className="max-w-md" />
              </div>

              {/* Dotted Card upload containers */}
              <div className="space-y-3">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Card Artwork (9.0cm x 5.5cm Aspect)</label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Front Side Upload */}
                  <div className="space-y-2 flex flex-col items-start w-full">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Front Design</span>
                    <input 
                      type="file" 
                      accept="image/*" 
                      ref={frontInputRef}
                      className="hidden" 
                      onChange={(e) => handleImageUpload(e.target.files?.[0], "front")}
                    />
                    <div 
                      onClick={() => frontInputRef.current?.click()}
                      style={{ width: "100%", maxWidth: "450px", aspectRatio: "9/5.5" }}
                      className="border-2 border-dashed border-slate-300 hover:border-blue-500 hover:bg-slate-50/50 cursor-pointer rounded-2xl relative overflow-hidden transition-all duration-200 flex flex-col justify-center items-center text-center p-4 group select-none shadow-sm"
                    >
                      {frontImageUrl ? (
                        <>
                          <img src={frontImageUrl} alt="Front Design" className="absolute inset-0 w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                            <span className="text-xs font-bold text-white flex items-center"><RotateCw className="w-3.5 h-3.5 mr-1" /> Replace Image</span>
                          </div>
                        </>
                      ) : (
                        <div className="space-y-2 text-slate-400">
                          <Upload className="w-7 h-7 mx-auto text-slate-300" />
                          <p className="text-xs font-semibold">Upload Front</p>
                          <p className="text-[9px] text-slate-400 font-medium">Click to select file</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Back Side Upload */}
                  <div className="space-y-2 flex flex-col items-start w-full">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Back Design (Optional)</span>
                    <input 
                      type="file" 
                      accept="image/*" 
                      ref={backInputRef}
                      className="hidden" 
                      onChange={(e) => handleImageUpload(e.target.files?.[0], "back")}
                    />
                    <div 
                      onClick={() => backInputRef.current?.click()}
                      style={{ width: "100%", maxWidth: "450px", aspectRatio: "9/5.5" }}
                      className="border-2 border-dashed border-slate-300 hover:border-blue-500 hover:bg-slate-50/50 cursor-pointer rounded-2xl relative overflow-hidden transition-all duration-200 flex flex-col justify-center items-center text-center p-4 group select-none shadow-sm"
                    >
                      {backImageUrl ? (
                        <>
                          <img src={backImageUrl} alt="Back Design" className="absolute inset-0 w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                            <span className="text-xs font-bold text-white flex items-center"><RotateCw className="w-3.5 h-3.5 mr-1" /> Replace Image</span>
                          </div>
                        </>
                      ) : (
                        <div className="space-y-2 text-slate-400">
                          <Upload className="w-7 h-7 mx-auto text-slate-300" />
                          <p className="text-xs font-semibold">Upload Back</p>
                          <p className="text-[9px] text-slate-400 font-medium">Click to select file</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Custom fields manager */}
              <div className="border-t border-slate-100 pt-5 space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Additional Details (Custom Fields)</label>
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm" 
                    onClick={addCustomField}
                    className="h-7 text-xs border-blue-200 text-blue-600 hover:bg-blue-50"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" /> Add Field
                  </Button>
                </div>
                
                {customFields.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No additional custom fields created.</p>
                ) : (
                  <div className="space-y-2 max-w-xl">
                    {customFields.map((field, idx) => (
                      <div key={idx} className="flex items-center space-x-2 animate-in fade-in duration-100">
                        <Input 
                          placeholder="e.g. Mobile Phone" 
                          value={field.label}
                          onChange={(e) => updateCustomField(idx, "label", e.target.value)}
                          className="h-9 text-xs border-slate-200"
                        />
                        <Input 
                          placeholder="e.g. +1 234 567 890" 
                          value={field.value}
                          onChange={(e) => updateCustomField(idx, "value", e.target.value)}
                          className="h-9 text-xs border-slate-200"
                        />
                        <Button 
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => removeCustomField(idx)}
                          className="h-9 w-9 shrink-0 border-red-100 text-red-500 hover:bg-red-50"
                        >
                          <Trash className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center space-x-2 pt-4 border-t border-slate-100">
                <Button type="submit" disabled={saving} className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm">
                  <Save className="w-4 h-4 mr-2" /> {saving ? "Saving..." : "Save Card Details"}
                </Button>
                {saveSuccessMsg && <span className="text-xs text-emerald-600 font-semibold">{saveSuccessMsg}</span>}
              </div>
            </form>
          </CardContent>
        </Card>

        {/* QR Code & Countries column - Takes 1 column on large screens */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="shadow-sm border-slate-200 bg-white flex flex-col items-center justify-start p-6 h-fit">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-4 text-center">Trackable QR Code</p>
            <div ref={qrCanvasRef} className="p-3 border border-slate-150 rounded-xl bg-white shadow-sm mb-4" />
            <Button onClick={downloadQR} variant="outline" size="sm" className="text-xs w-full flex items-center justify-center">
              <Download className="w-3.5 h-3.5 mr-1.5" /> Download QR Code
            </Button>
          </Card>

          <Card className="shadow-sm border-slate-200 bg-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Countries Scan Share</CardTitle>
            </CardHeader>
            <CardContent>
              {(!analytics?.top_countries || analytics.top_countries.length === 0) ? (
                <div className="text-center py-6 text-slate-400 text-xs">No scans logged.</div>
              ) : (
                <div className="space-y-3">
                  {analytics.top_countries.map((c: any, idx: number) => {
                    const max = analytics.top_countries[0]?.count || 1
                    const pct = Math.round((c.count / max) * 100)
                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold text-slate-700">
                          <span>{c.country}</span>
                          <span>{c.count} scans</span>
                        </div>
                        <div className="w-full bg-slate-50 rounded-full h-1.5">
                          <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: `${pct}%` }} />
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

      {/* Geolocation Stats - Scanner Logs Full Width */}
      <div className="my-6">
        <Card className="w-full shadow-sm border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Scanner Logs</CardTitle>
            <CardDescription>Recent redirect scan events resolves.</CardDescription>
          </CardHeader>
          <CardContent>
            {(!analytics?.scans || analytics.scans.length === 0) ? (
              <div className="text-center py-6 text-slate-400 text-xs">No scan events registered.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 uppercase tracking-wider font-semibold">
                      <th className="py-2 px-1">IP</th>
                      <th className="py-2 px-1">Country</th>
                      <th className="py-2 px-1">City</th>
                      <th className="py-2 px-1">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-slate-700">
                    {analytics.scans.map((scan: any, idx: number) => (
                      <tr key={idx}>
                        <td className="py-2 px-1 font-mono">{scan.ip_address}</td>
                        <td className="py-2 px-1 font-semibold">{scan.country}</td>
                        <td className="py-2 px-1">{scan.city}</td>
                        <td className="py-2 px-1 text-slate-400">{new Date(scan.created_at).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
