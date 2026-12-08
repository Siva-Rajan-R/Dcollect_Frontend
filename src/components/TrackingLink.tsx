import { useState } from "react"
import { Check, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"

export function TrackingLink({ url }: { url: string }) {
  const [feedback, setFeedback] = useState<{ url: string; result: "copied" | "failed" }>()
  const result = feedback?.url === url ? feedback.result : undefined

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url)
      setFeedback({ url, result: "copied" })
    } catch {
      setFeedback({ url, result: "failed" })
    }
  }

  return (
    <div className="w-full min-w-0 space-y-1.5">
      <p className="text-xs font-medium text-muted-foreground">Short redirect link</p>
      <div className="flex min-w-0 items-center gap-2">
        <code className="min-w-0 flex-1 rounded-md bg-muted px-2.5 py-2 text-xs break-all text-foreground">{url}</code>
        <Button type="button" variant="outline" size="icon" aria-label="Copy tracking link" onClick={copyLink} className="size-8 shrink-0">
          {result === "copied" ? <Check className="size-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="size-4" />}
        </Button>
      </div>
      {result && (
        <p role="status" className="text-xs text-muted-foreground">
          {result === "copied" ? "Link copied." : "Couldn’t copy automatically. Select the link to copy it."}
        </p>
      )}
    </div>
  )
}
