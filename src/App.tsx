import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import LoginPage from "@/pages/auth/LoginPage"
import RegisterPage from "@/pages/auth/RegisterPage"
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
import AcceptInvitePage from "@/pages/public/AcceptInvitePage"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"

const queryClient = new QueryClient()

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          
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
            <Route path="/documents" element={<DocumentsPage />} />
            <Route path="/tasks" element={<TasksPage />} />
            <Route path="/assets" element={<AssetsPage />} />
          </Route>
          <Route path="/public/form/:id" element={<PublicFormPage />} />
          <Route path="/public/card/:id" element={<PublicCardPage />} />
          <Route path="/invite/accept/:token" element={<AcceptInvitePage />} />
          <Route path="/invite/accept" element={<AcceptInvitePage />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

export default App
