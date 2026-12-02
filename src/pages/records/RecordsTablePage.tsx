import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChevronLeft, ChevronRight, FileText, Database, Search, Filter, X } from "lucide-react"
import { CustomSelect } from "@/components/ui/select"

interface FormItem {
  id: string
  name: string
  fields: Array<{
    id: string
    name: string
    type: string
  }>
}

interface RecordItem {
  id: string
  data: Record<string, any>
  created_at: string
}

export default function RecordsTablePage() {
  const navigate = useNavigate()
  const [forms, setForms] = useState<FormItem[]>([])
  const [selectedFormId, setSelectedFormId] = useState<string>("")
  const [records, setRecords] = useState<RecordItem[]>([])
  const [loadingForms, setLoadingForms] = useState(true)
  const [loadingRecords, setLoadingRecords] = useState(false)
  
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalRecords, setTotalRecords] = useState(0)

  const [searchQuery, setSearchQuery] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [filterOptions, setFilterOptions] = useState<Record<string, string[]>>({})
  const [activeFilters, setActiveFilters] = useState<Record<string, string>>({})
  const [selectedFilterField, setSelectedFilterField] = useState<string>("")
  const [selectedFilterValue, setSelectedFilterValue] = useState<string>("")

  const workspaceId = localStorage.getItem("workspaceId")

  // 1. Fetch all forms in the workspace
  useEffect(() => {
    async function fetchForms() {
      setLoadingForms(true)
      try {
        const token = localStorage.getItem("token")
        let activeWsId = workspaceId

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
          setLoadingForms(false)
          return
        }

        const res = await fetch(`${import.meta.env.VITE_API_URL}/forms/workspace/${activeWsId}?limit=100`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (!res.ok) throw new Error("Failed to fetch forms")
        const data = await res.json()
        const formsList = data.items || []
        
        // Fetch detailed info (with fields) for each form
        const detailedForms: FormItem[] = []
        for (const f of formsList) {
          const formId = f.id || f._id
          const detailRes = await fetch(`${import.meta.env.VITE_API_URL}/forms/${formId}`, {
            headers: { Authorization: `Bearer ${token}` }
          })
          if (detailRes.ok) {
            const detailData = await detailRes.json()
            detailedForms.push(detailData)
          }
        }
        
        setForms(detailedForms)
        if (detailedForms.length > 0) {
          const firstFormId = detailedForms[0].id || (detailedForms[0] as any)._id
          setSelectedFormId(firstFormId)
        }
      } catch (err) {
        console.error(err)
      } finally {
        setLoadingForms(false)
      }
    }

    fetchForms()
  }, [workspaceId])

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery)
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchQuery])

  // Fetch filter options when selected form changes
  useEffect(() => {
    if (!selectedFormId) return
    async function fetchFilterOptions() {
      try {
        const token = localStorage.getItem("token")
        const res = await fetch(
          `${import.meta.env.VITE_API_URL}/records/form/${selectedFormId}/filter-options`,
          { headers: { Authorization: `Bearer ${token}` } }
        )
        if (res.ok) {
          const data = await res.json()
          setFilterOptions(data || {})
        }
      } catch (err) {
        console.error(err)
      }
    }
    fetchFilterOptions()
  }, [selectedFormId])

  // 2. Fetch records when selected form, page, search, or filters change
  useEffect(() => {
    if (!selectedFormId) return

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
          `${import.meta.env.VITE_API_URL}/records/form/${selectedFormId}?${params.toString()}`,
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

    fetchRecords()
  }, [selectedFormId, page, debouncedSearch, activeFilters])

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

  const selectedForm = forms.find(f => (f.id || (f as any)._id) === selectedFormId)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Records</h1>
          <p className="text-sm text-slate-500 mt-1">Select a form to view all collected submissions.</p>
        </div>

        {/* Form Selector */}
        {!loadingForms && forms.length > 0 && (
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium text-slate-500">Active Form:</span>
            <CustomSelect
              value={selectedFormId}
              onChange={(val) => {
                setSelectedFormId(val)
                setPage(1)
                setActiveFilters({})
                setSearchQuery("")
                setDebouncedSearch("")
                setSelectedFilterField("")
                setSelectedFilterValue("")
              }}
              options={forms.map((f: any) => ({
                value: f.id || f._id,
                label: f.name
              }))}
              className="w-56"
            />
          </div>
        )}
      </div>

      {loadingForms ? (
        <div className="text-center py-12 text-slate-500">Loading forms...</div>
      ) : forms.length === 0 ? (
        <Card className="border-dashed border-2 border-slate-200">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
            <Database className="w-8 h-8 text-slate-400 mb-4" />
            <CardTitle className="text-lg font-semibold text-slate-900">No records found</CardTitle>
            <CardDescription className="max-w-xs mt-2 text-slate-500">
              Create a form and collect submissions to see records here.
            </CardDescription>
            <Button className="mt-6 bg-blue-600 hover:bg-blue-700 text-white" onClick={() => navigate("/forms/new")}>
              Create a Form
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="shadow-sm border-slate-200 bg-white">
          <CardHeader className="pb-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center space-x-2.5">
                  <CardTitle className="text-base font-semibold">
                    {selectedForm?.name || "Submissions"}
                  </CardTitle>
                  <span className="text-xs bg-blue-50 text-blue-700 font-semibold px-2.5 py-0.5 rounded-full border border-blue-200">
                    {totalRecords} Total
                  </span>
                </div>
                <CardDescription className="mt-1">
                  A list of all responses submitted for this form.
                </CardDescription>
              </div>

              {/* Search Input */}
              <div className="relative w-full md:w-72">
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
            </div>

            {/* Field & Filled-Value Filtration Bar */}
            {selectedForm && selectedForm.fields.length > 0 && (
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
                    options={selectedForm.fields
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

                {Object.entries(activeFilters).map(([fid, val]) => {
                  const fieldObj = selectedForm.fields.find((f: any) => (f.id || f._id) === fid)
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
                <p className="text-sm font-medium">
                  {Object.keys(activeFilters).length > 0 || debouncedSearch
                    ? "No matching submissions found"
                    : "No responses yet"}
                </p>
                <p className="text-xs mt-1">
                  {Object.keys(activeFilters).length > 0 || debouncedSearch
                    ? "Try adjusting your search query or field filters."
                    : "Submit a response using the form's public link."}
                </p>
                {(Object.keys(activeFilters).length > 0 || debouncedSearch) && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleClearAllFilters}
                    className="mt-4 text-xs"
                  >
                    Clear Filters
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-sm text-left text-slate-500">
                    <thead className="text-xs uppercase bg-slate-50 text-slate-700 border-b border-slate-200">
                      <tr>
                        {selectedForm?.fields.map((field: any) => (
                          <th key={field.id || field._id} className="px-6 py-3 font-semibold">
                            {field.name}
                          </th>
                        ))}
                        <th className="px-6 py-3 font-semibold">Submitted At</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {records.map((record: any) => (
                        <tr key={record.id || record._id} className="hover:bg-slate-55 bg-white">
                          {selectedForm?.fields.map((field: any) => {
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
                  <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                    <span className="text-sm text-slate-500">
                      Showing page <span className="font-medium text-slate-700">{page}</span> of{" "}
                      <span className="font-medium text-slate-700">{totalPages}</span>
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
    </div>
  )
}
