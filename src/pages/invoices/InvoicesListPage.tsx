import { useEffect, useState } from "react"
import { useNavigate, useOutletContext } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { CustomSelect } from "@/components/ui/select"
import { appConfirm } from "@/components/ui/popup"
import { 
  Receipt, 
  Plus, 
  Search, 
  DollarSign, 
  IndianRupee,
  Euro,
  PoundSterling,
  JapaneseYen,
  CheckCircle2, 
  Clock, 
  Printer, 
  Send, 
  Eye, 
  Edit3, 
  Trash2, 
  Loader2,
  FileText,
  Download
} from "lucide-react"

export default function InvoicesListPage() {
  const navigate = useNavigate()
  const { setHeaderActions } = useOutletContext<any>()
  const workspaceId = localStorage.getItem("workspaceId")

  useEffect(() => {
    setHeaderActions(
      <Button
        onClick={() => navigate("/invoices/new")}
        className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 shadow-sm h-8 text-xs font-semibold"
      >
        <Plus className="w-3.5 h-3.5" /> Create New Invoice
      </Button>
    )
    return () => setHeaderActions(null)
  }, [setHeaderActions, navigate])
  const [invoices, setInvoices] = useState<any[]>([])
  const [stats, setStats] = useState<any>({
    total_invoices: 0,
    total_billed: 0,
    total_paid: 0,
    pending_amount: 0
  })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [previewInvoiceId, setPreviewInvoiceId] = useState<string | null>(null)
  const [previewHtml, setPreviewHtml] = useState<string>("")
  const [loadingPreview, setLoadingPreview] = useState(false)

  // Workspace Currency State (Dynamic from settings)
  const [workspaceCurrency, setWorkspaceCurrency] = useState<{ code: string; symbol: string }>(() => {
    try {
      const stored = localStorage.getItem("workspaceCurrency")
      if (stored) return JSON.parse(stored)
    } catch (e) {}
    return { code: "USD", symbol: "$" }
  })

  useEffect(() => {
    const loadCurrency = async () => {
      if (!workspaceId) return
      const token = localStorage.getItem("token")
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/workspaces/${workspaceId}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (res.ok) {
          const ws = await res.json()
          if (ws.settings?.currency) {
            setWorkspaceCurrency(ws.settings.currency)
            localStorage.setItem("workspaceCurrency", JSON.stringify(ws.settings.currency))
          }
        }
      } catch (e) {}
    }
    loadCurrency()

    const handleCurrencyChange = () => {
      try {
        const stored = localStorage.getItem("workspaceCurrency")
        if (stored) setWorkspaceCurrency(JSON.parse(stored))
      } catch (e) {}
      fetchInvoices()
    }
    window.addEventListener("workspaceCurrencyChanged", handleCurrencyChange)
    return () => window.removeEventListener("workspaceCurrencyChanged", handleCurrencyChange)
  }, [workspaceId])

  const renderCurrencyIcon = (className = "w-4 h-4 text-blue-500") => {
    const code = (workspaceCurrency.code || "USD").toUpperCase()
    if (code === "INR") return <IndianRupee className={className} />
    if (code === "EUR") return <Euro className={className} />
    if (code === "GBP") return <PoundSterling className={className} />
    if (code === "JPY") return <JapaneseYen className={className} />
    if (code === "AED") return <span className="text-xs font-black text-blue-500 font-mono">AED</span>
    return <DollarSign className={className} />
  }

  const fetchInvoices = async () => {
    if (!workspaceId) return
    const token = localStorage.getItem("token")
    setLoading(true)
    try {
      let url = `${import.meta.env.VITE_API_URL}/invoices/workspace/${workspaceId}?status=${statusFilter}`
      if (search.trim()) {
        url += `&search=${encodeURIComponent(search.trim())}`
      }
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setInvoices(data.items || [])
        if (data.stats) setStats(data.stats)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchInvoices()
  }, [workspaceId, statusFilter])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    fetchInvoices()
  }

  const handleDelete = async (id: string) => {
    if (!(await appConfirm("Are you sure you want to delete this invoice?", { title: "Delete Invoice", confirmText: "Delete" }))) return
    const token = localStorage.getItem("token")
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/invoices/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        setInvoices(prev => prev.filter(i => (i.id || i._id) !== id))
        fetchInvoices()
      }
    } catch (err) {
      console.error(err)
    }
  }

  const handleMarkStatus = async (id: string, newStatus: string) => {
    const token = localStorage.getItem("token")
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/invoices/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      })
      if (res.ok) {
        setInvoices(prev => prev.map(i => (i.id || i._id) === id ? { ...i, status: newStatus } : i))
        fetchInvoices()
      }
    } catch (err) {
      console.error(err)
    }
  }

  const handleOpenPreview = async (id: string) => {
    setPreviewInvoiceId(id)
    setLoadingPreview(true)
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/invoices/${id}/html`)
      if (res.ok) {
        const html = await res.text()
        setPreviewHtml(html)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingPreview(false)
    }
  }

  const handlePrint = () => {
    if (!previewHtml) return
    const printWindow = window.open("", "_blank")
    if (printWindow) {
      printWindow.document.write(previewHtml)
      printWindow.document.close()
      printWindow.focus()
      setTimeout(() => {
        printWindow.print()
      }, 500)
    }
  }

  return (
    <div className="space-y-6">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="shadow-xs border-slate-200 bg-white">
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Invoices</CardTitle>
            <Receipt className="w-4 h-4 text-slate-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{stats.total_invoices || 0}</div>
            <p className="text-[11px] text-slate-500 mt-1">Generated invoices</p>
          </CardContent>
        </Card>

        <Card className="shadow-xs border-slate-200 bg-white">
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Invoiced</CardTitle>
            {renderCurrencyIcon("w-4 h-4 text-blue-500")}
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {workspaceCurrency.symbol}{stats.total_billed?.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 2 }) || "0.00"}
            </div>
            {stats.has_mixed_currencies && Array.isArray(stats.currency_breakdown) ? (
              <p className="text-[11px] text-slate-500 mt-1 truncate" title={stats.currency_breakdown.map((b: any) => `${b.symbol}${Number(b.billed).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${b.code}`).join(" + ")}>
                ≈ {workspaceCurrency.code} ({stats.currency_breakdown.map((b: any) => `${b.symbol}${Number(b.billed).toLocaleString(undefined, { maximumFractionDigits: 0 })}`).join(" + ")})
              </p>
            ) : (
              <p className="text-[11px] text-slate-500 mt-1">Cumulative sales amount</p>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-xs border-slate-200 bg-white">
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">Paid Amount</CardTitle>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">
              {workspaceCurrency.symbol}{stats.total_paid?.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 2 }) || "0.00"}
            </div>
            {stats.has_mixed_currencies && Array.isArray(stats.currency_breakdown) ? (
              <p className="text-[11px] text-slate-500 mt-1 truncate" title={stats.currency_breakdown.filter((b: any) => b.paid > 0).map((b: any) => `${b.symbol}${Number(b.paid).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${b.code}`).join(" + ")}>
                ≈ {workspaceCurrency.code} ({stats.currency_breakdown.filter((b: any) => b.paid > 0).map((b: any) => `${b.symbol}${Number(b.paid).toLocaleString(undefined, { maximumFractionDigits: 0 })}`).join(" + ") || `${workspaceCurrency.symbol}0`})
              </p>
            ) : (
              <p className="text-[11px] text-slate-500 mt-1">Received payments</p>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-xs border-slate-200 bg-white">
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">Pending / Due</CardTitle>
            <Clock className="w-4 h-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">
              {workspaceCurrency.symbol}{stats.pending_amount?.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 2 }) || "0.00"}
            </div>
            {stats.has_mixed_currencies && Array.isArray(stats.currency_breakdown) ? (
              <p className="text-[11px] text-slate-500 mt-1 truncate" title={stats.currency_breakdown.filter((b: any) => b.pending > 0).map((b: any) => `${b.symbol}${Number(b.pending).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${b.code}`).join(" + ")}>
                ≈ {workspaceCurrency.code} ({stats.currency_breakdown.filter((b: any) => b.pending > 0).map((b: any) => `${b.symbol}${Number(b.pending).toLocaleString(undefined, { maximumFractionDigits: 0 })}`).join(" + ") || `${workspaceCurrency.symbol}0`})
              </p>
            ) : (
              <p className="text-[11px] text-slate-500 mt-1">Awaiting settlement</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <Input 
            placeholder="Search invoice number, client name, company..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 text-xs"
          />
        </form>

        <div className="flex items-center gap-2 overflow-x-auto">
          {["all", "draft", "sent", "paid", "overdue"].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${
                statusFilter === st 
                  ? "bg-blue-600 text-white font-semibold" 
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Invoices List / Table */}
      <Card className="shadow-xs border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs font-semibold uppercase tracking-wider">
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Client</th>
                <th className="py-3 px-4">Issue Date</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-500" />
                    Loading invoices...
                  </td>
                </tr>
              ) : invoices.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="font-semibold text-slate-700">No invoices found</p>
                    <p className="text-xs text-slate-400 mt-1">Get started by creating your first sales invoice.</p>
                    <Button 
                      onClick={() => navigate("/invoices/new")}
                      size="sm" 
                      className="mt-3 bg-blue-600 hover:bg-blue-700 text-white text-xs"
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" /> New Invoice
                    </Button>
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => {
                  const id = inv.id || inv._id
                  const curr = inv.currency_symbol || workspaceCurrency.symbol || "$"
                  return (
                    <tr key={id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-slate-900 flex items-center gap-2">
                        <button 
                          onClick={() => handleOpenPreview(id)}
                          className="hover:underline text-blue-600 hover:text-blue-800 text-left font-semibold"
                        >
                          {inv.invoice_number}
                        </button>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-800">{inv.client_details?.name || "Unnamed"}</div>
                        {inv.client_details?.company && (
                          <div className="text-xs text-slate-500">{inv.client_details.company}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">{inv.issue_date || "-"}</td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">{inv.due_date || "-"}</td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {curr}{inv.grand_total?.toLocaleString(undefined, { minimumFractionDigits: 2 }) || "0.00"}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="w-28">
                          <CustomSelect
                            value={(inv.status || "draft").toLowerCase()}
                            onChange={(val) => handleMarkStatus(id, val)}
                            useFixed={true}
                            options={[
                              { value: "draft", label: "Draft" },
                              { value: "sent", label: "Sent" },
                              { value: "paid", label: "Paid" },
                              { value: "overdue", label: "Overdue" },
                            ]}
                            triggerClassName={`!h-7 !rounded-full !text-xs !font-semibold !px-2.5 !py-0.5 ${
                              (inv.status || "draft").toLowerCase() === "paid"
                                ? "!bg-emerald-50 !text-emerald-700 !border-emerald-200 hover:!bg-emerald-100/70"
                                : (inv.status || "draft").toLowerCase() === "sent"
                                ? "!bg-blue-50 !text-blue-700 !border-blue-200 hover:!bg-blue-100/70"
                                : (inv.status || "draft").toLowerCase() === "overdue"
                                ? "!bg-red-50 !text-red-700 !border-red-200 hover:!bg-red-100/70"
                                : "!bg-slate-100 !text-slate-700 !border-slate-200 hover:!bg-slate-200/70"
                            }`}
                          />
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => handleOpenPreview(id)}
                            className="h-8 w-8 p-0 text-slate-500 hover:text-blue-600"
                            title="Preview & Print"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => window.open(`${import.meta.env.VITE_API_URL}/invoices/${id}/pdf?download=true`, "_blank")}
                            className="h-8 w-8 p-0 text-slate-500 hover:text-indigo-600"
                            title="Download PDF"
                          >
                            <Download className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => navigate(`/invoices/${id}/edit`)}
                            className="h-8 w-8 p-0 text-slate-500 hover:text-slate-900"
                            title="Edit Invoice"
                          >
                            <Edit3 className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => navigate(`/emails/campaigns/new?attach_invoice=${id}&recipient_email=${encodeURIComponent(inv.client_details?.email || "")}&recipient_name=${encodeURIComponent(inv.client_details?.name || "")}`)}
                            className="h-8 w-8 p-0 text-slate-500 hover:text-emerald-600"
                            title="Send via Email Automation"
                          >
                            <Send className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => handleDelete(id)}
                            className="h-8 w-8 p-0 text-slate-400 hover:text-red-600"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Live Invoice Preview Modal */}
      {previewInvoiceId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full h-[90vh] flex flex-col border border-slate-200 overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-3">
                <Receipt className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-slate-900 text-base">Invoice Preview & Print</h3>
              </div>
              <div className="flex items-center gap-2">
                <Button 
                  onClick={handlePrint} 
                  size="sm" 
                  className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5"
                >
                  <Printer className="w-4 h-4" /> Print / Save
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => window.open(`${import.meta.env.VITE_API_URL}/invoices/${previewInvoiceId}/pdf`, "_blank")}
                  className="flex items-center gap-1.5 text-blue-600 border-blue-200 hover:bg-blue-50"
                >
                  <Download className="w-4 h-4" /> Download PDF
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => navigate(`/emails/campaigns/new?attach_invoice=${previewInvoiceId}`)}
                  className="flex items-center gap-1.5 text-slate-700"
                >
                  <Send className="w-4 h-4 text-emerald-600" /> Email Invoice
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setPreviewInvoiceId(null)}
                  className="text-slate-500 h-8 w-8 p-0"
                >
                  ✕
                </Button>
              </div>
            </div>

            {/* Modal Body: Rendered HTML iframe */}
            <div className="flex-1 bg-slate-100 p-4 overflow-auto flex justify-center">
              {loadingPreview ? (
                <div className="flex items-center justify-center h-full text-slate-500 gap-2">
                  <Loader2 className="w-6 h-6 animate-spin text-blue-600" /> Loading rendered invoice...
                </div>
              ) : (
                <iframe 
                  srcDoc={previewHtml}
                  title="Invoice Preview"
                  className="w-full max-w-3xl h-full bg-white rounded-lg shadow-sm border border-slate-200"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
