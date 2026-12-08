import { useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2, AlertCircle } from "lucide-react"
import { appAlert } from "@/components/ui/popup"
import { BrandLogo } from "@/components/BrandLogo"
import { ThemeToggle } from "@/components/ThemeProvider"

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
    <div className="relative flex min-h-screen w-full items-center justify-center bg-linear-to-b from-slate-50 to-slate-100 p-4 dark:from-zinc-950 dark:to-black">
      <ThemeToggle className="absolute right-4 top-4" />
      <Card className="w-full max-w-sm rounded-2xl border border-border bg-card p-2 shadow-lg shadow-slate-200/50 dark:shadow-black/40">
        <CardHeader className="space-y-3 pb-6 text-center">
          <div className="mx-auto pt-1">
            <BrandLogo size="large" />
          </div>

          <div className="space-y-1">
            <CardTitle className="text-xl font-bold tracking-tight text-card-foreground">
              Sign in to your workspace
            </CardTitle>
            <CardDescription className="text-xs">
              Access your workspace and data collection suite
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-5 px-6 pb-6">
          {errorParam && (
            <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Sign In Failed</p>
                <p className="mt-0.5">{decodeURIComponent(errorParam)}</p>
              </div>
            </div>
          )}

          {/* Single Sign In Button */}
          <Button
            type="button"
            onClick={onDAuthLogin}
            disabled={dauthLoading}
            className="w-full h-12 bg-[#1d4ed8] hover:bg-[#1e40af] dark:hover:bg-[#2563eb] active:scale-[0.99] text-white flex items-center justify-center gap-2 rounded-xl font-semibold shadow-md transition-all cursor-pointer text-sm"
          >
            {dauthLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-white" />
            ) : null}
            <span>{dauthLoading ? "Signing in..." : "Sign In"}</span>
          </Button>

          {/* Legal / Terms of Service & Privacy Policy */}
          <p className="text-center text-[11px] leading-relaxed text-muted-foreground px-2">
            By signing in, you accept our{" "}
            <Link to="/terms" className="text-foreground underline underline-offset-2 hover:text-primary transition-colors">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link to="/privacy" className="text-foreground underline underline-offset-2 hover:text-primary transition-colors">
              Privacy Policy
            </Link>
            .
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
