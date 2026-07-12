import { useEffect, useState, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { CustomSelect } from "@/components/ui/select"
import { User, Shield, LogOut, Check, Save, QrCode } from "lucide-react"
import QRCodeStyling from "qr-code-styling"

export default function SettingsPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState("")
  const [workspaceName, setWorkspaceName] = useState("")
  const [loading, setLoading] = useState(true)
  const [savingWs, setSavingWs] = useState(false)
  const [successMsg, setSuccessMsg] = useState("")
  const [settingsTab, setSettingsTab] = useState<"account" | "qr">("account")

  // QR Code styling states
  const [qrDotsColor, setQrDotsColor] = useState("#2563eb")
  const [qrDotsType, setQrDotsType] = useState("rounded")
  const [qrCornersColor, setQrCornersColor] = useState("#1e40af")
  const [qrCornersType, setQrCornersType] = useState("extra-rounded")
  const [qrBgColor, setQrBgColor] = useState("#ffffff")
  const [savingQr, setSavingQr] = useState(false)
  const [qrSuccessMsg, setQrSuccessMsg] = useState("")

  const workspaceId = localStorage.getItem("workspaceId")
  const previewQrRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    async function loadSettings() {
      const token = localStorage.getItem("token")
      if (!token) {
        navigate("/login")
        return
      }

      try {
        // 1. Fetch User Info
        const userRes = await fetch(`${import.meta.env.VITE_API_URL}/auth/me`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` }
        })
        if (userRes.ok) {
          const userData = await userRes.json()
          setEmail(userData.email)
        }

        // 2. Fetch Workspace Info
        if (workspaceId) {
          const wsRes = await fetch(`${import.meta.env.VITE_API_URL}/workspaces/${workspaceId}`, {
            headers: { Authorization: `Bearer ${token}` }
          })
          if (wsRes.ok) {
            const wsData = await wsRes.json()
            setWorkspaceName(wsData.name)
            
            const qrSettings = wsData.settings?.qr_code || {}
            setQrDotsColor(qrSettings.dots_color || "#2563eb")
            setQrDotsType(qrSettings.dots_type || "rounded")
            setQrCornersColor(qrSettings.corners_color || "#1e40af")
            setQrCornersType(qrSettings.corners_type || "extra-rounded")
            setQrBgColor(qrSettings.bg_color || "#ffffff")
          }
        }
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    loadSettings()
  }, [workspaceId, navigate])

  // Live QR Code preview renderer
  useEffect(() => {
    if (loading) return
    const qrCode = new QRCodeStyling({
      width: 140,
      height: 140,
      type: "svg",
      data: "https://dcollect.co",
      dotsOptions: {
        color: qrDotsColor,
        type: qrDotsType as any
      },
      cornersSquareOptions: {
        color: qrCornersColor,
        type: qrCornersType as any
      },
      backgroundOptions: {
        color: qrBgColor
      }
    })
    
    if (previewQrRef.current) {
      previewQrRef.current.innerHTML = ""
      qrCode.append(previewQrRef.current)
    }
  }, [qrDotsColor, qrDotsType, qrCornersColor, qrCornersType, qrBgColor, loading])

  const handleUpdateQrSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!workspaceId) return
    setSavingQr(true)
    setQrSuccessMsg("")
    try {
      const token = localStorage.getItem("token")
      
      const currentWsRes = await fetch(`${import.meta.env.VITE_API_URL}/workspaces/${workspaceId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      let currentSettings = {}
      if (currentWsRes.ok) {
        const currentWsData = await currentWsRes.json()
        currentSettings = currentWsData.settings || {}
      }

      const updatedSettings = {
        ...currentSettings,
        qr_code: {
          dots_color: qrDotsColor,
          dots_type: qrDotsType,
          corners_color: qrCornersColor,
          corners_type: qrCornersType,
          bg_color: qrBgColor
        }
      }

      const res = await fetch(`${import.meta.env.VITE_API_URL}/workspaces/${workspaceId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: workspaceName.trim(),
          settings: updatedSettings
        })
      })

      if (!res.ok) throw new Error("Failed to update QR settings")
      setQrSuccessMsg("QR Code design saved successfully!")
    } catch (err) {
      console.error(err)
      alert("Failed to save QR Code design.")
    } finally {
      setSavingQr(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem("token")
    localStorage.removeItem("workspaceId")
    navigate("/login")
  }

  if (loading) {
    return <div className="text-center py-12 text-slate-500">Loading settings...</div>
  }

  return (
    <div className="space-y-6 max-w-4xl">

      <div className="grid gap-6 md:grid-cols-3">
        {/* Navigation Sidebar */}
        <div className="space-y-1">
          <button 
            onClick={() => setSettingsTab("account")}
            className={`w-full text-left px-3 py-2 text-sm font-semibold rounded-md transition-colors ${
              settingsTab === "account" 
                ? "bg-blue-50 text-blue-700" 
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 bg-transparent"
            }`}
          >
            Account & Workspace
          </button>
          <button 
            onClick={() => setSettingsTab("qr")}
            className={`w-full text-left px-3 py-2 text-sm font-semibold rounded-md transition-colors ${
              settingsTab === "qr" 
                ? "bg-blue-50 text-blue-700" 
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 bg-transparent"
            }`}
          >
            QR Code Settings
          </button>
        </div>

        {/* Settings Panel */}
        <div className="md:col-span-2 space-y-6">
          {settingsTab === "account" && (
            <>
              {/* User Profile */}
              <Card className="shadow-sm border-slate-200 bg-white">
                <CardHeader className="flex flex-row items-center space-x-3 pb-3">
                  <div className="p-2 bg-slate-100 rounded-lg text-slate-500">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-semibold">User Profile</CardTitle>
                    <CardDescription>Your personal account details.</CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Email Address</label>
                    <Input readOnly value={email} className="bg-slate-50 border-slate-200 text-slate-500 cursor-not-allowed" />
                  </div>
                </CardContent>
              </Card>

              {/* Workspace Settings */}
              {workspaceId && (
                <Card className="shadow-sm border-slate-200 bg-white">
                  <CardHeader className="flex flex-row items-center space-x-3 pb-3">
                    <div className="p-2 bg-slate-100 rounded-lg text-slate-500">
                      <Shield className="w-5 h-5" />
                    </div>
                    <div>
                      <CardTitle className="text-base font-semibold">Workspace Settings</CardTitle>
                      <CardDescription>Manage workspace details.</CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <form onSubmit={async (e) => {
                      e.preventDefault()
                      if (workspaceName.trim() === "") return
                      setSavingWs(true)
                      setSuccessMsg("")
                      try {
                        const token = localStorage.getItem("token")
                        const res = await fetch(`${import.meta.env.VITE_API_URL}/workspaces/${workspaceId}`, {
                          method: "PUT",
                          headers: {
                            "Content-Type": "application/json",
                            Authorization: `Bearer ${token}`
                          },
                          body: JSON.stringify({
                            name: workspaceName.trim()
                          })
                        })
                        if (!res.ok) throw new Error("Failed to update workspace")
                        setSuccessMsg("Workspace renamed successfully!")
                      } catch (err) {
                        console.error(err)
                        alert("Failed to update workspace name.")
                      } finally {
                        setSavingWs(false)
                      }
                    }} className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Workspace Name</label>
                        <Input 
                          value={workspaceName} 
                          onChange={(e) => setWorkspaceName(e.target.value)}
                          className="border-slate-200" 
                        />
                      </div>
                      {successMsg && (
                        <p className="text-sm text-emerald-600 font-semibold flex items-center">
                          <Check className="w-4 h-4 mr-1" /> {successMsg}
                        </p>
                      )}
                      <Button 
                        type="submit" 
                        disabled={savingWs} 
                        className="bg-blue-600 hover:bg-blue-700 text-white flex items-center"
                      >
                        <Save className="w-4 h-4 mr-2" />
                        {savingWs ? "Saving..." : "Save Workspace Name"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              )}

              {/* Danger Zone / Logout */}
              <Card className="shadow-sm border-red-100 bg-red-50/10">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base font-semibold text-red-900">Session Management</CardTitle>
                  <CardDescription>Logout of DCollect on this device.</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button 
                    onClick={handleLogout} 
                    className="bg-red-600 hover:bg-red-700 text-white flex items-center"
                  >
                    <LogOut className="w-4 h-4 mr-2" /> Logout
                  </Button>
                </CardContent>
              </Card>
            </>
          )}

          {settingsTab === "qr" && workspaceId && (
            <Card className="shadow-sm border-slate-200 bg-white">
              <CardHeader className="flex flex-row items-center space-x-3 pb-3">
                <div className="p-2 bg-slate-100 rounded-lg text-slate-500">
                  <QrCode className="w-5 h-5" />
                </div>
                <div>
                  <CardTitle className="text-base font-semibold">QR Code Branding</CardTitle>
                  <CardDescription>Customize the look and design of your form QR Codes.</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpdateQrSettings} className="space-y-5">
                  <div className="grid gap-4 md:grid-cols-2">
                    
                    {/* Controls */}
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Dots Color</label>
                        <div className="flex items-center space-x-2">
                          <input 
                            type="color" 
                            value={qrDotsColor}
                            onChange={(e) => setQrDotsColor(e.target.value)}
                            className="w-10 h-10 border border-slate-200 rounded cursor-pointer p-0"
                          />
                          <Input 
                            value={qrDotsColor}
                            onChange={(e) => setQrDotsColor(e.target.value)}
                            className="text-xs font-semibold text-slate-700"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Dots Style</label>
                        <CustomSelect 
                          value={qrDotsType}
                          onChange={(val) => setQrDotsType(val)}
                          options={[
                            { value: "rounded", label: "Rounded Dots" },
                            { value: "dots", label: "Dotted Circle" },
                            { value: "classy", label: "Classy Curved" },
                            { value: "classy-rounded", label: "Classy Rounded" },
                            { value: "square", label: "Square Blocks" },
                            { value: "extra-rounded", label: "Extra Rounded" }
                          ]}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Corners Color</label>
                        <div className="flex items-center space-x-2">
                          <input 
                            type="color" 
                            value={qrCornersColor}
                            onChange={(e) => setQrCornersColor(e.target.value)}
                            className="w-10 h-10 border border-slate-200 rounded cursor-pointer p-0"
                          />
                          <Input 
                            value={qrCornersColor}
                            onChange={(e) => setQrCornersColor(e.target.value)}
                            className="text-xs font-semibold text-slate-700"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Corners Style</label>
                        <CustomSelect 
                          value={qrCornersType}
                          onChange={(val) => setQrCornersType(val)}
                          options={[
                            { value: "extra-rounded", label: "Extra Rounded" },
                            { value: "dot", label: "Circular Dot" },
                            { value: "square", label: "Square Border" },
                            { value: "outround", label: "Outround Corner" },
                            { value: "round", label: "Round Corner" }
                          ]}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Background Color</label>
                        <div className="flex items-center space-x-2">
                          <input 
                            type="color" 
                            value={qrBgColor}
                            onChange={(e) => setQrBgColor(e.target.value)}
                            className="w-10 h-10 border border-slate-200 rounded cursor-pointer p-0"
                          />
                          <Input 
                            value={qrBgColor}
                            onChange={(e) => setQrBgColor(e.target.value)}
                            className="text-xs font-semibold text-slate-700"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Real-time Preview */}
                    <div className="flex flex-col items-center justify-center bg-slate-50 border border-slate-100 rounded-lg p-6 relative">
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-4">Live Design Preview</p>
                      <div 
                        ref={previewQrRef} 
                        className="p-3 bg-white rounded-xl shadow-sm border border-slate-200 flex items-center justify-center"
                      />
                    </div>

                  </div>

                  {qrSuccessMsg && (
                    <p className="text-sm text-emerald-600 font-semibold flex items-center">
                      <Check className="w-4 h-4 mr-1" /> {qrSuccessMsg}
                    </p>
                  )}

                  <Button 
                    type="submit" 
                    disabled={savingQr} 
                    className="bg-blue-600 hover:bg-blue-700 text-white flex items-center shadow-sm"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {savingQr ? "Saving..." : "Save QR Code Design"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
