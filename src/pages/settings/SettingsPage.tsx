import { useEffect, useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { ThemeOptions } from "@/components/ThemeProvider"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { CustomSelect } from "@/components/ui/select"
import { appAlert, appConfirm } from "@/components/ui/popup"
import { companyWebsite, legalPages, supportUrl } from "@/lib/legal"
import { version as packageVersion } from "../../../package.json"
import { 
  ArrowRight,
  BookOpen,
  Info,
  Headphones,
  ShieldAlert,
  Sun,
  User, 
  Users,
  Shield, 
  LogOut, 
  Check, 
  Save, 
  Mail, 
  Plus, 
  Trash2, 
  Send, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Star
} from "lucide-react"

const settingsSections = [
  { id: "account", label: "Account & Workspace", icon: User },
  { id: "email", label: "Email Configurations", icon: Mail },
  { id: "appearance", label: "Appearance", icon: Sun },
  { id: "legal", label: "Legal", icon: BookOpen },
  { id: "contact", label: "Contact", icon: Headphones },
  { id: "about", label: "Version", icon: Info },
  { id: "danger", label: "Danger Zone", icon: ShieldAlert },
] as const

const appVersion = packageVersion
const deletionPolicy = legalPages.find(({ id }) => id === "deletion")!

export default function SettingsPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const activeSection = settingsSections.find(({ id }) => id === searchParams.get("tab")) ?? settingsSections[0]
  const settingsTab = activeSection.id
  const [email, setEmail] = useState("")
  const [workspaceName, setWorkspaceName] = useState("")
  const [loading, setLoading] = useState(true)
  const [savingWs, setSavingWs] = useState(false)
  const [successMsg, setSuccessMsg] = useState("")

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

  const handleLogout = async () => {
    const confirmed = await appConfirm("You’ll need to sign in again to access your workspace.", {
      title: "Log out?",
      confirmText: "Log out",
    })
    if (!confirmed) return
    localStorage.removeItem("token")
    localStorage.removeItem("workspaceId")
    navigate("/login")
  }

  if (loading) {
    return <div className="text-center py-12 text-slate-500">Loading settings...</div>
  }

  return (
    <div className="max-w-6xl">
      <div className="grid items-start gap-4 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-card p-2 lg:grid-cols-1">
          {settingsSections.map(({ id, label, icon: Icon }) => {
            const params = new URLSearchParams(searchParams)
            if (id === "account") params.delete("tab")
            else params.set("tab", id)
            return (
              <Link
                key={id}
                to={{ search: params.toString() }}
                aria-current={settingsTab === id ? "page" : undefined}
                className={`flex items-center gap-2 rounded-md px-2.5 py-2 text-sm font-medium transition-colors ${
                  id === "danger"
                    ? "text-destructive hover:bg-destructive/10 aria-[current=page]:bg-destructive/10"
                    : "text-muted-foreground hover:bg-muted aria-[current=page]:bg-primary/10 aria-[current=page]:text-primary"
                }`}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />{label}
              </Link>
            )
          })}
        </nav>

        <section className="min-w-0 space-y-6" aria-label={activeSection.label}>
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

          {settingsTab === "appearance" && (
            <Card className="border-border bg-card shadow-sm">
              <CardHeader>
                <CardTitle>Appearance</CardTitle>
                <CardDescription>Choose how DCollect looks on this device.</CardDescription>
              </CardHeader>
              <CardContent><ThemeOptions /></CardContent>
            </Card>
          )}

          {settingsTab === "legal" && (
            <Card className="border-border bg-card shadow-sm">
              <CardHeader>
                <CardTitle>Legal</CardTitle>
                <CardDescription>Read DCollect’s policies and terms.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {legalPages.map(({ path, title, description, icon: Icon }) => (
                  <Link key={path} to={path} className="flex items-center gap-3 rounded-lg border border-border p-3 hover:bg-muted">
                    <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{title}</span>
                      <span className="block text-sm text-muted-foreground">{description}</span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </Link>
                ))}
              </CardContent>
            </Card>
          )}

          {settingsTab === "contact" && (
            <Card>
              <CardHeader>
                <CardTitle>Contact DCollect</CardTitle>
                <CardDescription>Report an issue or ask about your workspace, integrations, or plan.</CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild><a href={(import.meta.env.VITE_LANDING_URL || (import.meta.env.DEV ? "http://localhost:3000/dcollect" : new URL("dcollect", companyWebsite).href)).replace(/\/+$/, "") + "/contact"}>Contact us <ArrowRight className="size-4" aria-hidden="true" /></a></Button>
              </CardContent>
            </Card>
          )}

          {settingsTab === "about" && (
            <Card className="border-border bg-card shadow-sm">
              <CardHeader>
                <CardTitle>Version</CardTitle>
                <CardDescription>Application and operator information.</CardDescription>
              </CardHeader>
              <CardContent>
                <dl className="divide-y divide-border text-sm">
                  <div className="flex flex-wrap justify-between gap-2 py-3"><dt>Product</dt><dd>DCollect</dd></div>
                  <div className="flex flex-wrap justify-between gap-2 py-3"><dt>Console version</dt><dd><code>{appVersion}</code></dd></div>
                  <div className="flex flex-wrap justify-between gap-2 py-3">
                    <dt>Product operator</dt>
                    <dd><a href={companyWebsite} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4">Debuggers Technologies</a></dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
          )}

          {settingsTab === "danger" && (
            <Card className="border-border bg-card shadow-sm">
              <CardHeader>
                <CardTitle>Danger Zone</CardTitle>
                <CardDescription>Manage permanent actions for your DCollect account.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 rounded-lg border border-destructive/30 p-4">
                  <h3 className="font-semibold">Delete your DCollect account</h3>
                  <p className="text-sm text-muted-foreground">Use “DCollect account deletion” as the subject and include the email you sign in with. Review the deletion policy for details about verification and shared workspace data.</p>
                  <div className="flex flex-wrap items-center gap-3">
                    <Button asChild variant="destructive"><a href={supportUrl}>Request account deletion</a></Button>
                    <Link to={deletionPolicy.path} className="text-sm text-primary underline underline-offset-4">Read the deletion policy</Link>
                  </div>
                </div>
              </CardContent>
            </Card>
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
        </section>
      </div>
    </div>
  )
}
