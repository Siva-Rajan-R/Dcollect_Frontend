import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2, ShieldCheck } from "lucide-react"
import { appAlert } from "@/components/ui/popup"

export default function RegisterPage() {
  const [dauthLoading, setDauthLoading] = useState(false)

  async function onDAuthLogin() {
    setDauthLoading(true)
    try {
      const redirectUri =
        import.meta.env.VITE_DAUTH_REDIRECT_URI ||
        `${window.location.origin}/auth/callback`

      const apiUrl = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1"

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

      const clientId =
        import.meta.env.VITE_DAUTH_CLIENT_ID ||
        "DAuth-FwDdJUzRGL0fGnjUKLWzLeAIlSpicaJEjRwrxZ24BOM"
      const dauthApi = import.meta.env.VITE_DAUTH_API_URL || "https://api.dauth.debuggerstechnologies.com"
      const directRes = await fetch(`${dauthApi}/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apikey: clientId, flow_type: "signup" })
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
      await appAlert(error.message || "Failed to initiate DAuth login.", { title: "Registration Error", variant: "error" })
      setDauthLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen w-screen items-center justify-center bg-gradient-to-b from-slate-50 to-slate-100 p-4">
      <Card className="w-full max-w-sm rounded-2xl border border-slate-200/90 bg-white p-2 shadow-lg shadow-slate-200/50">
        <CardHeader className="space-y-3 pb-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/25">
            <ShieldCheck className="h-6 w-6" />
          </div>

          <div className="space-y-1">
            <CardTitle className="text-2xl font-bold tracking-tight text-slate-900">
              Sign In
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Access your workspace and data collection suite
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-5 px-6 pb-6">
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

          <p className="text-center text-[11px] leading-relaxed text-slate-400 px-2">
            By signing up, you accept our{" "}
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
