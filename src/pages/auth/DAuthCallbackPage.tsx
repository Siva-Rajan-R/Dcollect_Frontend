import { useEffect, useState, useRef } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Loader2, ShieldCheck, AlertCircle } from "lucide-react"

export default function DAuthCallbackPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading")
  const [errorMessage, setErrorMessage] = useState<string>("")
  const exchangeAttemptedRef = useRef(false)

  useEffect(() => {
    // Prevent React 18 / 19 strict mode double-firing the one-time authorization code
    if (exchangeAttemptedRef.current) return
    exchangeAttemptedRef.current = true

    const token = searchParams.get("token")
    const tokenId = searchParams.get("token_id") || searchParams.get("code")
    const error = searchParams.get("error")
    const errorDescription = searchParams.get("error_description")

    if (error) {
      setStatus("error")
      setErrorMessage(errorDescription || error || "Authentication denied or cancelled.")
      return
    }

    if (token) {
      // Backend direct redirect flow completed
      localStorage.setItem("token", token)
      setStatus("success")
      // Immediate clean window redirect to reload dashboard with fresh token
      window.location.replace("/dashboard")
      return
    }

    if (tokenId) {
      // DAuth token_id exchange flow
      const exchangeCode = async () => {
        try {
          const redirectUri =
            import.meta.env.VITE_DAUTH_REDIRECT_URI ||
            `${window.location.origin}/auth/callback`

          const apiUrl = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1"
          const res = await fetch(`${apiUrl}/auth/dauth/callback`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              token_id: tokenId,
              code: tokenId,
              redirect_uri: redirectUri,
            }),
          })

          const data = await res.json().catch(() => ({}))

          if (!res.ok) {
            throw new Error(data.detail || "Failed to exchange DAuth authorization code.")
          }

          if (!data.access_token) {
            throw new Error("No access token received from authentication service.")
          }

          localStorage.setItem("token", data.access_token)
          setStatus("success")
          window.location.replace("/dashboard")
        } catch (err: any) {
          setStatus("error")
          setErrorMessage(err.message || "An unexpected error occurred during sign-in.")
        }
      }

      exchangeCode()
      return
    }

    // No code or token provided
    setStatus("error")
    setErrorMessage("Missing authorization code in redirect callback.")
  }, [searchParams, navigate])

  return (
    <div className="theme-surface flex min-h-screen w-full items-center justify-center bg-slate-50 p-4">
      <Card className="w-full max-w-md shadow-sm border-slate-200">
        <CardHeader className="text-center space-y-2">
          {status === "loading" && (
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          )}
          {status === "success" && (
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <ShieldCheck className="h-6 w-6" />
            </div>
          )}
          {status === "success" && (
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <ShieldCheck className="h-6 w-6" />
            </div>
          )}

        {status === "error" && (
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <AlertCircle className="h-6 w-6" />
            </div>
          )}

          <CardTitle className="text-xl font-bold tracking-tight text-slate-900">
            {status === "loading" && "Authenticating with DAuth..."}
            {status === "success" && "Sign In Successful!"}
            {status === "error" && "Authentication Failed"}
          </CardTitle>

          <CardDescription className="text-slate-500">
            {status === "loading" && "Exchanging secure credentials and loading your workspace..."}
            {status === "success" && "Redirecting to your dashboard..."}
            {status === "error" && errorMessage}
          </CardDescription>
        </CardHeader>

        {status === "success" && (
          <CardContent className="space-y-3">
            <Button
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium"
              onClick={() => window.location.replace("/dashboard")}
            >
              Go to Dashboard &rarr;
            </Button>
          </CardContent>
        )}

        {status === "error" && (
          <CardContent className="space-y-3">
            <Button
              className="w-full bg-slate-900 hover:bg-slate-800 text-white"
              onClick={() => navigate("/login", { replace: true })}
            >
              Back to Sign In
            </Button>
          </CardContent>
        )}
      </Card>
    </div>
  )
}
