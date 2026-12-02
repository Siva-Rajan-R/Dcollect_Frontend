import { useState } from "react"
import { useSearchParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2, AlertCircle } from "lucide-react"
import { appAlert } from "@/components/ui/popup"

export default function LoginPage() {
  const [dauthLoading, setDauthLoading] = useState(false)
  const [searchParams] = useSearchParams()
  const errorParam = searchParams.get("error")

  async function onDAuthLogin() {
    setDauthLoading(true)
    try {
      const redirectUri =
        import.meta.env.VITE_DAUTH_REDIRECT_URI ||
        `${window.location.origin}/auth/callback`

      const apiUrl = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1"

      // Attempt to fetch authorization URL from backend
      try {
        const response = await fetch(
          `${apiUrl}/auth/dauth/url?redirect_uri=${encodeURIComponent(redirectUri)}`
        )
        if (response.ok) {
          const data = await response.json()
          if (data.url) {
            window.location.href = data.url
            return
          }
        }
      } catch (err) {
        console.warn("Backend auth URL request failed, falling back to direct DAuth URL", err)
      }

      // Direct fallback to DAuth API
      const clientId =
        import.meta.env.VITE_DAUTH_CLIENT_ID ||
        "DAuth-FwDdJUzRGL0fGnjUKLWzLeAIlSpicaJEjRwrxZ24BOM"
      const dauthApi = import.meta.env.VITE_DAUTH_API_URL || "https://api.dauth.debuggerstechnologies.com"
      const directRes = await fetch(`${dauthApi}/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apikey: clientId, flow_type: "signin" })
      })
      if (directRes.ok) {
        const directData = await directRes.json()
        if (directData.signin_url) {
          window.location.href = directData.signin_url
          return
        }
      }
      throw new Error("Unable to establish connection to DAuth. Please try again.")
    } catch (error: any) {
      await appAlert(error.message || "Failed to initiate DAuth login.", { title: "Login Error", variant: "error" })
      setDauthLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen w-screen items-center justify-center bg-gradient-to-b from-slate-50 to-slate-100 p-4">
      <Card className="w-full max-w-sm rounded-2xl border border-slate-200/90 bg-white p-2 shadow-lg shadow-slate-200/50">
        <CardHeader className="space-y-3 pb-6 text-center">
          {/* Brand Logo */}
          <div className="mx-auto flex items-center justify-center gap-2.5 pt-1">
            <img
              src="/dcollect-icon.png"
              alt="DCollect icon"
              className="h-10 w-10 object-contain"
            />
            <img
              src="/dcollect-wordmark.png"
              alt="DCollect"
              className="h-6 object-contain"
            />
          </div>

          <div className="space-y-1">
            <CardTitle className="text-xl font-bold tracking-tight text-slate-900">
              Sign in to your workspace
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Access your workspace and data collection suite
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-5 px-6 pb-6">
          {errorParam && (
            <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
              <div>
                <p className="font-semibold">Sign In Failed</p>
                <p className="text-red-700 mt-0.5">{decodeURIComponent(errorParam)}</p>
              </div>
            </div>
          )}

          {/* Single Sign In Button */}
          <Button
            type="button"
            onClick={onDAuthLogin}
            disabled={dauthLoading}
            className="w-full h-12 bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white flex items-center justify-center gap-2 rounded-xl font-semibold shadow-md transition-all cursor-pointer text-sm"
          >
            {dauthLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-white" />
            ) : null}
            <span>{dauthLoading ? "Signing in..." : "Sign In"}</span>
          </Button>

          {/* Legal / Terms of Service & Privacy Policy */}
          <p className="text-center text-[11px] leading-relaxed text-slate-400 px-2">
            By signing in, you accept our{" "}
            <a href="#terms" onClick={(e) => e.preventDefault()} className="text-slate-600 underline underline-offset-2 hover:text-slate-900 transition-colors">
              Terms of Service
            </a>{" "}
            and{" "}
            <a href="#privacy" onClick={(e) => e.preventDefault()} className="text-slate-600 underline underline-offset-2 hover:text-slate-900 transition-colors">
              Privacy Policy
            </a>
            .
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
