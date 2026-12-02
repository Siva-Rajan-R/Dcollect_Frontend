import { useEffect, useState, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { CustomSelect } from "@/components/ui/select"
import { appAlert, appConfirm } from "@/components/ui/popup"
import { 
  User, 
  Users,
  Shield, 
  LogOut, 
  Check, 
  Save, 
  QrCode, 
  Mail, 
  Plus, 
  Trash2, 
  Send, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Star,
  Coins,
  DollarSign,
  IndianRupee,
  Euro,
  PoundSterling,
  JapaneseYen
} from "lucide-react"
import QRCodeStyling from "qr-code-styling"

const CURRENCY_OPTIONS = [
  { code: "USD", symbol: "$", name: "US Dollar", label: "USD ($) - US Dollar" },
  { code: "INR", symbol: "₹", name: "Indian Rupee", label: "INR (₹) - Indian Rupee" },
  { code: "EUR", symbol: "€", name: "Euro", label: "EUR (€) - Euro" },
  { code: "GBP", symbol: "£", name: "British Pound", label: "GBP (£) - British Pound" },
  { code: "CAD", symbol: "$", name: "Canadian Dollar", label: "CAD ($) - Canadian Dollar" },
  { code: "AUD", symbol: "$", name: "Australian Dollar", label: "AUD ($) - Australian Dollar" },
  { code: "JPY", symbol: "¥", name: "Japanese Yen", label: "JPY (¥) - Japanese Yen" },
  { code: "AED", symbol: "AED", name: "UAE Dirham", label: "AED (د.إ) - UAE Dirham" },
  { code: "SGD", symbol: "$", name: "Singapore Dollar", label: "SGD ($) - Singapore Dollar" }
]

export default function SettingsPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState("")
  const [workspaceName, setWorkspaceName] = useState("")
  const [currencyCode, setCurrencyCode] = useState("USD")
  const [currencySymbol, setCurrencySymbol] = useState("$")
  const [savingCurrency, setSavingCurrency] = useState(false)
  const [currencySuccessMsg, setCurrencySuccessMsg] = useState("")
  const [loading, setLoading] = useState(true)
  const [savingWs, setSavingWs] = useState(false)
  const [successMsg, setSuccessMsg] = useState("")
  const [settingsTab, setSettingsTab] = useState<"account" | "qr" | "email">("account")

  // QR Code styling states
  const [qrDotsColor, setQrDotsColor] = useState("#2563eb")
  const [qrDotsType, setQrDotsType] = useState("rounded")
  const [qrCornersColor, setQrCornersColor] = useState("#1e40af")
  const [qrCornersType, setQrCornersType] = useState("extra-rounded")
  const [qrBgColor, setQrBgColor] = useState("#ffffff")
  const [savingQr, setSavingQr] = useState(false)
  const [qrSuccessMsg, setQrSuccessMsg] = useState("")

  // Email delivery configurations state
  const [emailConfigs, setEmailConfigs] = useState<any[]>([])
  const [loadingEmailConfigs, setLoadingEmailConfigs] = useState(false)
  const [isAddingEmailConfig, setIsAddingEmailConfig] = useState(false)
  const [savingEmailConfig, setSavingEmailConfig] = useState(false)
  const [testModalConfigId, setTestModalConfigId] = useState<string | null>(null)
  const [testEmailAddress, setTestEmailAddress] = useState("")
  const [testingDelivery, setTestingDelivery] = useState(false)
  const [testStatus, setTestStatus] = useState<{ type: "success" | "error"; message: string } | null>(null)

  // Email Audience Groups state (stored in workspace.settings.email_groups)
  const [emailGroups, setEmailGroups] = useState<string[]>(["General"])
  const [newGroupName, setNewGroupName] = useState("")
  const [savingGroups, setSavingGroups] = useState(false)
  const [groupMsg, setGroupMsg] = useState("")

  const [newConfig, setNewConfig] = useState({
    name: "",
    provider: "smtp",
    is_default: false,
    from_name: "",
    from_email: "",
    reply_to: "",
    smtp_host: "smtp.gmail.com",
    smtp_port: 587,
    smtp_user: "",
    smtp_password: "",
    smtp_security: "tls",
    api_key: "",
    domain: ""
  })

  const workspaceId = localStorage.getItem("workspaceId")
  const previewQrRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    async function loadSettings() {
      const token = localStorage.getItem("token")
      if (!token) {
        navigate("/login")
        return
      }

      try {
        // 1. Fetch User Info
        const userRes = await fetch(`${import.meta.env.VITE_API_URL}/auth/me`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` }
        })
        if (userRes.ok) {
          const userData = await userRes.json()
          setEmail(userData.email)
          setTestEmailAddress(userData.email)
          if (!newConfig.from_email) {
            setNewConfig(prev => ({ ...prev, from_email: userData.email, from_name: userData.name || "DCollect" }))
          }
        }

        // 2. Fetch Workspace Info
        if (workspaceId) {
          const wsRes = await fetch(`${import.meta.env.VITE_API_URL}/workspaces/${workspaceId}`, {
            headers: { Authorization: `Bearer ${token}` }
          })
          if (wsRes.ok) {
            const wsData = await wsRes.json()
            setWorkspaceName(wsData.name)
            
            const qrSettings = wsData.settings?.qr_code || {}
            setQrDotsColor(qrSettings.dots_color || "#2563eb")
            setQrDotsType(qrSettings.dots_type || "rounded")
            setQrCornersColor(qrSettings.corners_color || "#1e40af")
            setQrCornersType(qrSettings.corners_type || "extra-rounded")
            setQrBgColor(qrSettings.bg_color || "#ffffff")

            const currSettings = wsData.settings?.currency || {}
            if (currSettings.code) {
              setCurrencyCode(currSettings.code)
              setCurrencySymbol(currSettings.symbol || "$")
            }

            const savedGroups = wsData.settings?.email_groups
            if (Array.isArray(savedGroups) && savedGroups.length > 0) {
              setEmailGroups(savedGroups.includes("General") ? savedGroups : ["General", ...savedGroups])
            } else {
              setEmailGroups(["General"])
            }
          }
        }
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    loadSettings()
  }, [workspaceId, navigate])

  const fetchEmailConfigs = async () => {
    if (!workspaceId) return
    const token = localStorage.getItem("token")
    setLoadingEmailConfigs(true)
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/emails/configurations?workspace_id=${workspaceId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setEmailConfigs(data || [])
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingEmailConfigs(false)
    }
  }

  useEffect(() => {
    if (settingsTab === "email" && workspaceId) {
      fetchEmailConfigs()
    }
  }, [settingsTab, workspaceId])

  const persistEmailGroups = async (updatedGroups: string[], feedback: string) => {
    if (!workspaceId) return
    setSavingGroups(true)
    setGroupMsg("")
    const token = localStorage.getItem("token")
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/workspaces/${workspaceId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: workspaceName || undefined,
          settings: {
            email_groups: updatedGroups
          }
        })
      })
      if (res.ok) {
        setEmailGroups(updatedGroups)
        setGroupMsg(feedback)
        setTimeout(() => setGroupMsg(""), 3000)
      } else {
        await appAlert("Failed to save email groups.", { title: "Error", variant: "error" })
      }
    } catch (err) {
      console.error(err)
      await appAlert("Error saving email groups.", { title: "Error", variant: "error" })
    } finally {
      setSavingGroups(false)
    }
  }

  const handleAddEmailGroup = async (e: React.FormEvent) => {
    e.preventDefault()
    const clean = newGroupName.trim()
    if (!clean) return
    if (emailGroups.some(g => g.toLowerCase() === clean.toLowerCase())) {
      await appAlert(`Group "${clean}" already exists.`, { title: "Duplicate Group", variant: "warning" })
      return
    }
    const updated = [...emailGroups, clean]
    setNewGroupName("")
    await persistEmailGroups(updated, `Group "${clean}" created.`)
  }

  const handleDeleteEmailGroup = async (groupName: string) => {
    if (groupName === "General") return
    if (!(await appConfirm(`Remove group "${groupName}" from Settings?`, { title: "Remove Email Group", confirmText: "Remove" }))) return
    const updated = emailGroups.filter(g => g !== groupName)
    await persistEmailGroups(updated, `Group "${groupName}" removed.`)
  }

  const handleSaveEmailConfig = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!workspaceId) return
    const token = localStorage.getItem("token")
    setSavingEmailConfig(true)
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/emails/configurations`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          ...newConfig,
          smtp_port: Number(newConfig.smtp_port),
          workspace_id: workspaceId
        })
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || "Failed to create email configuration")
      }

      setIsAddingEmailConfig(false)
      setNewConfig({
        name: "",
        provider: "smtp",
        is_default: false,
        from_name: "DCollect",
        from_email: email,
        reply_to: "",
        smtp_host: "smtp.gmail.com",
        smtp_port: 587,
        smtp_user: "",
        smtp_password: "",
        smtp_security: "tls",
        api_key: "",
        domain: ""
      })
      await fetchEmailConfigs()
    } catch (err: any) {
      await appAlert(err.message || "Failed to save configuration", { title: "Error", variant: "error" })
    } finally {
      setSavingEmailConfig(false)
    }
  }

  const handleDeleteEmailConfig = async (id: string) => {
    if (!(await appConfirm("Are you sure you want to delete this email configuration?", { title: "Delete Email Channel", confirmText: "Delete" }))) return
    const token = localStorage.getItem("token")
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/emails/configurations/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        setEmailConfigs(prev => prev.filter(c => c.id !== id && c._id !== id))
      }
    } catch (err) {
      console.error(err)
    }
  }

  const handleSetDefaultConfig = async (id: string) => {
    const token = localStorage.getItem("token")
    try {
      await fetch(`${import.meta.env.VITE_API_URL}/emails/configurations/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ is_default: true })
      })
      await fetchEmailConfigs()
    } catch (err) {
      console.error(err)
    }
  }

  const handleTestEmail = async () => {
    if (!testModalConfigId || !testEmailAddress) return
    const token = localStorage.getItem("token")
    setTestingDelivery(true)
    setTestStatus(null)
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/emails/configurations/${testModalConfigId}/test`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ test_recipient: testEmailAddress })
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.detail || "Failed to send test email")
      }
      setTestStatus({ type: "success", message: `Test email sent successfully to ${testEmailAddress}!` })
    } catch (err: any) {
      setTestStatus({ type: "error", message: err.message || "Delivery failed" })
    } finally {
      setTestingDelivery(false)
    }
  }

  // Live QR Code preview renderer
  useEffect(() => {
    if (loading) return
    const qrCode = new QRCodeStyling({
      width: 140,
      height: 140,
      type: "svg",
      data: "https://dcollect.co",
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
    
    if (previewQrRef.current) {
      previewQrRef.current.innerHTML = ""
      qrCode.append(previewQrRef.current)
    }
  }, [qrDotsColor, qrDotsType, qrCornersColor, qrCornersType, qrBgColor, loading, settingsTab])

  const handleSaveQrDesign = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!workspaceId) return
    setSavingQr(true)
    setQrSuccessMsg("")
    try {
      const token = localStorage.getItem("token")
      const res = await fetch(`${import.meta.env.VITE_API_URL}/workspaces/${workspaceId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          settings: {
            qr_code: {
              dots_color: qrDotsColor,
              dots_type: qrDotsType,
              corners_color: qrCornersColor,
              corners_type: qrCornersType,
              bg_color: qrBgColor
            }
          }
        })
      })
      if (!res.ok) throw new Error("Failed to update QR settings")
      setQrSuccessMsg("Design updated globally for workspace QR codes!")
    } catch (err) {
      console.error(err)
      await appAlert("Failed to save QR design settings.", { title: "Error", variant: "error" })
    } finally {
      setSavingQr(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem("token")
    localStorage.removeItem("workspaceId")
    navigate("/login")
  }

  if (loading) {
    return <div className="text-center py-12 text-slate-500">Loading settings...</div>
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="grid gap-6 md:grid-cols-3">
        {/* Navigation Sidebar */}
        <div className="space-y-1">
          <button 
            onClick={() => setSettingsTab("account")}
            className={`w-full text-left px-3 py-2 text-sm font-semibold rounded-md transition-colors flex items-center gap-2 ${
              settingsTab === "account" 
                ? "bg-blue-50 text-blue-700" 
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 bg-transparent"
            }`}
          >
            <User className="w-4 h-4" />
            Account & Workspace
          </button>
          <button 
            onClick={() => setSettingsTab("email")}
            className={`w-full text-left px-3 py-2 text-sm font-semibold rounded-md transition-colors flex items-center gap-2 ${
              settingsTab === "email" 
                ? "bg-blue-50 text-blue-700" 
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 bg-transparent"
            }`}
          >
            <Mail className="w-4 h-4" />
            Email Configurations
          </button>
          <button 
            onClick={() => setSettingsTab("qr")}
            className={`w-full text-left px-3 py-2 text-sm font-semibold rounded-md transition-colors flex items-center gap-2 ${
              settingsTab === "qr" 
                ? "bg-blue-50 text-blue-700" 
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 bg-transparent"
            }`}
          >
            <QrCode className="w-4 h-4" />
            QR Code Settings
          </button>
        </div>

        {/* Settings Panel */}
        <div className="md:col-span-2 space-y-6">
          {settingsTab === "account" && (
            <>
              {/* User Profile */}
              <Card className="shadow-sm border-slate-200 bg-white">
                <CardHeader className="flex flex-row items-center space-x-3 pb-3">
                  <div className="p-2 bg-slate-100 rounded-lg text-slate-500">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-semibold">User Profile</CardTitle>
                    <CardDescription>Your personal account details.</CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Email Address</label>
                    <Input readOnly value={email} className="bg-slate-50 border-slate-200 text-slate-500 cursor-not-allowed" />
                  </div>
                </CardContent>
              </Card>

              {/* Workspace Settings */}
              {workspaceId && (
                <Card className="shadow-sm border-slate-200 bg-white">
                  <CardHeader className="flex flex-row items-center space-x-3 pb-3">
                    <div className="p-2 bg-slate-100 rounded-lg text-slate-500">
                      <Shield className="w-5 h-5" />
                    </div>
                    <div>
                      <CardTitle className="text-base font-semibold">Workspace Settings</CardTitle>
                      <CardDescription>Manage workspace details.</CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <form onSubmit={async (e) => {
                      e.preventDefault()
                      if (workspaceName.trim() === "") return
                      setSavingWs(true)
                      setSuccessMsg("")
                      try {
                        const token = localStorage.getItem("token")
                        const res = await fetch(`${import.meta.env.VITE_API_URL}/workspaces/${workspaceId}`, {
                          method: "PUT",
                          headers: {
                            "Content-Type": "application/json",
                            Authorization: `Bearer ${token}`
                          },
                          body: JSON.stringify({
                            name: workspaceName.trim()
                          })
                        })
                        if (!res.ok) throw new Error("Failed to update workspace")
                        setSuccessMsg("Workspace renamed successfully!")
                      } catch (err) {
                        console.error(err)
                        await appAlert("Failed to update workspace name.", { title: "Error", variant: "error" })
                      } finally {
                        setSavingWs(false)
                      }
                    }} className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Workspace Name</label>
                        <Input 
                          value={workspaceName} 
                          onChange={(e) => setWorkspaceName(e.target.value)} 
                          placeholder="e.g. My Company"
                        />
                      </div>
                      
                      {successMsg && (
                        <p className="text-sm text-emerald-600 font-semibold flex items-center">
                          <Check className="w-4 h-4 mr-1" /> {successMsg}
                        </p>
                      )}

                      <Button 
                        type="submit" 
                        disabled={savingWs} 
                        className="bg-slate-900 hover:bg-slate-800 text-white flex items-center shadow-sm"
                      >
                        <Save className="w-4 h-4 mr-2" />
                        {savingWs ? "Saving..." : "Save Workspace Name"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              )}

              {/* Workspace Currency & Billing Settings */}
              {workspaceId && (
                <Card className="shadow-sm border-slate-200 bg-white">
                  <CardHeader className="flex flex-row items-center space-x-3 pb-3">
                    <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                      <Coins className="w-5 h-5" />
                    </div>
                    <div>
                      <CardTitle className="text-base font-semibold">Workspace Currency & Regional Billing</CardTitle>
                      <CardDescription>Configure the default currency for invoices, dashboard statistics, and metric icons.</CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <form onSubmit={async (e) => {
                      e.preventDefault()
                      if (!workspaceId) return
                      setSavingCurrency(true)
                      setCurrencySuccessMsg("")
                      try {
                        const token = localStorage.getItem("token")
                        const currObj = {
                          code: currencyCode,
                          symbol: currencySymbol,
                          name: CURRENCY_OPTIONS.find(c => c.code === currencyCode)?.name || currencyCode
                        }
                        const res = await fetch(`${import.meta.env.VITE_API_URL}/workspaces/${workspaceId}`, {
                          method: "PUT",
                          headers: {
                            "Content-Type": "application/json",
                            Authorization: `Bearer ${token}`
                          },
                          body: JSON.stringify({
                            name: workspaceName,
                            settings: {
                              currency: currObj
                            }
                          })
                        })
                        if (!res.ok) throw new Error("Failed to update currency settings")
                        localStorage.setItem("workspaceCurrency", JSON.stringify(currObj))
                        setCurrencySuccessMsg(`Currency updated to ${currObj.code} (${currObj.symbol})! Invoice stats & icons updated.`)
                        window.dispatchEvent(new Event("workspaceCurrencyChanged"))
                      } catch (err: any) {
                        console.error(err)
                        await appAlert(err.message || "Failed to update currency setting.", { title: "Error", variant: "error" })
                      } finally {
                        setSavingCurrency(false)
                      }
                    }} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Default Currency</label>
                          <CustomSelect 
                            value={currencyCode}
                            onChange={(val) => {
                              setCurrencyCode(val)
                              const found = CURRENCY_OPTIONS.find(c => c.code === val)
                              if (found) setCurrencySymbol(found.symbol)
                            }}
                            options={CURRENCY_OPTIONS.map(c => ({ value: c.code, label: c.label }))}
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Currency Symbol</label>
                          <Input 
                            value={currencySymbol} 
                            onChange={(e) => setCurrencySymbol(e.target.value)} 
                            placeholder="$"
                            className="font-mono text-sm"
                          />
                        </div>
                      </div>

                      {/* Live Icon & Badge Preview */}
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-blue-100/80 text-blue-700 flex items-center justify-center shadow-xs">
                            {currencyCode === "INR" ? (
                              <IndianRupee className="w-5 h-5" />
                            ) : currencyCode === "EUR" ? (
                              <Euro className="w-5 h-5" />
                            ) : currencyCode === "GBP" ? (
                              <PoundSterling className="w-5 h-5" />
                            ) : currencyCode === "JPY" ? (
                              <JapaneseYen className="w-5 h-5" />
                            ) : (
                              <DollarSign className="w-5 h-5" />
                            )}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-800">
                              Active Metric Icon: {CURRENCY_OPTIONS.find(c => c.code === currencyCode)?.name || currencyCode} ({currencySymbol})
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Dashboard Preview: <span className="font-semibold text-slate-900">{currencySymbol}3,008.50</span>
                            </p>
                          </div>
                        </div>
                        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-mono">
                          {currencyCode}
                        </span>
                      </div>

                      {currencySuccessMsg && (
                        <p className="text-sm text-emerald-600 font-semibold flex items-center">
                          <Check className="w-4 h-4 mr-1" /> {currencySuccessMsg}
                        </p>
                      )}

                      <Button 
                        type="submit" 
                        disabled={savingCurrency} 
                        className="bg-blue-600 hover:bg-blue-700 text-white flex items-center shadow-sm text-xs"
                      >
                        <Save className="w-4 h-4 mr-1.5" />
                        {savingCurrency ? "Saving Currency..." : "Save Currency Settings"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              )}

              {/* Sign Out Action */}
              <Card className="shadow-sm border-slate-200 bg-white">
                <CardHeader className="flex flex-row items-center space-x-3 pb-3">
                  <div className="p-2 bg-red-50 rounded-lg text-red-500">
                    <LogOut className="w-5 h-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-semibold">Session</CardTitle>
                    <CardDescription>Terminate your current session.</CardDescription>
                  </div>
                </CardHeader>
                <CardContent>
                  <Button 
                    variant="outline" 
                    onClick={handleLogout} 
                    className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                  >
                    Log Out of DCollect
                  </Button>
                </CardContent>
              </Card>
            </>
          )}

          {/* ── EMAIL DELIVERY CONFIGURATIONS TAB ───────────────────────── */}
          {settingsTab === "email" && (
            <div className="space-y-6">
              <Card className="shadow-sm border-slate-200 bg-white">
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                      <Mail className="w-5 h-5" />
                    </div>
                    <div>
                      <CardTitle className="text-base font-semibold">Email Delivery Channels</CardTitle>
                      <CardDescription>
                        Configure multiple outgoing email providers (SMTP, Gmail, SendGrid, Resend) for invoice delivery & automations.
                      </CardDescription>
                    </div>
                  </div>
                  <Button 
                    onClick={() => setIsAddingEmailConfig(!isAddingEmailConfig)}
                    size="sm"
                    className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    Add Channel
                  </Button>
                </CardHeader>

                <CardContent className="space-y-4">
                  {/* Create New Channel Form */}
                  {isAddingEmailConfig && (
                    <form onSubmit={handleSaveEmailConfig} className="p-4 rounded-xl border border-blue-100 bg-blue-50/40 space-y-4 mb-6">
                      <div className="flex items-center justify-between pb-2 border-b border-blue-100">
                        <h4 className="text-sm font-bold text-slate-800">Add Outgoing Delivery Option</h4>
                        <Button 
                          type="button" 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => setIsAddingEmailConfig(false)}
                          className="h-7 text-xs text-slate-500"
                        >
                          Cancel
                        </Button>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-600">Channel Name</label>
                          <Input 
                            placeholder="e.g. Office Gmail / SendGrid Sales" 
                            required 
                            value={newConfig.name}
                            onChange={(e) => setNewConfig({ ...newConfig, name: e.target.value })}
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-600">Delivery Provider</label>
                          <CustomSelect 
                            value={newConfig.provider}
                            onChange={(val) => {
                              const presets: Record<string, { host: string; port: number; security: string }> = {
                                gmail: { host: "smtp.gmail.com", port: 587, security: "tls" },
                                outlook: { host: "smtp.office365.com", port: 587, security: "tls" },
                                zoho: { host: "smtp.zoho.com", port: 587, security: "tls" },
                                yahoo: { host: "smtp.mail.yahoo.com", port: 465, security: "ssl" },
                                ses: { host: "email-smtp.us-east-1.amazonaws.com", port: 587, security: "tls" },
                                smtp: { host: newConfig.smtp_host || "smtp.gmail.com", port: newConfig.smtp_port || 587, security: newConfig.smtp_security || "tls" },
                              }
                              const preset = presets[val]
                              if (preset) {
                                setNewConfig({
                                  ...newConfig,
                                  provider: val,
                                  smtp_host: preset.host,
                                  smtp_port: preset.port,
                                  smtp_security: preset.security,
                                })
                              } else {
                                setNewConfig({ ...newConfig, provider: val })
                              }
                            }}
                            options={[
                              { value: "gmail", label: "Gmail / Google Workspace (SMTP)" },
                              { value: "outlook", label: "Outlook / Microsoft 365 (SMTP)" },
                              { value: "zoho", label: "Zoho Mail (SMTP)" },
                              { value: "yahoo", label: "Yahoo Mail (SMTP)" },
                              { value: "ses", label: "Amazon SES (SMTP)" },
                              { value: "smtp", label: "Custom SMTP Server" },
                              { value: "resend", label: "Resend API" },
                              { value: "sendgrid", label: "SendGrid API" },
                              { value: "mailgun", label: "Mailgun API" },
                              { value: "postmark", label: "Postmark API" },
                              { value: "brevo", label: "Brevo (Sendinblue) API" },
                              { value: "mailersend", label: "MailerSend API" },
                            ]}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-600">From Name</label>
                          <Input 
                            placeholder="e.g. DCollect Invoicing" 
                            required 
                            value={newConfig.from_name}
                            onChange={(e) => setNewConfig({ ...newConfig, from_name: e.target.value })}
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-600">From Email Address</label>
                          <Input 
                            type="email"
                            placeholder="billing@company.com" 
                            required 
                            value={newConfig.from_email}
                            onChange={(e) => setNewConfig({ ...newConfig, from_email: e.target.value })}
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-600">Reply-To Email (Optional)</label>
                        <Input 
                          type="email"
                          placeholder="support@company.com" 
                          value={newConfig.reply_to}
                          onChange={(e) => setNewConfig({ ...newConfig, reply_to: e.target.value })}
                        />
                      </div>

                      {["smtp", "gmail", "outlook", "zoho", "yahoo", "ses"].includes(newConfig.provider) ? (
                        <div className="space-y-3 pt-2 border-t border-slate-200">
                          <div className="grid grid-cols-3 gap-2">
                            <div className="col-span-2 space-y-1">
                              <label className="text-xs font-semibold text-slate-600">SMTP Host</label>
                              <Input 
                                placeholder="smtp.gmail.com" 
                                required 
                                value={newConfig.smtp_host}
                                onChange={(e) => setNewConfig({ ...newConfig, smtp_host: e.target.value })}
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs font-semibold text-slate-600">Port</label>
                              <Input 
                                type="number" 
                                placeholder="587" 
                                required 
                                value={newConfig.smtp_port}
                                onChange={(e) => setNewConfig({ ...newConfig, smtp_port: Number(e.target.value) })}
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2">
                            <div className="space-y-1 col-span-2">
                              <label className="text-xs font-semibold text-slate-600">SMTP Username / Email</label>
                              <Input 
                                placeholder="user@gmail.com" 
                                value={newConfig.smtp_user}
                                onChange={(e) => setNewConfig({ ...newConfig, smtp_user: e.target.value })}
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs font-semibold text-slate-600">Security</label>
                              <CustomSelect 
                                value={newConfig.smtp_security}
                                onChange={(val) => setNewConfig({ ...newConfig, smtp_security: val })}
                                options={[
                                  { value: "tls", label: "STARTTLS (587)" },
                                  { value: "ssl", label: "SSL/TLS (465)" },
                                  { value: "none", label: "None (25)" },
                                ]}
                              />
                            </div>
                          </div>

                          <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-600">SMTP Password / App Password</label>
                            <Input 
                              type="password" 
                              placeholder="App-specific password" 
                              value={newConfig.smtp_password}
                              onChange={(e) => setNewConfig({ ...newConfig, smtp_password: e.target.value })}
                            />
                            <p className="text-[11px] text-slate-500">For Gmail, use a 16-character Google App Password with 2FA enabled.</p>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3 pt-2 border-t border-slate-200">
                          <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-600">
                              {newConfig.provider === "postmark" ? "Postmark Server API Token" : `${newConfig.provider.toUpperCase()} API Key`}
                            </label>
                            <Input 
                              type="password" 
                              placeholder={`Enter your ${newConfig.provider} API key`} 
                              required 
                              value={newConfig.api_key}
                              onChange={(e) => setNewConfig({ ...newConfig, api_key: e.target.value })}
                            />
                          </div>
                          {newConfig.provider === "mailgun" && (
                            <div className="space-y-1">
                              <label className="text-xs font-semibold text-slate-600">Mailgun Sending Domain</label>
                              <Input 
                                placeholder="e.g. mg.yourdomain.com" 
                                required 
                                value={newConfig.domain}
                                onChange={(e) => setNewConfig({ ...newConfig, domain: e.target.value })}
                              />
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex items-center space-x-2 pt-1">
                        <input 
                          type="checkbox" 
                          id="is_default" 
                          checked={newConfig.is_default}
                          onChange={(e) => setNewConfig({ ...newConfig, is_default: e.target.checked })}
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 h-4 w-4"
                        />
                        <label htmlFor="is_default" className="text-xs font-medium text-slate-700 cursor-pointer">
                          Set as default delivery channel for this workspace
                        </label>
                      </div>

                      <Button 
                        type="submit" 
                        disabled={savingEmailConfig} 
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        {savingEmailConfig ? "Saving Channel..." : "Save Delivery Channel"}
                      </Button>
                    </form>
                  )}

                  {/* List of Existing Channels */}
                  {loadingEmailConfigs ? (
                    <div className="text-center py-8 text-slate-500 flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" /> Loading email configurations...
                    </div>
                  ) : emailConfigs.length === 0 ? (
                    <div className="text-center py-8 border border-dashed border-slate-200 rounded-lg">
                      <Mail className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                      <p className="text-sm font-semibold text-slate-700">No email channels configured</p>
                      <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                        Add your Gmail, custom SMTP, or Resend credentials to automatically send invoices and bulk automation emails.
                      </p>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={() => setIsAddingEmailConfig(true)}
                        className="mt-3 text-xs"
                      >
                        <Plus className="w-3.5 h-3.5 mr-1" /> Add Your First Channel
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {emailConfigs.map((cfg) => {
                        const isDef = cfg.is_default
                        return (
                          <div 
                            key={cfg.id || cfg._id}
                            className={`p-4 rounded-xl border transition-all ${
                              isDef ? "border-blue-300 bg-blue-50/20 shadow-xs" : "border-slate-200 bg-white"
                            }`}
                          >
                            <div className="flex items-start justify-between">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <h4 className="font-semibold text-slate-900 text-sm">{cfg.name}</h4>
                                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                                    {cfg.provider}
                                  </span>
                                  {isDef && (
                                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 border border-blue-200 flex items-center gap-1">
                                      <Star className="w-2.5 h-2.5 fill-blue-700" /> Default
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-500">
                                  From: <strong>{cfg.from_name}</strong> &lt;{cfg.from_email}&gt;
                                  {["smtp", "gmail", "outlook", "zoho", "yahoo", "ses"].includes(cfg.provider) && ` • Host: ${cfg.smtp_host}:${cfg.smtp_port}`}
                                </p>
                              </div>

                              <div className="flex items-center gap-2">
                                <Button 
                                  size="sm" 
                                  variant="outline"
                                  onClick={() => {
                                    setTestModalConfigId(cfg.id || cfg._id)
                                    setTestStatus(null)
                                  }}
                                  className="text-xs h-8 text-slate-700 hover:text-blue-600"
                                >
                                  <Send className="w-3.5 h-3.5 mr-1" />
                                  Test Connection
                                </Button>

                                {!isDef && (
                                  <Button 
                                    size="sm" 
                                    variant="ghost"
                                    onClick={() => handleSetDefaultConfig(cfg.id || cfg._id)}
                                    className="text-xs h-8 text-slate-500 hover:text-slate-900"
                                  >
                                    Set as Default
                                  </Button>
                                )}

                                <Button 
                                  size="sm" 
                                  variant="ghost"
                                  onClick={() => handleDeleteEmailConfig(cfg.id || cfg._id)}
                                  className="text-xs h-8 text-red-500 hover:text-red-700 hover:bg-red-50 px-2"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Email Audience Groups Card */}
              <Card className="shadow-sm border-slate-200">
                <CardHeader className="pb-4 border-b border-slate-100">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <CardTitle className="text-base font-bold text-slate-900">Email Audience Groups</CardTitle>
                      <CardDescription className="text-xs">
                        Create and manage selectable audience groups. Only groups defined here can be chosen when adding or importing contacts.
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-5 space-y-4">
                  <form onSubmit={handleAddEmailGroup} className="flex items-center gap-2">
                    <Input
                      placeholder="New group name (e.g. VIP Clients, Leads, Newsletter)"
                      value={newGroupName}
                      onChange={(e) => setNewGroupName(e.target.value)}
                      className="h-9 text-xs flex-1"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      disabled={savingGroups || !newGroupName.trim()}
                      className="bg-blue-600 hover:bg-blue-700 text-white h-9 text-xs font-semibold shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" />
                      {savingGroups ? "Saving..." : "Create Group"}
                    </Button>
                  </form>

                  {groupMsg && (
                    <p className="text-xs text-emerald-600 font-medium">{groupMsg}</p>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    {emailGroups.map((grp) => (
                      <div
                        key={grp}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700"
                      >
                        <span>{grp}</span>
                        {grp === "General" ? (
                          <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-200 text-slate-600">
                            Default
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleDeleteEmailGroup(grp)}
                            className="text-slate-400 hover:text-red-600 transition-colors"
                            title={`Remove ${grp}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Live Test Modal */}
              {testModalConfigId && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
                  <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 border border-slate-200 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                        <Send className="w-4 h-4 text-blue-600" /> Send Test Email
                      </h3>
                      <button 
                        onClick={() => setTestModalConfigId(null)}
                        className="text-slate-400 hover:text-slate-600 text-sm font-semibold"
                      >
                        ✕
                      </button>
                    </div>

                    <p className="text-xs text-slate-500">
                      Verify your credentials by sending a live verification message through this email channel.
                    </p>

                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-slate-700">Recipient Email</label>
                      <Input 
                        type="email"
                        placeholder="your-email@domain.com"
                        value={testEmailAddress}
                        onChange={(e) => setTestEmailAddress(e.target.value)}
                      />
                    </div>

                    {testStatus && (
                      <div className={`p-3 rounded-lg text-xs flex items-start gap-2 ${
                        testStatus.type === "success" 
                          ? "bg-emerald-50 text-emerald-800 border border-emerald-200" 
                          : "bg-red-50 text-red-800 border border-red-200"
                      }`}>
                        {testStatus.type === "success" ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                        )}
                        <span>{testStatus.message}</span>
                      </div>
                    )}

                    <div className="flex justify-end gap-2 pt-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => setTestModalConfigId(null)}
                      >
                        Close
                      </Button>
                      <Button 
                        size="sm"
                        onClick={handleTestEmail}
                        disabled={testingDelivery || !testEmailAddress}
                        className="bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        {testingDelivery ? "Sending Test..." : "Send Verification"}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── QR CODE SETTINGS TAB ─────────────────────────────────────── */}
          {settingsTab === "qr" && (
            <Card className="shadow-sm border-slate-200 bg-white">
              <CardHeader className="flex flex-row items-center space-x-3 pb-3">
                <div className="p-2 bg-slate-100 rounded-lg text-slate-500">
                  <QrCode className="w-5 h-5" />
                </div>
                <div>
                  <CardTitle className="text-base font-semibold">Workspace QR Code Style</CardTitle>
                  <CardDescription>Default design parameters applied across all generated QR codes.</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <form onSubmit={handleSaveQrDesign} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                    
                    {/* Controls */}
                    <div className="space-y-4">
                      {/* Dots Options */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Dots Pattern & Color</label>
                        <div className="flex items-center space-x-2">
                          <input 
                            type="color" 
                            value={qrDotsColor}
                            onChange={(e) => setQrDotsColor(e.target.value)}
                            className="w-10 h-10 border border-slate-200 rounded cursor-pointer p-0"
                          />
                          <CustomSelect 
                            value={qrDotsType}
                            onChange={(val) => setQrDotsType(val)}
                            options={[
                              { value: "rounded", label: "Rounded Dots" },
                              { value: "dots", label: "Circular Dots" },
                              { value: "classy", label: "Classy Modern" },
                              { value: "classy-rounded", label: "Classy Rounded" },
                              { value: "square", label: "Standard Square" },
                              { value: "extra-rounded", label: "Extra Rounded" }
                            ]}
                          />
                        </div>
                      </div>

                      {/* Corners Options */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Corners Pattern & Color</label>
                        <div className="flex items-center space-x-2">
                          <input 
                            type="color" 
                            value={qrCornersColor}
                            onChange={(e) => setQrCornersColor(e.target.value)}
                            className="w-10 h-10 border border-slate-200 rounded cursor-pointer p-0"
                          />
                          <CustomSelect 
                            value={qrCornersType}
                            onChange={(val) => setQrCornersType(val)}
                            options={[
                              { value: "extra-rounded", label: "Smooth Rounded" },
                              { value: "dot", label: "Single Dot" },
                              { value: "square", label: "Sharp Square" }
                            ]}
                          />
                        </div>
                      </div>

                      {/* Background Color */}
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

                    {/* Real-time Preview */}
                    <div className="flex flex-col items-center justify-center bg-slate-50 border border-slate-100 rounded-lg p-6 relative">
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-4">Live Design Preview</p>
                      <div 
                        ref={previewQrRef} 
                        className="p-3 bg-white rounded-xl shadow-sm border border-slate-200 flex items-center justify-center"
                      />
                    </div>

                  </div>

                  {qrSuccessMsg && (
                    <p className="text-sm text-emerald-600 font-semibold flex items-center">
                      <Check className="w-4 h-4 mr-1" /> {qrSuccessMsg}
                    </p>
                  )}

                  <Button 
                    type="submit" 
                    disabled={savingQr} 
                    className="bg-blue-600 hover:bg-blue-700 text-white flex items-center shadow-sm"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {savingQr ? "Saving..." : "Save QR Code Design"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
