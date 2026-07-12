import { useEffect, useState, useRef } from "react"
import { useParams, useNavigate, useSearchParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { 
  FileText, 
  Share2, 
  Database, 
  ChevronLeft, 
  ChevronRight, 
  Copy, 
  Check, 
  Globe, 
  Lock, 
  Edit3, 
  Eye,
  Trash2,
  Download
} from "lucide-react"
import QRCodeStyling from "qr-code-styling"

interface FormField {
  id: string
  name: string
  type: string
  options: {
    required?: boolean
  }
}

interface FormDetails {
  id: string
  workspace_id?: string
  name: string
  description?: string
  settings?: {
    is_public?: boolean
  }
  fields: FormField[]
}

interface RecordItem {
  id: string
  data: Record<string, any>
  created_at: string
}

export default function FormDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const publicLink = `${window.location.origin}/public/form/${id}`
  const [form, setForm] = useState<FormDetails | null>(null)
  const [records, setRecords] = useState<RecordItem[]>([])
  
  const tabParam = searchParams.get("tab")
  const defaultTab = (tabParam === "submissions" || tabParam === "fields" || tabParam === "share") ? tabParam : "submissions"
  const [activeTab, setActiveTab] = useState<"submissions" | "fields" | "share">(defaultTab)

  useEffect(() => {
    if (tabParam === "submissions" || tabParam === "fields" || tabParam === "share") {
      setActiveTab(tabParam)
    }
  }, [tabParam])

  const [loadingForm, setLoadingForm] = useState(true)
  const [loadingRecords, setLoadingRecords] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalRecords, setTotalRecords] = useState(0)

  const [copied, setCopied] = useState(false)
  const [isPublic, setIsPublic] = useState(true)

  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteRecords, setDeleteRecords] = useState(true)
  const [deleting, setDeleting] = useState(false)
  
  const [workspaceSettings, setWorkspaceSettings] = useState<any>(null)
  const [qrCodeInstance, setQrCodeInstance] = useState<QRCodeStyling | null>(null)
  const qrCodeRef = useRef<HTMLDivElement>(null)

  const handleDelete = async () => {
    setDeleting(true)
    try {
      const token = localStorage.getItem("token")
      const res = await fetch(`${import.meta.env.VITE_API_URL}/forms/${id}?delete_records=${deleteRecords}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      })
      if (!res.ok) throw new Error("Failed to delete form")
      navigate("/forms")
    } catch (err) {
      console.error(err)
      alert("Failed to delete form.")
    } finally {
      setDeleting(false)
      setShowDeleteModal(false)
    }
  }

  useEffect(() => {
    async function fetchFormDetails() {
      setLoadingForm(true)
      try {
        const token = localStorage.getItem("token")
        const res = await fetch(`${import.meta.env.VITE_API_URL}/forms/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (!res.ok) throw new Error("Failed to fetch form details")
        const data = await res.json()
        setForm(data)
        setIsPublic(data.settings?.is_public ?? true)
      } catch (err) {
        console.error(err)
      } finally {
        setLoadingForm(false)
      }
    }
    fetchFormDetails()
  }, [id])

  useEffect(() => {
    if (!form || !form.workspace_id) return
    async function fetchWorkspaceSettings() {
      try {
        const token = localStorage.getItem("token")
        const res = await fetch(`${import.meta.env.VITE_API_URL}/workspaces/${form!.workspace_id}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (res.ok) {
          const wsData = await res.json()
          setWorkspaceSettings(wsData.settings)
        }
      } catch (err) {
        console.error(err)
      }
    }
    fetchWorkspaceSettings()
  }, [form])

  useEffect(() => {
    if (activeTab !== "share" || !publicLink) return

    const qrSettings = workspaceSettings?.qr_code || {
      dots_color: "#2563eb",
      dots_type: "rounded",
      corners_color: "#1e40af",
      corners_type: "extra-rounded",
      bg_color: "#ffffff"
    }

    const qrCode = new QRCodeStyling({
      width: 140,
      height: 140,
      type: "svg",
      data: publicLink,
      dotsOptions: {
        color: qrSettings.dots_color || "#2563eb",
        type: (qrSettings.dots_type || "rounded") as any
      },
      cornersSquareOptions: {
        color: qrSettings.corners_color || "#1e40af",
        type: (qrSettings.corners_type || "extra-rounded") as any
      },
      backgroundOptions: {
        color: qrSettings.bg_color || "#ffffff"
      }
    })

    if (qrCodeRef.current) {
      qrCodeRef.current.innerHTML = ""
      qrCode.append(qrCodeRef.current)
    }
    setQrCodeInstance(qrCode)
  }, [activeTab, publicLink, workspaceSettings])

  const downloadQR = () => {
    if (qrCodeInstance) {
      qrCodeInstance.download({ name: `${form?.name || "form"}-qr-code`, extension: "png" })
    }
  }

  useEffect(() => {
    async function fetchRecords() {
      setLoadingRecords(true)
      try {
        const token = localStorage.getItem("token")
        const res = await fetch(
          `${import.meta.env.VITE_API_URL}/records/form/${id}?page=${page}&limit=10`,
          { headers: { Authorization: `Bearer ${token}` } }
        )
        if (!res.ok) throw new Error("Failed to fetch records")
        const data = await res.json()
        setRecords(data.items || [])
        setTotalPages(data.pages || 1)
        setTotalRecords(data.total || 0)
      } catch (err) {
        console.error(err)
      } finally {
        setLoadingRecords(false)
      }
    }
    if (form) {
      fetchRecords()
    }
  }, [id, form, page])

  const handleTogglePrivacy = async (publicStatus: boolean) => {
    if (!form) return
    try {
      const token = localStorage.getItem("token")
      const updatedSettings = { ...form.settings, is_public: publicStatus }
      const res = await fetch(`${import.meta.env.VITE_API_URL}/forms/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          settings: updatedSettings
        })
      })
      if (!res.ok) throw new Error("Failed to update privacy settings")
      const data = await res.json()
      setForm(data)
      setIsPublic(publicStatus)
    } catch (err) {
      console.error(err)
      alert("Failed to update sharing settings.")
    }
  }


  const copyToClipboard = () => {
    navigator.clipboard.writeText(publicLink)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (loadingForm) {
    return <div className="text-center py-12 text-slate-500">Loading form details...</div>
  }

  if (!form) {
    return <div className="text-center py-12 text-red-500">Form not found.</div>
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-200 pb-5 gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <span className="text-lg font-bold tracking-tight text-slate-900">{form.name}</span>
            <span className={`flex items-center space-x-1 text-xs font-semibold px-2.5 py-0.5 rounded-full ${
              isPublic ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-slate-100 text-slate-700 border border-slate-200"
            }`}>
              {isPublic ? (
                <>
                  <Globe className="w-3 h-3" />
                  <span>Public</span>
                </>
              ) : (
                <>
                  <Lock className="w-3 h-3" />
                  <span>Private</span>
                </>
              )}
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1.5">{form.description || "No description provided."}</p>
        </div>
        <div className="flex space-x-3">
          <Button 
            variant="outline" 
            onClick={() => window.open(`/public/form/${id}`, "_blank")}
            className="flex items-center"
          >
            <Eye className="w-4 h-4 mr-2" /> Live Preview
          </Button>
          <Button 
            onClick={() => navigate(`/forms/${id}/edit`)}
            className="bg-blue-600 hover:bg-blue-700 text-white flex items-center"
          >
            <Edit3 className="w-4 h-4 mr-2" /> Edit Form
          </Button>
          <Button 
            variant="outline"
            onClick={() => setShowDeleteModal(true)}
            className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 flex items-center"
          >
            <Trash2 className="w-4 h-4 mr-2" /> Delete Form
          </Button>
        </div>
      </div>

      {/* Tabs Menu */}
      <div className="flex border-b border-slate-200 space-x-6">
        <button
          onClick={() => setActiveTab("submissions")}
          className={`pb-3 text-sm font-medium flex items-center space-x-2 border-b-2 transition-all ${
            activeTab === "submissions"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-slate-500 hover:text-slate-900"
          }`}
        >
          <Database className="w-4 h-4" />
          <span>Submissions ({totalRecords})</span>
        </button>
        <button
          onClick={() => setActiveTab("fields")}
          className={`pb-3 text-sm font-medium flex items-center space-x-2 border-b-2 transition-all ${
            activeTab === "fields"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-slate-500 hover:text-slate-900"
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Fields ({form.fields.length})</span>
        </button>
        <button
          onClick={() => setActiveTab("share")}
          className={`pb-3 text-sm font-medium flex items-center space-x-2 border-b-2 transition-all ${
            activeTab === "share"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-slate-500 hover:text-slate-900"
          }`}
        >
          <Share2 className="w-4 h-4" />
          <span>Sharing</span>
        </button>
      </div>

      {/* Tab Contents */}
      <div>
        {activeTab === "submissions" && (
          <Card className="shadow-sm border-slate-200 bg-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold">Collected Data</CardTitle>
              <CardDescription>All records submitted by users for this form.</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingRecords ? (
                <div className="text-center py-8 text-slate-500">Loading submissions...</div>
              ) : records.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  <Database className="w-8 h-8 mx-auto mb-3 opacity-50" />
                  <p className="text-sm font-medium">No submissions yet</p>
                  <p className="text-xs mt-1">Share the public link to start collecting responses.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-sm text-left text-slate-500">
                      <thead className="text-xs uppercase bg-slate-50 text-slate-700 border-b border-slate-200">
                        <tr>
                          {form.fields.map((field) => (
                            <th key={field.id} className="px-6 py-3 font-semibold">
                              {field.name}
                            </th>
                          ))}
                          <th className="px-6 py-3 font-semibold">Submitted At</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {records.map((record: any) => (
                          <tr key={record.id || record._id} className="hover:bg-slate-50 bg-white">
                            {form.fields.map((field: any) => {
                              const fieldId = field.id || field._id
                              const attachment = record.attachments?.[fieldId]
                              
                              return (
                                <td key={fieldId} className="px-6 py-4 font-medium text-slate-900 truncate max-w-xs">
                                  {field.type === "image" && Array.isArray(attachment) && attachment.length > 0 ? (
                                    <div className="flex -space-x-2 overflow-hidden hover:space-x-1.5 transition-all duration-300">
                                      {attachment.map((att: any, idx: number) => (
                                        <a 
                                          key={idx}
                                          href={att.url} 
                                          target="_blank" 
                                          rel="noreferrer" 
                                          className="inline-block w-10 h-10 rounded-full ring-2 ring-white overflow-hidden border border-slate-200 hover:opacity-85 hover:z-10 transition-all shrink-0"
                                          title={att.file_name}
                                        >
                                          <img src={att.url} alt={att.file_name} className="w-full h-full object-cover" />
                                        </a>
                                      ))}
                                    </div>
                                  ) : field.type === "file" && Array.isArray(attachment) && attachment.length > 0 ? (
                                    <div className="flex flex-col space-y-1">
                                      {attachment.map((att: any, idx: number) => (
                                        <a 
                                          key={idx}
                                          href={att.url} 
                                          target="_blank" 
                                          rel="noreferrer" 
                                          className="inline-flex items-center text-blue-600 hover:text-blue-800 hover:underline max-w-[150px]"
                                          title={att.file_name}
                                        >
                                          <FileText className="w-3.5 h-3.5 mr-1 shrink-0 text-slate-400" />
                                          <span className="truncate text-xs font-semibold">{att.file_name}</span>
                                        </a>
                                      ))}
                                    </div>
                                  ) : (
                                    record.data[fieldId]?.toString() || "-"
                                  )}
                                </td>
                              )
                            })}
                            <td className="px-6 py-4 text-xs text-slate-400">
                              {new Date(record.created_at).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between pt-4">
                      <span className="text-xs text-slate-400">
                        Page {page} of {totalPages}
                      </span>
                      <div className="flex space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPage((p) => Math.max(p - 1, 1))}
                          disabled={page === 1}
                        >
                          <ChevronLeft className="h-4 w-4 mr-1" /> Previous
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                          disabled={page === totalPages}
                        >
                          Next <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === "fields" && (
          <Card className="shadow-sm border-slate-200 bg-white">
            <CardHeader>
              <CardTitle className="text-base font-semibold">Form Schema</CardTitle>
              <CardDescription>The layout and types of fields configured for this form.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                {form.fields.map((field: any) => (
                  <div key={field.id || field._id} className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
                    <div>
                      <p className="font-semibold text-slate-800 text-sm flex items-center">
                        {field.name}
                        {field.options?.required && <span className="text-red-500 ml-1">*</span>}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5 capitalize">Type: {field.type.replace('_', ' ')}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === "share" && (
          <div className="grid gap-6 md:grid-cols-3">
            {/* Left section: Share Link & QR Code */}
            <div className="md:col-span-2 space-y-6">
              <Card className="shadow-sm border-slate-200 bg-white">
                <CardHeader>
                  <CardTitle className="text-base font-semibold">Share Link</CardTitle>
                  <CardDescription>Copy the unique URL below to start collecting responses.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex space-x-2">
                    <Input readOnly value={publicLink} className="bg-slate-50 border-slate-200 text-slate-700" />
                    <Button 
                      variant="outline" 
                      onClick={copyToClipboard}
                      className="flex items-center space-x-2 border-slate-200 hover:bg-slate-50"
                    >
                      {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4 text-slate-500" />}
                      <span>{copied ? "Copied!" : "Copy"}</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Decorative QR Code card */}
              <Card className="shadow-sm border-slate-200 bg-white">
                <CardHeader>
                  <CardTitle className="text-base font-semibold">Form QR Code</CardTitle>
                  <CardDescription>Scan or download the customized QR Code to collect responses in print, flyers, or slides.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col md:flex-row items-center justify-between gap-6">
                  <div 
                    ref={qrCodeRef}
                    className="p-3 bg-white rounded-xl shadow-sm border border-slate-200 flex items-center justify-center shrink-0"
                  />
                  <div className="space-y-3 w-full">
                    <div className="text-xs text-slate-500 bg-slate-50 border border-slate-100 rounded-lg p-3">
                      <p className="font-semibold text-slate-700">Customized Branding Applied</p>
                      <p className="mt-1">This QR Code is styled using your global branding settings. You can modify the dots style, corners, and colors in the workspace **Settings** page.</p>
                    </div>
                    <Button 
                      onClick={downloadQR}
                      className="bg-blue-600 hover:bg-blue-700 text-white w-full flex items-center justify-center h-10"
                    >
                      <Download className="w-4 h-4 mr-2" /> Download QR Code (PNG)
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card className="shadow-sm border-slate-200 bg-white">
              <CardHeader>
                <CardTitle className="text-base font-semibold">Visibility Settings</CardTitle>
                <CardDescription>Choose who can access this form.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <button 
                    onClick={() => handleTogglePrivacy(true)}
                    className={`w-full flex items-start space-x-3 p-3.5 border rounded-lg text-left transition-all ${
                      isPublic 
                        ? "border-blue-500 bg-blue-50/50 text-blue-900" 
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <Globe className={`w-5 h-5 mt-0.5 ${isPublic ? "text-blue-600" : "text-slate-400"}`} />
                    <div>
                      <p className="font-semibold text-sm">Public</p>
                      <p className="text-xs text-slate-500 mt-0.5">Anyone with the link can submit responses.</p>
                    </div>
                  </button>

                  <button 
                    onClick={() => handleTogglePrivacy(false)}
                    className={`w-full flex items-start space-x-3 p-3.5 border rounded-lg text-left transition-all relative overflow-hidden ${
                      !isPublic 
                        ? "border-blue-500 bg-blue-50/50 text-blue-900" 
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <Lock className={`w-5 h-5 mt-0.5 ${!isPublic ? "text-blue-600" : "text-slate-400"}`} />
                    <div>
                      <p className="font-semibold text-sm">Private</p>
                      <p className="text-xs text-slate-500 mt-0.5">Only logged in team members can access (Coming soon).</p>
                    </div>
                  </button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {showDeleteModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Delete Form</h3>
              <p className="text-sm text-slate-500 mt-1">
                Are you sure you want to delete <span className="font-semibold text-slate-700">"{form.name}"</span>? This action is irreversible.
              </p>
            </div>
            
            <div className="border border-slate-100 rounded-lg p-3 space-y-3 bg-slate-50">
              <label className="flex items-start space-x-3 cursor-pointer">
                <input 
                  type="radio" 
                  name="deleteOption" 
                  checked={deleteRecords === true}
                  onChange={() => setDeleteRecords(true)}
                  className="mt-1 text-red-600 focus:ring-red-500" 
                />
                <div>
                  <p className="text-sm font-semibold text-slate-900">Delete form and its data</p>
                  <p className="text-xs text-slate-500">Deletes the form configuration AND permanently deletes all submitted responses/records.</p>
                </div>
              </label>

              <label className="flex items-start space-x-3 cursor-pointer pt-2 border-t border-slate-200">
                <input 
                  type="radio" 
                  name="deleteOption" 
                  checked={deleteRecords === false}
                  onChange={() => setDeleteRecords(false)}
                  className="mt-1 text-red-600 focus:ring-red-500" 
                />
                <div>
                  <p className="text-sm font-semibold text-slate-900">Delete form structure only</p>
                  <p className="text-xs text-slate-500">Deletes the form itself, but retains the submitted database records intact.</p>
                </div>
              </label>
            </div>

            <div className="flex justify-end space-x-3 pt-2">
              <Button 
                variant="outline" 
                disabled={deleting} 
                onClick={() => setShowDeleteModal(false)}
              >
                Cancel
              </Button>
              <Button 
                disabled={deleting}
                onClick={handleDelete}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                {deleting ? "Deleting..." : "Confirm Delete"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
