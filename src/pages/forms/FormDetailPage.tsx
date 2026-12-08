import { useEffect, useState, useRef } from "react"
import { useParams, useNavigate, useSearchParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { CustomSelect } from "@/components/ui/select"
import { appAlert } from "@/components/ui/popup"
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
  Download,
  Search,
  Filter,
  X,
  Plus,
  Loader2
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

  // Search & Field-Value Filtration state
  const [searchQuery, setSearchQuery] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [filterOptions, setFilterOptions] = useState<Record<string, string[]>>({})
  const [activeFilters, setActiveFilters] = useState<Record<string, string>>({})
  const [selectedFilterField, setSelectedFilterField] = useState<string>("")
  const [selectedFilterValue, setSelectedFilterValue] = useState<string>("")

  const [copied, setCopied] = useState(false)
  const [isPublic, setIsPublic] = useState(true)

  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteRecords, setDeleteRecords] = useState(true)
  const [deleting, setDeleting] = useState(false)

  // Add Value Modal state
  const [showAddValueModal, setShowAddValueModal] = useState(false)
  const [newRecordValues, setNewRecordValues] = useState<Record<string, any>>({})
  const [submittingRecord, setSubmittingRecord] = useState(false)
  const [reloadTrigger, setReloadTrigger] = useState(0)
  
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
      await appAlert("Failed to delete form.", { title: "Error", variant: "error" })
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

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery)
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchQuery])

  // Fetch distinct filled values per field for filtration
  useEffect(() => {
    if (!form || !id) return
    async function fetchFilterOptions() {
      try {
        const token = localStorage.getItem("token")
        const res = await fetch(`${import.meta.env.VITE_API_URL}/records/form/${id}/filter-options`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (res.ok) {
          const data = await res.json()
          setFilterOptions(data || {})
        }
      } catch (err) {
        console.error(err)
      }
    }
    fetchFilterOptions()
  }, [id, form, reloadTrigger])

  useEffect(() => {
    async function fetchRecords() {
      setLoadingRecords(true)
      try {
        const token = localStorage.getItem("token")
        const params = new URLSearchParams({
          page: String(page),
          limit: "10",
        })
        if (debouncedSearch.trim()) {
          params.set("search", debouncedSearch.trim())
        }
        const nonEmptyFilters = Object.fromEntries(
          Object.entries(activeFilters).filter(([, v]) => v !== "")
        )
        if (Object.keys(nonEmptyFilters).length > 0) {
          params.set("filters", JSON.stringify(nonEmptyFilters))
        }
        const res = await fetch(
          `${import.meta.env.VITE_API_URL}/records/form/${id}?${params.toString()}`,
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
  }, [id, form, page, debouncedSearch, activeFilters, reloadTrigger])

  const openAddValueModal = () => {
    if (!form) return
    const initial: Record<string, any> = {}
    form.fields.forEach((f: any) => {
      const fid = f.id || f._id
      if (f.type === "checkbox") {
        initial[fid] = false
      } else {
        initial[fid] = ""
      }
    })
    setNewRecordValues(initial)
    setShowAddValueModal(true)
  }

  const handleAddRecordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form || !id) return

    for (const f of form.fields as any[]) {
      const fid = f.id || f._id
      if (f.type === "image" || f.type === "file") continue
      if (f.options?.required) {
        const val = newRecordValues[fid]
        if (val === undefined || val === null || String(val).trim() === "") {
          await appAlert(`"${f.name}" is required.`, { title: "Missing Field", variant: "warning" })
          return
        }
      }
    }

    setSubmittingRecord(true)
    try {
      const token = localStorage.getItem("token")
      const res = await fetch(`${import.meta.env.VITE_API_URL}/records/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          form_id: id,
          data: newRecordValues
        })
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || "Failed to add record")
      }
      setShowAddValueModal(false)
      setNewRecordValues({})
      setPage(1)
      setReloadTrigger(v => v + 1)
    } catch (err: any) {
      console.error(err)
      await appAlert(err.message || "Failed to add record.", { title: "Error", variant: "error" })
    } finally {
      setSubmittingRecord(false)
    }
  }

  const handleApplyFilter = (fieldId: string, value: string) => {
    if (!fieldId || !value) return
    setActiveFilters(prev => ({ ...prev, [fieldId]: value }))
    setPage(1)
    setSelectedFilterValue("")
  }

  const handleRemoveFilter = (fieldId: string) => {
    setActiveFilters(prev => {
      const next = { ...prev }
      delete next[fieldId]
      return next
    })
    setPage(1)
  }

  const handleClearAllFilters = () => {
    setActiveFilters({})
    setSearchQuery("")
    setDebouncedSearch("")
    setSelectedFilterField("")
    setSelectedFilterValue("")
    setPage(1)
  }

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
      await appAlert("Failed to update sharing settings.", { title: "Error", variant: "error" })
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
            <CardHeader className="pb-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-base font-semibold">Collected Data</CardTitle>
                  <CardDescription>All records submitted by users for this form.</CardDescription>
                </div>

                {/* Search Input & Add Value */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto">
                  <div className="relative w-full sm:w-64">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <Input
                      placeholder="Search submissions..."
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
                    type="button"
                    onClick={openAddValueModal}
                    className="bg-blue-600 hover:bg-blue-700 text-white h-9 text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Value
                  </Button>
                </div>
              </div>

              {/* Field & Filled-Value Filtration Bar */}
              {form.fields.length > 0 && (
                <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
                  <div className="flex items-center text-xs font-semibold text-slate-500 mr-1">
                    <Filter className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                    Filter by:
                  </div>

                  <div className="w-44">
                    <CustomSelect
                      value={selectedFilterField}
                      onChange={(val) => {
                        setSelectedFilterField(val)
                        setSelectedFilterValue("")
                      }}
                      options={form.fields
                        .filter((f: any) => f.type !== "image" && f.type !== "file")
                        .map((f: any) => ({
                          value: f.id || f._id,
                          label: f.name
                        }))}
                      placeholder="Select field..."
                    />
                  </div>

                  {selectedFilterField && (
                    <div className="w-48">
                      <CustomSelect
                        value={selectedFilterValue}
                        onChange={(val) => handleApplyFilter(selectedFilterField, val)}
                        options={(filterOptions[selectedFilterField] || []).map((val) => ({
                          value: val,
                          label: val
                        }))}
                        placeholder={
                          (filterOptions[selectedFilterField] || []).length > 0
                            ? "Select filled value..."
                            : "No values yet"
                        }
                      />
                    </div>
                  )}

                  {/* Active Filter Chips */}
                  {Object.entries(activeFilters).map(([fid, val]) => {
                    const fieldObj = form.fields.find((f: any) => (f.id || f._id) === fid)
                    return (
                      <span
                        key={fid}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200"
                      >
                        <span className="text-blue-500">{fieldObj?.name || "Field"}:</span>
                        <span className="font-semibold">{val}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveFilter(fid)}
                          className="hover:text-blue-900 ml-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    )
                  })}

                  {(Object.keys(activeFilters).length > 0 || searchQuery.trim() !== "") && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleClearAllFilters}
                      className="h-7 px-2 text-xs text-slate-500 hover:text-slate-800"
                    >
                      Clear all
                    </Button>
                  )}
                </div>
              )}
            </CardHeader>
            <CardContent>
              {loadingRecords ? (
                <div className="text-center py-8 text-slate-500">Loading submissions...</div>
              ) : records.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  <Database className="w-8 h-8 mx-auto mb-3 opacity-50" />
                  <p className="text-sm font-medium">
                    {Object.keys(activeFilters).length > 0 || debouncedSearch
                      ? "No matching submissions found"
                      : "No submissions yet"}
                  </p>
                  <p className="text-xs mt-1">
                    {Object.keys(activeFilters).length > 0 || debouncedSearch
                      ? "Try adjusting your search query or field filters."
                      : "Share the public link to start collecting responses."}
                  </p>
                  {(Object.keys(activeFilters).length > 0 || debouncedSearch) ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleClearAllFilters}
                      className="mt-4 text-xs"
                    >
                      Clear Filters
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={openAddValueModal}
                      className="mt-4 text-xs bg-blue-600 hover:bg-blue-700 text-white inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add First Value
                    </Button>
                  )}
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
                    className="light-preview p-3 bg-white rounded-xl shadow-sm border border-slate-200 flex items-center justify-center shrink-0"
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
                      <p className="text-xs text-slate-500 mt-0.5">Only logged in workspace team members can access.</p>
                    </div>
                  </button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {showAddValueModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-900">Add Value to {form.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enter record values directly without opening the external form.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddValueModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-md hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddRecordSubmit} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-6 space-y-4 overflow-y-auto flex-1">
                {form.fields.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">This form has no fields configured yet.</p>
                ) : (
                  form.fields.map((field: any) => {
                    const fid = field.id || field._id
                    const val = newRecordValues[fid]
                    const choices: string[] = field.options?.choices || field.choices || []

                    return (
                      <div key={fid} className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                          <span>{field.name}</span>
                          {field.options?.required && field.type !== "image" && field.type !== "file" && (
                            <span className="text-red-500">*</span>
                          )}
                        </label>

                        {field.type === "paragraph" ? (
                          <textarea
                            rows={3}
                            value={val ?? ""}
                            onChange={(e) => setNewRecordValues(prev => ({ ...prev, [fid]: e.target.value }))}
                            placeholder={`Enter ${field.name}...`}
                            className="w-full text-sm px-3 py-2 border border-slate-200 rounded-md focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                          />
                        ) : field.type === "dropdown" ? (
                          <CustomSelect
                            value={val ?? ""}
                            onChange={(v) => setNewRecordValues(prev => ({ ...prev, [fid]: v }))}
                            options={choices.map(c => ({ value: c, label: c }))}
                            placeholder={`Select ${field.name}...`}
                          />
                        ) : field.type === "checkbox" ? (
                          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer pt-0.5">
                            <input
                              type="checkbox"
                              checked={Boolean(val)}
                              onChange={(e) => setNewRecordValues(prev => ({ ...prev, [fid]: e.target.checked }))}
                              className="h-4 w-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
                            />
                            <span className="text-xs text-slate-600">Yes / Checked</span>
                          </label>
                        ) : field.type === "number" ? (
                          <Input
                            type="number"
                            value={val ?? ""}
                            onChange={(e) => setNewRecordValues(prev => ({ ...prev, [fid]: e.target.value }))}
                            placeholder={`Enter ${field.name}...`}
                            className="h-9 text-sm"
                          />
                        ) : field.type === "date" ? (
                          <Input
                            type="date"
                            value={val ?? ""}
                            onChange={(e) => setNewRecordValues(prev => ({ ...prev, [fid]: e.target.value }))}
                            className="h-9 text-sm"
                          />
                        ) : field.type === "image" || field.type === "file" ? (
                          <p className="text-[11px] text-slate-400 italic py-1">
                            File/image uploads can be submitted via Live Preview.
                          </p>
                        ) : (
                          <Input
                            type="text"
                            value={val ?? ""}
                            onChange={(e) => setNewRecordValues(prev => ({ ...prev, [fid]: e.target.value }))}
                            placeholder={`Enter ${field.name}...`}
                            className="h-9 text-sm"
                          />
                        )}
                      </div>
                    )
                  })
                )}
              </div>

              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex justify-end gap-2.5 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  disabled={submittingRecord}
                  onClick={() => setShowAddValueModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submittingRecord || form.fields.length === 0}
                  className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5"
                >
                  {submittingRecord && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {submittingRecord ? "Saving..." : "Save Value"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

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
