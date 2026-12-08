import { useEffect, type ReactNode } from "react"
import { Link, NavLink, useLocation } from "react-router-dom"
import { BookOpen } from "lucide-react"
import { BrandLogo } from "@/components/BrandLogo"
import { buttonVariants } from "@/components/ui/button"
import { companyWebsite, legalPages, supportUrl, type LegalPageId } from "@/lib/legal"

type LegalSection = { id: string; title: string; body: ReactNode }

const privacyData = [
  ["Account and workspace", "Your sign-in email and identity details from DAuth, along with workspace names, memberships, roles, and invitations."],
  ["Workspace content", "Content you or your collaborators submit, including form responses, documents, assets, tasks, business cards, invoice details, and email campaign information."],
  ["Public link activity", "When someone opens a tracked QR code or business card link, DCollect may record their IP address, approximate location, browser or device information, and timestamp for analytics."],
]

const policies: Record<LegalPageId, LegalSection[]> = {
  privacy: [
    {
      id: "scope", title: "Scope and operator",
      body: <p>Debuggers Technologies operates DCollect. This policy covers the DCollect workspace and its public forms, business cards, and tracked links. If you submit information to a workspace through a public form, its operator can also access and use that information.</p>,
    },
    {
      id: "information", title: "Information we process",
      body: (
        <dl className="grid gap-3">
          {privacyData.map(([label, detail]) => (
            <div key={label} className="rounded-lg border border-border bg-muted/50 p-4">
              <dt className="font-semibold text-foreground">{label}</dt>
              <dd className="mt-1">{detail}</dd>
            </div>
          ))}
        </dl>
      ),
    },
    {
      id: "use-and-sharing", title: "How we use and share information",
      body: <>
        <p>We use information to authenticate users, run workspaces, deliver invitations and configured emails, report public link activity, troubleshoot problems, and protect the service.</p>
        <p>Workspace members can access content according to their permissions. Public links may expose the content workspace members choose to publish. DAuth, hosting providers, and configured email providers process information needed to provide their services. We may disclose information when legally required.</p>
        <p>DCollect may send the IP address from a tracked link visit to IP-API to estimate the visitor’s location for workspace analytics.</p>
      </>,
    },
    {
      id: "browser-storage", title: "Cookies and browser storage",
      body: <p>DCollect uses browser storage for session credentials, the selected workspace, and preferences such as your theme. DAuth handles its own sign-in flow. Clearing browser storage may sign you out or reset your preferences.</p>,
    },
    {
      id: "retention", title: "Retention and deletion",
      body: <p>We retain data as needed to operate the service, maintain shared workspaces, and meet applicable obligations. See <Link to="/account-deletion">Account Deletion</Link> for how to request removal and what may remain.</p>,
    },
    {
      id: "choices", title: "Your choices and contact",
      body: <p>Where applicable, you can request access, correction, or erasure of your personal information. For information you submitted to another organization’s workspace, you can also contact that organization. <a href={supportUrl}>Contact Debuggers Technologies</a> for DCollect privacy requests.</p>,
    },
  ],
  terms: [
    {
      id: "using-dcollect", title: "Using DCollect",
      body: <p>These terms apply when you use DCollect, operated by Debuggers Technologies. Use the platform only if you can legally accept these terms. If you use DCollect on behalf of an organization, you must have its authorization.</p>,
    },
    {
      id: "account-security", title: "Account and workspace security",
      body: <p>Keep your sign-in credentials secure. Workspace administrators are responsible for managing invitations, roles, and access to shared data. Contact us promptly if you suspect unauthorized access.</p>,
    },
    {
      id: "acceptable-use", title: "Acceptable use",
      body: <p>Use DCollect lawfully and with the permissions needed to collect information, publish materials, or send email. Do not use DCollect to send spam, distribute malware, mislead users through public links, or access data or workspaces without authorization.</p>,
    },
    {
      id: "plans-and-payments", title: "Plans and payments",
      body: <p>If you purchase a paid DCollect service, review the pricing, billing, renewal, and cancellation terms presented for that purchase. Invoices and payment details you create in a workspace are your responsibility.</p>,
    },
    {
      id: "content-and-services", title: "Your content and third-party services",
      body: <p>You retain your rights in the content you submit. You authorize us to host, process, and display it as needed to provide the service and honor your sharing settings. You are responsible for the content and destinations you publish. Connected services may have their own terms and privacy policies.</p>,
    },
    {
      id: "availability", title: "Availability and liability",
      body: <p>DCollect is provided as available. Maintenance, outages, and third-party dependencies can affect availability. Keep copies of the records your organization needs. To the extent permitted by law, Debuggers Technologies is not liable for indirect or consequential losses from use of the service. Rights protected by applicable law continue to apply.</p>,
    },
    {
      id: "closure-and-support", title: "Suspension, closure, and support",
      body: <p>We may restrict access to address misuse, security incidents, or legal obligations. To close your account, see <Link to="/account-deletion">Account Deletion</Link>. For questions about these terms, <a href={supportUrl}>contact Debuggers Technologies</a>.</p>,
    },
  ],
  deletion: [
    {
      id: "before-deleting", title: "Before you delete",
      body: <p>Save any records you need to keep and arrange continued access with your workspace administrator or other members if you manage a shared workspace. Check forms, QR links, cards, and other published resources your team relies on before you submit a request.</p>,
    },
    {
      id: "request-deletion", title: "Delete your DCollect account",
      body: <>
        <ol className="list-decimal space-y-2 pl-5">
          <li>Open the Debuggers Technologies contact form.</li>
          <li>Use “DCollect account deletion” as the subject and include the email you use to sign in. Never include your password or a verification code.</li>
          <li>Follow the support team’s instructions to verify your account and resolve any workspace ownership questions.</li>
        </ol>
        <a href={supportUrl} className={`${buttonVariants()} mt-1 no-underline`}>Request account deletion</a>
      </>,
    },
    {
      id: "removed", title: "What is removed",
      body: <p>Once your request is verified and processed, we remove your DCollect account access and associated personal data eligible for deletion. DAuth manages the identity used to sign in and handles any separate request to delete that identity.</p>,
    },
    {
      id: "retained", title: "What may remain",
      body: <p>Records belonging to a shared workspace may remain available to its authorized members. Limited information may also remain in backups or where needed for legal, financial, fraud prevention, or security obligations.</p>,
    },
    {
      id: "sign-in-help", title: "If you cannot sign in",
      body: <p>You can still <a href={supportUrl}>contact support</a> with your DCollect sign-in email and explain that you no longer have access. Support may ask for additional verification before processing the request.</p>,
    },
  ],
}

export default function LegalCenter({ pageId }: { pageId: LegalPageId }) {
  const page = legalPages.find(({ id }) => id === pageId)!
  const sections = policies[pageId]
  const { hash } = useLocation()

  useEffect(() => {
    const previousTitle = document.title
    document.title = `${page.title} | DCollect`
    return () => { document.title = previousTitle }
  }, [page.title])

  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView()
    } else {
      window.scrollTo({ top: 0, behavior: "instant" })
    }
  }, [pageId, hash])

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-[74rem] items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link to="/login" aria-label="DCollect sign in"><BrandLogo /></Link>
          <a href={supportUrl} className="text-sm text-muted-foreground hover:text-primary hover:underline">Contact support</a>
        </div>
      </header>

      <main className="mx-auto grid max-w-[74rem] items-start gap-[clamp(1rem,3vw,3rem)] px-4 pt-[1.1rem] pb-16 min-[721px]:grid-cols-[minmax(13rem,15rem)_minmax(0,1fr)] min-[721px]:pt-9">
        <aside aria-label="Legal navigation" className="min-[721px]:sticky min-[721px]:top-5">
          <h2 className="mb-1 flex items-center gap-2 px-3 py-1 font-semibold"><BookOpen aria-hidden="true" className="size-[18px]" />Legal</h2>
          <nav aria-label="Legal pages">
            <ul className="flex flex-wrap gap-1 min-[721px]:flex-col">
              {legalPages.map(({ path, title, icon: Icon }) => (
                <li key={path}>
                  <NavLink to={path} end className={({ isActive }) => `flex items-center gap-2 rounded-md px-3 py-2 text-sm ${isActive ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
                    <Icon aria-hidden="true" className="size-4 shrink-0" />{title}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="On this page" className="mt-3 hidden border-t border-border px-3 pt-3 min-[721px]:block">
            <h2 className="mb-2 text-xs font-semibold text-muted-foreground">On this page</h2>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {sections.map(({ id, title }) => (
                <li key={id}><Link to={{ hash: `#${id}` }} className="hover:text-primary hover:underline">{title}</Link></li>
              ))}
            </ul>
          </nav>
        </aside>

        <article aria-labelledby="legal-title" className="min-w-0 overflow-hidden rounded-xl border border-border bg-card">
          <header className="space-y-2 border-b border-border bg-muted/50 p-[clamp(1.1rem,3vw,2.1rem)]">
            <p className="text-sm font-semibold text-primary">DCollect by Debuggers Technologies</p>
            <h1 id="legal-title" className="text-[clamp(1.85rem,4.5vw,2.8rem)] leading-tight font-extrabold tracking-tight">{page.title}</h1>
            <p className="text-muted-foreground">{page.description}</p>
          </header>
          <div className="divide-y divide-border">
            {sections.map(({ id, title, body }) => (
              <section key={id} id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-4 space-y-3 p-[clamp(1.1rem,3vw,2.1rem)]">
                <h2 id={`${id}-heading`} className="text-lg font-semibold tracking-tight">{title}</h2>
                <div className="space-y-3 leading-7 text-muted-foreground [&_a:not([class])]:text-primary [&_a:not([class])]:underline [&_a:not([class])]:underline-offset-4">{body}</div>
              </section>
            ))}
          </div>
        </article>
      </main>
      <footer className="border-t border-border px-4 py-4 text-center text-sm text-muted-foreground">
        DCollect is a product of <a href={companyWebsite} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4">Debuggers Technologies</a>.
      </footer>
    </div>
  )
}
