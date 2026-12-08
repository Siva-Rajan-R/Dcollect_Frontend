import { useEffect, useState, useRef } from "react"
import { useParams, useNavigate, Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { appAlert, appConfirm } from "@/components/ui/popup"
import {
  ChevronLeft,
  Trash2,
  Download,
  Save,
  Upload,
  ExternalLink,
  Plus,
  Trash,
  RotateCw,
  X,
} from "lucide-react"
import QRCodeStyling from "qr-code-styling"
import { DetailTabs } from "@/components/DetailTabs"
import { ActivityAnalytics } from "@/components/ActivityAnalytics"
import { TrackingLink } from "@/components/TrackingLink"

export default function CardDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [loading, setLoading] = useState(true)
  const [cardData, setCardData] = useState<any>(null)
  const [deleting, setDeleting] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploadingSide, setUploadingSide] = useState<"front" | "back" | null>(null)
  const [saveSuccessMsg, setSaveSuccessMsg] = useState("")

  // Profile & contact states
  const [name, setName] = useState("")
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [title, setTitle] = useState("")
  const [company, setCompany] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [website, setWebsite] = useState("")
  const [address, setAddress] = useState("")

  // Social links
  const [linkedin, setLinkedin] = useState("")
  const [twitter, setTwitter] = useState("")
  const [github, setGithub] = useState("")

  // Custom images
  const [frontImageUrl, setFrontImageUrl] = useState("")
  const [backImageUrl, setBackImageUrl] = useState("")

  // Custom fields
  const [customFields, setCustomFields] = useState<{ label: string; value: string }[]>([])

  const qrCanvasRef = useRef<HTMLDivElement>(null)
  const [qrCodeInstance, setQrCodeInstance] = useState<QRCodeStyling | null>(null)

  const frontInputRef = useRef<HTMLInputElement>(null)
  const backInputRef = useRef<HTMLInputElement>(null)

  const apiBase = (import.meta.env.VITE_API_URL || "").replace(/\/api\/v1\/?$/, "")

  const applyCardToForm = (data: any) => {
    setCardData(data)
    setName(data.name || "")
    setFirstName(data.first_name || "")
    setLastName(data.last_name || "")
    setTitle(data.title || "")
    setCompany(data.company || "")
    setEmail(data.email || "")
    setPhone(data.phone || "")
    setWebsite(data.website || "")
    setAddress(data.address || "")
    setLinkedin(data.social_links?.linkedin || "")
    setTwitter(data.social_links?.twitter || "")
    setGithub(data.social_links?.github || "")
    setFrontImageUrl(data.front_image_url || "")
    setBackImageUrl(data.back_image_url || "")
    setCustomFields(data.custom_fields || [])
  }

  const fetchData = async () => {
    if (!id) return
    const token = localStorage.getItem("token")
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/cards/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (!res.ok) throw new Error("Failed to fetch card details")
      const data = await res.json()
      applyCardToForm(data)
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
    const redirectBase = apiBase || window.location.origin.replace("5173", "8000")
    const redirectUrl = `${redirectBase}/cards/r/${cardData.short_id}`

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
  }, [loading, cardData, apiBase])

  const persistCardFields = async (patch: Record<string, any>) => {
    if (!id) return null
    const token = localStorage.getItem("token")
    const res = await fetch(`${import.meta.env.VITE_API_URL}/cards/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(patch)
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      throw new Error(data.detail || "Failed to update business card.")
    }
    return data
  }

  const handleImageUpload = async (file: File | undefined, type: "front" | "back") => {
    if (!file || !id) return
    const token = localStorage.getItem("token")
    const workspaceId = localStorage.getItem("workspaceId")
    const formData = new FormData()
    formData.append("record_id", id)
    formData.append("field_id", type)
    formData.append("access_level", "public")
    formData.append("file", file)
    formData.append("workspace_id", workspaceId || "")
    if (name.trim() || cardData?.name) {
      formData.append("item_name", name.trim() || cardData.name)
      formData.append("item_type", "cards")
    }

    setUploadingSide(type)
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/storage/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      })
      const attachment = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(attachment.detail || "Upload failed. Make sure storage service is running.")
      }
      const attachmentId = attachment.id || attachment._id
      if (!attachmentId) {
        throw new Error("Upload succeeded but returned no attachment ID.")
      }

      const permanentUrl = `${import.meta.env.VITE_API_URL}/cards/${id}/media/${attachmentId}`
      const patch = type === "front" ? { front_image_url: permanentUrl } : { back_image_url: permanentUrl }
      const updated = await persistCardFields(patch)
      if (updated) {
        applyCardToForm(updated)
      } else if (type === "front") {
        setFrontImageUrl(permanentUrl)
      } else {
        setBackImageUrl(permanentUrl)
      }

      setSaveSuccessMsg(`${type === "front" ? "Front" : "Back"} artwork uploaded & saved!`)
      setTimeout(() => setSaveSuccessMsg(""), 3000)
    } catch (err: any) {
      console.error(err)
      await appAlert(err?.message || "Failed to upload card artwork.", { title: "Upload Error", variant: "error" })
    } finally {
      setUploadingSide(null)
    }
  }

  const handleClearImage = async (type: "front" | "back", e: React.MouseEvent) => {
    e.stopPropagation()
    if (!id) return
    try {
      const patch = type === "front" ? { front_image_url: null } : { back_image_url: null }
      const updated = await persistCardFields(patch)
      if (updated) applyCardToForm(updated)
      if (type === "front") setFrontImageUrl("")
      else setBackImageUrl("")
    } catch (err: any) {
      await appAlert(err?.message || "Failed to remove image.", { title: "Error", variant: "error" })
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return
    if (!name.trim() || !firstName.trim() || !lastName.trim()) {
      await appAlert("Card name, First Name, and Last Name are required.", { title: "Validation Error", variant: "error" })
      return
    }

    setSaving(true)
    setSaveSuccessMsg("")
    try {
      const updated = await persistCardFields({
        name: name.trim(),
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        title: title.trim() || null,
        company: company.trim() || null,
        email: email.trim() || null,
        phone: phone.trim() || null,
        website: website.trim() || null,
        address: address.trim() || null,
        front_image_url: frontImageUrl.trim() || null,
        back_image_url: backImageUrl.trim() || null,
        social_links: {
          linkedin: linkedin.trim() || null,
          twitter: twitter.trim() || null,
          github: github.trim() || null,
        },
        custom_fields: customFields
          .filter(f => f.label.trim() !== "" && f.value.trim() !== "")
          .map(f => ({ label: f.label.trim(), value: f.value.trim() }))
      })
      if (updated) {
        applyCardToForm(updated)
      }
      setSaveSuccessMsg("Business card details saved successfully!")
      setTimeout(() => setSaveSuccessMsg(""), 3500)
    } catch (err: any) {
      console.error(err)
      await appAlert(err?.message || "Failed to update card details.", { title: "Error", variant: "error" })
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
      } else {
        const errData = await res.json().catch(() => ({}))
        await appAlert(errData.detail || "Failed to delete card.", { title: "Error", variant: "error" })
      }
    } catch (err: any) {
      console.error(err)
      await appAlert(err?.message || "Network error while deleting card.", { title: "Error", variant: "error" })
    } finally {
      setDeleting(false)
    }
  }

  const downloadQR = () => {
    if (qrCodeInstance) {
      qrCodeInstance.download({ name: `${name || "business-card"}-qr`, extension: "png" })
    }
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

  const redirectBase = apiBase || window.location.origin.replace("5173", "8000")
  const shortRedirectUrl = `${redirectBase}/cards/r/${cardData?.short_id}`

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
            <span className="text-lg font-bold tracking-tight text-slate-900">
              {firstName} {lastName} <span className="text-sm font-medium text-slate-400">({name})</span>
            </span>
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

      <DetailTabs
        info={
          <>
            <div className="grid gap-6 grid-cols-1 lg:grid-cols-4">
              {/* Editor Form - Takes 3 columns on large screens */}
              <Card className="lg:col-span-3 shadow-sm border-slate-200 bg-white">
                <CardHeader>
                  <CardTitle className="text-base font-semibold">Design &amp; Profile Details</CardTitle>
                  <CardDescription>Customize contact details, social links, card artwork (Front/Back), and custom fields.</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSave} className="space-y-6">
                    {/* Identity & Role */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Internal Card Name</label>
                        <Input value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Sales - John Doe" />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">First Name</label>
                        <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} required placeholder="John" />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Last Name</label>
                        <Input value={lastName} onChange={(e) => setLastName(e.target.value)} required placeholder="Doe" />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Job Title</label>
                        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Principal Architect" />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Company</label>
                        <Input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="e.g. Debuggers Technologies" />
                      </div>
                    </div>

                    {/* Contact Info */}
                    <div className="border-t border-slate-100 pt-5 space-y-4">
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Contact Information (Public Profile &amp; vCard)</label>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Email</label>
                          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="john@company.com" />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Phone</label>
                          <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 555 019 2831" />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Website</label>
                          <Input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://example.com" />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Office Address</label>
                          <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="123 Business Ave, Suite 400" />
                        </div>
                      </div>
                    </div>

                    {/* Social Links */}
                    <div className="border-t border-slate-100 pt-5 space-y-4">
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Social Profiles</label>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">LinkedIn URL</label>
                          <Input value={linkedin} onChange={(e) => setLinkedin(e.target.value)} placeholder="https://linkedin.com/in/..." />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">X / Twitter URL</label>
                          <Input value={twitter} onChange={(e) => setTwitter(e.target.value)} placeholder="https://x.com/..." />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">GitHub URL</label>
                          <Input value={github} onChange={(e) => setGithub(e.target.value)} placeholder="https://github.com/..." />
                        </div>
                      </div>
                    </div>

                    {/* Dotted Card upload containers */}
                    <div className="border-t border-slate-100 pt-5 space-y-3">
                      <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Card Artwork (9.0cm x 5.5cm Aspect)</label>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                        {/* Front Side Upload */}
                        <div className="space-y-2 flex flex-col items-start w-full">
                          <div className="flex items-center justify-between w-full max-w-[450px]">
                            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Front Design</span>
                            {frontImageUrl && (
                              <button
                                type="button"
                                onClick={(e) => handleClearImage("front", e)}
                                className="text-[10px] text-red-500 hover:text-red-700 font-semibold inline-flex items-center gap-0.5"
                              >
                                <X className="w-3 h-3" /> Remove
                              </button>
                            )}
                          </div>
                          <input
                            type="file"
                            accept="image/*"
                            ref={frontInputRef}
                            className="hidden"
                            onChange={(e) => {
                              handleImageUpload(e.target.files?.[0], "front")
                              e.target.value = ""
                            }}
                          />
                          <div
                            onClick={() => frontInputRef.current?.click()}
                            style={{ width: "100%", maxWidth: "450px", aspectRatio: "9/5.5" }}
                            className="border-2 border-dashed border-slate-300 hover:border-blue-500 hover:bg-slate-50/50 cursor-pointer rounded-2xl relative overflow-hidden transition-all duration-200 flex flex-col justify-center items-center text-center p-4 group select-none shadow-sm"
                          >
                            {uploadingSide === "front" ? (
                              <span className="text-xs font-semibold text-blue-600">Uploading Front Design...</span>
                            ) : frontImageUrl ? (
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
                          <div className="flex items-center justify-between w-full max-w-[450px]">
                            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Back Design (Optional)</span>
                            {backImageUrl && (
                              <button
                                type="button"
                                onClick={(e) => handleClearImage("back", e)}
                                className="text-[10px] text-red-500 hover:text-red-700 font-semibold inline-flex items-center gap-0.5"
                              >
                                <X className="w-3 h-3" /> Remove
                              </button>
                            )}
                          </div>
                          <input
                            type="file"
                            accept="image/*"
                            ref={backInputRef}
                            className="hidden"
                            onChange={(e) => {
                              handleImageUpload(e.target.files?.[0], "back")
                              e.target.value = ""
                            }}
                          />
                          <div
                            onClick={() => backInputRef.current?.click()}
                            style={{ width: "100%", maxWidth: "450px", aspectRatio: "9/5.5" }}
                            className="border-2 border-dashed border-slate-300 hover:border-blue-500 hover:bg-slate-50/50 cursor-pointer rounded-2xl relative overflow-hidden transition-all duration-200 flex flex-col justify-center items-center text-center p-4 group select-none shadow-sm"
                          >
                            {uploadingSide === "back" ? (
                              <span className="text-xs font-semibold text-blue-600">Uploading Back Design...</span>
                            ) : backImageUrl ? (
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

                    <div className="flex items-center space-x-3 pt-4 border-t border-slate-100">
                      <Button type="submit" disabled={saving || uploadingSide !== null} className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm">
                        <Save className="w-4 h-4 mr-2" /> {saving ? "Saving..." : "Save Card Details"}
                      </Button>
                      {saveSuccessMsg && <span className="text-xs text-emerald-600 font-semibold">{saveSuccessMsg}</span>}
                    </div>
                  </form>
                </CardContent>
              </Card>

              {/* Trackable QR preview */}
              <div className="lg:col-span-1">
                <Card className="flex h-fit min-w-0 flex-col items-center gap-4 border-slate-200 bg-white p-6 shadow-sm">
                  <p className="text-center text-[10px] font-bold uppercase tracking-wider text-slate-400">Trackable QR Code</p>
                  <div ref={qrCanvasRef} className="light-preview rounded-xl border border-slate-150 bg-white p-3 shadow-sm" />
                  <TrackingLink url={shortRedirectUrl} />
                  <Button onClick={downloadQR} variant="outline" size="sm" className="text-xs w-full flex items-center justify-center">
                    <Download className="w-3.5 h-3.5 mr-1.5" /> Download QR Code
                  </Button>
                </Card>
              </div>
            </div>
          </>
        }
        analytics={<ActivityAnalytics id={id} kind="visits" />}
      />
    </div>
  )
}
