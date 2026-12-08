import { FileText, ShieldCheck, Trash2 } from "lucide-react"

export const companyWebsite = "https://debuggerstechnologies.com/"
export const supportUrl = new URL("contact/", companyWebsite).href

export const legalPages = [
  {
    id: "privacy",
    path: "/privacy",
    title: "Privacy Policy",
    description: "How DCollect handles account, workspace, and public activity data.",
    icon: ShieldCheck,
  },
  {
    id: "terms",
    path: "/terms",
    title: "Terms of Service",
    description: "The terms that apply when you use DCollect.",
    icon: FileText,
  },
  {
    id: "deletion",
    path: "/account-deletion",
    title: "Account Deletion",
    description: "How to request deletion and what happens to your data.",
    icon: Trash2,
  },
] as const

export type LegalPageId = typeof legalPages[number]["id"]
