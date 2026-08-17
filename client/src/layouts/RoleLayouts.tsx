import { Outlet } from "react-router-dom";
import { Home, Users, Stethoscope, Pill, Calendar, FileText, Siren, Repeat, ListChecks, RefreshCw, Bell, Truck, LayoutDashboard, Hospital, Activity, MessageSquare } from "lucide-react";
import { AppShell, NavItem } from "@/layouts/AppShell";

const patientNav: NavItem[] = [
  { to: "/patient", label: "Home", icon: Home },
  { to: "/patient/ehr", label: "Records", icon: FileText },
  { to: "/patient/appointments", label: "Appointments", icon: Calendar },
  { to: "/patient/medicines", label: "Medicine", icon: Pill },
  { to: "/patient/telemedicine", label: "Doctor", icon: Stethoscope },
  { to: "/patient/assistant", label: "Health Assistant", icon: MessageSquare },
];
export function PatientLayout() {
  return (
    <AppShell navItems={patientNav} title="Patient Portal">
      <Outlet />
    </AppShell>
  );
}

const ashaNav: NavItem[] = [
  { to: "/asha", label: "Dashboard", icon: Home },
  { to: "/asha/patients", label: "Patients", icon: Users },
  { to: "/asha/emergencies", label: "Emergencies", icon: Siren },
  { to: "/asha/referrals", label: "Referrals", icon: Repeat },
  { to: "/asha/tasks", label: "Tasks", icon: ListChecks },
  { to: "/asha/sync", label: "Sync", icon: RefreshCw },
  { to: "/asha/notifications", label: "Alerts", icon: Bell },
];
export function ASHALayout() {
  return (
    <AppShell navItems={ashaNav} title="ASHA Worker">
      <Outlet />
    </AppShell>
  );
}

const doctorNav: NavItem[] = [
  { to: "/doctor", label: "Dashboard", icon: Home },
  { to: "/doctor/appointments", label: "Appointments", icon: Calendar },
  { to: "/doctor/patients", label: "Patients", icon: Users },
  { to: "/doctor/telemedicine", label: "Consult", icon: Stethoscope },
  { to: "/doctor/referrals", label: "Referrals", icon: Repeat },
  { to: "/doctor/emergencies", label: "Emergencies", icon: Siren },
];
export function DoctorLayout() {
  return (
    <AppShell navItems={doctorNav} title="Doctor / PHC">
      <Outlet />
    </AppShell>
  );
}

const ambulanceNav: NavItem[] = [
  { to: "/ambulance", label: "Dashboard", icon: Truck },
  { to: "/ambulance/history", label: "History", icon: Activity },
];
export function AmbulanceLayout() {
  return (
    <AppShell navItems={ambulanceNav} title="Ambulance">
      <Outlet />
    </AppShell>
  );
}

const adminNav: NavItem[] = [
  { to: "/admin", label: "Command Center", icon: LayoutDashboard },
  { to: "/admin/patients", label: "Patients", icon: Users },
  { to: "/admin/emergencies", label: "Emergencies", icon: Siren },
  { to: "/admin/referrals", label: "Referrals", icon: Repeat },
  { to: "/admin/hospitals", label: "Hospitals", icon: Hospital },
  { to: "/admin/audit", label: "Audit Log", icon: FileText },
];
export function AdminLayout() {
  return (
    <AppShell navItems={adminNav} title="Rural Health Command Center">
      <Outlet />
    </AppShell>
  );
}
