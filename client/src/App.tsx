import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect } from "react";
import { I18nProvider } from "@/i18n";
import { ProtectedRoute } from "@/routes/ProtectedRoute";
import { useAuthStore } from "@/store/authStore";
import { connectSocket } from "@/socket";
import { watchConnectivityAndSync } from "@/offline/sync";

import LandingPage from "@/pages/public/LandingPage";
import LoginPage from "@/pages/auth/LoginPage";
import RegisterPage from "@/pages/auth/RegisterPage";
import { UnauthorizedPage, NotFoundPage } from "@/pages/ErrorPages";

import { PatientLayout, ASHALayout, DoctorLayout, AmbulanceLayout, AdminLayout } from "@/layouts/RoleLayouts";

import PatientDashboard from "@/pages/patient/PatientDashboard";
import PatientEHRPage from "@/pages/patient/PatientEHRPage";
import { PatientAppointmentsPage, PatientMedicinesPage } from "@/pages/patient/PatientMisc";

import ASHADashboard from "@/pages/asha/ASHADashboard";
import ASHAPatientsPage from "@/pages/asha/ASHAPatientsPage";
import ASHAPatientRegisterPage from "@/pages/asha/ASHAPatientRegisterPage";
import ASHAPatientDetailPage from "@/pages/asha/ASHAPatientDetailPage";
import { ASHAEmergenciesListPage, ASHAEmergencyDetailPage } from "@/pages/asha/ASHAEmergencyPages";
import ScreeningPage from "@/pages/asha/ScreeningPage";
import SyncCenterPage from "@/pages/asha/SyncCenterPage";

import DoctorDashboard from "@/pages/doctor/DoctorDashboard";
import DoctorPatientsPage from "@/pages/doctor/DoctorPatientsPage";
import DoctorPatientDetailPage from "@/pages/doctor/DoctorPatientDetailPage";
import DoctorProfileSetupPage from "@/pages/doctor/DoctorProfileSetupPage";
import DoctorAppointmentsPage from "@/pages/doctor/DoctorAppointmentsPage";

import AmbulanceDashboard from "@/pages/ambulance/AmbulanceDashboard";
import AmbulanceHistoryPage from "@/pages/ambulance/AmbulanceHistoryPage";

import AdminDashboard from "@/pages/admin/AdminDashboard";
import { AdminPatientsPage, AdminEmergenciesPage, AdminHospitalsPage, AdminAuditPage } from "@/pages/admin/AdminMisc";

import { ReferralsPage, TasksPage, NotificationsPage } from "@/pages/shared/CommonPages";
import TelemedicinePage from "@/pages/shared/TelemedicinePage";
import EmergencyTrackingPage from "@/pages/shared/EmergencyTrackingPage";
import BookAppointmentPage from "@/pages/shared/BookAppointmentPage";
import JeevanSetuAssistantPage from "@/pages/patient/JeevanSetuAssistantPage";

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 15000 } } });

function AppBoot({ children }: { children: React.ReactNode }) {
  const accessToken = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    if (accessToken) connectSocket(accessToken);
  }, [accessToken]);

  useEffect(() => {
    watchConnectivityAndSync();
  }, []);

  return <>{children}</>;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <AppBoot>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/unauthorized" element={<UnauthorizedPage />} />

              {/* Generic emergency tracking, reachable by any authenticated role */}
              <Route element={<ProtectedRoute allowedRoles={["PATIENT", "ASHA", "DOCTOR", "AMBULANCE", "ADMIN", "CAREGIVER"]} />}>
                <Route path="/emergency/:id" element={<EmergencyTrackingPage />} />
              </Route>

              {/* Patient */}
              <Route element={<ProtectedRoute allowedRoles={["PATIENT", "CAREGIVER"]} />}>
                <Route path="/patient" element={<PatientLayout />}>
                  <Route index element={<PatientDashboard />} />
                  <Route path="ehr" element={<PatientEHRPage />} />
                  <Route path="appointments" element={<PatientAppointmentsPage />} />
                  <Route path="appointments/new" element={<BookAppointmentPage />} />
                  <Route path="medicines" element={<PatientMedicinesPage />} />
                  <Route path="telemedicine" element={<TelemedicinePage />} />
                  <Route path="emergency/:id" element={<EmergencyTrackingPage />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                  <Route path="assistant" element={<JeevanSetuAssistantPage />} />
                </Route>
              </Route>

              {/* ASHA */}
              <Route element={<ProtectedRoute allowedRoles={["ASHA"]} />}>
                <Route path="/asha" element={<ASHALayout />}>
                  <Route index element={<ASHADashboard />} />
                  <Route path="patients" element={<ASHAPatientsPage />} />
                  <Route path="patients/new" element={<ASHAPatientRegisterPage />} />
                  <Route path="patients/:id" element={<ASHAPatientDetailPage />} />
                  <Route path="ehr/:patientId" element={<Navigate to=".." replace />} />
                  <Route path="screening" element={<ScreeningPage />} />
                  <Route path="follow-ups" element={<TasksPage />} />
                  <Route path="appointments" element={<BookAppointmentPage />} />
                  <Route path="telemedicine" element={<TelemedicinePage />} />
                  <Route path="emergencies" element={<ASHAEmergenciesListPage />} />
                  <Route path="emergencies/:id" element={<ASHAEmergencyDetailPage />} />
                  <Route path="referrals" element={<ReferralsPage />} />
                  <Route path="tasks" element={<TasksPage />} />
                  <Route path="sync" element={<SyncCenterPage />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                </Route>
              </Route>

              {/* Doctor */}
              <Route element={<ProtectedRoute allowedRoles={["DOCTOR"]} />}>
                <Route path="/doctor" element={<DoctorLayout />}>
                  <Route index element={<DoctorDashboard />} />
                  <Route path="patients" element={<DoctorPatientsPage />} />
                  <Route path="patients/:id" element={<DoctorPatientDetailPage />} />
                  <Route path="ehr/:patientId" element={<Navigate to=".." replace />} />
                  <Route path="consultations" element={<TelemedicinePage />} />
                  <Route path="telemedicine" element={<TelemedicinePage />} />
                  <Route path="referrals" element={<ReferralsPage />} />
                  <Route path="emergencies" element={<ASHAEmergenciesListPage />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                  <Route path="profile" element={<DoctorProfileSetupPage />} />
                  <Route path="appointments" element={<DoctorAppointmentsPage />} />
                </Route>
              </Route>

              {/* Ambulance */}
              <Route element={<ProtectedRoute allowedRoles={["AMBULANCE"]} />}>
                <Route path="/ambulance" element={<AmbulanceLayout />}>
                  <Route index element={<AmbulanceDashboard />} />
                  <Route path="emergency/:id" element={<EmergencyTrackingPage />} />
                  <Route path="history" element={<AmbulanceHistoryPage />} />
                </Route>
              </Route>

              {/* Admin */}
              <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<AdminDashboard />} />
                  <Route path="patients" element={<AdminPatientsPage />} />
                  <Route path="patients/:id" element={<ASHAPatientDetailPage />} />
                  <Route path="asha" element={<AdminPatientsPage />} />
                  <Route path="doctors" element={<AdminPatientsPage />} />
                  <Route path="ambulances" element={<AmbulanceHistoryPage />} />
                  <Route path="hospitals" element={<AdminHospitalsPage />} />
                  <Route path="emergencies" element={<AdminEmergenciesPage />} />
                  <Route path="referrals" element={<ReferralsPage />} />
                  <Route path="analytics" element={<AdminDashboard />} />
                  <Route path="audit" element={<AdminAuditPage />} />
                  <Route path="settings" element={<AdminAuditPage />} />
                </Route>
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </AppBoot>
        </BrowserRouter>
      </I18nProvider>
    </QueryClientProvider>
  );
}
