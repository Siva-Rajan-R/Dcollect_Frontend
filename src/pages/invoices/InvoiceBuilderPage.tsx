import { useState, useEffect, useRef } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { CustomSelect } from "@/components/ui/select"
import { appAlert } from "@/components/ui/popup"
import { 
  Receipt, 
  Save, 
  ArrowLeft, 
  Plus, 
  Trash2, 
  Printer, 
  Building2, 
  User, 
  CreditCard, 
  Palette, 
  Loader2,
  QrCode,
  ExternalLink,
  Upload,
  CheckCircle2
} from "lucide-react"
import QRCodeStyling from "qr-code-styling"

interface LineItem {
  id: string
  description: string
  quantity: number
  unit_price: number
  tax_rate: number
  discount: number
  total: number
}

const TEMPLATES = [
  { id: "modern", name: "Modern Minimal" },
  { id: "corporate", name: "Classic Corporate" },
  { id: "creative", name: "Creative Brand (Split Sidebar)" },
  { id: "bold_duotone", name: "Vibrant Duotone (Modern Studio)" },
  { id: "metro_grid", name: "Bento Grid (Tech Startup)" },
  { id: "clean_compact", name: "Compact Biller (Trade & Commercial)" },
  { id: "classic_banker", name: "Classic Banker (Formal Legal)" },
  { id: "elegant", name: "Luxury Studio / Serif" },
  { id: "executive", name: "Executive Suite" },
  { id: "pos_receipt", name: "Thermal Receipt / POS" },
  { id: "tech_cyber", name: "Developer / SaaS (Terminal)" },
  { id: "minimal", name: "Pure Minimalist (Swiss Hero)" },
]

const ACCENT_COLORS = [
  { name: "Royal Blue", hex: "#2563eb" },
  { name: "Emerald", hex: "#059669" },
  { name: "Purple", hex: "#7c3aed" },
  { name: "Crimson", hex: "#e11d48" },
  { name: "Amber Gold", hex: "#d97706" },
  { name: "Slate Black", hex: "#0f172a" },
  { name: "Teal Cyan", hex: "#0891b2" },
  { name: "Sunset Rose", hex: "#f43f5e" },
]

const CURRENCIES = [
  { code: "USD", symbol: "$", label: "USD ($)" },
  { code: "INR", symbol: "₹", label: "INR (₹)" },
  { code: "EUR", symbol: "€", label: "EUR (€)" },
  { code: "GBP", symbol: "£", label: "GBP (£)" },
  { code: "CAD", symbol: "$", label: "CAD ($)" },
  { code: "AUD", symbol: "$", label: "AUD ($)" },
  { code: "JPY", symbol: "¥", label: "JPY (¥)" },
  { code: "AED", symbol: "AED", label: "AED (د.إ)" },
]

// Reusable Logo Uploader component
function LogoUploader({
  label,
  logoUrl,
  onChange,
  onRemove
}: {
  label: string
  logoUrl?: string
  onChange: (dataUrl: string) => void
  onRemove: () => void
}) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      void appAlert("Logo image should be under 2MB", { title: "File Too Large", variant: "warning" })
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onChange(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{label}</label>
      </div>
      {logoUrl ? (
        <div className="flex items-center justify-between p-2 bg-slate-50 rounded-lg border border-slate-200">
          <div className="flex items-center gap-2 overflow-hidden">
            <img 
              src={logoUrl} 
              alt={`${label} Preview`} 
              className="h-9 max-w-[100px] object-contain rounded bg-white p-1 border border-slate-200 shrink-0"
            />
            <span className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Uploaded
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-xs text-blue-600 hover:text-blue-800 font-semibold cursor-pointer"
            >
              Change
            </button>
            <span className="text-slate-300">|</span>
            <button
              type="button"
              onClick={onRemove}
              className="text-xs text-rose-600 hover:text-rose-800 font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" /> Remove
            </button>
          </div>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept="image/*" 
            className="hidden" 
          />
        </div>
      ) : (
        <div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-2 px-3 border border-dashed border-slate-300 hover:border-blue-500 bg-slate-50/60 hover:bg-blue-50/40 rounded-lg text-xs text-slate-600 flex items-center justify-center gap-2 transition-colors cursor-pointer group"
          >
            <Upload className="w-3.5 h-3.5 text-blue-600 group-hover:scale-110 transition-transform" />
            <span className="font-medium">Upload {label}</span>
            <span className="text-[10px] text-slate-400 font-normal">(PNG, JPG, SVG)</span>
          </button>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept="image/*" 
            className="hidden" 
          />
        </div>
      )}
    </div>
  )
}

export default function InvoiceBuilderPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const workspaceId = localStorage.getItem("workspaceId")

  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(!!id)
  const [activeTab, setActiveTab] = useState<"builder" | "preview">("builder")

  // Invoice state
  const [invoiceNumber, setInvoiceNumber] = useState(`INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`)
  const [title, setTitle] = useState("Tax Invoice")
  const [status, setStatus] = useState("draft")
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split("T")[0])
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() + 15)
    return d.toISOString().split("T")[0]
  })
  const [currency, setCurrency] = useState("USD")
  const [currencySymbol, setCurrencySymbol] = useState("$")
  const [templateId, setTemplateId] = useState("modern")
  const [accentColor, setAccentColor] = useState("#2563eb")

  // Company Details (Sender)
  const [companyDetails, setCompanyDetails] = useState({
    name: "My Business",
    logo_url: "",
    email: "billing@mybusiness.com",
    phone: "+1 (555) 019-2834",
    address: "100 Innovation Way, Suite 400\nSan Francisco, CA 94107",
    tax_id: "US-98234710-X"
  })

  // Client Details (Recipient)
  const [clientDetails, setClientDetails] = useState({
    name: "Acme Corporation",
    company: "Acme Tech Industries",
    logo_url: "",
    email: "finance@acme.com",
    phone: "+1 (555) 482-9102",
    address: "450 Industrial Parkway\nNew York, NY 10001"
  })

  // Line items
  const [items, setItems] = useState<LineItem[]>([
    {
      id: "1",
      description: "Cloud Architecture & Integration Consulting",
      quantity: 1,
      unit_price: 1500.00,
      tax_rate: 10,
      discount: 0,
      total: 1650.00
    },
    {
      id: "2",
      description: "Frontend Portal Implementation & API Hooks",
      quantity: 2,
      unit_price: 650.00,
      tax_rate: 10,
      discount: 5,
      total: 1303.25
    }
  ])

  const [shipping, setShipping] = useState<number>(0)
  const [notes, setNotes] = useState("Thank you for your partnership! Please send remittance confirmation once payment is processed.")
  const [terms, setTerms] = useState("Payment is due within 15 calendar days from the invoice date. Late payments may accrue a 1.5% monthly interest fee.")
  const [footerText, setFooterText] = useState("Thank you for your business!")

  // Payment details
  const [paymentDetails, setPaymentDetails] = useState({
    bank_name: "Silicon Valley Bank / First Republic",
    account_name: "DCollect Global Inc",
    account_number: "9823-4819-2041",
    routing_code: "ROUT-021000089",
    upi_id: "dcollect@okaxis",
    payment_link: "https://dcollect.co/pay/inv-demo"
  })

  // Load existing invoice if editing
  useEffect(() => {
    if (!id) return
    const fetchInvoice = async () => {
      const token = localStorage.getItem("token")
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/invoices/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (res.ok) {
          const data = await res.json()
          setInvoiceNumber(data.invoice_number || "")
          setTitle(data.title || "Sales Invoice")
          setStatus(data.status || "draft")
          setIssueDate(data.issue_date || "")
          setDueDate(data.due_date || "")
          setCurrency(data.currency || "USD")
          setCurrencySymbol(data.currency_symbol || "$")
          setTemplateId(data.template_id || "modern")
          setAccentColor(data.accent_color || "#2563eb")
          if (data.company_details) setCompanyDetails({ logo_url: "", ...data.company_details })
          if (data.client_details) setClientDetails({ logo_url: "", ...data.client_details })
          if (data.items) setItems(data.items)
          if (data.shipping !== undefined) setShipping(data.shipping)
          if (data.notes !== undefined) setNotes(data.notes)
          if (data.terms !== undefined) setTerms(data.terms)
          if (data.footer_text !== undefined) setFooterText(data.footer_text)
          if (data.payment_details) setPaymentDetails(data.payment_details)
        }
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchInvoice()
  }, [id])

  // Load workspace default currency if creating new invoice
  useEffect(() => {
    if (id) return
    try {
      const stored = localStorage.getItem("workspaceCurrency")
      if (stored) {
        const parsed = JSON.parse(stored)
        if (parsed.code) setCurrency(parsed.code)
        if (parsed.symbol) setCurrencySymbol(parsed.symbol)
      }
    } catch (e) {}
  }, [id])

  // Recalculate totals
  const calculateItemTotal = (qty: number, price: number, taxRate: number, discRate: number) => {
    const base = qty * price
    const discounted = base - (base * (discRate / 100))
    const withTax = discounted + (discounted * (taxRate / 100))
    return parseFloat(withTax.toFixed(2))
  }

  const handleItemChange = (index: number, field: keyof LineItem, val: any) => {
    const updated = [...items]
    const current = { ...updated[index], [field]: val }
    current.total = calculateItemTotal(
      Number(current.quantity) || 0,
      Number(current.unit_price) || 0,
      Number(current.tax_rate) || 0,
      Number(current.discount) || 0
    )
    updated[index] = current
    setItems(updated)
  }

  const handleAddItem = () => {
    setItems([
      ...items,
      {
        id: Date.now().toString(),
        description: "New Item or Service",
        quantity: 1,
        unit_price: 100,
        tax_rate: 0,
        discount: 0,
        total: 100
      }
    ])
  }

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) return
    setItems(items.filter((_, i) => i !== index))
  }

  const subtotal = items.reduce((acc, item) => acc + (Number(item.quantity) * Number(item.unit_price)), 0)
  const discountTotal = items.reduce((acc, item) => {
    const base = Number(item.quantity) * Number(item.unit_price)
    return acc + (base * (Number(item.discount || 0) / 100))
  }, 0)
  const taxTotal = items.reduce((acc, item) => {
    const base = Number(item.quantity) * Number(item.unit_price)
    const discounted = base - (base * (Number(item.discount || 0) / 100))
    return acc + (discounted * (Number(item.tax_rate || 0) / 100))
  }, 0)
  const grandTotal = subtotal - discountTotal + taxTotal + Number(shipping || 0)

  const handleCurrencyChange = (currCode: string) => {
    setCurrency(currCode)
    const found = CURRENCIES.find(c => c.code === currCode)
    if (found) setCurrencySymbol(found.symbol)
  }

  // Dynamic UPI QR Code generator ref
  const upiQrCanvasRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!paymentDetails.upi_id || !upiQrCanvasRef.current) return
    const cleanUpi = paymentDetails.upi_id.trim()
    if (!cleanUpi) return

    const upiUri = `upi://pay?pa=${encodeURIComponent(cleanUpi)}&pn=${encodeURIComponent(companyDetails.name || "Merchant")}&am=${grandTotal.toFixed(2)}&tn=${encodeURIComponent(`Invoice ${invoiceNumber}`)}&cu=INR`

    upiQrCanvasRef.current.innerHTML = ""
    try {
      const qr = new QRCodeStyling({
        width: 120,
        height: 120,
        type: "svg",
        data: upiUri,
        dotsOptions: { color: "#000000", type: "rounded" },
        cornersSquareOptions: { color: "#000000", type: "extra-rounded" },
        backgroundOptions: { color: "#ffffff" }
      })
      qr.append(upiQrCanvasRef.current)
    } catch (err) {
      console.error("Failed to render QR Code:", err)
    }
  }, [paymentDetails.upi_id, grandTotal, invoiceNumber, companyDetails.name, accentColor, activeTab, templateId])

  const handleSave = async () => {
    if (!workspaceId) {
      await appAlert("No active workspace found.", { title: "Workspace Required", variant: "warning" })
      return
    }
    const token = localStorage.getItem("token")
    setSaving(true)

    const payload = {
      workspace_id: workspaceId,
      invoice_number: invoiceNumber,
      title,
      status,
      issue_date: issueDate,
      due_date: dueDate,
      currency,
      currency_symbol: currencySymbol,
      template_id: templateId,
      accent_color: accentColor,
      company_details: companyDetails,
      client_details: clientDetails,
      items,
      subtotal,
      discount_total: discountTotal,
      tax_total: taxTotal,
      shipping: Number(shipping || 0),
      grand_total: grandTotal,
      notes,
      terms,
      footer_text: footerText,
      payment_details: paymentDetails
    }

    try {
      const endpoint = id 
        ? `${import.meta.env.VITE_API_URL}/invoices/${id}`
        : `${import.meta.env.VITE_API_URL}/invoices/`
      const method = id ? "PUT" : "POST"

      const res = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || "Failed to save invoice")
      }

      await res.json()
      navigate(`/invoices`)
    } catch (err: any) {
      await appAlert(err.message || "Failed to save invoice.", { title: "Error", variant: "error" })
    } finally {
      setSaving(false)
    }
  }

  const handlePrint = () => {
    window.print()
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin text-blue-600 mr-2" /> Loading invoice builder...
      </div>
    )
  }

  // Common payment, QR, and custom footer section for preview
  const renderPaymentBox = () => {
    const hasPayment = !!(paymentDetails.bank_name || paymentDetails.upi_id || paymentDetails.account_number)
    const hasFooter = !!footerText.trim()
    if (!hasPayment && !hasFooter) return null
    return (
      <>
        {hasPayment && (
          <div className="mt-6 p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row items-center sm:items-start justify-between gap-4">
            <div className="space-y-1 text-xs text-slate-600 flex-1 min-w-[200px]">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Payment Instructions</p>
              {paymentDetails.bank_name && <p><strong>Bank:</strong> {paymentDetails.bank_name}</p>}
              {paymentDetails.account_name && <p><strong>Account Name:</strong> {paymentDetails.account_name}</p>}
              {paymentDetails.account_number && <p><strong>Account:</strong> {paymentDetails.account_number}</p>}
              {paymentDetails.routing_code && <p><strong>Routing / IFSC:</strong> {paymentDetails.routing_code}</p>}
              {paymentDetails.upi_id && (
                <p className="pt-1">
                  <strong>UPI ID:</strong> <span className="font-mono bg-slate-200 text-slate-800 px-1.5 py-0.5 rounded text-[11px] font-semibold">{paymentDetails.upi_id}</span>
                </p>
              )}
              {paymentDetails.payment_link && (
                <p className="pt-1">
                  <strong>Pay Online:</strong> <a href={paymentDetails.payment_link} target="_blank" rel="noreferrer" className="text-blue-600 underline font-medium truncate block max-w-xs">{paymentDetails.payment_link}</a>
                </p>
              )}
            </div>

            {paymentDetails.upi_id && (
              <div className="shrink-0 flex flex-col items-center bg-white p-3 rounded-xl border border-slate-200 shadow-xs text-center">
                <span className="text-[10px] font-extrabold uppercase tracking-wide mb-1.5 flex items-center gap-1 text-slate-800">
                  <QrCode className="w-3.5 h-3.5" /> Scan & Pay via UPI
                </span>
                <div ref={upiQrCanvasRef} className="w-[120px] h-[120px] flex items-center justify-center overflow-hidden rounded-lg bg-white" />
                <span className="text-[11px] font-bold text-slate-800 mt-1.5 font-mono">{paymentDetails.upi_id}</span>
                <span className="text-[10px] font-extrabold text-slate-900 mt-0.5">Amount: ₹{grandTotal.toFixed(2)}</span>
                <span className="text-[9px] text-slate-400 mt-1">GPay • PhonePe • Paytm • BHIM</span>
              </div>
            )}
          </div>
        )}
        {hasFooter && (
          <div className="mt-6 pt-4 border-t border-slate-100 text-center text-[11px] text-slate-400">
            {footerText}
          </div>
        )}
      </>
    )
  }

  // Common totals block
  const renderTotalsBlock = (extraStyle?: string) => (
    <div className={`flex justify-end pt-2 ${extraStyle || ""}`}>
      <div className="w-56 text-xs space-y-1.5">
        <div className="flex justify-between text-slate-600">
          <span>Subtotal:</span>
          <span className="font-medium text-slate-800">{currencySymbol}{subtotal.toFixed(2)}</span>
        </div>
        {discountTotal > 0 && (
          <div className="flex justify-between text-emerald-600">
            <span>Discount:</span>
            <span className="font-medium">-{currencySymbol}{discountTotal.toFixed(2)}</span>
          </div>
        )}
        {taxTotal > 0 && (
          <div className="flex justify-between text-slate-600">
            <span>Taxes:</span>
            <span className="font-medium text-slate-800">+{currencySymbol}{taxTotal.toFixed(2)}</span>
          </div>
        )}
        {shipping > 0 && (
          <div className="flex justify-between text-slate-600">
            <span>Shipping:</span>
            <span className="font-medium text-slate-800">+{currencySymbol}{Number(shipping).toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-2 border-t border-slate-900 mt-2">
          <span>Total Due:</span>
          <span style={{ color: accentColor }}>{currencySymbol}{grandTotal.toFixed(2)}</span>
        </div>
      </div>
    </div>
  )

  return (
    <div className="h-[calc(100vh-4.25rem)] flex flex-col max-w-[1750px] mx-auto px-2 sm:px-4 overflow-hidden">
      {/* Top action header - Clean, no draft watermark, fixed */}
      <div className="flex items-center justify-between py-2.5 px-2 border-b border-slate-200 shrink-0 bg-white/90 backdrop-blur-xs">
        <div className="flex items-center gap-3">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => navigate("/invoices")}
            className="text-slate-500 hover:text-slate-900 h-8 px-2"
          >
            <ArrowLeft className="w-4 h-4 mr-1" /> Invoices
          </Button>
          <div>
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 flex items-center gap-2">
              <span>{id ? `Edit ${invoiceNumber}` : "Invoice Designer"}</span>
              <span className="text-xs px-2 py-0.5 rounded-full font-mono bg-slate-100 text-slate-600 font-medium">#{invoiceNumber}</span>
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Mobile view toggle */}
          <div className="flex rounded-lg bg-slate-100 p-0.5 lg:hidden">
            <button
              onClick={() => setActiveTab("builder")}
              className={`px-3 py-1 text-xs font-semibold rounded-md ${
                activeTab === "builder" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
              }`}
            >
              Editor
            </button>
            <button
              onClick={() => setActiveTab("preview")}
              className={`px-3 py-1 text-xs font-semibold rounded-md ${
                activeTab === "preview" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
              }`}
            >
              Preview
            </button>
          </div>

          {id && (
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => window.open(`${import.meta.env.VITE_API_URL}/invoices/${id}/pdf`, "_blank")}
              className="text-xs hidden sm:flex items-center gap-1.5 text-blue-600 border-blue-200 hover:bg-blue-50 h-8"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Download PDF
            </Button>
          )}

          <Button 
            variant="outline" 
            size="sm" 
            onClick={handlePrint}
            className="text-xs hidden sm:flex items-center gap-1.5 h-8"
          >
            <Printer className="w-3.5 h-3.5" /> Print / PDF
          </Button>

          <Button 
            onClick={handleSave} 
            disabled={saving}
            size="sm" 
            className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 shadow-sm text-xs h-8"
          >
            <Save className="w-3.5 h-3.5" /> {saving ? "Saving..." : "Save Invoice"}
          </Button>
        </div>
      </div>

      {/* Main Workspace: Left Editor & Right Live Preview with SEPARATE SCROLLS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-0 pt-3 overflow-hidden">
        
        {/* LEFT COLUMN: BUILDER FORMS - INDEPENDENT SCROLL */}
        <div className={`lg:col-span-5 xl:col-span-5 h-full overflow-y-auto pr-2 space-y-4 pb-24 ${activeTab === "preview" ? "hidden lg:block" : "block"}`}>
          
          {/* Design & Style Settings */}
          <Card className="shadow-xs border-slate-200 bg-white">
            <CardHeader className="pb-2.5 pt-3.5 px-4 flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-blue-600" />
                <CardTitle className="text-xs font-bold text-slate-800 uppercase tracking-wider">Template & Branding ({TEMPLATES.length} Styles)</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 px-4 pb-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">Template Style</label>
                  <CustomSelect 
                    value={templateId}
                    onChange={(val) => setTemplateId(val)}
                    options={TEMPLATES.map(t => ({ value: t.id, label: t.name }))}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">Currency</label>
                  <CustomSelect 
                    value={currency}
                    onChange={(val) => handleCurrencyChange(val)}
                    options={CURRENCIES.map(c => ({ value: c.code, label: c.label }))}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 block">Accent Color</label>
                <div className="flex items-center gap-2 flex-wrap">
                  {ACCENT_COLORS.map(c => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setAccentColor(c.hex)}
                      className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                        accentColor === c.hex ? "scale-115 border-slate-900 shadow-xs" : "border-transparent"
                      }`}
                      style={{ backgroundColor: c.hex }}
                      title={c.name}
                    />
                  ))}
                  <div className="flex items-center gap-1.5 ml-1">
                    <input 
                      type="color" 
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="w-6 h-6 rounded cursor-pointer border border-slate-300 p-0"
                    />
                    <span className="text-[11px] text-slate-500 font-mono">{accentColor}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Invoice Meta */}
          <Card className="shadow-xs border-slate-200 bg-white">
            <CardHeader className="pb-2.5 pt-3.5 px-4 flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-blue-600" />
                <CardTitle className="text-xs font-bold text-slate-800 uppercase tracking-wider">Invoice Metadata</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 px-4 pb-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">Invoice Number</label>
                  <Input 
                    value={invoiceNumber} 
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    placeholder="INV-001"
                    className="text-xs h-8"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">Payment Status</label>
                  <CustomSelect 
                    value={status}
                    onChange={(val) => setStatus(val)}
                    options={[
                      { value: "draft", label: "Draft" },
                      { value: "sent", label: "Sent" },
                      { value: "paid", label: "Paid" },
                      { value: "overdue", label: "Overdue" },
                    ]}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">Issue Date</label>
                  <Input 
                    type="date"
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="text-xs h-8"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">Due Date</label>
                  <Input 
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="text-xs h-8"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Company & Client Details WITH LOGO UPLOAD */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* From (Company) */}
            <Card className="shadow-xs border-slate-200 bg-white">
              <CardHeader className="pb-2 pt-3 px-3.5">
                <CardTitle className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-blue-600" /> From (Your Business)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 px-3.5 pb-3.5">
                <LogoUploader 
                  label="Business Logo"
                  logoUrl={companyDetails.logo_url}
                  onChange={(url) => setCompanyDetails({ ...companyDetails, logo_url: url })}
                  onRemove={() => setCompanyDetails({ ...companyDetails, logo_url: "" })}
                />
                <Input 
                  placeholder="Business Name" 
                  value={companyDetails.name} 
                  onChange={(e) => setCompanyDetails({ ...companyDetails, name: e.target.value })}
                  className="text-xs h-8"
                />
                <Input 
                  placeholder="Billing Email" 
                  value={companyDetails.email} 
                  onChange={(e) => setCompanyDetails({ ...companyDetails, email: e.target.value })}
                  className="text-xs h-8"
                />
                <Input 
                  placeholder="Phone" 
                  value={companyDetails.phone} 
                  onChange={(e) => setCompanyDetails({ ...companyDetails, phone: e.target.value })}
                  className="text-xs h-8"
                />
                <textarea 
                  placeholder="Street address, City, ZIP"
                  value={companyDetails.address}
                  onChange={(e) => setCompanyDetails({ ...companyDetails, address: e.target.value })}
                  className="w-full text-xs p-2 rounded-md border border-slate-200 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                  rows={2}
                />
                <Input 
                  placeholder="Tax ID / GST Number (Optional)" 
                  value={companyDetails.tax_id} 
                  onChange={(e) => setCompanyDetails({ ...companyDetails, tax_id: e.target.value })}
                  className="text-xs h-8"
                />
              </CardContent>
            </Card>

            {/* Bill To (Client) */}
            <Card className="shadow-xs border-slate-200 bg-white">
              <CardHeader className="pb-2 pt-3 px-3.5">
                <CardTitle className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-blue-600" /> Bill To (Client)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 px-3.5 pb-3.5">
                <LogoUploader 
                  label="Client Logo"
                  logoUrl={clientDetails.logo_url}
                  onChange={(url) => setClientDetails({ ...clientDetails, logo_url: url })}
                  onRemove={() => setClientDetails({ ...clientDetails, logo_url: "" })}
                />
                <Input 
                  placeholder="Client Contact Name" 
                  value={clientDetails.name} 
                  onChange={(e) => setClientDetails({ ...clientDetails, name: e.target.value })}
                  className="text-xs h-8"
                />
                <Input 
                  placeholder="Client Company Name" 
                  value={clientDetails.company} 
                  onChange={(e) => setClientDetails({ ...clientDetails, company: e.target.value })}
                  className="text-xs h-8"
                />
                <Input 
                  placeholder="Client Email" 
                  value={clientDetails.email} 
                  onChange={(e) => setClientDetails({ ...clientDetails, email: e.target.value })}
                  className="text-xs h-8"
                />
                <textarea 
                  placeholder="Client Billing Address"
                  value={clientDetails.address}
                  onChange={(e) => setClientDetails({ ...clientDetails, address: e.target.value })}
                  className="w-full text-xs p-2 rounded-md border border-slate-200 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                  rows={2}
                />
                <Input 
                  placeholder="Client Phone (Optional)" 
                  value={clientDetails.phone} 
                  onChange={(e) => setClientDetails({ ...clientDetails, phone: e.target.value })}
                  className="text-xs h-8"
                />
              </CardContent>
            </Card>
          </div>

          {/* Line Items Table */}
          <Card className="shadow-xs border-slate-200 bg-white">
            <CardHeader className="pb-2.5 pt-3.5 px-4 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-xs font-bold text-slate-800 uppercase tracking-wider">Line Items & Products</CardTitle>
              </div>
              <Button 
                onClick={handleAddItem}
                size="sm" 
                variant="outline"
                className="text-xs flex items-center gap-1 text-blue-600 border-blue-200 hover:bg-blue-50 h-7"
              >
                <Plus className="w-3.5 h-3.5" /> Add Item
              </Button>
            </CardHeader>
            <CardContent className="space-y-3 px-4 pb-4">
              <div className="space-y-2">
                {items.map((item, idx) => (
                  <div key={item.id || idx} className="p-3 rounded-lg border border-slate-100 bg-slate-50/50 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Input 
                        placeholder="Description of service or item"
                        value={item.description}
                        onChange={(e) => handleItemChange(idx, "description", e.target.value)}
                        className="text-xs font-medium flex-1 bg-white h-8"
                      />
                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => handleRemoveItem(idx)}
                        disabled={items.length <= 1}
                        className="h-8 w-8 p-0 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-4 gap-2 text-xs">
                      <div>
                        <label className="text-[10px] text-slate-500 font-semibold block">Qty</label>
                        <Input 
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => handleItemChange(idx, "quantity", Number(e.target.value))}
                          className="text-xs bg-white h-7"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-500 font-semibold block">Price ({currencySymbol})</label>
                        <Input 
                          type="number"
                          step="0.01"
                          value={item.unit_price}
                          onChange={(e) => handleItemChange(idx, "unit_price", Number(e.target.value))}
                          className="text-xs bg-white h-7"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-500 font-semibold block">Tax (%)</label>
                        <Input 
                          type="number"
                          value={item.tax_rate}
                          onChange={(e) => handleItemChange(idx, "tax_rate", Number(e.target.value))}
                          className="text-xs bg-white h-7"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-500 font-semibold block">Total ({currencySymbol})</label>
                        <div className="h-7 flex items-center font-bold text-slate-900 px-2 bg-slate-100 rounded-md text-xs">
                          {currencySymbol}{item.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Shipping & Fees */}
              <div className="flex justify-end pt-1">
                <div className="w-48 space-y-1">
                  <label className="text-xs font-semibold text-slate-600">Shipping / Handling ({currencySymbol})</label>
                  <Input 
                    type="number"
                    value={shipping}
                    onChange={(e) => setShipping(Number(e.target.value) || 0)}
                    className="text-xs h-8"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Payment Details & Notes */}
          <Card className="shadow-xs border-slate-200 bg-white">
            <CardHeader className="pb-2.5 pt-3.5 px-4 flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-blue-600" />
                <CardTitle className="text-xs font-bold text-slate-800 uppercase tracking-wider">Payment & Remittance</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 px-4 pb-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">Bank Name</label>
                  <Input 
                    value={paymentDetails.bank_name}
                    onChange={(e) => setPaymentDetails({ ...paymentDetails, bank_name: e.target.value })}
                    className="text-xs h-8"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">Account Number</label>
                  <Input 
                    value={paymentDetails.account_number}
                    onChange={(e) => setPaymentDetails({ ...paymentDetails, account_number: e.target.value })}
                    className="text-xs h-8"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">IFSC / Routing Code</label>
                  <Input 
                    value={paymentDetails.routing_code}
                    onChange={(e) => setPaymentDetails({ ...paymentDetails, routing_code: e.target.value })}
                    className="text-xs h-8"
                    placeholder="e.g. SBIN0001234"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">Payment Link</label>
                  <Input 
                    value={paymentDetails.payment_link}
                    onChange={(e) => setPaymentDetails({ ...paymentDetails, payment_link: e.target.value })}
                    className="text-xs h-8"
                    placeholder="https://pay.example.com/..."
                  />
                </div>
              </div>

              {/* Dedicated UPI ID Card with Dynamic QR Code Indicator */}
              <div className="p-3 bg-gradient-to-br from-blue-50/80 to-indigo-50/40 border border-blue-200/80 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <QrCode className="w-3.5 h-3.5 text-blue-600" />
                    UPI ID / VPA (Instant Payment QR)
                  </label>
                  {paymentDetails.upi_id && (
                    <span className="text-[10px] font-extrabold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Dynamic QR Active
                    </span>
                  )}
                </div>
                <Input 
                  value={paymentDetails.upi_id}
                  onChange={(e) => setPaymentDetails({ ...paymentDetails, upi_id: e.target.value })}
                  placeholder="e.g. merchant@okhdfcbank or yourbusiness@upi"
                  className="text-xs bg-white font-mono h-8"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">Client Notes</label>
                <textarea 
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full text-xs p-2 rounded-md border border-slate-200 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">Terms & Conditions</label>
                <textarea 
                  rows={2}
                  value={terms}
                  onChange={(e) => setTerms(e.target.value)}
                  className="w-full text-xs p-2 rounded-md border border-slate-200 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">Footer Text</label>
                <Input 
                  value={footerText}
                  onChange={(e) => setFooterText(e.target.value)}
                  placeholder="e.g. Thank you for your business! • Company Reg #12345"
                  className="text-xs h-8"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* RIGHT COLUMN: REAL-TIME INVOICE CANVAS - INDEPENDENT SCROLL */}
        <div className={`lg:col-span-7 xl:col-span-7 h-full overflow-y-auto pl-1 pb-24 bg-slate-100/90 rounded-2xl p-4 sm:p-6 border border-slate-200/90 shadow-inner ${activeTab === "builder" ? "hidden lg:block" : "block"}`}>
          
          {/* ======================================================== */}
          {/* STYLE 1: CREATIVE BRAND - COMPLETE SPLIT SIDEBAR LAYOUT */}
          {/* ======================================================== */}
          {templateId === "creative" && (
            <div className="bg-white rounded-2xl shadow-xl min-h-[750px] overflow-hidden grid grid-cols-1 md:grid-cols-12 border border-slate-200/80">
              {/* Left Column Sidebar (38%) */}
              <div 
                className="md:col-span-4 p-6 text-white flex flex-col justify-between space-y-6"
                style={{ backgroundColor: accentColor }}
              >
                <div className="space-y-6">
                  {/* Company Info */}
                  <div>
                    {companyDetails.logo_url && (
                      <div className="bg-white p-2 rounded-xl inline-block mb-3 shadow-sm">
                        <img src={companyDetails.logo_url} alt="Logo" className="h-9 max-w-[130px] object-contain" />
                      </div>
                    )}
                    <h2 className="text-xl font-black tracking-tight">{companyDetails.name || "Business Name"}</h2>
                    <div className="text-[11px] opacity-90 mt-2 space-y-1 leading-relaxed">
                      <p className="whitespace-pre-line">{companyDetails.address}</p>
                      <p>{companyDetails.email}</p>
                      <p>{companyDetails.phone}</p>
                      {companyDetails.tax_id && <p>Tax ID: {companyDetails.tax_id}</p>}
                    </div>
                  </div>

                  {/* Meta Specs */}
                  <div className="bg-black/20 p-3.5 rounded-xl space-y-2 border border-white/10 text-xs">
                    <div className="flex justify-between items-center pb-2 border-b border-white/10">
                      <span className="opacity-80">Invoice No.</span>
                      <span className="font-mono font-bold">#{invoiceNumber}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="opacity-80">Issued Date</span>
                      <span className="font-semibold">{issueDate}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="opacity-80">Payment Due</span>
                      <span className="font-semibold">{dueDate}</span>
                    </div>
                    {status === "paid" && (
                      <div className="flex justify-between items-center pt-1">
                        <span className="opacity-80">Status</span>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">PAID</span>
                      </div>
                    )}
                  </div>

                  {/* Payment in Sidebar */}
                  {paymentDetails.upi_id && (
                    <div className="bg-white text-slate-900 p-3.5 rounded-xl shadow-md text-center space-y-2 border border-slate-200">
                      <span className="text-[10px] font-bold uppercase tracking-wider block text-slate-800">
                        Instant UPI Payment
                      </span>
                      <div ref={upiQrCanvasRef} className="w-[120px] h-[120px] mx-auto flex items-center justify-center overflow-hidden rounded-lg bg-white" />
                      <p className="text-[11px] font-mono font-bold text-slate-800 break-all">{paymentDetails.upi_id}</p>
                      <p className="text-[11px] font-bold text-slate-900">Amount: ₹{grandTotal.toFixed(2)}</p>
                    </div>
                  )}
                </div>

                <div className="text-[10px] opacity-75 pt-4 border-t border-white/20">
                  {notes && <p className="mb-2 italic">"{notes}"</p>}
                  <p>Powered by DCollect Workspace</p>
                </div>
              </div>

              {/* Right Column Canvas (62%) */}
              <div className="md:col-span-8 p-6 sm:p-8 flex flex-col justify-between bg-white text-slate-900">
                <div className="space-y-6">
                  {/* Client Banner */}
                  <div className="flex justify-between items-start pb-6 border-b border-slate-100">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 block mb-1">INVOICED TO</span>
                      <h3 className="text-lg font-black text-slate-900">{clientDetails.name || "Client Name"}</h3>
                      {clientDetails.company && <p className="text-xs font-semibold text-slate-700">{clientDetails.company}</p>}
                      <div className="text-xs text-slate-500 mt-1 space-y-0.5">
                        <p className="whitespace-pre-line">{clientDetails.address}</p>
                        <p>{clientDetails.email}</p>
                        {clientDetails.phone && <p>{clientDetails.phone}</p>}
                      </div>
                    </div>
                    {clientDetails.logo_url && (
                      <img src={clientDetails.logo_url} alt="Client Logo" className="h-10 max-w-[130px] object-contain rounded-lg p-1 bg-slate-50 border border-slate-200" />
                    )}
                  </div>

                  {/* Table */}
                  <div className="rounded-xl overflow-hidden border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
                          <th className="p-3">Deliverable / Description</th>
                          <th className="p-3 text-center">Qty</th>
                          <th className="p-3 text-right">Price</th>
                          <th className="p-3 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {items.map((item, idx) => (
                          <tr key={idx}>
                            <td className="p-3 font-medium text-slate-800">{item.description}</td>
                            <td className="p-3 text-center text-slate-600">{item.quantity}</td>
                            <td className="p-3 text-right text-slate-600">{currencySymbol}{item.unit_price.toFixed(2)}</td>
                            <td className="p-3 text-right font-bold text-slate-900">{currencySymbol}{item.total.toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Hero Total Card */}
                  <div className="p-4 rounded-xl border-2 flex items-center justify-between" style={{ borderColor: accentColor, backgroundColor: `${accentColor}08` }}>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Total Amount Due</span>
                      <span className="text-xs text-slate-500">Includes all taxes and discounts</span>
                    </div>
                    <div className="text-2xl sm:text-3xl font-black" style={{ color: accentColor }}>
                      {currencySymbol}{grandTotal.toFixed(2)}
                    </div>
                  </div>

                  {renderTotalsBlock()}
                </div>

                {terms && (
                  <div className="text-[11px] text-slate-400 pt-6 border-t border-slate-100">
                    <strong>Terms:</strong> {terms}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* STYLE 2: VIBRANT DUOTONE (MODERN STUDIO) */}
          {/* ======================================================== */}
          {templateId === "bold_duotone" && (
            <div className="bg-white rounded-2xl shadow-xl min-h-[750px] text-slate-900 overflow-hidden border border-slate-200 space-y-6">
              {/* Vibrant Diagonal / Duotone Header */}
              <div className="p-8 text-white relative overflow-hidden" style={{ background: `linear-gradient(135deg, ${accentColor} 0%, #0f172a 100%)` }}>
                <div className="flex justify-between items-start relative z-10">
                  <div>
                    {companyDetails.logo_url && (
                      <div className="bg-white/95 p-2 rounded-xl inline-block mb-3 shadow-sm">
                        <img src={companyDetails.logo_url} alt="Logo" className="h-9 max-w-[130px] object-contain" />
                      </div>
                    )}
                    <h2 className="text-2xl font-black tracking-tight">{companyDetails.name || "Modern Studio"}</h2>
                    <p className="text-xs text-white/80 mt-1 whitespace-pre-line">{companyDetails.address}</p>
                  </div>
                  <div className="text-right">
                    <h1 className="text-3xl sm:text-4xl font-black tracking-wider uppercase text-white/95">INVOICE</h1>
                    <p className="text-xs font-mono font-bold text-white/90 mt-1">#{invoiceNumber}</p>
                    <p className="text-xs text-white/70 mt-1">{issueDate} &bull; Due: {dueDate}</p>
                    {status === "paid" && (
                      <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                        PAID
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="px-8 pb-8 space-y-6">
                {/* Client Box with Left Accent */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">CLIENT / INVOICE RECIPIENT</span>
                    <h3 className="text-base font-black text-slate-900">{clientDetails.name || "Client Name"}</h3>
                    {clientDetails.company && <p className="text-xs font-bold text-blue-600">{clientDetails.company}</p>}
                    <p className="text-xs text-slate-500 mt-1 whitespace-pre-line">{clientDetails.address}</p>
                    <p className="text-xs text-slate-500">{clientDetails.email} &bull; {clientDetails.phone}</p>
                  </div>
                  {clientDetails.logo_url && (
                    <img src={clientDetails.logo_url} alt="Client Logo" className="h-10 max-w-[120px] object-contain rounded-lg p-1 bg-white border border-slate-200" />
                  )}
                </div>

                {/* Numbered Row Items Table */}
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-900 text-white text-[11px] font-bold uppercase tracking-wider">
                        <th className="p-3 w-12 text-center">#</th>
                        <th className="p-3">Item / Service Details</th>
                        <th className="p-3 text-center">Qty</th>
                        <th className="p-3 text-right">Rate</th>
                        <th className="p-3 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {items.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="p-3 text-center">
                            <span className="w-6 h-6 rounded-full inline-flex items-center justify-center text-[10px] font-bold text-white shadow-xs" style={{ backgroundColor: accentColor }}>
                              {idx + 1}
                            </span>
                          </td>
                          <td className="p-3 font-semibold text-slate-900">{item.description}</td>
                          <td className="p-3 text-center text-slate-600">{item.quantity}</td>
                          <td className="p-3 text-right text-slate-600">{currencySymbol}{item.unit_price.toFixed(2)}</td>
                          <td className="p-3 text-right font-black text-slate-900">{currencySymbol}{item.total.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {renderTotalsBlock()}
                {renderPaymentBox()}
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* STYLE 3: BENTO GRID (TECH STARTUP) */}
          {/* ======================================================== */}
          {templateId === "metro_grid" && (
            <div className="bg-slate-50/80 rounded-2xl shadow-xl min-h-[750px] text-slate-900 p-6 sm:p-8 space-y-4 border border-slate-200">
              {/* 4 Bento Tiles Header */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {/* Tile 1: Issuer */}
                <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs space-y-1">
                  <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">01 &bull; ISSUER</span>
                  {companyDetails.logo_url && (
                    <img src={companyDetails.logo_url} alt="Logo" className="h-7 max-w-[100px] object-contain my-1" />
                  )}
                  <p className="font-extrabold text-xs text-slate-900">{companyDetails.name || "Issuer Co"}</p>
                  <p className="text-[11px] text-slate-500 whitespace-pre-line">{companyDetails.address}</p>
                </div>

                {/* Tile 2: Invoice Specs */}
                <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs space-y-1" style={{ borderTop: `4px solid ${accentColor}` }}>
                  <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">02 &bull; INVOICE ID</span>
                  <p className="text-lg font-black" style={{ color: accentColor }}>#{invoiceNumber}</p>
                  <p className="text-[11px] text-slate-600">Issued: <strong>{issueDate}</strong></p>
                  <p className="text-[11px] text-slate-600">Due: <strong>{dueDate}</strong></p>
                  {status === "paid" && (
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                      PAID
                    </span>
                  )}
                </div>

                {/* Tile 3: Client */}
                <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs space-y-1">
                  <div className="flex justify-between items-start">
                    <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">03 &bull; RECIPIENT</span>
                    {clientDetails.logo_url && (
                      <img src={clientDetails.logo_url} alt="Client Logo" className="h-6 max-w-[80px] object-contain" />
                    )}
                  </div>
                  <p className="font-extrabold text-xs text-slate-900">{clientDetails.name || "Client"}</p>
                  {clientDetails.company && <p className="text-[11px] text-blue-600 font-semibold">{clientDetails.company}</p>}
                  <p className="text-[11px] text-slate-500">{clientDetails.email}</p>
                </div>

                {/* Tile 4: Net Amount */}
                <div className="p-4 rounded-xl text-white shadow-xs flex flex-col justify-between" style={{ backgroundColor: accentColor }}>
                  <span className="text-[10px] font-black uppercase tracking-wider text-white/80">04 &bull; AMOUNT DUE</span>
                  <div className="text-2xl font-black">{currencySymbol}{grandTotal.toFixed(2)}</div>
                  <span className="text-[10px] text-white/80 font-medium">Auto-calculated total</span>
                </div>
              </div>

              {/* Line Items Bento Card */}
              <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-100/80 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
                      <th className="p-3">Item / Service Details</th>
                      <th className="p-3 text-center">Qty</th>
                      <th className="p-3 text-right">Price</th>
                      <th className="p-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="p-3 font-semibold text-slate-900">{item.description}</td>
                        <td className="p-3 text-center text-slate-600">{item.quantity}</td>
                        <td className="p-3 text-right text-slate-600">{currencySymbol}{item.unit_price.toFixed(2)}</td>
                        <td className="p-3 text-right font-black text-slate-900">{currencySymbol}{item.total.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
                {renderTotalsBlock()}
              </div>

              {renderPaymentBox()}
            </div>
          )}

          {/* ======================================================== */}
          {/* STYLE 4: COMPACT BILLER (TRADE & COMMERCIAL DENSE) */}
          {/* ======================================================== */}
          {templateId === "clean_compact" && (
            <div className="bg-white rounded-2xl shadow-xl min-h-[750px] text-slate-900 p-6 sm:p-8 space-y-4 border border-slate-300 text-xs">
              {/* Header */}
              <div className="flex justify-between items-start pb-4 border-b border-slate-200">
                <div className="flex items-center gap-3">
                  {companyDetails.logo_url && (
                    <img src={companyDetails.logo_url} alt="Logo" className="h-10 max-w-[120px] object-contain" />
                  )}
                  <div>
                    <h2 className="text-base font-black text-slate-900">{companyDetails.name || "Business"}</h2>
                    <p className="text-[11px] text-slate-500 whitespace-pre-line">{companyDetails.address}</p>
                    <p className="text-[11px] text-slate-500">{companyDetails.email} &bull; {companyDetails.phone}</p>
                  </div>
                </div>
                <div className="text-right">
                  <h1 className="text-xl font-black uppercase text-slate-900">INVOICE</h1>
                  <p className="font-mono font-bold text-xs" style={{ color: accentColor }}>#{invoiceNumber}</p>
                  {status === "paid" && (
                    <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                      PAID
                    </span>
                  )}
                </div>
              </div>

              {/* Horizontal Meta Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-center font-semibold text-[11px]">
                <div><span className="text-slate-400 block text-[9px] uppercase">Invoice Date</span>{issueDate}</div>
                <div><span className="text-slate-400 block text-[9px] uppercase">Payment Due</span>{dueDate}</div>
                <div><span className="text-slate-400 block text-[9px] uppercase">Client Ref</span>{clientDetails.name || "Client"}</div>
                <div><span className="text-slate-400 block text-[9px] uppercase">Currency</span>{currency}</div>
              </div>

              {/* Client Bar */}
              <div className="flex justify-between items-center p-3 rounded-lg border border-slate-200 bg-white">
                <div>
                  <span className="text-[9px] font-bold uppercase text-slate-400">Bill To:</span>
                  <span className="font-bold text-slate-900 ml-2">{clientDetails.name || "Client Name"}</span>
                  {clientDetails.company && <span className="text-slate-600 ml-1">({clientDetails.company})</span>}
                  <span className="text-slate-500 ml-2">&bull; {clientDetails.email}</span>
                </div>
                {clientDetails.logo_url && (
                  <img src={clientDetails.logo_url} alt="Client Logo" className="h-6 max-w-[80px] object-contain" />
                )}
              </div>

              {/* Compact Grid Table */}
              <div className="border border-slate-300 rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-800 text-white font-bold text-[10px] uppercase">
                      <th className="p-2.5">Description</th>
                      <th className="p-2.5 text-center w-14 bg-slate-700">Qty</th>
                      <th className="p-2.5 text-right w-24">Price</th>
                      <th className="p-2.5 text-right w-24">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {items.map((item, idx) => (
                      <tr key={idx} className={idx % 2 === 1 ? "bg-slate-50" : "bg-white"}>
                        <td className="p-2.5 font-medium text-slate-900">{item.description}</td>
                        <td className="p-2.5 text-center text-slate-700 font-bold bg-slate-50/50">{item.quantity}</td>
                        <td className="p-2.5 text-right text-slate-700">{currencySymbol}{item.unit_price.toFixed(2)}</td>
                        <td className="p-2.5 text-right font-black text-slate-900">{currencySymbol}{item.total.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {renderTotalsBlock()}
              {renderPaymentBox()}
            </div>
          )}

          {/* ======================================================== */}
          {/* STYLE 5: CLASSIC BANKER (FORMAL LEGAL / ROMAN) */}
          {/* ======================================================== */}
          {templateId === "classic_banker" && (
            <div className="bg-[#fffefc] rounded-2xl shadow-xl min-h-[750px] text-stone-900 p-8 sm:p-10 space-y-6 border border-stone-300 font-serif text-xs">
              {/* Double Hairline Top Frame */}
              <div className="border-t-4 border-b-2 border-stone-900 py-4 text-center space-y-1">
                <div className="text-[10px] tracking-[0.25em] uppercase text-stone-500 font-bold">COMMERCIAL STATEMENT & REMITTANCE ADVICE</div>
                {companyDetails.logo_url && (
                  <div className="flex justify-center my-1">
                    <img src={companyDetails.logo_url} alt="Logo" className="h-8 max-w-[120px] object-contain" />
                  </div>
                )}
                <h1 className="text-2xl font-bold uppercase tracking-widest">{companyDetails.name || "Chartered Corporation"}</h1>
                <p className="text-[11px] text-stone-500 italic whitespace-pre-line">{companyDetails.address}</p>
                <div className="pt-1 text-[11px] text-stone-700">
                  <span>INVOICE #{invoiceNumber}</span> &bull; <span>DATED: {issueDate}</span> &bull; <span>DUE: {dueDate}</span>
                </div>
              </div>

              {/* Client & Parties Box */}
              <div className="grid grid-cols-2 gap-6 p-4 border border-stone-300 rounded bg-stone-50/50">
                <div>
                  <span className="text-[9px] uppercase tracking-widest text-stone-400 block mb-1">ACCOUNT HOLDER / CLIENT</span>
                  <p className="font-bold text-sm text-stone-900">{clientDetails.name || "Client Name"}</p>
                  {clientDetails.company && <p className="text-xs text-stone-700 italic">{clientDetails.company}</p>}
                  <p className="text-stone-600 whitespace-pre-line mt-1">{clientDetails.address}</p>
                  <p className="text-stone-600">{clientDetails.email}</p>
                </div>
                <div className="text-right flex flex-col justify-between items-end">
                  {clientDetails.logo_url && (
                    <img src={clientDetails.logo_url} alt="Client Logo" className="h-8 max-w-[100px] object-contain bg-white p-1 border border-stone-200" />
                  )}
                  {status === "paid" && (
                    <span className="px-2.5 py-0.5 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 font-bold uppercase text-[10px] tracking-wider">
                      PAID IN FULL
                    </span>
                  )}
                  <p className="text-stone-500 text-[11px]">Remittance currency: {currency}</p>
                </div>
              </div>

              {/* Roman Accounting Table */}
              <div className="border-t-2 border-b-2 border-stone-900 py-1">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-300 text-stone-600 font-bold uppercase text-[10px] tracking-wider">
                      <th className="py-2">Item Schedule</th>
                      <th className="py-2 text-center w-16">Units</th>
                      <th className="py-2 text-right w-24">Unit Rate</th>
                      <th className="py-2 text-right w-28">Total Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="py-3 font-medium text-stone-900">{item.description}</td>
                        <td className="py-3 text-center text-stone-600">{item.quantity}</td>
                        <td className="py-3 text-right text-stone-600">{currencySymbol}{item.unit_price.toFixed(2)}</td>
                        <td className="py-3 text-right font-bold text-stone-900">{currencySymbol}{item.total.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {renderTotalsBlock()}
              {renderPaymentBox()}

              {/* Formal Bottom Tear-off Notice */}
              <div className="border-t border-dashed border-stone-400 pt-3 text-center text-[10px] text-stone-400 space-y-1">
                <p className="tracking-widest uppercase font-bold">&bull; END OF COMMERCIAL STATEMENT &bull;</p>
                <p>Please return top portion with remittance. Thank you for your continued business.</p>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* STYLE 6: PURE MINIMALIST (SWISS HERO TYPOGRAPHY) */}
          {/* ======================================================== */}
          {templateId === "minimal" && (
            <div className="bg-white rounded-2xl shadow-xl p-8 sm:p-10 border border-slate-200/90 min-h-[750px] text-slate-900 space-y-8">
              {/* Massive Hero Total Header */}
              <div className="pb-8 border-b border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    {companyDetails.logo_url && (
                      <img src={companyDetails.logo_url} alt="Logo" className="h-8 max-w-[120px] object-contain" />
                    )}
                    <span className="text-xs uppercase font-extrabold tracking-widest text-slate-400">INVOICE STATEMENT</span>
                  </div>
                  <h1 className="text-4xl sm:text-5xl font-black tracking-tight" style={{ color: accentColor }}>
                    {currencySymbol}{grandTotal.toFixed(2)}
                  </h1>
                  <p className="text-xs text-slate-500 mt-1 font-medium">
                    Invoice #{invoiceNumber} &bull; Due by <span className="text-slate-900 font-bold">{dueDate}</span>
                  </p>
                </div>
                <div className="text-right flex items-center sm:flex-col gap-2">
                  {status === "paid" && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border border-emerald-200 bg-emerald-50 text-emerald-700">
                      PAID
                    </span>
                  )}
                  <span className="text-xs text-slate-400">Issued: {issueDate}</span>
                </div>
              </div>

              {/* Two-Column Swiss Grid for Parties */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 text-xs">
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">From</span>
                  <p className="font-bold text-slate-900 text-sm">{companyDetails.name || "Company Name"}</p>
                  <p className="text-slate-600 whitespace-pre-line">{companyDetails.address}</p>
                  <p className="text-slate-600">{companyDetails.email} &bull; {companyDetails.phone}</p>
                  {companyDetails.tax_id && <p className="text-slate-400">Tax ID: {companyDetails.tax_id}</p>}
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between items-start">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Billed To</span>
                    {clientDetails.logo_url && (
                      <img src={clientDetails.logo_url} alt="Client Logo" className="h-7 max-w-[100px] object-contain" />
                    )}
                  </div>
                  <p className="font-bold text-slate-900 text-sm">{clientDetails.name || "Client Name"}</p>
                  {clientDetails.company && <p className="font-semibold text-slate-700">{clientDetails.company}</p>}
                  <p className="text-slate-600 whitespace-pre-line">{clientDetails.address}</p>
                  <p className="text-slate-600">{clientDetails.email}</p>
                </div>
              </div>

              {/* Ultra Clean Table */}
              <div className="pt-2">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b-2 border-slate-900 text-slate-400 uppercase text-[10px] font-bold tracking-wider">
                      <th className="py-2.5">Item</th>
                      <th className="py-2.5 text-center">Qty</th>
                      <th className="py-2.5 text-right">Price</th>
                      <th className="py-2.5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="py-3.5 font-medium text-slate-900">{item.description}</td>
                        <td className="py-3.5 text-center text-slate-500">{item.quantity}</td>
                        <td className="py-3.5 text-right text-slate-500">{currencySymbol}{item.unit_price.toFixed(2)}</td>
                        <td className="py-3.5 text-right font-bold text-slate-900">{currencySymbol}{item.total.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {renderTotalsBlock()}
              {renderPaymentBox()}
            </div>
          )}

          {/* ======================================================== */}
          {/* STYLE 7: CLASSIC CORPORATE (FULL BANNER & 2 DOSSIER BOXES) */}
          {/* ======================================================== */}
          {templateId === "corporate" && (
            <div className="bg-white rounded-2xl shadow-xl min-h-[750px] text-slate-900 overflow-hidden border border-slate-300">
              {/* Solid Corporate Banner */}
              <div className="p-6 text-white flex justify-between items-center" style={{ backgroundColor: accentColor }}>
                <div>
                  {companyDetails.logo_url && (
                    <div className="bg-white p-1.5 rounded-md inline-block mb-2 shadow-xs">
                      <img src={companyDetails.logo_url} alt="Logo" className="h-9 max-w-[140px] object-contain" />
                    </div>
                  )}
                  <h1 className="text-2xl font-black tracking-wide">COMMERCIAL INVOICE</h1>
                  <p className="text-xs font-semibold opacity-90 mt-0.5 font-mono">#{invoiceNumber}</p>
                </div>
                <div className="text-right">
                  {status === "paid" && (
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px] uppercase tracking-wider mb-2">
                      PAID
                    </span>
                  )}
                  <div className="text-xs opacity-90 space-y-0.5">
                    <p>Issued: <span className="font-bold">{issueDate}</span></p>
                    <p>Due: <span className="font-bold">{dueDate}</span></p>
                  </div>
                </div>
              </div>

              <div className="p-6 sm:p-8 space-y-6">
                {/* Formal Two-Box Issuer & Client */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-wider" style={{ color: accentColor }}>[ VENDOR / ISSUER ]</p>
                    <h3 className="font-bold text-slate-900 text-sm">{companyDetails.name || "Company Name"}</h3>
                    <div className="text-xs text-slate-500 space-y-0.5">
                      <p className="whitespace-pre-line">{companyDetails.address}</p>
                      <p>{companyDetails.email} &bull; {companyDetails.phone}</p>
                      {companyDetails.tax_id && <p>Tax ID: {companyDetails.tax_id}</p>}
                    </div>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1">
                    <div className="flex justify-between items-start">
                      <p className="text-[10px] font-black uppercase tracking-wider" style={{ color: accentColor }}>[ RECIPIENT / CLIENT ]</p>
                      {clientDetails.logo_url && (
                        <img src={clientDetails.logo_url} alt="Client Logo" className="h-7 max-w-[90px] object-contain rounded bg-white p-0.5 border border-slate-200" />
                      )}
                    </div>
                    <h3 className="font-bold text-slate-900 text-sm">{clientDetails.name || "Client Name"}</h3>
                    {clientDetails.company && <p className="text-xs text-slate-700 font-semibold">{clientDetails.company}</p>}
                    <div className="text-xs text-slate-500 space-y-0.5">
                      <p className="whitespace-pre-line">{clientDetails.address}</p>
                      <p>{clientDetails.email}</p>
                      {clientDetails.phone && <p>{clientDetails.phone}</p>}
                    </div>
                  </div>
                </div>

                {/* Corporate Table with Striped Rows */}
                <div className="border border-slate-300 rounded-md overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-900 text-white font-bold uppercase tracking-wider text-[11px]">
                        <th className="p-3">Item Description</th>
                        <th className="p-3 text-center">Qty</th>
                        <th className="p-3 text-right">Unit Price</th>
                        <th className="p-3 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {items.map((item, idx) => (
                        <tr key={idx} className={idx % 2 === 1 ? "bg-slate-50" : "bg-white"}>
                          <td className="p-3 font-medium text-slate-900">{item.description}</td>
                          <td className="p-3 text-center text-slate-700">{item.quantity}</td>
                          <td className="p-3 text-right text-slate-700">{currencySymbol}{item.unit_price.toFixed(2)}</td>
                          <td className="p-3 text-right font-bold text-slate-900">{currencySymbol}{item.total.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {renderTotalsBlock()}
                {renderPaymentBox()}
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* STYLE 8: DEVELOPER / SAAS (DARK TERMINAL LAYOUT) */}
          {/* ======================================================== */}
          {templateId === "tech_cyber" && (
            <div className="bg-slate-950 text-slate-100 rounded-2xl shadow-2xl p-6 sm:p-8 min-h-[750px] font-mono text-xs border border-slate-800 space-y-6">
              {/* Terminal Title Bar */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-800 text-slate-400">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-rose-500 inline-block" />
                  <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" />
                  <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
                  <span className="ml-2 text-white font-bold tracking-tight">bash: ~/workspace/invoices/{invoiceNumber}.json</span>
                </div>
                {status === "paid" && (
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800">
                    HTTP::PAID_200
                  </span>
                )}
              </div>

              {/* JSON Spec Blocks */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-900/90 p-4 rounded-xl border border-slate-800 space-y-1">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-[10px] text-sky-400 font-bold">// SOURCE_PAYEE</span>
                    {companyDetails.logo_url && (
                      <img src={companyDetails.logo_url} alt="Logo" className="h-6 max-w-[100px] object-contain bg-white/10 p-0.5 rounded" />
                    )}
                  </div>
                  <p className="text-slate-300 font-bold">"{companyDetails.name || "Provider"}"</p>
                  <p className="text-slate-400 text-[11px] whitespace-pre-line">{companyDetails.address}</p>
                  <p className="text-slate-400 text-[11px]">{companyDetails.email} | {companyDetails.phone}</p>
                </div>

                <div className="bg-slate-900/90 p-4 rounded-xl border border-slate-800 space-y-1">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-[10px] text-purple-400 font-bold">// TARGET_RECIPIENT</span>
                    {clientDetails.logo_url && (
                      <img src={clientDetails.logo_url} alt="Client Logo" className="h-6 max-w-[100px] object-contain bg-white/10 p-0.5 rounded" />
                    )}
                  </div>
                  <p className="text-slate-300 font-bold">"{clientDetails.name || "Client"}"</p>
                  {clientDetails.company && <p className="text-slate-400 text-[11px]">{clientDetails.company}</p>}
                  <p className="text-slate-400 text-[11px]">{clientDetails.email}</p>
                  <p className="text-slate-500 text-[10px] mt-1">[created: {issueDate} &bull; due: {dueDate}]</p>
                </div>
              </div>

              {/* Code-Styled Line Items Table */}
              <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-900/50">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 text-[11px] bg-slate-900">
                      <th className="p-3">// item_manifest</th>
                      <th className="p-3 text-center">count</th>
                      <th className="p-3 text-right">unit_rate</th>
                      <th className="p-3 text-right">eval_total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {items.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-800/40">
                        <td className="p-3 text-slate-200 font-medium">{item.description}</td>
                        <td className="p-3 text-center text-slate-400">{item.quantity}</td>
                        <td className="p-3 text-right text-slate-400">{currencySymbol}{item.unit_price.toFixed(2)}</td>
                        <td className="p-3 text-right font-bold text-sky-400">{currencySymbol}{item.total.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Terminal Total Summary */}
              <div className="flex justify-end pt-2">
                <div className="w-64 space-y-1.5 p-4 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="flex justify-between text-slate-400">
                    <span>subtotal:</span>
                    <span className="text-slate-200">{currencySymbol}{subtotal.toFixed(2)}</span>
                  </div>
                  {taxTotal > 0 && (
                    <div className="flex justify-between text-slate-400">
                      <span>tax_eval:</span>
                      <span className="text-slate-200">+{currencySymbol}{taxTotal.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-bold text-emerald-400 pt-2 border-t border-slate-800">
                    <span>net_payable:</span>
                    <span>{currencySymbol}{grandTotal.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {renderPaymentBox()}
            </div>
          )}

          {/* ======================================================== */}
          {/* STYLE 9: THERMAL RECEIPT / POS */}
          {/* ======================================================== */}
          {templateId === "pos_receipt" && (
            <div className="bg-white rounded-2xl shadow-xl border-2 border-dashed border-slate-400 p-6 sm:p-8 min-h-[750px] text-slate-900 font-mono text-xs max-w-lg mx-auto space-y-4">
              <div className="text-center pb-4 border-b-2 border-dashed border-slate-300 space-y-1">
                {companyDetails.logo_url && (
                  <div className="flex justify-center mb-2">
                    <img src={companyDetails.logo_url} alt="Logo" className="h-9 max-w-[140px] object-contain" />
                  </div>
                )}
                <h2 className="text-lg font-black uppercase tracking-wider">{companyDetails.name || "Store / POS"}</h2>
                <p className="text-[11px] text-slate-500 whitespace-pre-line">{companyDetails.address}</p>
                <p className="text-[11px] text-slate-500">Tel: {companyDetails.phone}</p>
                <div className="pt-2 font-bold text-xs tracking-wider">*** SALES RECEIPT ***</div>
                <p className="text-[10px] text-slate-500">REC #{invoiceNumber} &bull; {issueDate}</p>
                {status === "paid" && (
                  <p className="text-[10px] text-emerald-600 font-bold">*** PAID IN FULL ***</p>
                )}
              </div>

              <div className="py-2 border-b border-dashed border-slate-300 flex justify-between items-center text-[11px]">
                <div>
                  <p><strong>CUSTOMER:</strong> {clientDetails.name || "Guest"}</p>
                  {clientDetails.company && <p>{clientDetails.company}</p>}
                </div>
                {clientDetails.logo_url && (
                  <img src={clientDetails.logo_url} alt="Client Logo" className="h-6 max-w-[80px] object-contain" />
                )}
              </div>

              {/* Receipt Line Items */}
              <div className="py-2">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-dashed border-slate-400 text-[10px] uppercase">
                      <th className="py-1">Item</th>
                      <th className="py-1 text-center">Qty</th>
                      <th className="py-1 text-right">Price</th>
                      <th className="py-1 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-dotted divide-slate-200">
                    {items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="py-2 font-medium">{item.description}</td>
                        <td className="py-2 text-center text-slate-600">{item.quantity}</td>
                        <td className="py-2 text-right text-slate-600">{currencySymbol}{item.unit_price.toFixed(2)}</td>
                        <td className="py-2 text-right font-bold">{currencySymbol}{item.total.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="border-t-2 border-dashed border-slate-900 pt-2">
                {renderTotalsBlock()}
              </div>

              {renderPaymentBox()}

              <div className="text-center pt-4 border-t border-dashed border-slate-300 text-[11px] text-slate-500 space-y-1">
                <p className="font-bold">*** THANK YOU FOR YOUR BUSINESS ***</p>
                <p className="text-[9px]">Please retain this receipt for warranty and tax purposes.</p>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* STYLE 10: LUXURY STUDIO / SERIF (ELEGANT) */}
          {/* ======================================================== */}
          {templateId === "elegant" && (
            <div className="bg-[#fafaf9] rounded-2xl shadow-xl border border-stone-200 p-8 sm:p-10 min-h-[750px] text-stone-900 font-serif space-y-8">
              {/* Centered Serif Atelier Header */}
              <div className="text-center pb-6 border-b-4 border-double space-y-2" style={{ borderColor: accentColor }}>
                {companyDetails.logo_url && (
                  <div className="flex justify-center mb-2">
                    <img src={companyDetails.logo_url} alt="Logo" className="h-10 max-w-[150px] object-contain" />
                  </div>
                )}
                <h1 className="text-2xl sm:text-3xl font-normal tracking-[0.2em] uppercase">{companyDetails.name || "Studio & Atelier"}</h1>
                <p className="text-xs text-stone-500 italic whitespace-pre-line">{companyDetails.address}</p>
                <div className="text-xs tracking-widest font-bold uppercase pt-2" style={{ color: accentColor }}>
                  I N V O I C E   N O .   {invoiceNumber}
                </div>
                <p className="text-[11px] text-stone-400">{issueDate} &bull; Due: {dueDate}</p>
                {status === "paid" && (
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                    PAID
                  </span>
                )}
              </div>

              {/* Prepared for Client */}
              <div className="flex justify-between items-start bg-stone-50/70 p-5 rounded-xl border border-stone-200">
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-stone-400 mb-1">P R E P A R E D   F O R</p>
                  <h3 className="text-base font-semibold">{clientDetails.name || "Valued Client"}</h3>
                  {clientDetails.company && <p className="text-xs text-stone-600 italic">{clientDetails.company}</p>}
                  <p className="text-xs text-stone-500 mt-1 whitespace-pre-line">{clientDetails.address}</p>
                  <p className="text-xs text-stone-500">{clientDetails.email}</p>
                </div>
                {clientDetails.logo_url && (
                  <img src={clientDetails.logo_url} alt="Client Logo" className="h-10 max-w-[120px] object-contain p-1 border border-stone-200 rounded bg-white" />
                )}
              </div>

              {/* Items Table with serif styling */}
              <div>
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b-2 border-stone-900 text-[11px] tracking-wider uppercase font-semibold">
                      <th className="py-2.5">Description</th>
                      <th className="py-2.5 text-center">Qty</th>
                      <th className="py-2.5 text-right">Unit Price</th>
                      <th className="py-2.5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="py-3 font-medium text-stone-800">{item.description}</td>
                        <td className="py-3 text-center text-stone-600">{item.quantity}</td>
                        <td className="py-3 text-right text-stone-600">{currencySymbol}{item.unit_price.toFixed(2)}</td>
                        <td className="py-3 text-right font-bold text-stone-900">{currencySymbol}{item.total.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {renderTotalsBlock()}
              {renderPaymentBox()}
            </div>
          )}

          {/* ======================================================== */}
          {/* STYLE 11: EXECUTIVE SUITE */}
          {/* ======================================================== */}
          {templateId === "executive" && (
            <div 
              className="bg-white rounded-2xl shadow-xl border border-slate-200 min-h-[750px] text-slate-900 overflow-hidden p-8 sm:p-10 space-y-6"
            >
              <div className="flex justify-between items-start pb-6 border-b-2 border-slate-200">
                <div>
                  {companyDetails.logo_url && (
                    <img src={companyDetails.logo_url} alt="Logo" className="h-10 max-w-[160px] object-contain mb-3" />
                  )}
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight">{companyDetails.name || "Executive Business"}</h2>
                  <div className="text-xs text-slate-500 mt-1 space-y-0.5">
                    <p className="whitespace-pre-line">{companyDetails.address}</p>
                    <p>{companyDetails.email} &bull; {companyDetails.phone}</p>
                  </div>
                </div>

                {/* Dark Command Box */}
                <div className="bg-slate-900 text-white p-4 rounded-xl text-right min-w-[180px] shadow-md border border-slate-800">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300 block mb-1">OFFICIAL INVOICE</span>
                  <h1 className="text-xl font-black text-white">#{invoiceNumber}</h1>
                  <p className="text-[11px] text-slate-400 mt-1">Due: {dueDate}</p>
                  {status === "paid" && (
                    <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                      PAID
                    </span>
                  )}
                </div>
              </div>

              {/* Attention Client Callout Box */}
              <div 
                className="p-4 rounded-r-xl bg-slate-50 border-l-4 flex justify-between items-start"
                style={{ borderLeftColor: accentColor }}
              >
                <div>
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Attention: Billed Client</p>
                  <h3 className="font-extrabold text-slate-900 text-base">{clientDetails.name || "Client Name"}</h3>
                  {clientDetails.company && <p className="text-xs text-slate-700 font-semibold">{clientDetails.company}</p>}
                  <div className="text-xs text-slate-500 mt-1 space-y-0.5">
                    <p className="whitespace-pre-line">{clientDetails.address}</p>
                    <p>{clientDetails.email} &bull; {clientDetails.phone}</p>
                  </div>
                </div>
                {clientDetails.logo_url && (
                  <img src={clientDetails.logo_url} alt="Client Logo" className="h-10 max-w-[120px] object-contain rounded bg-white p-1 border border-slate-200" />
                )}
              </div>

              {/* Accent Table Header */}
              <div className="rounded-xl overflow-hidden border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr style={{ backgroundColor: accentColor, color: '#ffffff' }} className="font-extrabold uppercase text-[11px] tracking-wider">
                      <th className="p-3">Scope / Deliverable</th>
                      <th className="p-3 text-center">Qty</th>
                      <th className="p-3 text-right">Rate</th>
                      <th className="p-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="p-3 font-semibold text-slate-900">{item.description}</td>
                        <td className="p-3 text-center text-slate-600">{item.quantity}</td>
                        <td className="p-3 text-right text-slate-600">{currencySymbol}{item.unit_price.toFixed(2)}</td>
                        <td className="p-3 text-right font-black text-slate-900">{currencySymbol}{item.total.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {renderTotalsBlock()}
              {renderPaymentBox()}
            </div>
          )}

          {/* ======================================================== */}
          {/* STYLE 12: MODERN MINIMAL (DEFAULT CLEAN SAAS) */}
          {/* ======================================================== */}
          {templateId === "modern" && (
            <div 
              className="bg-white p-8 sm:p-10 rounded-2xl border border-slate-200 shadow-xl min-h-[750px] text-slate-900 space-y-6"
              style={{ borderTop: `6px solid ${accentColor}` }}
            >
              {/* Header */}
              <div className="flex justify-between items-start pb-6 border-b border-slate-100">
                <div>
                  {companyDetails.logo_url && (
                    <img src={companyDetails.logo_url} alt="Logo" className="h-10 max-w-[160px] object-contain mb-2" />
                  )}
                  <h2 className="text-xl font-extrabold text-slate-900">{companyDetails.name || "Company Name"}</h2>
                  <div className="text-xs text-slate-500 mt-1 space-y-0.5">
                    <p className="whitespace-pre-line">{companyDetails.address}</p>
                    <p>Email: {companyDetails.email} &bull; {companyDetails.phone}</p>
                    {companyDetails.tax_id && <p>Tax ID: {companyDetails.tax_id}</p>}
                  </div>
                </div>

                <div className="text-right">
                  {status === "paid" && (
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider mb-2 bg-emerald-50 text-emerald-700 border border-emerald-200">
                      PAID
                    </span>
                  )}
                  <h1 className="text-2xl font-black" style={{ color: accentColor }}>INVOICE</h1>
                  <p className="text-xs font-bold text-slate-800 mt-0.5">#{invoiceNumber}</p>
                  <div className="text-xs text-slate-500 mt-1 space-y-0.5">
                    <p>Issued: <span className="font-medium text-slate-700">{issueDate}</span></p>
                    <p>Due: <span className="font-medium text-slate-700">{dueDate}</span></p>
                  </div>
                </div>
              </div>

              {/* Bill To with Client Logo */}
              <div className="py-2 flex justify-between items-start">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">Billed To</p>
                  <h3 className="font-bold text-slate-900 text-sm">{clientDetails.name || "Client Name"}</h3>
                  {clientDetails.company && <p className="text-xs text-slate-700 font-medium">{clientDetails.company}</p>}
                  <div className="text-xs text-slate-500 mt-1 space-y-0.5">
                    <p className="whitespace-pre-line">{clientDetails.address}</p>
                    <p>{clientDetails.email}</p>
                    {clientDetails.phone && <p>{clientDetails.phone}</p>}
                  </div>
                </div>
                {clientDetails.logo_url && (
                  <img src={clientDetails.logo_url} alt="Client Logo" className="h-10 max-w-[130px] object-contain rounded-lg bg-slate-50 p-1 border border-slate-200" />
                )}
              </div>

              {/* Line Items Table */}
              <div className="border border-slate-100 rounded-xl overflow-hidden my-4">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 text-slate-600 font-bold">
                      <th className="p-3">Item Description</th>
                      <th className="p-3 text-center">Qty</th>
                      <th className="p-3 text-right">Price</th>
                      <th className="p-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="p-3 font-medium text-slate-800">{item.description}</td>
                        <td className="p-3 text-center text-slate-600">{item.quantity}</td>
                        <td className="p-3 text-right text-slate-600">
                          {currencySymbol}{item.unit_price.toFixed(2)}
                        </td>
                        <td className="p-3 text-right font-bold text-slate-900">
                          {currencySymbol}{item.total.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {renderTotalsBlock()}
              {renderPaymentBox()}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
