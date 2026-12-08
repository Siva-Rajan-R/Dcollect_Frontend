import { useEffect, useState } from "react"
import { useOutletContext } from "react-router-dom"
import { appConfirm } from "@/components/ui/popup"
import {
  Users, UserPlus, Trash2, Shield, Mail, Clock, CheckCircle2,
  XCircle, RefreshCw, Send, Info, Lock,
  ChevronDown, ChevronUp, Save, AlertCircle, UserCheck
} from "lucide-react"

const API = import.meta.env.VITE_API_URL

const SERVICES = [
  { key: "forms",     label: "Forms" },
  { key: "qrcodes",   label: "QR Codes" },
  { key: "cards",     label: "Business Cards" },
  { key: "invoices",  label: "Sales & Invoices" },
  { key: "emails",    label: "Email Automation" },
  { key: "tasks",     label: "Tasks Manager" },
  { key: "documents", label: "Documentation" },
  { key: "assets",    label: "Assets" },
  { key: "settings",  label: "Settings" },
]

const STATUS_CFG: Record<string, { label: string; cls: string; dot: string }> = {
  pending:  { label: "Pending",  cls: "text-amber-700 bg-amber-50 border-amber-200",       dot: "bg-amber-400" },
  accepted: { label: "Accepted", cls: "text-emerald-700 bg-emerald-50 border-emerald-200", dot: "bg-emerald-500" },
  expired:  { label: "Expired",  cls: "text-red-600 bg-red-50 border-red-200",             dot: "bg-red-400" },
}

const PERM_CFG: Record<string, { label: string; cls: string }> = {
  write: { label: "Write", cls: "text-emerald-700 bg-emerald-50 border-emerald-200" },
  read:  { label: "Read",  cls: "text-blue-700 bg-blue-50 border-blue-200" },
  none:  { label: "—",     cls: "text-slate-400 bg-slate-50 border-slate-200" },
}

function defaultPerms(preset = "read") {
  return Object.fromEntries(SERVICES.map(s => [s.key, preset]))
}

/* ── Compact radio-dot permission grid ──────────────────────────────────────
   Renders a table: rows = services, cols = None | Read | Write
   No wrapping issues regardless of container width.
   ─────────────────────────────────────────────────────────────────────────── */
const COL_CFG = [
  { value: "none",  label: "None",  dot: "bg-slate-400",   ring: "ring-slate-400",   text: "text-slate-500" },
  { value: "read",  label: "Read",  dot: "bg-blue-500",    ring: "ring-blue-500",    text: "text-blue-600" },
  { value: "write", label: "Write", dot: "bg-emerald-500", ring: "ring-emerald-500", text: "text-emerald-700" },
]

function PermGrid({
  perms, onChange, onSetAll
}: {
  perms: Record<string, string>
  onChange: (key: string, val: string) => void
  onSetAll: (val: string) => void
}) {
  return (
    <div className="w-full">
      {/* Header row */}
      <div className="grid grid-cols-[1fr_48px_48px_52px] gap-x-1 items-center px-2 pb-1 border-b border-slate-200 mb-1">
        <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Service</span>
        {COL_CFG.map(col => (
          <button
            key={col.value}
            type="button"
            onClick={() => onSetAll(col.value)}
            className={`text-[10px] font-extrabold text-center ${col.text} hover:underline transition-colors`}
            title={`Set all to ${col.label}`}
          >
            {col.label}
          </button>
        ))}
      </div>
      {/* Service rows */}
      {SERVICES.map(svc => {
        const current = perms[svc.key] || "none"
        return (
          <div
            key={svc.key}
            className="grid grid-cols-[1fr_48px_48px_52px] gap-x-1 items-center px-2 py-2 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <span className="text-xs font-semibold text-slate-700 truncate">{svc.label}</span>
            {COL_CFG.map(col => {
              const active = current === col.value
              return (
                <button
                  key={col.value}
                  type="button"
                  onClick={() => onChange(svc.key, col.value)}
                  className="flex items-center justify-center"
                  title={col.label}
                >
                  <span className={`w-4 h-4 rounded-full border-2 transition-all flex items-center justify-center ${
                    active
                      ? `${col.dot} border-transparent`
                      : "bg-white border-slate-300 hover:border-slate-400"
                  }`}>
                    {active && <span className="w-1.5 h-1.5 rounded-full bg-white block" />}
                  </span>
                </button>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}

function PermChips({ perms }: { perms: Record<string, string> }) {
  if (!perms || Object.keys(perms).length === 0) return null
  return (
    <div className="flex flex-wrap gap-1 mt-2">
      {SERVICES.map(s => {
        const p = perms[s.key] || "none"
        const cfg = PERM_CFG[p] || PERM_CFG.none
        return (
          <span key={s.key} className={`inline-flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded-md border ${cfg.cls}`}>
            {s.label.split(" ")[0]}<span className="mx-0.5 opacity-40">·</span>{cfg.label}
          </span>
        )
      })}
    </div>
  )
}



function InlinePermEditor({ member, workspaceId, token, onDone, onClose }: {
  member: any; workspaceId: string; token: string | null; onDone: () => void; onClose: () => void
}) {
  const [perms, setPerms] = useState<Record<string, string>>({ ...defaultPerms("none"), ...member.service_permissions })
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const save = async () => {
    setSaving(true); setErr(null)
    try {
      const res = await fetch(`${API}/workspaces/${workspaceId}/members/${member.user_id}/permissions`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ service_permissions: perms }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || "Failed to update")
      onDone()
    } catch (e: any) { setErr(e.message) }
    finally { setSaving(false) }
  }

  return (
    <div className="mt-2 bg-blue-50/40 border border-blue-200 rounded-xl p-4">
      <p className="text-xs font-bold text-blue-800 flex items-center gap-1.5 mb-3">
        <Lock className="w-3.5 h-3.5" />Editing Permissions — {member.name}
      </p>
      <PermGrid
        perms={perms}
        onChange={(key, val) => setPerms(p => ({ ...p, [key]: val }))}
        onSetAll={v => setPerms(defaultPerms(v))}
      />
      {err && <p className="text-xs text-red-600 flex items-center gap-1.5 mt-2"><AlertCircle className="w-3.5 h-3.5" />{err}</p>}
      <div className="flex gap-2 pt-3">
        <button onClick={save} disabled={saving}
          className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold rounded-lg transition-colors">
          <Save className="w-3.5 h-3.5" />{saving ? "Saving…" : "Save Changes"}
        </button>
        <button onClick={onClose}
          className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-bold rounded-lg transition-colors">
          Cancel
        </button>
      </div>
    </div>
  )
}

interface Member { user_id: string; name: string; email: string; role: string; joined_at: string; service_permissions: Record<string, string> }
interface Invitation { id: string; email: string; status: string; service_permissions: Record<string, string>; invited_by_name: string; created_at: string; expires_at: string; accepted_at: string | null; email_sent: boolean; is_registered?: boolean }

export default function MembersPage() {
  const { setHeaderActions } = useOutletContext<any>()
  const [tab, setTab] = useState<"members" | "invitations">("members")
  const [members, setMembers] = useState<Member[]>([])
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [editingUserId, setEditingUserId] = useState<string | null>(null)

  const [email, setEmail] = useState("")
  const [perms, setPerms] = useState<Record<string, string>>(defaultPerms("read"))
  const [inviting, setInviting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [warning, setWarning] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [acceptUrl, setAcceptUrl] = useState<string | null>(null)

  const workspaceId = localStorage.getItem("workspaceId")
  const token = localStorage.getItem("token")

  async function fetchAll() {
    if (!workspaceId) return
    setLoading(true)
    try {
      const [uRes, mRes, iRes] = await Promise.all([
        fetch(`${API}/auth/me`, { method: "POST", headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API}/workspaces/${workspaceId}/members`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API}/invitations/workspace/${workspaceId}`, { headers: { Authorization: `Bearer ${token}` } }),
      ])
      if (uRes.ok) setCurrentUser(await uRes.json())
      if (mRes.ok) setMembers(await mRes.json())
      if (iRes.ok) setInvitations(await iRes.json())
    } finally { setLoading(false) }
  }

  useEffect(() => { fetchAll() }, [workspaceId])

  const currentUserId = currentUser?.id || currentUser?._id
  const isOwner = members.find(m => String(m.user_id) === String(currentUserId))?.role?.toLowerCase() === "owner"
  const pendingCount = invitations.filter(i => i.status === "pending").length

  // Inject tab switcher into the top header bar
  useEffect(() => {
    setHeaderActions(
      <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1">
        {[
          { key: "members",     label: "Members",     badge: members.length, warn: false },
          { key: "invitations", label: "Invitations", badge: pendingCount,   warn: pendingCount > 0 },
        ].map(t => (
          <button key={t.key} onClick={() => setTab(t.key as any)}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
              tab === t.key ? "bg-white shadow-sm text-slate-900" : "text-slate-500 hover:text-slate-800"
            }`}>
            {t.label}
            <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-full min-w-[18px] text-center ${
              t.warn ? "bg-amber-400 text-white" : "bg-slate-200 text-slate-500"
            }`}>{t.badge}</span>
          </button>
        ))}
      </div>
    )
    return () => setHeaderActions(null)
  }, [tab, members.length, pendingCount, setHeaderActions])

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return
    setInviting(true); setError(null); setWarning(null); setSuccess(null); setAcceptUrl(null)
    try {
      const res = await fetch(`${API}/invitations/workspace/${workspaceId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          email,
          service_permissions: perms,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || "Failed to invite")
      if (data.email_sent) {
        setSuccess(data.message || `✓ Invitation email sent to ${email}!`)
      } else {
        setWarning(data.message || "Invitation created, but the email could not be sent. Share the invite link below.")
      }
      if (data.accept_url) setAcceptUrl(data.accept_url)
      setEmail(""); setPerms(defaultPerms("read"))
      fetchAll(); setTab("invitations")
    } catch (err: any) { setError(err.message) }
    finally { setInviting(false) }
  }

  const handleRemove = async (userId: string) => {
    if (!(await appConfirm("Remove this member from the workspace?", { title: "Remove Member", confirmText: "Remove" }))) return
    await fetch(`${API}/workspaces/${workspaceId}/members/${userId}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } })
    fetchAll()
  }

  const handleResend = async (invId: string) => {
    setError(null); setWarning(null); setSuccess(null); setAcceptUrl(null)
    try {
      const res = await fetch(`${API}/invitations/${invId}/resend`, { method: "POST", headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || "Failed to resend")
      if (data.email_sent) {
        setSuccess(data.message || "✓ Invitation email resent!")
      } else {
        setWarning(data.message || "Invitation link updated, but the email could not be sent. Share the invite link below.")
      }
      if (data.accept_url) setAcceptUrl(data.accept_url)
      fetchAll()
    } catch (err: any) { setError(err.message) }
  }

  const handleCancelInvite = async (invId: string) => {
    if (!(await appConfirm("Cancel this invitation?", { title: "Cancel Invitation", confirmText: "Cancel Invite" }))) return
    await fetch(`${API}/invitations/${invId}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } })
    fetchAll()
  }

  if (loading) return (
    <div className="flex items-center justify-center h-52 text-slate-400">
      <div className="text-center space-y-2">
        <div className="w-7 h-7 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm">Loading workspace…</p>
      </div>
    </div>
  )

  return (
    /* Full height container — left scrolls, right sticks */
    <div className="flex gap-5 h-full min-h-0" style={{ height: "calc(100vh - 112px)" }}>

      {/* ── LEFT: scrollable list area ── */}
      <div className="flex-1 overflow-y-auto min-w-0 space-y-4 pr-1">

        {/* Alerts */}
        {error && (
          <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
            <XCircle className="w-4 h-4 shrink-0" />{error}
            <button onClick={() => setError(null)} className="ml-auto text-red-400 hover:text-red-600"><XCircle className="w-4 h-4" /></button>
          </div>
        )}
        {warning && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800">
              <AlertCircle className="w-4 h-4 shrink-0" />{warning}
              <button onClick={() => setWarning(null)} className="ml-auto text-amber-500 hover:text-amber-700"><XCircle className="w-4 h-4" /></button>
            </div>
            {acceptUrl && (
              <div className="flex items-center gap-3 p-3 bg-blue-50 border border-blue-200 rounded-xl">
                <Info className="w-4 h-4 text-blue-600 shrink-0" />
                <input readOnly value={acceptUrl} className="flex-1 text-xs font-mono text-slate-700 bg-transparent outline-none truncate" />
                <button onClick={() => navigator.clipboard.writeText(acceptUrl)}
                  className="shrink-0 text-xs font-bold text-blue-600 hover:text-blue-800 px-2.5 py-1 bg-blue-100 hover:bg-blue-200 rounded-lg transition-colors">
                  Copy
                </button>
              </div>
            )}
          </div>
        )}
        {success && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-700">
              <CheckCircle2 className="w-4 h-4 shrink-0" />{success}
              <button onClick={() => setSuccess(null)} className="ml-auto text-emerald-400 hover:text-emerald-600"><XCircle className="w-4 h-4" /></button>
            </div>
            {acceptUrl && (
              <div className="flex items-center gap-3 p-3 bg-blue-50 border border-blue-200 rounded-xl">
                <Info className="w-4 h-4 text-blue-600 shrink-0" />
                <input readOnly value={acceptUrl} className="flex-1 text-xs font-mono text-slate-700 bg-transparent outline-none truncate" />
                <button onClick={() => navigator.clipboard.writeText(acceptUrl)}
                  className="shrink-0 text-xs font-bold text-blue-600 hover:text-blue-800 px-2.5 py-1 bg-blue-100 hover:bg-blue-200 rounded-lg transition-colors">
                  Copy
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── MEMBERS TAB ── */}
        {tab === "members" && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Active Members</h2>
                <p className="text-xs text-slate-400 mt-0.5">{members.length} user{members.length !== 1 ? "s" : ""} with active workspace access</p>
              </div>
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-500 bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-lg">
                <Users className="w-3.5 h-3.5" />{members.length}
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {members.map(m => {
                const isEditing = editingUserId === m.user_id
                const isMe = m.user_id === currentUserId
                const isOwnerRow = m.role === "Owner"
                return (
                  <div key={m.user_id} className={`transition-colors ${isEditing ? "bg-blue-50/20" : ""}`}>
                    <div className={`px-5 py-4 ${!isEditing ? "hover:bg-slate-50/60" : ""}`}>
                      <div className="flex items-center justify-between gap-3">
                        {/* Avatar */}
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
                            {m.name[0]?.toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-800 flex items-center gap-1.5 flex-wrap">
                              {m.name}
                              {isMe && <span className="text-[9px] font-extrabold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">You</span>}
                            </p>
                            <p className="text-xs text-slate-400 flex items-center gap-1 truncate mt-0.5">
                              <Mail className="w-3 h-3 shrink-0" />{m.email}
                            </p>
                          </div>
                        </div>
                        {/* Actions */}
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 bg-slate-50 border border-slate-200 px-2 py-1 rounded-lg">
                            <Shield className="w-3 h-3 text-slate-400" />{m.role}
                          </span>
                          {isOwner && !isMe && !isOwnerRow && (
                            <>
                              <button
                                onClick={() => setEditingUserId(isEditing ? null : m.user_id)}
                                className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-lg border transition-colors ${
                                  isEditing ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-600 border-slate-200 hover:border-blue-300 hover:text-blue-600"
                                }`} title="Edit permissions">
                                <Lock className="w-3 h-3" />
                                {isEditing ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                              </button>
                              <button onClick={() => handleRemove(m.user_id)}
                                className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg border border-transparent hover:border-red-100 transition-colors"
                                title="Remove member">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                      {/* Permission chips */}
                      {!isOwnerRow && !isEditing && <PermChips perms={m.service_permissions} />}
                    </div>
                    {isEditing && (
                      <div className="px-5 pb-4">
                        <InlinePermEditor member={m} workspaceId={workspaceId!} token={token}
                          onDone={() => { setEditingUserId(null); fetchAll() }}
                          onClose={() => setEditingUserId(null)} />
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* ── INVITATIONS TAB ── */}
        {tab === "invitations" && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Sent Invitations</h2>
                <p className="text-xs text-slate-400 mt-0.5">All invitation links — pending, accepted, expired</p>
              </div>
              {pendingCount > 0 && (
                <span className="text-xs font-extrabold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                  {pendingCount} Awaiting
                </span>
              )}
            </div>

            {invitations.length === 0 ? (
              <div className="py-16 text-center">
                <Send className="w-9 h-9 mx-auto text-slate-200 mb-3" />
                <p className="text-sm font-semibold text-slate-400">No invitations sent yet</p>
                <p className="text-xs text-slate-300 mt-1">Use the invite panel to add collaborators</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {invitations.map(inv => {
                  const st = STATUS_CFG[inv.status] || STATUS_CFG.pending
                  return (
                    <div key={inv.id} className="px-5 py-4 hover:bg-slate-50/50 transition-colors">
                      <div className="flex items-start gap-3 justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-slate-800">{inv.email}</span>
                            <span className={`inline-flex items-center gap-1.5 text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${st.cls}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${st.dot} shrink-0`} />
                              {st.label}
                            </span>
                            {inv.is_registered && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-violet-700 bg-violet-50 border border-violet-200 px-1.5 py-0.5 rounded-full">
                                <UserCheck className="w-2.5 h-2.5" />Registered
                              </span>
                            )}
                            {!inv.email_sent && inv.status === "pending" && (
                              <span className="text-[10px] font-semibold text-slate-400 bg-slate-50 border border-slate-200 px-1.5 py-0.5 rounded-md">Link only</span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5">
                            Invited by <span className="font-semibold text-slate-600">{inv.invited_by_name}</span>
                            {" · "}{new Date(inv.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                          </p>
                          {inv.status === "pending" && (
                            <p className="text-xs text-amber-600 mt-0.5 flex items-center gap-1">
                              <Clock className="w-3 h-3" />Expires {new Date(inv.expires_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                            </p>
                          )}
                          {inv.status === "accepted" && inv.accepted_at && (
                            <p className="text-xs text-emerald-600 mt-0.5 flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />Accepted {new Date(inv.accepted_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                            </p>
                          )}
                          <PermChips perms={inv.service_permissions} />
                        </div>
                        {isOwner && inv.status !== "accepted" && (
                          <div className="flex items-center gap-2 shrink-0 mt-0.5">
                            <button onClick={() => handleResend(inv.id)}
                              className="flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:bg-blue-50 px-2.5 py-1.5 rounded-lg border border-blue-200 transition-colors">
                              <RefreshCw className="w-3 h-3" />Resend
                            </button>
                            <button onClick={() => handleCancelInvite(inv.id)}
                              className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg border border-transparent hover:border-red-100 transition-colors"
                              title="Cancel">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

      </div>

      {/* ── RIGHT: fixed invite panel ── */}
      <div className="w-80 shrink-0 sticky top-0 self-start h-fit">
        {isOwner ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 bg-gradient-to-br from-blue-600 to-indigo-600">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <UserPlus className="w-4 h-4" />Invite Collaborator
              </h2>
              <p className="text-xs text-blue-200 mt-0.5">An invite link will be sent to their email</p>
            </div>

            <form onSubmit={handleInvite} className="p-4 space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="invite-email" className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Email Address</label>
                <input id="invite-email" type="email" required placeholder="collaborator@example.com"
                  value={email} onChange={e => setEmail(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-400/40 focus:border-blue-400 transition" />
                <p className="text-[10px] text-slate-400">Works for registered and new users — both receive a link to accept.</p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                    <Lock className="w-3 h-3" />Service Access
                  </label>
                </div>
                <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/50">
                  <PermGrid
                    perms={perms}
                    onChange={(key, val) => setPerms(p => ({ ...p, [key]: val }))}
                    onSetAll={v => setPerms(defaultPerms(v))}
                  />
                </div>
              </div>

              <button type="submit" disabled={inviting}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-bold rounded-xl transition-colors">
                <Send className="w-4 h-4" />
                {inviting ? "Sending…" : "Send Invitation"}
              </button>
            </form>
          </div>
        ) : (
          <div className="bg-slate-50 rounded-2xl border border-slate-200 p-8 text-center">
            <Shield className="w-10 h-10 mx-auto mb-3 text-slate-200" />
            <p className="text-sm font-bold text-slate-500">Owner Only</p>
            <p className="text-xs text-slate-400 mt-1">Only workspace Owners can invite or manage members.</p>
          </div>
        )}
      </div>

    </div>
  )
}
