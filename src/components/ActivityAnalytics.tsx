import { Activity, Globe, Users } from "lucide-react"
import { useQuery } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

interface DetailAnalytics {
  total_scans: number
  unique_scans: number
  top_countries: { country: string; count: number }[]
  scans: {
    _id?: string
    ip_address: string
    country: string
    country_code?: string
    region?: string
    city?: string
    created_at: string
  }[]
}

const number = new Intl.NumberFormat()
const percent = new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 1 })

export function ActivityAnalytics({ id, kind }: { id?: string; kind: "scans" | "visits" }) {
  const isCard = kind === "visits"
  const label = isCard ? "Visits" : "Scans"
  const resource = isCard ? "cards" : "qrcodes"
  const { data, isError, isFetching, refetch } = useQuery<DetailAnalytics>({
    queryKey: [resource, id, "analytics"],
    enabled: Boolean(id),
    retry: 1,
    queryFn: async ({ signal }) => {
      const token = localStorage.getItem("token")
      const response = await fetch(`${import.meta.env.VITE_API_URL}/${resource}/${id}/analytics`, {
        headers: { Authorization: `Bearer ${token}` },
        signal,
      })
      if (!response.ok) throw new Error("Couldn’t load analytics")
      return response.json()
    },
  })

  if (!data) {
    return (
      <Card className="p-6 text-sm text-muted-foreground">
        <p role="status">{isError ? "Analytics couldn’t be loaded." : "Loading analytics…"}</p>
        {isError && <Button className="mt-3" variant="outline" size="sm" disabled={isFetching} onClick={() => refetch()}>Try again</Button>}
      </Card>
    )
  }

  const stats = [
    { label: `Total ${label.toLowerCase()}`, value: data.total_scans, Icon: Activity, detail: isCard ? "Visits through the card’s tracking link" : "Hits on the QR code’s tracking link" },
    { label: isCard ? "Unique visitors" : "Unique scanners", value: data.unique_scans, Icon: Users, detail: "Deduplicated by IP address" },
  ]

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        {stats.map(({ label, value, Icon, detail }) => (
          <Card key={label}>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
              <Icon className="size-4 text-blue-600 dark:text-blue-300" aria-hidden="true" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold tabular-nums">{number.format(value)}</p>
              <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Globe className="size-4 text-blue-600 dark:text-blue-300" aria-hidden="true" />
            {label} by country
          </CardTitle>
          <CardDescription>Number and share of all tracked {kind} from each country.</CardDescription>
        </CardHeader>
        <CardContent>
          {data.top_countries.length === 0 ? (
            <p className="py-5 text-center text-sm text-muted-foreground">No country activity to show yet.</p>
          ) : (
            <ul className="space-y-4">
              {data.top_countries.map(({ country, count }) => {
                const share = data.total_scans > 0 ? count / data.total_scans : 0
                return (
                  <li key={country}>
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
                      <span className="font-medium">{country || "Unknown"}</span>
                      <span className="tabular-nums">{number.format(count)} <span className="ml-2 text-xs text-muted-foreground">{percent.format(share)}</span></span>
                    </div>
                    <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-blue-600 dark:bg-blue-400" style={{ width: `${Math.min(share * 100, 100)}%` }} />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent {kind}</CardTitle>
          <CardDescription>Up to 100 of the latest tracking link events.</CardDescription>
        </CardHeader>
        <CardContent>
          {data.scans.length === 0 ? (
            <p className="py-5 text-center text-sm text-muted-foreground">No {kind} recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-2 py-2.5">IP address</th>
                    <th scope="col" className="px-2 py-2.5">Country / region</th>
                    <th scope="col" className="px-2 py-2.5">City</th>
                    <th scope="col" className="px-2 py-2.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.scans.map((scan, index) => (
                    <tr key={scan._id ?? index} className="hover:bg-muted/50">
                      <td className="px-2 py-2.5 font-mono text-xs">{scan.ip_address}</td>
                      <td className="px-2 py-2.5">
                        <span className="font-medium">{scan.country || "Unknown"}</span>
                        {scan.country_code && scan.country_code !== "UN" && <span className="ml-1.5 rounded bg-muted px-1 text-xs text-muted-foreground">{scan.country_code}</span>}
                        {scan.region && scan.region !== "Unknown" && <span className="ml-1.5 text-xs text-muted-foreground">{scan.region}</span>}
                      </td>
                      <td className="px-2 py-2.5">{scan.city || "Unknown"}</td>
                      <td className="px-2 py-2.5 text-xs text-muted-foreground">{new Date(scan.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </>
  )
}
