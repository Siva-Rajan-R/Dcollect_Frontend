import { useEffect, useState } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { CustomSelect } from "@/components/ui/select"
import { appAlert } from "@/components/ui/popup"
import { 
  Type, 
  AlignLeft, 
  Hash, 
  Calendar, 
  CheckSquare, 
  List, 
  Image as ImageIcon,
  Link as LinkIcon,
  Settings2,
  GripVertical,
  Plus,
  Trash,
  Video,
  Lock
} from "lucide-react"

const FIELD_TYPES = [
  { id: "single_line", label: "Single Line Text", icon: Type },
  { id: "paragraph", label: "Paragraph", icon: AlignLeft },
  { id: "number", label: "Number", icon: Hash },
  { id: "date", label: "Date", icon: Calendar },
  { id: "dropdown", label: "Dropdown", icon: List },
  { id: "checkbox", label: "Checkbox", icon: CheckSquare },
  { id: "image", label: "Image Upload", icon: ImageIcon },
  { id: "file", label: "PDF Attachment", icon: LinkIcon },
  { id: "video", label: "Video Upload (PRO)", icon: Video, locked: true },
]

export default function FormBuilderPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const isEditMode = !!id

  const [formName, setFormName] = useState("Untitled Form")
  const [formDescription, setFormDescription] = useState("")
  const [fields, setFields] = useState<any[]>([])
  const [activeFieldId, setActiveFieldId] = useState<string | null>(null)
  const [loading, setLoading] = useState(isEditMode)
  const [saving, setSaving] = useState(false)

  // Fetch form details if in edit mode
  useEffect(() => {
    if (!isEditMode) return

    async function fetchForm() {
      try {
        const token = localStorage.getItem("token")
        const res = await fetch(`${import.meta.env.VITE_API_URL}/forms/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (!res.ok) throw new Error("Failed to load form")
        const data = await res.json()
        setFormName(data.name)
        setFormDescription(data.description || "")
        
        // Map fields from backend structure
        const mappedFields = data.fields.map((f: any) => ({
          id: f.id || f._id,
          type: f.type,
          label: f.name,
          required: f.options?.required || false,
          textCase: f.options?.text_case || "none",
          choices: f.options?.choices || ["Option 1", "Option 2"],
          maxSize: f.options?.max_size || 5,
          maxFiles: f.options?.max_files || 1
        }))
        setFields(mappedFields)
        if (mappedFields.length > 0) {
          setActiveFieldId(mappedFields[0].id)
        }
      } catch (err) {
        console.error(err)
        await appAlert("Error loading form details.", { title: "Error", variant: "error" })
      } finally {
        setLoading(false)
      }
    }

    fetchForm()
  }, [id, isEditMode])

  const addField = (typeId: string) => {
    const newField = {
      id: Math.random().toString(36).substr(2, 9), // temp frontend ID (will be replaced by backend unless editing)
      type: typeId,
      label: "New Field",
      required: false,
      textCase: (typeId === "single_line" || typeId === "paragraph" || typeId === "email") ? "none" : undefined,
      choices: typeId === "dropdown" ? ["Option 1", "Option 2"] : undefined,
      maxSize: (typeId === "image" || typeId === "file") ? 5 : undefined,
      maxFiles: (typeId === "image" || typeId === "file") ? 1 : undefined
    }
    setFields([...fields, newField])
    setActiveFieldId(newField.id)
  }

  const handleSave = async () => {
    let workspaceId = localStorage.getItem("workspaceId")
    const token = localStorage.getItem("token")

    if (!workspaceId) {
      try {
        const wsRes = await fetch(`${import.meta.env.VITE_API_URL}/workspaces/`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (wsRes.ok) {
          const wsData = await wsRes.json()
          if (wsData && wsData.length > 0) {
            workspaceId = wsData[0].id
            localStorage.setItem("workspaceId", workspaceId || "")
          }
        }
      } catch (err) {
        console.error("Failed to fetch workspace on the fly", err)
      }
    }

    if (!workspaceId) {
      await appAlert("No active workspace found. Please refresh or make sure you have workspaces.", { title: "Workspace Required", variant: "warning" })
      return
    }

    setSaving(true)
    try {
      const token = localStorage.getItem("token")
      
      let formId = id
      
      // 1. Create or Update Form metadata
      if (isEditMode) {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/forms/${formId}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            name: formName,
            description: formDescription
          })
        })
        if (!res.ok) throw new Error("Failed to update form details")
      } else {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/forms/`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            name: formName,
            description: formDescription,
            workspace_id: workspaceId
          })
        })
        if (!res.ok) throw new Error("Failed to create form")
        const createdForm = await res.json()
        formId = createdForm.id || createdForm._id
      }

      // 2. Map fields to backend schema structure
      const backendFields = fields.map((f, index) => {
        // If it looks like a temporary frontend ID (random string), send null so backend inserts it
        const isTempId = f.id.length < 15 && !f.id.includes("-") // MongoDB ObjectIds have different formatting
        return {
          id: isTempId ? null : f.id,
          name: f.label,
          type: f.type,
          options: {
            required: f.required,
            text_case: f.textCase || "none",
            choices: f.choices,
            max_size: f.maxSize,
            max_files: f.maxFiles
          },
          order: index
        }
      })

      // 3. Save all fields using bulk PUT endpoint
      const fieldsRes = await fetch(`${import.meta.env.VITE_API_URL}/forms/${formId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          fields: backendFields
        })
      })

      if (!fieldsRes.ok) throw new Error("Failed to save form fields")
      
      await appAlert(isEditMode ? "Form updated successfully!" : "Form created successfully!", { title: "Success", variant: "success" })
      navigate(`/forms/${formId}`)
    } catch (err: any) {
      console.error(err)
      await appAlert(err.message || "An error occurred while saving.", { title: "Error", variant: "error" })
    } finally {
      setSaving(false)
    }
  }

  const updateActiveField = (updates: any) => {
    setFields(fields.map(f => f.id === activeFieldId ? { ...f, ...updates } : f))
  }

  const handleAddChoice = () => {
    const activeField = fields.find(f => f.id === activeFieldId)
    if (!activeField) return
    const choices = activeField.choices || []
    updateActiveField({ choices: [...choices, `Option ${choices.length + 1}`] })
  }

  const handleRemoveChoice = (index: number) => {
    const activeField = fields.find(f => f.id === activeFieldId)
    if (!activeField) return
    const choices = (activeField.choices || []).filter((_: any, i: number) => i !== index)
    updateActiveField({ choices })
  }

  const handleChoiceChange = (index: number, val: string) => {
    const activeField = fields.find(f => f.id === activeFieldId)
    if (!activeField) return
    const choices = [...(activeField.choices || [])]
    choices[index] = val
    updateActiveField({ choices })
  }

  if (loading) {
    return <div className="text-center py-12 text-slate-500">Loading form builder...</div>
  }

  const activeField = fields.find(f => f.id === activeFieldId)

  return (
    <div className="h-full flex flex-col space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {isEditMode ? "Edit Form" : "Create Form"}
          </h1>
          <p className="text-sm text-slate-500 mt-1">Design your form layout and configure fields.</p>
        </div>
        <div className="flex space-x-3">
          <Button variant="outline" onClick={() => navigate(-1)}>Cancel</Button>
          <Button 
            className="bg-blue-600 hover:bg-blue-700 text-white" 
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? "Saving..." : "Save Form"}
          </Button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden border border-slate-200 rounded-xl bg-white shadow-sm min-h-[500px]">
        
        {/* Left Sidebar - Field Types */}
        <div className="w-64 border-r border-slate-200 bg-slate-50 p-4 overflow-y-auto">
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">Add Fields</h3>
          <div className="grid grid-cols-1 gap-2">
            {FIELD_TYPES.map((field) => (
              <button
                key={field.id}
                onClick={() => {
                  if (field.locked) {
                    void appAlert("Video Upload is a PRO feature and is currently locked.", { title: "PRO Feature", variant: "info" })
                    return
                  }
                  addField(field.id)
                }}
                className={`flex items-center justify-between w-full px-3 py-2.5 bg-white border border-slate-200 rounded-lg hover:border-blue-300 hover:shadow-sm transition-all text-left group ${
                  field.locked ? "opacity-60 cursor-not-allowed" : ""
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div className={`p-1.5 rounded-md text-slate-500 transition-colors ${
                    field.locked ? "bg-slate-100" : "bg-slate-100 group-hover:text-blue-600 group-hover:bg-blue-50"
                  }`}>
                    <field.icon className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-medium text-slate-700">{field.label}</span>
                </div>
                {field.locked && <Lock className="w-3.5 h-3.5 text-slate-400 mr-1" />}
              </button>
            ))}
          </div>
        </div>

        {/* Center - Canvas */}
        <div className="flex-1 bg-slate-50/50 p-8 overflow-y-auto">
          <div className="max-w-2xl mx-auto space-y-4 pb-20">
            {/* Form Title Header */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm border-t-4 border-t-blue-600">
              <input 
                type="text" 
                value={formName} 
                onChange={(e) => setFormName(e.target.value)}
                className="w-full text-3xl font-bold border-none p-0 focus:ring-0 placeholder:text-slate-300 text-slate-900 outline-none"
                placeholder="Form Name"
              />
              <textarea 
                placeholder="Form description..." 
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                className="w-full text-slate-500 mt-2 border-none p-0 focus:ring-0 resize-none outline-none"
                rows={2}
              />
            </div>

            {/* Fields List */}
            {fields.map((field) => (
              <div 
                key={field.id} 
                className={`group relative bg-white p-5 rounded-xl border transition-all cursor-pointer ${
                  activeFieldId === field.id 
                    ? 'border-blue-500 shadow-md ring-1 ring-blue-500' 
                    : 'border-slate-200 shadow-sm hover:border-slate-300'
                }`}
                onClick={() => setActiveFieldId(field.id)}
              >
                <div className="absolute left-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 cursor-grab text-slate-400 hover:text-slate-600">
                  <GripVertical className="w-4 h-4" />
                </div>
                <div className="pl-6 flex items-center justify-between">
                  <div className="w-full">
                    {activeFieldId === field.id ? (
                      <input 
                        type="text" 
                        value={field.label}
                        onChange={(e) => updateActiveField({ label: e.target.value })}
                        className="w-full font-semibold text-slate-900 border-none p-0 focus:ring-0 bg-transparent text-base outline-none"
                      />
                    ) : (
                      <p className="font-semibold text-slate-900 flex items-center text-base">
                        {field.label}
                        {field.required && <span className="text-red-500 ml-1">*</span>}
                        {field.textCase && field.textCase !== "none" && (
                          <span className="ml-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                            {field.textCase === "uppercase" ? "CAPS" : field.textCase === "lowercase" ? "small" : "Capitalize"}
                          </span>
                        )}
                      </p>
                    )}
                    
                    <div className="mt-3">
                      {field.type === "dropdown" ? (
                        <CustomSelect
                          value=""
                          onChange={() => {}}
                          options={[]}
                          placeholder="Select Option..."
                          disabled={true}
                        />
                      ) : (
                        <Input disabled placeholder={`Preview for ${field.type.replace('_', ' ')}`} className="bg-slate-50 border-slate-200 pointer-events-none" />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
            
            {fields.length === 0 && (
              <div className="text-center p-12 border-2 border-dashed border-slate-200 rounded-xl bg-white">
                <p className="text-slate-500 font-medium">Click on a field type to add it to your form.</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar - Field Settings */}
        <div className="w-72 border-l border-slate-200 bg-white overflow-y-auto">
          {activeField ? (
            <div className="p-5">
              <div className="flex items-center space-x-2 text-slate-900 mb-6 font-semibold pb-4 border-b border-slate-100">
                <Settings2 className="w-5 h-5" />
                <span>Field Settings</span>
              </div>
              
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Field Label</label>
                  <Input 
                    value={activeField.label}
                    onChange={(e) => updateActiveField({ label: e.target.value })}
                  />
                </div>
                
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <label className="flex items-center space-x-3 cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 h-4 w-4"
                      checked={activeField.required}
                      onChange={(e) => updateActiveField({ required: e.target.checked })}
                    />
                    <span className="text-sm font-semibold text-slate-700">Required Field</span>
                  </label>
                </div>

                {/* Text Case / Auto-Format Options */}
                {(activeField.type === "single_line" || activeField.type === "paragraph" || activeField.type === "email") && (
                  <div className="space-y-2.5 pt-4 border-t border-slate-100">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                      Auto Text Format
                    </label>
                    <p className="text-[11px] text-slate-400">
                      Automatically converts submitted text into the selected case.
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { value: "none", label: "Default" },
                        { value: "uppercase", label: "ALWAYS CAPS" },
                        { value: "lowercase", label: "always small" },
                        { value: "capitalize", label: "Capitalize" },
                      ].map((opt) => {
                        const isSelected = (activeField.textCase || "none") === opt.value
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => updateActiveField({ textCase: opt.value })}
                            className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-all text-center ${
                              isSelected
                                ? "bg-blue-50 border-blue-500 text-blue-700 shadow-xs"
                                : "bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                            }`}
                          >
                            {opt.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Dropdown Options */}
                {activeField.type === "dropdown" && (
                  <div className="space-y-3 pt-4 border-t border-slate-100">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Choices</label>
                    <div className="space-y-2">
                      {activeField.choices?.map((choice: string, i: number) => (
                        <div key={i} className="flex items-center space-x-2">
                          <Input 
                            value={choice} 
                            onChange={(e) => handleChoiceChange(i, e.target.value)}
                            className="h-8 text-sm"
                          />
                          <button 
                            onClick={() => handleRemoveChoice(i)}
                            className="text-slate-400 hover:text-red-500 transition-colors"
                          >
                            <Trash className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={handleAddChoice}
                      className="w-full flex items-center justify-center space-x-1.5 h-8 mt-2 text-xs border-dashed border-slate-200"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Option</span>
                    </Button>
                  </div>
                )}

                {/* Image / File Limits */}
                {(activeField.type === "image" || activeField.type === "file") && (
                  <div className="space-y-4 pt-4 border-t border-slate-100">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Upload Settings</label>
                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <label className="text-xs text-slate-600 font-medium">Max File Size (MB)</label>
                        <Input 
                          type="number"
                          value={activeField.maxSize ?? 5} 
                          onChange={(e) => updateActiveField({ maxSize: parseInt(e.target.value) || 1 })}
                          className="h-9 text-sm"
                          min={1}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs text-slate-600 font-medium">Max Files Allowed</label>
                        <Input 
                          type="number"
                          value={activeField.maxFiles ?? 1} 
                          onChange={(e) => updateActiveField({ maxFiles: parseInt(e.target.value) || 1 })}
                          className="h-9 text-sm"
                          min={1}
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="pt-6 border-t border-slate-100">
                  <Button variant="destructive" size="sm" className="w-full" onClick={() => {
                    setFields(fields.filter(f => f.id !== activeFieldId))
                    setActiveFieldId(null)
                  }}>
                    Delete Field
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-400 p-6 text-center">
              <p className="text-sm">Select a field to view its settings.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
