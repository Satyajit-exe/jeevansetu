import { NavLink, useNavigate } from "react-router-dom";
import { ReactNode } from "react";
import { LucideIcon, LogOut, Bell } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { LanguageSelector } from "@/components/LanguageSelector";
import { OfflineIndicator, ConnectivityControl } from "@/components/StatusIndicators";
import { authApi } from "@/api/auth.api";
import { disconnectSocket } from "@/socket";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

export function AppShell({ navItems, children, title }: { navItems: NavItem[]; children: ReactNode; title: string }) {
  const user = useAuthStore((s) => s.user);
  const clear = useAuthStore((s) => s.clear);
  const navigate = useNavigate();

  async function handleLogout() {
    try {
      await authApi.logout();
    } catch {
      // proceed with local logout regardless of network state
    }
    disconnectSocket();
    clear();
    navigate("/login");
  }

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <OfflineIndicator />
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3">
        <div>
          <p className="text-sm font-bold text-brand-700">JeevanSetu</p>
          <p className="text-xs text-gray-500">{title}</p>
        </div>
        <div className="flex items-center gap-2">
          <ConnectivityControl />
          <LanguageSelector />
          <NavLink to="notifications" className="tap-target rounded-lg p-2 text-gray-500 hover:bg-gray-100" aria-label="Notifications">
            <Bell className="h-5 w-5" />
          </NavLink>
          <button onClick={handleLogout} className="tap-target rounded-lg p-2 text-gray-500 hover:bg-gray-100" aria-label="Log out">
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </header>

      <div className="flex flex-1">
        <nav className="hidden w-56 flex-shrink-0 border-r border-gray-200 bg-white p-3 md:block">
          <p className="mb-3 px-2 text-xs font-medium text-gray-400">{user?.name}</p>
          <ul className="space-y-1">
            {navItems.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive ? "bg-brand-50 text-brand-700" : "text-gray-600 hover:bg-gray-100"
                    }`
                  }
                >
                  <item.icon className="h-4.5 w-4.5" />
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <main className="flex-1 overflow-x-hidden p-4 pb-24 md:pb-4">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-gray-200 bg-white md:hidden">
        {navItems.slice(0, 5).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `tap-target flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium ${
                isActive ? "text-brand-700" : "text-gray-500"
              }`
            }
          >
            <item.icon className="h-5 w-5" />
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
