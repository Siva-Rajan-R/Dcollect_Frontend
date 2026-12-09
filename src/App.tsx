import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import LoginPage from "@/pages/auth/LoginPage"
import DAuthCallbackPage from "@/pages/auth/DAuthCallbackPage"
import DashboardLayout from "@/layouts/DashboardLayout"
import DashboardPage from "@/pages/dashboard/DashboardPage"
import FormsListPage from "@/pages/forms/FormsListPage"
import FormBuilderPage from "@/pages/forms/FormBuilderPage"
import FormDetailPage from "@/pages/forms/FormDetailPage"
import PublicFormPage from "@/pages/public/PublicFormPage"
import RecordsTablePage from "@/pages/records/RecordsTablePage"
import MembersPage from "@/pages/members/MembersPage"
import SettingsPage from "@/pages/settings/SettingsPage"
import QRDashboardPage from "@/pages/qrcodes/QRDashboardPage"
import QRDetailPage from "@/pages/qrcodes/QRDetailPage"
import QRCodesListPage from "@/pages/qrcodes/QRCodesListPage"
import CardsListPage from "@/pages/cards/CardsListPage"
import CardDashboardPage from "@/pages/cards/CardDashboardPage"
import CardDetailPage from "@/pages/cards/CardDetailPage"
import PublicCardPage from "@/pages/public/PublicCardPage"
import DocumentsPage from "@/pages/documents/DocumentsPage"
import TasksPage from "@/pages/tasks/TasksPage"
import AssetsPage from "@/pages/assets/AssetsPage"
import InvoicesListPage from "@/pages/invoices/InvoicesListPage"
import InvoiceBuilderPage from "@/pages/invoices/InvoiceBuilderPage"
import EmailCampaignsPage from "@/pages/emails/EmailCampaignsPage"
import CampaignComposerPage from "@/pages/emails/CampaignComposerPage"
import AcceptInvitePage from "@/pages/public/AcceptInvitePage"
import LegalCenter from "@/pages/legal/LegalCenter"
import { legalPages } from "@/lib/legal"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { PopupProvider } from "@/components/ui/popup"
import { VersionUpdateNotifier } from "@/components/VersionUpdateNotifier"

const queryClient = new QueryClient()

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <PopupProvider>
        <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signin" element={<LoginPage />} />
          <Route path="/register" element={<LoginPage />} />
          <Route path="/auth/callback" element={<DAuthCallbackPage />} />
          {legalPages.map(({ id, path }) => (
            <Route key={id} path={path} element={<LegalCenter pageId={id} />} />
          ))}
          
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/forms" element={<FormsListPage />} />
            <Route path="/forms/new" element={<FormBuilderPage />} />
            <Route path="/forms/:id" element={<FormDetailPage />} />
            <Route path="/forms/:id/edit" element={<FormBuilderPage />} />
            <Route path="/records" element={<RecordsTablePage />} />
            <Route path="/members" element={<MembersPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/qrcodes" element={<QRCodesListPage />} />
            <Route path="/qrcodes/dashboard" element={<QRDashboardPage />} />
            <Route path="/qrcodes/:id" element={<QRDetailPage />} />
            <Route path="/cards" element={<CardsListPage />} />
            <Route path="/cards/dashboard" element={<CardDashboardPage />} />
            <Route path="/cards/:id" element={<CardDetailPage />} />
            <Route path="/invoices" element={<InvoicesListPage />} />
            <Route path="/invoices/new" element={<InvoiceBuilderPage />} />
            <Route path="/invoices/:id/edit" element={<InvoiceBuilderPage />} />
            <Route path="/emails" element={<EmailCampaignsPage />} />
            <Route path="/emails/campaigns/new" element={<CampaignComposerPage />} />
            <Route path="/documents" element={<DocumentsPage />} />
            <Route path="/tasks" element={<TasksPage />} />
            <Route path="/assets" element={<AssetsPage />} />
          </Route>
          <Route path="/public/form/:id" element={<PublicFormPage />} />
          <Route path="/public/card/:id" element={<PublicCardPage />} />
          <Route path="/invite/accept/:token" element={<AcceptInvitePage />} />
          <Route path="/invite/accept" element={<AcceptInvitePage />} />
        </Routes>
        <VersionUpdateNotifier />
      </BrowserRouter>
      </PopupProvider>
    </QueryClientProvider>
  )
}

export default App
