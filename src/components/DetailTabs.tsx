import { useId, type KeyboardEvent, type ReactNode } from "react"
import { useSearchParams } from "react-router-dom"
import { ChartNoAxesColumnIncreasing, Info } from "lucide-react"

const tabs = [
  { value: "info", label: "Info", Icon: Info },
  { value: "analytics", label: "Analytics", Icon: ChartNoAxesColumnIncreasing },
] as const

export function DetailTabs({ info, analytics }: { info: ReactNode; analytics: ReactNode }) {
  const id = useId()
  const [params, setParams] = useSearchParams()
  const active = params.get("tab") === "analytics" ? "analytics" : "info"

  function selectTab(value: typeof active) {
    if (value === active) return
    setParams(previous => {
      const next = new URLSearchParams(previous)
      if (value === "analytics") next.set("tab", value)
      else next.delete("tab")
      return next
    }, { preventScrollReset: true })
  }

  function handleKey(event: KeyboardEvent<HTMLButtonElement>) {
    let next: typeof active
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowRight":
        next = active === "info" ? "analytics" : "info"
        break
      case "Home":
        next = "info"
        break
      case "End":
        next = "analytics"
        break
      default:
        return
    }
    event.preventDefault()
    selectTab(next)
    document.getElementById(`${id}-${next}-tab`)?.focus()
  }

  return (
    <div className="space-y-5">
      <div role="tablist" aria-label="Details and analytics" className="flex gap-4 border-b border-border">
        {tabs.map(({ value, label, Icon }) => (
          <button
            key={value}
            id={`${id}-${value}-tab`}
            type="button"
            role="tab"
            aria-selected={active === value}
            aria-controls={`${id}-${value}-panel`}
            tabIndex={active === value ? 0 : -1}
            onClick={() => selectTab(value)}
            onKeyDown={handleKey}
            className="flex cursor-pointer items-center gap-2 border-b-2 border-transparent px-3 py-3 text-sm font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring aria-selected:border-blue-600 aria-selected:text-blue-700 dark:aria-selected:border-blue-400 dark:aria-selected:text-blue-300"
          >
            <Icon aria-hidden="true" className="size-4" />
            {label}
          </button>
        ))}
      </div>
      {tabs.map(({ value }) => (
        <div
          key={value}
          id={`${id}-${value}-panel`}
          role="tabpanel"
          aria-labelledby={`${id}-${value}-tab`}
          hidden={active !== value}
          tabIndex={0}
          className="min-w-0 space-y-5 focus-visible:outline-2 focus-visible:outline-ring"
        >
          {value === "info" ? info : active === "analytics" && analytics}
        </div>
      ))}
    </div>
  )
}
