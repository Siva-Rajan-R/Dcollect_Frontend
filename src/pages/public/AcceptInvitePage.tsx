import { useEffect, useState } from "react"
import { useParams, useNavigate, useSearchParams } from "react-router-dom"
import { CheckCircle2, XCircle, Clock, Loader2 } from "lucide-react"

const API = import.meta.env.VITE_API_URL

type State = "loading" | "accepted" | "already_accepted" | "expired" | "needs_register" | "error"

export default function AcceptInvitePage() {
  const { token } = useParams<{ token: string }>()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [state, setState] = useState<State>("loading")
  const [email, setEmail] = useState<string>("")

  useEffect(() => {
    // Check for redirect params from backend redirect
    const invite = searchParams.get("invite")
    const emailParam = searchParams.get("email")
    if (emailParam) setEmail(emailParam)

    if (invite === "accepted") { setState("accepted"); return }
    if (invite === "already_accepted") { setState("already_accepted"); return }
    if (invite === "expired") { setState("expired"); return }
    if (invite === "register") { setState("needs_register"); return }

    // Direct token access — call backend
    if (token) {
      // The backend will redirect; if we are here it means the token is in URL path
      // Navigate to backend accept endpoint; the redirect will bring user back
      window.location.href = `${API}/invitations/accept/${token}`
    }
  }, [token, searchParams])

  const goLogin = () => navigate("/login")
  const goRegister = () => navigate(`/login?register=true&email=${encodeURIComponent(email)}`)

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-6 text-center">
          <div className="inline-flex items-center justify-center gap-2 bg-white/95 px-3.5 py-2 rounded-xl shadow-xs mb-2.5">
            <img src="/dcollect-icon.png" alt="DCollect icon" className="w-7 h-7 object-contain" />
            <img src="/dcollect-wordmark.png" alt="DCollect" className="h-5 object-contain" />
          </div>
          <p className="text-blue-100 text-sm">Workspace Invitation</p>
        </div>

        <div className="p-8 text-center">
          {state === "loading" && (
            <>
              <Loader2 className="w-12 h-12 mx-auto text-blue-500 animate-spin mb-4" />
              <h2 className="text-lg font-bold text-slate-800">Processing Invitation…</h2>
              <p className="text-sm text-slate-400 mt-2">Please wait while we verify your invitation link.</p>
            </>
          )}

          {state === "accepted" && (
            <>
              <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
              </div>
              <h2 className="text-lg font-bold text-slate-800">Invitation Accepted!</h2>
              <p className="text-sm text-slate-500 mt-2">You have been added to the workspace. Sign in to get started.</p>
              <button onClick={goLogin} className="mt-6 w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition-colors">
                Go to Login
              </button>
            </>
          )}

          {state === "already_accepted" && (
            <>
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8 text-blue-600" />
              </div>
              <h2 className="text-lg font-bold text-slate-800">Already Accepted</h2>
              <p className="text-sm text-slate-500 mt-2">This invitation has already been accepted. You can sign in directly.</p>
              <button onClick={goLogin} className="mt-6 w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition-colors">
                Go to Login
              </button>
            </>
          )}

          {state === "expired" && (
            <>
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Clock className="w-8 h-8 text-red-500" />
              </div>
              <h2 className="text-lg font-bold text-slate-800">Invitation Expired</h2>
              <p className="text-sm text-slate-500 mt-2">
                This invitation link has expired (valid for 3 days). Please ask the workspace owner to resend the invitation.
              </p>
              {email && (
                <div className="mt-4 p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-500">
                  Email: <span className="font-semibold text-slate-700">{email}</span>
                </div>
              )}
              <button onClick={goLogin} className="mt-6 w-full py-3 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-xl transition-colors">
                Back to Login
              </button>
            </>
          )}

          {state === "needs_register" && (
            <>
              <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <XCircle className="w-8 h-8 text-amber-500" />
              </div>
              <h2 className="text-lg font-bold text-slate-800">Create Your Account</h2>
              <p className="text-sm text-slate-500 mt-2">
                You need to register with <strong>{email}</strong> first. After registering, ask the workspace owner to resend the invitation.
              </p>
              <button onClick={goRegister} className="mt-6 w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition-colors">
                Register Now
              </button>
              <button onClick={goLogin} className="mt-2 w-full py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold rounded-xl transition-colors text-sm">
                I already have an account
              </button>
            </>
          )}

          {state === "error" && (
            <>
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <XCircle className="w-8 h-8 text-red-500" />
              </div>
              <h2 className="text-lg font-bold text-slate-800">Invalid Invitation</h2>
              <p className="text-sm text-slate-500 mt-2">This invitation link is invalid or has already been used.</p>
              <button onClick={goLogin} className="mt-6 w-full py-3 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-xl transition-colors">
                Back to Login
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
