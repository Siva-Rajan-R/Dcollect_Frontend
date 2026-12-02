import { useState, useEffect } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { CustomSelect } from "@/components/ui/select"
import { appAlert } from "@/components/ui/popup"
import { 
  Send, 
  ArrowLeft, 
  Receipt, 
  Trash2, 
  Loader2,
  ExternalLink,
  Code,
  Eye,
  Columns,
  Smartphone,
  Monitor,
  Calendar,
  Clock,
  Repeat,
  Users,
  Paperclip,
  FileText,
  Search,
  X
} from "lucide-react"

const EMAIL_TEMPLATES = [
  {
    name: "Invoice & Payment Notice",
    subject: "Invoice #{{invoice_number}} from {{company}}",
    body: `Dear {{name}},

We hope this email finds you well. Please find attached your latest invoice from {{company}}.

You can review the full invoice breakdown in the attached document. Please let us know if you have any questions or require additional details regarding the line items.

Thank you for your business!

Warm regards,
The Billing Team`
  },
  {
    name: "General Announcement / Update",
    subject: "Important update regarding your account with {{company}}",
    body: `Hello {{name}},

We are excited to share an update with you. We have recently upgraded our service offerings to serve you even better.

Feel free to reply directly to this email if you would like to schedule a quick sync.

Best regards,
Team`
  },
  {
    name: "Payment Reminder Notice",
    subject: "Reminder: Invoice settlement pending for {{name}}",
    body: `Hi {{name}},

This is a gentle reminder that your invoice with {{company}} is pending settlement.

If you have already processed this remittance, kindly disregard this notice. Otherwise, please remit at your earliest convenience.

Thank you,
Accounts Receivable`
  }
]

export default function CampaignComposerPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const workspaceId = localStorage.getItem("workspaceId")

  // URL Query pre-fills
  const prefillAttachInvoice = searchParams.get("attach_invoice")
  const prefillRecipientEmail = searchParams.get("recipient_email")
  const prefillRecipientName = searchParams.get("recipient_name")

  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [emailConfigs, setEmailConfigs] = useState<any[]>([])
  const [invoices, setInvoices] = useState<any[]>([])
  const [assets, setAssets] = useState<any[]>([])
  const [contacts, setContacts] = useState<any[]>([])

  // Campaign State
  const [title, setTitle] = useState("Sales Invoice Dispatch Run")
  const [selectedConfigId, setSelectedConfigId] = useState("")
  const [subject, setSubject] = useState("Your Invoice from {{company}}")
  const [bodyContent, setBodyContent] = useState(EMAIL_TEMPLATES[0].body)
  const [attachedInvoiceIds, setAttachedInvoiceIds] = useState<string[]>(
    prefillAttachInvoice ? [prefillAttachInvoice] : []
  )
  const [selectedInvoicesMap, setSelectedInvoicesMap] = useState<Record<string, any>>({})
  const [invoiceSearch, setInvoiceSearch] = useState("")
  const [searchingInvoices, setSearchingInvoices] = useState(false)
  const [attachedAssetIds, setAttachedAssetIds] = useState<string[]>([])
  const [selectedAssetsMap, setSelectedAssetsMap] = useState<Record<string, any>>({})
  const [assetSearch, setAssetSearch] = useState("")
  const [searchingAssets, setSearchingAssets] = useState(false)

  // Detect whether bodyContent contains HTML markup
  const isHtmlDetected = /<\/?[a-z][\s\S]*>/i.test(bodyContent)

  // Email Body View Mode & Live Preview settings
  const [viewMode, setViewMode] = useState<"edit" | "preview" | "split">("split")
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop")
  const useSampleData = true

  // Scheduling & Recurring State
  const [sendType, setSendType] = useState<"immediate" | "scheduled">("immediate")
  const [scheduledAt, setScheduledAt] = useState(new Date(Date.now() + 3600000).toISOString().slice(0, 16))
  const [repeatInterval, setRepeatInterval] = useState<"none" | "daily" | "weekly" | "monthly" | "yearly">("none")

  // Audience & Groups State
  const [recipientGroups, setRecipientGroups] = useState<any[]>([])

  // Recipients State
  const [recipientList, setRecipientList] = useState<any[]>(
    prefillRecipientEmail ? [{ email: prefillRecipientEmail, name: prefillRecipientName || "", company: "" }] : []
  )
  const [manualEmail, setManualEmail] = useState("")
  const [manualName, setManualName] = useState("")

  const token = localStorage.getItem("token")

  useEffect(() => {
    if (!workspaceId) return
    const loadPrerequisites = async () => {
      try {
        const [cfgRes, invRes, recRes, grpRes, assetRes] = await Promise.all([
          fetch(`${import.meta.env.VITE_API_URL}/emails/configurations?workspace_id=${workspaceId}`, {
            headers: { Authorization: `Bearer ${token}` }
          }),
          fetch(`${import.meta.env.VITE_API_URL}/invoices/workspace/${workspaceId}?limit=20`, {
            headers: { Authorization: `Bearer ${token}` }
          }),
          fetch(`${import.meta.env.VITE_API_URL}/emails/recipients?workspace_id=${workspaceId}`, {
            headers: { Authorization: `Bearer ${token}` }
          }),
          fetch(`${import.meta.env.VITE_API_URL}/emails/recipients/groups?workspace_id=${workspaceId}`, {
            headers: { Authorization: `Bearer ${token}` }
          }),
          fetch(`${import.meta.env.VITE_API_URL}/storage/workspace/${workspaceId}?limit=24`, {
            headers: { Authorization: `Bearer ${token}` }
          })
        ])

        if (cfgRes.ok) {
          const cfgs = await cfgRes.json()
          setEmailConfigs(cfgs || [])
          const def = cfgs.find((c: any) => c.is_default) || cfgs[0]
          if (def) setSelectedConfigId(def.id || def._id)
        }

        if (invRes.ok) {
          const invData = await invRes.json()
          const items = invData.items || []
          setInvoices(items)
          if (prefillAttachInvoice) {
            const match = items.find((i: any) => (i.id || i._id) === prefillAttachInvoice)
            if (match) {
              setSelectedInvoicesMap(prev => ({ ...prev, [prefillAttachInvoice]: match }))
            }
          }
        }

        if (recRes.ok) {
          const recs = await recRes.json()
          setContacts(recs || [])
          // If no prefill, default to loaded contacts if available
          if (!prefillRecipientEmail && recs.length > 0) {
            setRecipientList(recs.slice(0, 5).map((r: any) => ({ email: r.email, name: r.name, company: r.company || "" })))
          }
        }

        if (grpRes.ok) {
          const grpData = await grpRes.json()
          setRecipientGroups(grpData || [])
        }

        if (assetRes.ok) {
          const assetData = await assetRes.json()
          setAssets(Array.isArray(assetData) ? assetData : [])
        }
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    loadPrerequisites()
  }, [workspaceId])

  // Backend search for invoices
  useEffect(() => {
    if (!workspaceId || loading) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setSearchingInvoices(true)
      try {
        const q = invoiceSearch.trim()
        const url = `${import.meta.env.VITE_API_URL}/invoices/workspace/${workspaceId}?limit=20${q ? `&search=${encodeURIComponent(q)}` : ""}`
        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal
        })
        if (res.ok) {
          const data = await res.json()
          setInvoices(data.items || [])
        }
      } catch (err: any) {
        if (err.name !== "AbortError") console.error(err)
      } finally {
        setSearchingInvoices(false)
      }
    }, 300)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [invoiceSearch, workspaceId])

  // Backend search for DCollect workspace assets
  useEffect(() => {
    if (!workspaceId || loading) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setSearchingAssets(true)
      try {
        const q = assetSearch.trim()
        const url = `${import.meta.env.VITE_API_URL}/storage/workspace/${workspaceId}?limit=24${q ? `&search=${encodeURIComponent(q)}` : ""}`
        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal
        })
        if (res.ok) {
          const data = await res.json()
          setAssets(Array.isArray(data) ? data : [])
        }
      } catch (err: any) {
        if (err.name !== "AbortError") console.error(err)
      } finally {
        setSearchingAssets(false)
      }
    }, 300)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [assetSearch, workspaceId])

  const handleAddManualRecipient = () => {
    if (!manualEmail.includes("@")) return
    if (recipientList.some(r => r.email.toLowerCase() === manualEmail.toLowerCase())) return
    setRecipientList([...recipientList, { email: manualEmail.trim(), name: manualName.trim(), company: "" }])
    setManualEmail("")
    setManualName("")
  }

  const handleRemoveRecipient = (email: string) => {
    setRecipientList(recipientList.filter(r => r.email !== email))
  }

  const handleSelectAllContacts = () => {
    const mapped = contacts.map(c => ({ email: c.email, name: c.name, company: c.company || "" }))
    setRecipientList(mapped)
  }

  const handleSelectGroupContacts = (groupName: string) => {
    const filtered = contacts.filter(c => (c.group || "General") === groupName)
    const mapped = filtered.map(c => ({ email: c.email, name: c.name, company: c.company || "", group: c.group || "General" }))
    setRecipientList(prev => {
      const existing = new Set(prev.map(r => r.email.toLowerCase()))
      const toAdd = mapped.filter(m => !existing.has(m.email.toLowerCase()))
      return [...prev, ...toAdd]
    })
  }

  const handleToggleInvoice = (inv: any) => {
    const invId = inv.id || inv._id
    if (attachedInvoiceIds.includes(invId)) {
      setAttachedInvoiceIds(prev => prev.filter(id => id !== invId))
    } else {
      setAttachedInvoiceIds(prev => [...prev, invId])
      setSelectedInvoicesMap(prev => ({ ...prev, [invId]: inv }))
    }
  }

  const handleToggleAsset = (asset: any) => {
    const assetId = asset.id || asset._id
    if (attachedAssetIds.includes(assetId)) {
      setAttachedAssetIds(prev => prev.filter(id => id !== assetId))
    } else {
      setAttachedAssetIds(prev => [...prev, assetId])
      setSelectedAssetsMap(prev => ({ ...prev, [assetId]: asset }))
    }
  }

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return "0 B"
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const handleInsertVariable = (variable: string) => {
    setBodyContent(prev => prev + ` ${variable} `)
  }

  const handleApplyTemplate = (tmpl: any) => {
    setSubject(tmpl.subject)
    setBodyContent(tmpl.body)
  }

  const handleInsertHtmlSnippet = (snippet: string) => {
    setBodyContent(prev => prev + "\n" + snippet)
  }

  // Interpolated preview computation
  const getRenderedPreview = () => {
    const sampleRecipient = (recipientList.length > 0 && recipientList[0]) ? recipientList[0] : {
      name: "John Doe",
      company: "Acme Corporation",
      email: "john@example.com"
    }

    const firstAttachedInvoice = attachedInvoiceIds.length > 0 
      ? invoices.find(i => attachedInvoiceIds.includes(i.id || i._id))
      : null

    const resolvedSubject = (useSampleData ? subject : subject)
      .replace(/\{\{\s*name\s*\}\}/gi, useSampleData ? (sampleRecipient.name || "John Doe") : "{{name}}")
      .replace(/\{\{\s*company\s*\}\}/gi, useSampleData ? (sampleRecipient.company || "Acme Corporation") : "{{company}}")
      .replace(/\{\{\s*email\s*\}\}/gi, useSampleData ? (sampleRecipient.email || "john@example.com") : "{{email}}")
      .replace(/\{\{\s*invoice_number\s*\}\}/gi, useSampleData ? (firstAttachedInvoice?.invoice_number || "INV-2026-001") : "{{invoice_number}}")

    let resolvedBody = bodyContent
    if (useSampleData) {
      resolvedBody = resolvedBody
        .replace(/\{\{\s*name\s*\}\}/gi, sampleRecipient.name || "John Doe")
        .replace(/\{\{\s*company\s*\}\}/gi, sampleRecipient.company || "Acme Corporation")
        .replace(/\{\{\s*email\s*\}\}/gi, sampleRecipient.email || "john@example.com")
        .replace(/\{\{\s*invoice_number\s*\}\}/gi, firstAttachedInvoice?.invoice_number || "INV-2026-001")
    }

    const isHtml = /<\/?[a-z][\s\S]*>/i.test(resolvedBody)
    const formattedHtmlBody = isHtml
      ? resolvedBody
      : resolvedBody.split("\n\n").map(para => `<p style="margin: 0 0 12px 0;">${para.replace(/\n/g, "<br>")}</p>`).join("")

    const iframeHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 22px;
      font-size: 14px;
      line-height: 1.65;
      background: #ffffff;
      word-wrap: break-word;
    }
    p { margin: 0 0 12px 0; }
    p:last-child { margin-bottom: 0; }
    a { color: #2563eb; }
    img { max-width: 100%; height: auto; }
    table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 13px; }
    th, td { padding: 9px 12px; border: 1px solid #e2e8f0; text-align: left; }
    th { background: #f8fafc; font-weight: 600; color: #475569; }
    blockquote { border-left: 3px solid #cbd5e1; margin: 12px 0; padding-left: 12px; color: #64748b; }
    hr { border: none; border-top: 1px solid #e2e8f0; margin: 16px 0; }
  </style>
</head>
<body>
  ${formattedHtmlBody || '<p style="color: #94a3b8; font-style: italic;">(Email body is currently empty)</p>'}
</body>
</html>`

    return { resolvedSubject, sampleRecipient, iframeHtml }
  }

  const handleLaunchCampaign = async () => {
    if (!selectedConfigId) {
      await appAlert("Please select or configure an outgoing email delivery channel.", { title: "Email Channel Required", variant: "warning" })
      return
    }
    if (recipientList.length === 0) {
      await appAlert("Please add at least one recipient.", { title: "Recipients Required", variant: "warning" })
      return
    }
    if (!subject.trim()) {
      await appAlert("Subject line cannot be blank.", { title: "Subject Required", variant: "warning" })
      return
    }

    setSending(true)
    try {
      // 1. Create campaign
      const createRes = await fetch(`${import.meta.env.VITE_API_URL}/emails/campaigns`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          workspace_id: workspaceId,
          title,
          sender_config_id: selectedConfigId,
          subject,
          body_type: isHtmlDetected ? "html" : "plain",
          body_content: bodyContent,
          attached_invoice_ids: attachedInvoiceIds,
          attached_asset_ids: attachedAssetIds,
          send_type: sendType,
          scheduled_at: sendType === "scheduled" ? scheduledAt : null,
          repeat_interval: repeatInterval,
          recipients: recipientList.map(r => ({
            email: r.email,
            name: r.name,
            company: r.company,
            status: "pending"
          }))
        })
      })

      if (!createRes.ok) {
        const err = await createRes.json().catch(() => ({}))
        throw new Error(err.detail || "Failed to create campaign")
      }

      const campaign = await createRes.json()
      const campaignId = campaign.id || campaign._id

      // 2. Trigger send
      const sendRes = await fetch(`${import.meta.env.VITE_API_URL}/emails/campaigns/${campaignId}/send`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      })

      if (!sendRes.ok) {
        throw new Error("Campaign created but failed to queue dispatch.")
      }

      navigate("/emails")
    } catch (err: any) {
      await appAlert(err.message || "Failed to launch campaign.", { title: "Launch Error", variant: "error" })
    } finally {
      setSending(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin text-blue-600 mr-2" /> Loading campaign composer...
      </div>
    )
  }

  const { resolvedSubject, sampleRecipient, iframeHtml } = getRenderedPreview()

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Top Bar */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => navigate("/emails")}
            className="text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4 mr-1" /> Campaigns
          </Button>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              <Send className="w-5 h-5 text-blue-600" /> Bulk Email & Invoice Dispatch
            </h1>
            <p className="text-xs text-slate-500">Dispatch customized emails & invoices across chosen delivery channels.</p>
          </div>
        </div>

        <Button 
          onClick={handleLaunchCampaign}
          disabled={sending || recipientList.length === 0}
          className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2 text-xs shadow-sm"
        >
          <Send className="w-3.5 h-3.5" /> 
          {sending 
            ? "Processing..." 
            : (sendType === "scheduled" 
              ? `Schedule for ${recipientList.length} Recipient(s)` 
              : `Send to ${recipientList.length} Recipient(s)`)}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* LEFT COLUMN: Main Composer */}
        <div className="md:col-span-2 space-y-6">
          
          {/* Channel & Campaign Title */}
          <Card className="shadow-xs border-slate-200 bg-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">1. Delivery Configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">Campaign Name (Internal Reference)</label>
                <Input 
                  value={title} 
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. End of Month Invoices"
                  className="text-xs"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-600">Select Outgoing Email Channel</label>
                  <button 
                    onClick={() => navigate("/settings")}
                    className="text-[11px] text-blue-600 hover:underline flex items-center gap-0.5"
                  >
                    Manage Channels in Settings <ExternalLink className="w-3 h-3" />
                  </button>
                </div>

                {emailConfigs.length === 0 ? (
                  <div className="p-3 rounded-lg border border-amber-200 bg-amber-50 text-xs text-amber-800 flex items-center justify-between">
                    <span>No outgoing channels configured. Configure your Gmail or SMTP in Settings.</span>
                    <Button size="sm" onClick={() => navigate("/settings")} className="text-xs h-7">
                      Add Channel
                    </Button>
                  </div>
                ) : (
                  <CustomSelect 
                    value={selectedConfigId}
                    onChange={(val) => setSelectedConfigId(val)}
                    options={emailConfigs.map(c => ({
                      value: c.id || c._id,
                      label: `${c.name} (${c.from_name} <${c.from_email}>) • ${c.provider.toUpperCase()}`
                    }))}
                  />
                )}
              </div>
            </CardContent>
          </Card>

          {/* Email Content Composer */}
          <Card className="shadow-xs border-slate-200 bg-white">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold">2. Message & Templates</CardTitle>
                <CardDescription className="text-xs">Craft the message with personalization variables.</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Quick Template Picker */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">Quick Templates</label>
                <div className="flex flex-wrap gap-2">
                  {EMAIL_TEMPLATES.map((tmpl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleApplyTemplate(tmpl)}
                      className="px-2.5 py-1 text-xs rounded-md border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-700 transition-colors"
                    >
                      {tmpl.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Subject */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">Subject Line</label>
                <Input 
                  value={subject} 
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Invoice from {{company}}"
                  className="text-xs font-medium"
                />
              </div>

              {/* Personalization variable pills */}
              <div className="space-y-1.5 pt-1">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Click to insert personalization tag:
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { tag: "{{name}}", label: "Recipient Name" },
                    { tag: "{{company}}", label: "Company" },
                    { tag: "{{email}}", label: "Email Address" },
                  ].map(v => (
                    <button
                      key={v.tag}
                      type="button"
                      onClick={() => handleInsertVariable(v.tag)}
                      className="text-[11px] font-mono bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-200 hover:bg-blue-100"
                    >
                      {v.tag}
                    </button>
                  ))}
                </div>
              </div>

              {/* Email Body & Live Rendered Preview Section */}
              <div className="space-y-2 pt-2">
                {!isHtmlDetected ? (
                  /* NORMAL TEXT BOX (Shown by default when no HTML tags are present) */
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-700">Email Message</label>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-400">Normal text mode</span>
                        <button
                          type="button"
                          onClick={() => handleInsertHtmlSnippet("<p></p>")}
                          className="text-[11px] text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1 font-medium"
                          title="Click or paste any HTML snippet to unlock Live Preview"
                        >
                          <Code className="w-3 h-3" /> Use HTML
                        </button>
                      </div>
                    </div>
                    <textarea 
                      rows={10}
                      value={bodyContent}
                      onChange={(e) => setBodyContent(e.target.value)}
                      placeholder="Write your email message here... (Pasting or typing HTML code will automatically reveal the Live Preview and Split View tabs)"
                      className="w-full text-sm p-3.5 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500 leading-relaxed bg-white text-slate-800 shadow-xs resize-y"
                    />
                    <p className="text-[11px] text-slate-400">
                      Standard text email. If you paste or write HTML markup (e.g. &lt;p&gt;, &lt;div&gt;, styled tables, or buttons), live preview and split-screen tabs will appear automatically.
                    </p>
                  </div>
                ) : (
                  /* HTML DETECTED: Show HTML Code, Live Preview, and Split View tabs */
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2">
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                          <button
                            type="button"
                            onClick={() => setViewMode("edit")}
                            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                              viewMode === "edit"
                                ? "bg-white text-blue-700 shadow-xs"
                                : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            <Code className="w-3.5 h-3.5" /> HTML Code
                          </button>
                          <button
                            type="button"
                            onClick={() => setViewMode("preview")}
                            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                              viewMode === "preview"
                                ? "bg-white text-blue-700 shadow-xs"
                                : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            <Eye className="w-3.5 h-3.5 text-blue-600" /> Live Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => setViewMode("split")}
                            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                              viewMode === "split"
                                ? "bg-white text-blue-700 shadow-xs"
                                : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            <Columns className="w-3.5 h-3.5 text-indigo-600" /> Split View
                          </button>
                        </div>
                      </div>

                      {/* Preview Toolbar controls */}
                      {viewMode === "preview" && (
                        <div className="flex items-center gap-2">
                          <div className="flex items-center bg-slate-100 p-0.5 rounded-md border border-slate-200">
                              <button
                                type="button"
                                onClick={() => setPreviewDevice("desktop")}
                                className={`p-1 rounded text-xs transition-colors ${
                                  previewDevice === "desktop" ? "bg-white text-blue-600 shadow-2xs" : "text-slate-500 hover:text-slate-800"
                                }`}
                                title="Desktop View"
                              >
                                <Monitor className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setPreviewDevice("mobile")}
                                className={`p-1 rounded text-xs transition-colors ${
                                  previewDevice === "mobile" ? "bg-white text-blue-600 shadow-2xs" : "text-slate-500 hover:text-slate-800"
                                }`}
                                title="Mobile View"
                              >
                                <Smartphone className="w-3.5 h-3.5" />
                              </button>
                            </div>
                        </div>
                      )}
                    </div>

                    {/* Quick HTML Snippet Inserts */}
                    <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-slate-500 pb-1">
                      <span className="font-semibold text-slate-400 uppercase text-[10px] tracking-wider">Quick HTML:</span>
                      <button
                        type="button"
                        onClick={() => handleInsertHtmlSnippet('<div style="text-align: center; margin: 24px 0;"><a href="https://example.com/pay" style="background-color: #2563eb; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; display: inline-block;">Pay Invoice Online &rarr;</a></div>')}
                        className="px-2 py-0.5 rounded bg-slate-100 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 transition-colors"
                      >
                        + Pay Button
                      </button>
                      <button
                        type="button"
                        onClick={() => handleInsertHtmlSnippet('<div style="background-color: #f8fafc; border-left: 4px solid #2563eb; padding: 12px 16px; margin: 16px 0; border-radius: 0 6px 6px 0;"><p style="margin: 0; font-size: 13px; color: #334155;"><strong>Notice:</strong> Please confirm receipt of this email.</p></div>')}
                        className="px-2 py-0.5 rounded bg-slate-100 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 transition-colors"
                      >
                        + Callout Box
                      </button>
                      <button
                        type="button"
                        onClick={() => handleInsertHtmlSnippet('<table style="width: 100%; border-collapse: collapse; margin: 16px 0;"><thead><tr style="background: #f1f5f9;"><th style="padding: 8px 12px; border: 1px solid #e2e8f0; text-align: left;">Item</th><th style="padding: 8px 12px; border: 1px solid #e2e8f0; text-align: right;">Amount</th></tr></thead><tbody><tr><td style="padding: 8px 12px; border: 1px solid #e2e8f0;">Service Fee</td><td style="padding: 8px 12px; border: 1px solid #e2e8f0; text-align: right;">$500.00</td></tr></tbody></table>')}
                        className="px-2 py-0.5 rounded bg-slate-100 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 transition-colors"
                      >
                        + Table
                      </button>
                      <button
                        type="button"
                        onClick={() => handleInsertHtmlSnippet('<hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />')}
                        className="px-2 py-0.5 rounded bg-slate-100 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 transition-colors"
                      >
                        + Divider
                      </button>
                    </div>

                    {/* Editor Content Layout based on viewMode */}
                    {viewMode === "edit" && (
                      <div className="space-y-1">
                        <textarea 
                          rows={12}
                          value={bodyContent}
                          onChange={(e) => setBodyContent(e.target.value)}
                          placeholder="Paste your HTML email template here..."
                          className="w-full text-xs font-mono p-3 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500 leading-relaxed bg-white text-slate-800 shadow-xs"
                        />
                        <p className="text-[11px] text-slate-400">
                          Supports inline CSS, styled tables, buttons, and custom HTML email snippets. Switch to <strong>Live Preview</strong> or <strong>Split View</strong> to view the parsed render.
                        </p>
                      </div>
                    )}

                    {viewMode === "preview" && (
                      <div className="border border-slate-200 rounded-xl bg-slate-100 p-4 shadow-inner flex flex-col items-center">
                        <div className={`w-full transition-all duration-300 ${previewDevice === "mobile" ? "max-w-[390px] border-4 border-slate-800 rounded-3xl shadow-xl overflow-hidden" : "max-w-2xl shadow-sm rounded-xl overflow-hidden"}`}>
                          {/* Email Client Header Bar */}
                          <div className="bg-slate-200/80 px-4 py-3 border-b border-slate-300 text-xs text-slate-700 space-y-1">
                            <div className="flex justify-between items-center text-slate-500 text-[11px]">
                              <span><strong>To:</strong> {sampleRecipient.name} &lt;{sampleRecipient.email}&gt;</span>
                              <span className="text-[10px] bg-slate-300/80 px-1.5 py-0.5 rounded font-mono">Recipient View</span>
                            </div>
                            <div className="font-bold text-slate-900 text-sm truncate">
                              {resolvedSubject}
                            </div>
                            {(attachedInvoiceIds.length > 0 || attachedAssetIds.length > 0) && (
                              <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-blue-700">
                                {attachedInvoiceIds.length > 0 && (
                                  <span className="flex items-center gap-1">
                                    <Receipt className="w-3.5 h-3.5" />
                                    {attachedInvoiceIds.length} Invoice PDF(s) attached
                                  </span>
                                )}
                                {attachedAssetIds.length > 0 && (
                                  <span className="flex items-center gap-1">
                                    <Paperclip className="w-3.5 h-3.5" />
                                    {attachedAssetIds.length} Workspace Asset(s) attached
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Rendered HTML iframe */}
                          <iframe 
                            srcDoc={iframeHtml}
                            title="Email Preview"
                            className="w-full h-[400px] bg-white border-0"
                          />
                        </div>
                      </div>
                    )}

                    {viewMode === "split" && (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {/* Left: Code Editor */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px] text-slate-500 font-semibold px-1">
                            <span>HTML Source Code:</span>
                            <span className="font-mono text-[10px] text-slate-400">Edit / Paste HTML</span>
                          </div>
                          <textarea 
                            rows={16}
                            value={bodyContent}
                            onChange={(e) => setBodyContent(e.target.value)}
                            placeholder="Paste your HTML email template here..."
                            className="w-full h-[420px] text-xs font-mono p-3 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500 leading-relaxed bg-white text-slate-800 shadow-xs resize-none"
                          />
                        </div>

                        {/* Right: Live Rendered Preview */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px] text-slate-500 font-semibold px-1">
                            <span className="flex items-center gap-1 text-blue-700">
                              <Eye className="w-3.5 h-3.5" /> Live Rendered Preview:
                            </span>
                            <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                              Real-time
                            </span>
                          </div>
                          <div className="border border-slate-200 rounded-lg shadow-xs overflow-hidden flex flex-col h-[420px] bg-white">
                            {/* Mock Email Header */}
                            <div className="bg-slate-50 px-3 py-2 border-b border-slate-200 text-xs space-y-0.5 shrink-0">
                              <div className="text-[10px] text-slate-400 truncate">
                                <strong>To:</strong> {sampleRecipient.name} ({sampleRecipient.email})
                              </div>
                              <div className="font-bold text-slate-800 text-xs truncate">
                                {resolvedSubject}
                              </div>
                              {(attachedInvoiceIds.length > 0 || attachedAssetIds.length > 0) && (
                                <div className="text-[10px] text-blue-600 font-medium flex flex-wrap items-center gap-2.5 pt-0.5">
                                  {attachedInvoiceIds.length > 0 && (
                                    <span className="flex items-center gap-1">
                                      <Receipt className="w-3 h-3" /> {attachedInvoiceIds.length} Invoice(s) attached
                                    </span>
                                  )}
                                  {attachedAssetIds.length > 0 && (
                                    <span className="flex items-center gap-1">
                                      <Paperclip className="w-3 h-3" /> {attachedAssetIds.length} Asset(s) attached
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Iframe */}
                            <iframe 
                              srcDoc={iframeHtml}
                              title="Email Live Preview"
                              className="w-full flex-1 bg-white border-0"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Attach Invoices & Workspace Assets */}
          <Card className="shadow-xs border-slate-200 bg-white">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Paperclip className="w-4 h-4 text-blue-600" />
                <CardTitle className="text-sm font-semibold">3. Attach Invoices & DCollect Assets</CardTitle>
              </div>
              <CardDescription className="text-xs">
                Attach generated invoice PDFs and/or any file from your DCollect Asset Management to each email.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Generated Invoices */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                      <Receipt className="w-3.5 h-3.5 text-blue-600" />
                      Generated Invoices ({attachedInvoiceIds.length} selected)
                    </span>
                    {attachedInvoiceIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setAttachedInvoiceIds([])}
                        className="text-[11px] text-slate-400 hover:text-red-600 transition-colors"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      value={invoiceSearch}
                      onChange={(e) => setInvoiceSearch(e.target.value)}
                      placeholder="Search invoices by # or client..."
                      className="h-8 pl-8 pr-7 text-xs"
                    />
                    {searchingInvoices ? (
                      <Loader2 className="w-3.5 h-3.5 text-blue-600 animate-spin absolute right-2 top-1/2 -translate-y-1/2" />
                    ) : invoiceSearch ? (
                      <button
                        type="button"
                        onClick={() => setInvoiceSearch("")}
                        className="text-slate-400 hover:text-slate-600 absolute right-2 top-1/2 -translate-y-1/2"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    ) : null}
                  </div>
                </div>

                {attachedInvoiceIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {attachedInvoiceIds.map(id => {
                      const inv = selectedInvoicesMap[id] || invoices.find(i => (i.id || i._id) === id)
                      return (
                        <span
                          key={id}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-200"
                        >
                          <Receipt className="w-3 h-3" />
                          {inv?.invoice_number || id}
                          <button
                            type="button"
                            onClick={() => setAttachedInvoiceIds(prev => prev.filter(x => x !== id))}
                            className="hover:text-blue-900"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      )
                    })}
                  </div>
                )}

                {invoices.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-2">
                    {invoiceSearch.trim() ? `No invoices match "${invoiceSearch.trim()}".` : "No invoices found in workspace."}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1">
                    {invoices.map((inv) => {
                      const id = inv.id || inv._id
                      const isSelected = attachedInvoiceIds.includes(id)
                      return (
                        <div 
                          key={id}
                          onClick={() => handleToggleInvoice(inv)}
                          className={`p-2.5 rounded-lg border text-xs cursor-pointer flex items-center justify-between transition-colors ${
                            isSelected ? "border-blue-500 bg-blue-50/50" : "border-slate-200 hover:bg-slate-50"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-800 truncate">{inv.invoice_number}</div>
                            <div className="text-[11px] text-slate-500 truncate">{inv.client_details?.name} • ${inv.grand_total}</div>
                          </div>
                          <input 
                            type="checkbox" 
                            checked={isSelected}
                            onChange={() => {}} // Controlled by parent div click
                            className="rounded text-blue-600 focus:ring-blue-500 h-4 w-4 shrink-0 pointer-events-none"
                          />
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Workspace Assets */}
              <div className="space-y-2.5 pt-3 border-t border-slate-100">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-indigo-600" />
                      DCollect Assets ({attachedAssetIds.length} selected)
                    </span>
                    {attachedAssetIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setAttachedAssetIds([])}
                        className="text-[11px] text-slate-400 hover:text-red-600 transition-colors"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      value={assetSearch}
                      onChange={(e) => setAssetSearch(e.target.value)}
                      placeholder="Search assets by name or type..."
                      className="h-8 pl-8 pr-7 text-xs"
                    />
                    {searchingAssets ? (
                      <Loader2 className="w-3.5 h-3.5 text-indigo-600 animate-spin absolute right-2 top-1/2 -translate-y-1/2" />
                    ) : assetSearch ? (
                      <button
                        type="button"
                        onClick={() => setAssetSearch("")}
                        className="text-slate-400 hover:text-slate-600 absolute right-2 top-1/2 -translate-y-1/2"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    ) : null}
                  </div>
                </div>

                {attachedAssetIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {attachedAssetIds.map(id => {
                      const asset = selectedAssetsMap[id] || assets.find(a => (a.id || a._id) === id)
                      return (
                        <span
                          key={id}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-200 max-w-[220px]"
                        >
                          <Paperclip className="w-3 h-3 shrink-0" />
                          <span className="truncate">{asset?.file_name || id}</span>
                          <button
                            type="button"
                            onClick={() => setAttachedAssetIds(prev => prev.filter(x => x !== id))}
                            className="hover:text-indigo-900 shrink-0"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      )
                    })}
                  </div>
                )}

                {assets.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-2">
                    {assetSearch.trim() ? `No assets match "${assetSearch.trim()}".` : "No workspace assets found in Asset Management."}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto p-1">
                    {assets.map((asset) => {
                      const id = asset.id || asset._id
                      const isSelected = attachedAssetIds.includes(id)
                      return (
                        <div
                          key={id}
                          onClick={() => handleToggleAsset(asset)}
                          className={`p-2.5 rounded-lg border text-xs cursor-pointer flex items-center justify-between gap-2 transition-colors ${
                            isSelected ? "border-indigo-500 bg-indigo-50/50" : "border-slate-200 hover:bg-slate-50"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-800 truncate" title={asset.file_name}>
                              {asset.file_name}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {formatFileSize(asset.size)} • {asset.mime_type || "file"}
                            </div>
                          </div>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}} // Controlled by parent div click
                            className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4 shrink-0 pointer-events-none"
                          />
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
          {/* 4. Scheduling & Recurrence */}
          <Card className="shadow-xs border-slate-200 bg-white">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-blue-600" />
                <CardTitle className="text-sm font-semibold">4. Dispatch Schedule & Recurrence</CardTitle>
              </div>
              <CardDescription className="text-xs">
                Schedule a one-off automated run or set up recurring invoice delivery (monthly, yearly).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setSendType("immediate")}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    sendType === "immediate"
                      ? "border-blue-600 bg-blue-50/50 shadow-xs"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-xs text-slate-800">
                    <Send className="w-3.5 h-3.5 text-blue-600" />
                    Send Immediately
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">Dispatches queue immediately upon launch.</p>
                </button>

                <button
                  type="button"
                  onClick={() => setSendType("scheduled")}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    sendType === "scheduled"
                      ? "border-blue-600 bg-blue-50/50 shadow-xs"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-xs text-slate-800">
                    <Clock className="w-3.5 h-3.5 text-blue-600" />
                    Schedule for Later
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">Auto-sends at a specified date, time, and cadence.</p>
                </button>
              </div>

              {sendType === "scheduled" && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-3 animate-in fade-in duration-200">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Dispatch Date & Time</label>
                      <Input 
                        type="datetime-local"
                        value={scheduledAt}
                        onChange={(e) => setScheduledAt(e.target.value)}
                        className="text-xs bg-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Repeat Cadence (Recurring)</label>
                      <CustomSelect 
                        value={repeatInterval}
                        onChange={(val: any) => setRepeatInterval(val)}
                        options={[
                          { value: "none", label: "One-Time (No repeat)" },
                          { value: "monthly", label: "Every Month (Monthly Recurring Invoice)" },
                          { value: "yearly", label: "Every Year (Annual Retainer / Subscription)" },
                          { value: "weekly", label: "Every Week (Weekly Billing)" },
                        ]}
                      />
                    </div>
                  </div>
                  <div className="text-[11px] text-blue-700 bg-blue-50 p-2 rounded-lg border border-blue-100 flex items-center gap-2">
                    <Repeat className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {repeatInterval === "monthly" 
                        ? "⚡ This invoice will automatically regenerate and dispatch every month on this date." 
                        : (repeatInterval === "yearly" 
                          ? "⚡ This invoice will automatically dispatch once every year." 
                          : "Scheduled for one automated dispatch run.")}
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* RIGHT COLUMN: Audience & Recipients */}
        <div className="space-y-6">
          <Card className="shadow-xs border-slate-200 bg-white">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold">Recipients ({recipientList.length})</CardTitle>
                <CardDescription className="text-xs">Targeted delivery audience</CardDescription>
              </div>
              {contacts.length > 0 && (
                <button 
                  onClick={handleSelectAllContacts}
                  className="text-[11px] text-blue-600 font-semibold hover:underline"
                >
                  Add All ({contacts.length})
                </button>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Audience Group Selector */}
              {recipientGroups.length > 0 && (
                <div className="space-y-1.5 p-2.5 rounded-lg bg-blue-50/50 border border-blue-100">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1">
                    <Users className="w-3 h-3 text-blue-600" />
                    Add Audience by Group
                  </label>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {recipientGroups.map(grp => (
                      <button
                        key={grp.name}
                        type="button"
                        onClick={() => handleSelectGroupContacts(grp.name)}
                        className="text-[11px] px-2 py-0.5 rounded-md font-medium border border-blue-200 bg-white hover:bg-blue-100 text-blue-800 transition-colors flex items-center gap-1"
                        title={`Add all contacts in group: ${grp.name}`}
                      >
                        <span>{grp.name}</span>
                        <span className="bg-blue-100 text-blue-700 text-[10px] px-1 rounded-full font-bold">{grp.count}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick Add */}
              <div className="space-y-2 p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                <Input 
                  placeholder="Recipient Email"
                  type="email"
                  value={manualEmail}
                  onChange={(e) => setManualEmail(e.target.value)}
                  className="text-xs bg-white h-8"
                />
                <div className="flex gap-2">
                  <Input 
                    placeholder="Name (Optional)"
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    className="text-xs bg-white h-8"
                  />
                  <Button 
                    size="sm" 
                    onClick={handleAddManualRecipient}
                    className="bg-slate-900 text-white text-xs h-8 px-3"
                  >
                    Add
                  </Button>
                </div>
              </div>

              {/* Recipient list */}
              <div className="space-y-1.5 max-h-80 overflow-y-auto">
                {recipientList.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-4 italic">No recipients selected yet.</p>
                ) : (
                  recipientList.map((r, idx) => (
                    <div 
                      key={idx}
                      className="flex items-center justify-between p-2 rounded-md bg-white border border-slate-200 text-xs shadow-2xs"
                    >
                      <div className="truncate mr-2">
                        <div className="font-semibold text-slate-800 truncate">{r.email}</div>
                        {r.name && <div className="text-[11px] text-slate-500">{r.name}</div>}
                      </div>
                      <button 
                        onClick={() => handleRemoveRecipient(r.email)}
                        className="text-slate-400 hover:text-red-600 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Launch CTA */}
              <div className="pt-2 border-t border-slate-100">
                <Button 
                  onClick={handleLaunchCampaign}
                  disabled={sending || recipientList.length === 0}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 shadow-sm"
                >
                  <Send className="w-4 h-4 mr-2" />
                  {sending ? "Launching Bulk Run..." : `Dispatch to ${recipientList.length} Contact(s)`}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
