import { useEffect, useState } from "react"
import { useParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { CheckCircle2, Globe, AlertCircle, Lock, FileText } from "lucide-react"
import { CustomSelect } from "@/components/ui/select"

interface FormField {
  id: string
  name: string
  type: string
  options?: {
    required?: boolean
    placeholder?: string
    choices?: string[]
  }
}

interface FormDetails {
  id: string
  workspace_id: string
  name: string
  description?: string
  fields: FormField[]
}

export default function PublicFormPage() {
  const { id } = useParams<{ id: string }>()
  const [form, setForm] = useState<FormDetails | null>(null)
  const [formData, setFormData] = useState<Record<string, any>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [files, setFiles] = useState<Record<string, File[]>>({})

  useEffect(() => {
    async function fetchPublicForm() {
      setLoading(true)
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/forms/public/${id}`)
        if (!res.ok) {
          if (res.status === 403) {
            throw new Error("This form is private.")
          }
          throw new Error("Failed to load form details")
        }
        const data = await res.json()
        setForm(data)
        // Initialize form data
        const initialData: Record<string, any> = {}
        data.fields.forEach((field: any) => {
          const fieldId = field.id || field._id
          if (field.type === "checkbox") {
            initialData[fieldId] = false
          } else {
            initialData[fieldId] = ""
          }
        })
        setFormData(initialData)
      } catch (err: any) {
        setError(err.message || "An error occurred.")
      } finally {
        setLoading(false)
      }
    }

    fetchPublicForm()
  }, [id])

  const handleInputChange = (fieldId: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [fieldId]: value,
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form) return

    // Basic required field validation
    for (const field of form.fields as any[]) {
      const fieldId = field.id || field._id
      if (field.options?.required) {
        const val = formData[fieldId]
        if (field.type === "checkbox" && !val) {
          alert(`Field "${field.name}" is required.`)
          return
        }
        if (field.type !== "checkbox" && (!val || val.toString().trim() === "")) {
          alert(`Field "${field.name}" is required.`)
          return
        }
      }
    }

    setSubmitting(true)
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/records/public`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          form_id: id,
          workspace_id: "public", // overridden by backend
          data: formData,
        }),
      })

      if (!res.ok) throw new Error("Failed to submit form")
      const createdRecord = await res.json()
      const recId = createdRecord.id || createdRecord._id

      // Upload file attachments
      for (const [fieldId, fileList] of Object.entries(files)) {
        for (const fileObj of fileList) {
          const uploadData = new FormData()
          uploadData.append("record_id", recId)
          uploadData.append("field_id", fieldId)
          uploadData.append("file", fileObj)
          uploadData.append("workspace_id", form.workspace_id)
          uploadData.append("item_name", form.name)
          uploadData.append("item_type", "forms")

          const uploadRes = await fetch(`${import.meta.env.VITE_API_URL}/storage/upload/public`, {
            method: "POST",
            body: uploadData
          })
          if (!uploadRes.ok) {
            console.error(`Failed to upload file for field ${fieldId}`)
          }
        }
      }

      setSubmitted(true)
      setFiles({})
    } catch (err: any) {
      alert(err.message || "Submission failed. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-50">
        <p className="text-slate-500 font-medium">Loading form...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-50 p-4">
        <Card className="w-full max-w-md shadow-md border-red-200">
          <CardHeader className="text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-2" />
            <CardTitle className="text-red-950">Access Denied</CardTitle>
            <CardDescription className="mt-2 text-slate-500">{error}</CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  if (submitted) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-50 p-4">
        <Card className="w-full max-w-md shadow-md border-emerald-100">
          <CardHeader className="text-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-2" />
            <CardTitle className="text-emerald-950 font-bold">Thank You!</CardTitle>
            <CardDescription className="mt-2 text-slate-500">
              Your response has been submitted successfully.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center pb-6">
            <Button onClick={() => setSubmitted(false)} variant="outline">
              Submit another response
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen w-full bg-slate-50 py-12 px-4 flex justify-center items-start">
      <Card className="w-full max-w-2xl shadow-md border-slate-200 bg-white">
        <CardHeader className="border-b border-slate-100 pb-6">
          <div className="flex items-center space-x-2 text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <Globe className="w-4 h-4 text-emerald-500" />
            <span>Public Submission Form</span>
          </div>
          <CardTitle className="text-2xl font-bold text-slate-900">{form?.name}</CardTitle>
          {form?.description && (
            <CardDescription className="mt-2 text-slate-500 text-sm whitespace-pre-line">
              {form.description}
            </CardDescription>
          )}
        </CardHeader>

        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {form?.fields.map((field: any) => {
              const fieldId = field.id || field._id
              return (
                <div key={fieldId} className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 flex items-center">
                    {field.name}
                    {field.options?.required && <span className="text-red-500 ml-1">*</span>}
                  </label>

                  {field.type === "paragraph" ? (
                    <textarea
                      rows={4}
                      placeholder={field.options?.placeholder || ""}
                      value={formData[fieldId] || ""}
                      onChange={(e) => handleInputChange(fieldId, e.target.value)}
                      className="flex w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all resize-none"
                    />
                  ) : field.type === "dropdown" ? (
                    <CustomSelect
                      value={formData[fieldId] || ""}
                      onChange={(val) => handleInputChange(fieldId, val)}
                      options={(field.options?.choices || []).map((choice: string) => ({
                        value: choice,
                        label: choice
                      }))}
                      placeholder="Select an option..."
                    />
                  ) : field.type === "checkbox" ? (
                    <label className="flex items-center space-x-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData[fieldId] || false}
                        onChange={(e) => handleInputChange(fieldId, e.target.checked)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 h-4 w-4"
                      />
                      <span className="text-sm text-slate-600">I agree / confirm</span>
                    </label>
                  ) : field.type === "image" ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-400">
                          Limits: Max {field.options?.max_size || 5} MB | Max {field.options?.max_files || 1} image(s)
                        </span>
                      </div>
                      <div className="flex items-center space-x-4">
                        <input
                          type="file"
                          accept="image/*"
                          multiple={(field.options?.max_files || 1) > 1}
                          id={`file-${fieldId}`}
                          onChange={(e) => {
                            const fileList = e.target.files
                            if (fileList) {
                              const selectedFiles = Array.from(fileList)
                              const maxFiles = field.options?.max_files || 1
                              if (selectedFiles.length > maxFiles) {
                                alert(`You can only upload a maximum of ${maxFiles} image(s) for this field.`)
                                return
                              }
                              const maxSize = field.options?.max_size || 5
                              for (const f of selectedFiles) {
                                if (f.size > maxSize * 1024 * 1024) {
                                  alert(`Image "${f.name}" exceeds the size limit of ${maxSize} MB.`)
                                  return
                                }
                              }
                              setFiles((prev) => ({ ...prev, [fieldId]: selectedFiles }))
                              handleInputChange(fieldId, selectedFiles.map(f => f.name).join(", "))
                            }
                          }}
                          className="hidden"
                        />
                        <label 
                          htmlFor={`file-${fieldId}`}
                          className="cursor-pointer px-4 py-2 border border-slate-200 rounded-md text-sm font-semibold hover:bg-slate-50/50 bg-white text-slate-800 transition-colors"
                        >
                          Choose Image
                        </label>
                        <span className="text-xs text-slate-500 truncate">
                          {files[fieldId] ? `${files[fieldId].length} image(s) selected` : "No image selected"}
                        </span>
                      </div>
                      {files[fieldId] && files[fieldId].length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {files[fieldId].map((fileObj, idx) => (
                            <div key={idx} className="relative w-20 h-20 rounded-lg overflow-hidden border border-slate-200 bg-slate-50 shadow-sm">
                              <img 
                                src={URL.createObjectURL(fileObj)} 
                                alt="Preview" 
                                className="w-full h-full object-cover"
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : field.type === "file" ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-400">
                          Limits: Max {field.options?.max_size || 5} MB | Max {field.options?.max_files || 1} doc(s)
                        </span>
                      </div>
                      <div className="flex items-center space-x-4">
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv"
                          multiple={(field.options?.max_files || 1) > 1}
                          id={`file-${fieldId}`}
                          onChange={(e) => {
                            const fileList = e.target.files
                            if (fileList) {
                              const selectedFiles = Array.from(fileList)
                              const maxFiles = field.options?.max_files || 1
                              if (selectedFiles.length > maxFiles) {
                                alert(`You can only upload a maximum of ${maxFiles} document(s) for this field.`)
                                return
                              }
                              const maxSize = field.options?.max_size || 5
                              for (const f of selectedFiles) {
                                if (f.size > maxSize * 1024 * 1024) {
                                  alert(`Document "${f.name}" exceeds the size limit of ${maxSize} MB.`)
                                  return
                                }
                              }
                              setFiles((prev) => ({ ...prev, [fieldId]: selectedFiles }))
                              handleInputChange(fieldId, selectedFiles.map(f => f.name).join(", "))
                            }
                          }}
                          className="hidden"
                        />
                        <label 
                          htmlFor={`file-${fieldId}`}
                          className="cursor-pointer px-4 py-2 border border-slate-200 rounded-md text-sm font-semibold hover:bg-slate-50/50 bg-white text-slate-800 transition-colors"
                        >
                          Choose Document
                        </label>
                        <span className="text-xs text-slate-500 truncate">
                          {files[fieldId] ? `${files[fieldId].length} document(s) selected` : "No document selected"}
                        </span>
                      </div>
                      {files[fieldId] && files[fieldId].length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          {files[fieldId].map((fileObj, idx) => (
                            <div key={idx} className="flex items-center text-xs text-slate-600 bg-slate-50 border border-slate-100 rounded px-2.5 py-1">
                              <FileText className="w-3.5 h-3.5 mr-1.5 text-slate-400 shrink-0" />
                              <span className="truncate">{fileObj.name}</span>
                              <span className="ml-auto text-[10px] text-slate-400">({(fileObj.size / 1024 / 1024).toFixed(2)} MB)</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : field.type === "video" ? (
                    <div className="relative border border-dashed border-slate-200 rounded-lg p-4 bg-slate-50 flex flex-col items-center justify-center text-center select-none pointer-events-none">
                      <Lock className="w-5 h-5 text-slate-400 mb-1" />
                      <p className="text-xs font-semibold text-slate-700">Video Upload Locked</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Upgrade to PRO to attach video files.</p>
                    </div>
                  ) : (
                    <Input
                      type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
                      placeholder={field.options?.placeholder || ""}
                      value={formData[fieldId] || ""}
                      onChange={(e) => handleInputChange(fieldId, e.target.value)}
                      className="border-slate-200"
                    />
                  )}
                </div>
              )
            })}

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <Button
                type="submit"
                disabled={submitting}
                className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-6"
              >
                {submitting ? "Submitting..." : "Submit Response"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
