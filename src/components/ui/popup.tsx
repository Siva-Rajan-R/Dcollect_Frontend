import React, { createContext, useContext, useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { AlertTriangle, CheckCircle2, Info, AlertCircle, X, Edit3 } from "lucide-react"

export type PopupVariant = "info" | "success" | "warning" | "error" | "destructive"

export interface PopupOptions {
  title?: string
  confirmText?: string
  cancelText?: string
  placeholder?: string
  defaultValue?: string
  variant?: PopupVariant
}

interface ActivePopup {
  mode: "alert" | "confirm" | "prompt"
  message: string
  options: PopupOptions
  resolve: (value: any) => void
}

type PopupHandler = (popup: ActivePopup) => void
let globalPopupHandler: PopupHandler | null = null

export function appAlert(message: string, options: PopupOptions = {}): Promise<void> {
  return new Promise((resolve) => {
    if (!globalPopupHandler) {
      window.alert(message)
      resolve()
      return
    }
    globalPopupHandler({ mode: "alert", message, options, resolve })
  })
}

export function appConfirm(message: string, options: PopupOptions = {}): Promise<boolean> {
  return new Promise((resolve) => {
    if (!globalPopupHandler) {
      resolve(window.confirm(message))
      return
    }
    globalPopupHandler({
      mode: "confirm",
      message,
      options: { variant: "destructive", ...options },
      resolve,
    })
  })
}

export function appPrompt(message: string, options: PopupOptions = {}): Promise<string | null> {
  return new Promise((resolve) => {
    if (!globalPopupHandler) {
      resolve(window.prompt(message, options.defaultValue))
      return
    }
    globalPopupHandler({ mode: "prompt", message, options, resolve })
  })
}

const PopupContext = createContext({
  appAlert,
  appConfirm,
  appPrompt,
})

export function usePopup() {
  return useContext(PopupContext)
}

export function PopupProvider({ children }: { children?: React.ReactNode }) {
  const [queue, setQueue] = useState<ActivePopup[]>([])
  const [inputValue, setInputValue] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)

  const current = queue[0] || null

  useEffect(() => {
    globalPopupHandler = (popup: ActivePopup) => {
      setQueue((prev) => [...prev, popup])
    }
    return () => {
      globalPopupHandler = null
    }
  }, [])

  useEffect(() => {
    if (current?.mode === "prompt") {
      setInputValue(current.options.defaultValue || "")
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [current])

  const closeCurrent = (result: any) => {
    if (!current) return
    const resolver = current.resolve
    setQueue((prev) => prev.slice(1))
    resolver(result)
  }

  useEffect(() => {
    if (!current) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault()
        if (current.mode === "alert") closeCurrent(undefined)
        else if (current.mode === "confirm") closeCurrent(false)
        else closeCurrent(null)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [current])

  const getVariantConfig = (mode: ActivePopup["mode"], variant?: PopupVariant) => {
    const v: PopupVariant =
      variant || (mode === "confirm" ? "destructive" : mode === "prompt" ? "info" : "info")

    if (v === "destructive" || v === "error") {
      return {
        icon: AlertTriangle,
        iconBg: "bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 border-red-100 dark:border-red-900",
        btnClass: "bg-red-600 hover:bg-red-700 text-white",
        defaultTitle: mode === "confirm" ? "Confirm Action" : "Notice",
      }
    }
    if (v === "warning") {
      return {
        icon: AlertCircle,
        iconBg: "bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-900",
        btnClass: "bg-blue-600 hover:bg-blue-700 text-white",
        defaultTitle: "Attention",
      }
    }
    if (v === "success") {
      return {
        icon: CheckCircle2,
        iconBg: "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900",
        btnClass: "bg-emerald-600 hover:bg-emerald-700 text-white",
        defaultTitle: "Success",
      }
    }
    return {
      icon: mode === "prompt" ? Edit3 : Info,
      iconBg: "bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-900",
      btnClass: "bg-blue-600 hover:bg-blue-700 text-white",
      defaultTitle: mode === "prompt" ? "Enter Details" : "DCollect",
    }
  }

  return (
    <PopupContext.Provider value={{ appAlert, appConfirm, appPrompt }}>
      {children}
      {current && (() => {
        const cfg = getVariantConfig(current.mode, current.options.variant)
        const IconComp = cfg.icon
        const title = current.options.title || cfg.defaultTitle
        const confirmLabel =
          current.options.confirmText ||
          (current.mode === "alert" ? "OK" : current.mode === "confirm" ? "Confirm" : "Submit")
        const cancelLabel = current.options.cancelText || "Cancel"

        return (
          <div
            className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs animate-in fade-in duration-150"
            onClick={() => {
              if (current.mode === "alert") closeCurrent(undefined)
              else if (current.mode === "confirm") closeCurrent(false)
              else closeCurrent(null)
            }}
          >
            <div
              className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-zinc-800 max-w-md w-full overflow-hidden animate-in zoom-in-95 duration-150"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-5 sm:p-6">
                <div className="flex items-start gap-4">
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${cfg.iconBg}`}>
                    <IconComp className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-slate-900 dark:text-zinc-100">
                        {title}
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          if (current.mode === "alert") closeCurrent(undefined)
                          else if (current.mode === "confirm") closeCurrent(false)
                          else closeCurrent(null)
                        }}
                        className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-300 p-1 rounded-md transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-zinc-400 mt-1.5 leading-relaxed whitespace-pre-line">
                      {current.message}
                    </p>
                  </div>
                </div>

                {current.mode === "prompt" && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      closeCurrent(inputValue)
                    }}
                    className="mt-4"
                  >
                    <Input
                      ref={inputRef}
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      placeholder={current.options.placeholder || "Type here..."}
                      className="h-9 text-sm"
                    />
                  </form>
                )}
              </div>

              <div className="px-5 sm:px-6 py-3.5 bg-slate-50 dark:bg-zinc-950/60 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-end gap-2.5">
                {current.mode !== "alert" && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => closeCurrent(current.mode === "confirm" ? false : null)}
                    className="h-9 px-4 text-xs font-semibold"
                  >
                    {cancelLabel}
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  autoFocus={current.mode !== "prompt"}
                  onClick={() => {
                    if (current.mode === "alert") closeCurrent(undefined)
                    else if (current.mode === "confirm") closeCurrent(true)
                    else closeCurrent(inputValue)
                  }}
                  className={`h-9 px-4 text-xs font-semibold shadow-xs ${cfg.btnClass}`}
                >
                  {confirmLabel}
                </Button>
              </div>
            </div>
          </div>
        )
      })()}
    </PopupContext.Provider>
  )
}
