import { useEffect, useState } from "react"
import { Link, useOutletContext, useSearchParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { appAlert } from "@/components/ui/popup"
import { Contact, Plus, Calendar, ArrowUpRight, Copy, Check, Briefcase, Search, X, Activity, Users, Target } from "lucide-react"

interface CardItem {
  id: string
  _id?: string
  name: string
  first_name: string
  last_name: string
  title?: string
  company?: string
  email?: string
  phone?: string
  short_id: string
  created_at: string
}

export default function CardsListPage() {
  const workspaceId = localStorage.getItem("workspaceId")
  const [searchParams, setSearchParams] = useSearchParams()
  const { setHeaderActions } = useOutletContext<any>()

  const [cards, setCards] = useState<CardItem[]>([])
  const [cardStats, setCardStats] = useState<{ total_cards: number; total_scans: number; unique_scans: number }>({
    total_cards: 0,
    total_scans: 0,
    unique_scans: 0,
  })
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newName, setNewName] = useState("")
  const [newFirstName, setNewFirstName] = useState("")
  const [newLastName, setNewLastName] = useState("")
  const [newTitle, setNewTitle] = useState("")
  const [newCompany, setNewCompany] = useState("")
  const [creating, setCreating] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  useEffect(() => {
    if (searchParams.get("create") === "true") {
      setShowCreateModal(true)
      searchParams.delete("create")
      setSearchParams(searchParams, { replace: true })
    }
  }, [searchParams, setSearchParams])

  useEffect(() => {
    setHeaderActions(
      <Button 
        onClick={() => setShowCreateModal(true)} 
        className="bg-blue-600 hover:bg-blue-700 text-white flex items-center shadow-sm h-8 text-xs font-semibold"
      >
        <Plus className="w-3.5 h-3.5 mr-1.5" /> Create Business Card
      </Button>
    )
    return () => setHeaderActions(null)
  }, [setHeaderActions])

  const fetchCards = async () => {
    if (!workspaceId) return
    const token = localStorage.getItem("token")
    try {
      const [res, statsRes] = await Promise.all([
        fetch(`${import.meta.env.VITE_API_URL}/cards/workspace/${workspaceId}?page=1&limit=100`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`${import.meta.env.VITE_API_URL}/cards/workspace/${workspaceId}/stats`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ])
      if (res.ok) {
        const data = await res.json()
        setCards(data.items || [])
      }
      if (statsRes.ok) {
        const sData = await statsRes.json()
        setCardStats({
          total_cards: sData.total_cards ?? 0,
          total_scans: sData.total_scans ?? 0,
          unique_scans: sData.unique_scans ?? 0,
        })
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCards()
  }, [workspaceId])

  const handleCreateCard = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!workspaceId || newName.trim() === "" || newFirstName.trim() === "" || newLastName.trim() === "") return

    setCreating(true)
    const token = localStorage.getItem("token")
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/cards/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: newName.trim(),
          first_name: newFirstName.trim(),
          last_name: newLastName.trim(),
          title: newTitle.trim() || undefined,
          company: newCompany.trim() || undefined,
          workspace_id: workspaceId
        })
      })
      if (res.ok) {
        setShowCreateModal(false)
        setNewName("")
        setNewFirstName("")
        setNewLastName("")
        setNewTitle("")
        setNewCompany("")
        await fetchCards()
      } else {
        const errData = await res.json().catch(() => ({}))
        await appAlert(errData.detail || "Failed to create Digital Business Card.", { title: "Error", variant: "error" })
      }
    } catch (err: any) {
      console.error(err)
      await appAlert(err?.message || "Network error while creating Business Card.", { title: "Error", variant: "error" })
    } finally {
      setCreating(false)
    }
  }

  const copyToClipboard = (shortId: string, event: React.MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    const apiBase = (import.meta.env.VITE_API_URL || "").replace(/\/api\/v1\/?$/, "")
    const redirectUrl = `${apiBase || window.location.origin.replace("5173", "8000")}/cards/r/${shortId}`
    navigator.clipboard.writeText(redirectUrl)
    setCopiedId(shortId)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const filteredCards = cards.filter((c) => {
    const q = searchQuery.toLowerCase().trim()
    if (!q) return true
    return (
      c.name.toLowerCase().includes(q) ||
      `${c.first_name} ${c.last_name}`.toLowerCase().includes(q) ||
      (c.company || "").toLowerCase().includes(q) ||
      (c.title || "").toLowerCase().includes(q)
    )
  })

  if (loading) {
    return <div className="text-center py-12 text-slate-500">Loading Business Cards...</div>
  }

  const uniqueRatio = cardStats.total_scans > 0 ? Math.round((cardStats.unique_scans / cardStats.total_scans) * 100) : 0

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="shadow-xs border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Cards</CardTitle>
            <Contact className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{cardStats.total_cards || cards.length}</div>
            <p className="text-[11px] text-slate-500 mt-1">Digital business profiles</p>
          </CardContent>
        </Card>

        <Card className="shadow-xs border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Scans</CardTitle>
            <Activity className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{cardStats.total_scans}</div>
            <p className="text-[11px] text-slate-500 mt-1">Scans of all profile QR codes</p>
          </CardContent>
        </Card>

        <Card className="shadow-xs border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">Unique Scans</CardTitle>
            <Users className="w-4 h-4 text-indigo-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{cardStats.unique_scans}</div>
            <p className="text-[11px] text-slate-500 mt-1">Deduplicated visitor IPs</p>
          </CardContent>
        </Card>

        <Card className="shadow-xs border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-wider">Unique Scan Ratio</CardTitle>
            <Target className="w-4 h-4 text-violet-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{uniqueRatio}%</div>
            <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2">
              <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: `${uniqueRatio}%` }} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Toolbar: Search + Create */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search cards by name, company, or role..."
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
          size="sm"
          onClick={() => setShowCreateModal(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white h-9 text-xs font-semibold"
        >
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          Create Business Card
        </Button>
      </div>

      {filteredCards.length === 0 ? (
        <Card className="text-center py-16 border-dashed border-slate-200 bg-white">
          <CardContent className="flex flex-col items-center justify-center space-y-4">
            <div className="p-4 bg-slate-50 text-slate-400 rounded-full">
              <Contact className="w-10 h-10" />
            </div>
            <div>
              <CardTitle className="text-lg">
                {searchQuery ? "No matching Business Cards found" : "No Business Cards Yet"}
              </CardTitle>
              <CardDescription className="max-w-xs mx-auto mt-1">
                {searchQuery
                  ? "Try adjusting your search query."
                  : "Design custom contact profiles with logo attachments, download real vCard files, and track QR scanning actions."}
              </CardDescription>
            </div>
            {searchQuery ? (
              <Button variant="outline" size="sm" onClick={() => setSearchQuery("")} className="text-xs">
                Clear Search
              </Button>
            ) : (
              <Button 
                onClick={() => setShowCreateModal(true)} 
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                Create Your First Card
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCards.map((card) => {
            const cid = card.id || card._id

            return (
              <Card 
                key={cid}
                className="hover:shadow-md transition-shadow duration-200 border-slate-200 bg-white relative flex flex-col justify-between"
              >
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <div className="p-2 bg-blue-50 text-blue-600 rounded-lg shrink-0">
                      <Contact className="w-5 h-5" />
                    </div>
                    <button
                      onClick={(e) => copyToClipboard(card.short_id, e)}
                      className="p-1.5 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 transition-colors"
                      title="Copy short link"
                    >
                      {copiedId === card.short_id ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                  <div className="mt-3">
                    <CardTitle className="text-base font-semibold text-slate-900 line-clamp-1">
                      {card.first_name} {card.last_name}
                    </CardTitle>
                    <CardDescription className="text-xs font-semibold text-blue-600 flex items-center mt-1">
                      {card.name}
                    </CardDescription>
                    {(card.title || card.company) && (
                      <CardDescription className="text-xs text-slate-500 flex items-center mt-1 truncate">
                        <Briefcase className="w-3.5 h-3.5 mr-1 text-slate-400 shrink-0" />
                        <span className="truncate">{card.title} {card.company ? `@ ${card.company}` : ""}</span>
                      </CardDescription>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="pt-0 pb-4 space-y-3">
                  <div className="flex items-center text-[10px] text-slate-400 space-x-1.5">
                    <Calendar className="w-3 h-3" />
                    <span>Created {new Date(card.created_at).toLocaleDateString()}</span>
                  </div>
                  <div className="border-t border-slate-100 pt-3 flex justify-between items-center">
                    <span className="text-[10px] font-mono bg-slate-50 px-1.5 py-0.5 rounded text-slate-500">
                      /r/{card.short_id}
                    </span>
                    <Link
                      to={`/cards/${cid}`}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center"
                    >
                      View Details & Preview <ArrowUpRight className="w-3 h-3 ml-0.5" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Create Card Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-md w-full mx-4 overflow-hidden animate-in zoom-in-95 duration-200">
            <form onSubmit={handleCreateCard}>
              <div className="p-6 space-y-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Create Digital Business Card</h3>
                  <p className="text-xs text-slate-500 mt-1">DCollect will provide a unique wrapper link to track physical scans.</p>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Internal Card Name</label>
                    <Input 
                      required
                      placeholder="e.g. Sales Team - John Doe" 
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">First Name</label>
                      <Input 
                        required
                        placeholder="John" 
                        value={newFirstName}
                        onChange={(e) => setNewFirstName(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Last Name</label>
                      <Input 
                        required
                        placeholder="Doe" 
                        value={newLastName}
                        onChange={(e) => setNewLastName(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Job Title</label>
                      <Input 
                        placeholder="Tech Lead" 
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Company</label>
                      <Input 
                        placeholder="Acme Corp" 
                        value={newCompany}
                        onChange={(e) => setNewCompany(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 px-6 py-4 flex justify-end space-x-2 border-t border-slate-100">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={creating}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {creating ? "Creating..." : "Create Card"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
