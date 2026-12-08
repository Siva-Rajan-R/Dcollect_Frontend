export function BrandLogo({ size = "compact" }: { size?: "compact" | "large" }) {
  const iconSize = size === "large" ? "size-10" : "size-7"
  const textSize = size === "large" ? "text-2xl" : "text-lg"

  return (
    <span className="inline-flex items-center gap-2 text-foreground">
      <img src="/dcollect-icon.png" alt="" className={`${iconSize} shrink-0 object-contain dark:hidden`} />
      <img src="/dcollect-icon-dark.png" alt="" className={`${iconSize} hidden shrink-0 object-contain dark:block`} />
      <span className={`${textSize} font-bold tracking-tight`}>DCollect</span>
    </span>
  )
}
