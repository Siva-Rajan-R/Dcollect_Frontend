import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"

const emailSchema = z.object({
  email: z.string().email({ message: "Invalid email address." }),
})

const otpSchema = z.object({
  otp: z.string().length(6, { message: "OTP must be exactly 6 digits." }),
})

export default function LoginPage() {
  const [step, setStep] = useState<"email" | "otp">("email")
  const [userEmail, setUserEmail] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const navigate = useNavigate()

  const emailForm = useForm<z.infer<typeof emailSchema>>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: "" },
  })

  const otpForm = useForm<z.infer<typeof otpSchema>>({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: "" },
  })

  async function onRequestOtp(values: z.infer<typeof emailSchema>) {
    setIsLoading(true)
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/auth/request-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: values.email }),
      })

      if (!response.ok) {
        throw new Error("Failed to request OTP.")
      }

      setUserEmail(values.email)
      setStep("otp")
    } catch (error: any) {
      alert(error.message)
    } finally {
      setIsLoading(false)
    }
  }

  async function onVerifyOtp(values: z.infer<typeof otpSchema>) {
    setIsLoading(true)
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: userEmail, otp: values.otp }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.detail || "Invalid OTP.")
      }

      const data = await response.json()
      localStorage.setItem("token", data.access_token)
      navigate("/dashboard")
    } catch (error: any) {
      alert(error.message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex h-screen w-screen items-center justify-center bg-slate-50">
      <Card className="w-full max-w-md shadow-sm border-slate-200">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold tracking-tight text-center">
            {step === "email" ? "Sign in to DCollect" : "Enter OTP"}
          </CardTitle>
          <CardDescription className="text-center text-slate-500">
            {step === "email" 
              ? "Enter your email to receive a secure login code." 
              : `We sent a 6-digit code to ${userEmail}`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {step === "email" ? (
            <Form {...emailForm} key="email-form">
              <form onSubmit={emailForm.handleSubmit(onRequestOtp)} className="space-y-4">
                <FormField
                  control={emailForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input placeholder="name@company.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full bg-slate-900 hover:bg-slate-800 text-white" disabled={isLoading}>
                  {isLoading ? "Sending..." : "Send Login Code"}
                </Button>
              </form>
            </Form>
          ) : (
            <Form {...otpForm} key="otp-form">
              <form onSubmit={otpForm.handleSubmit(onVerifyOtp)} className="space-y-4">
                <FormField
                  control={otpForm.control}
                  name="otp"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>6-Digit Code</FormLabel>
                      <FormControl>
                        <Input placeholder="123456" maxLength={6} inputMode="numeric" pattern="[0-9]*" {...field} className="text-center tracking-widest text-lg" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full bg-slate-900 hover:bg-slate-800 text-white" disabled={isLoading}>
                  {isLoading ? "Verifying..." : "Verify & Sign In"}
                </Button>
                <Button 
                  type="button" 
                  variant="ghost" 
                  className="w-full text-slate-500" 
                  onClick={() => setStep("email")}
                  disabled={isLoading}
                >
                  Back to Email
                </Button>
              </form>
            </Form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
