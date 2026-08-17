import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { HeartPulse } from "lucide-react";
import { Button } from "@/components/Button";
import { Input, Alert, Card } from "@/components/primitives";
import { authApi } from "@/api/auth.api";
import { useAuthStore } from "@/store/authStore";
import { connectSocket } from "@/socket";
import { Role } from "@shared/constants";

const DEMO_ACCOUNTS: { label: string; email: string; role: Role }[] = [
  { label: "Patient — Ramesh Kumar", email: "patient@jeevansetu.demo", role: "PATIENT" },
  { label: "ASHA — Sunita Devi", email: "asha@jeevansetu.demo", role: "ASHA" },
  { label: "Doctor — Dr. Anil Mohapatra", email: "doctor@jeevansetu.demo", role: "DOCTOR" },
  { label: "Ambulance — Bikash Rana", email: "ambulance@jeevansetu.demo", role: "AMBULANCE" },
  { label: "Admin Officer", email: "admin@jeevansetu.demo", role: "ADMIN" },
];

const roleHome: Record<Role, string> = {
  PATIENT: "/patient",
  ASHA: "/asha",
  DOCTOR: "/doctor",
  AMBULANCE: "/ambulance",
  ADMIN: "/admin",
  CAREGIVER: "/patient",
};

export default function LoginPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("Demo@1234");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { user, accessToken, refreshToken } = await authApi.login({ email, password });
      setSession(user, accessToken, refreshToken);
      connectSocket(accessToken);
      navigate(roleHome[user.role]);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Login failed. Check your credentials.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600 text-white">
            <HeartPulse className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-gray-900">Log in to JeevanSetu</h1>
          <p className="text-sm text-gray-500">Healthcare that reaches the last mile.</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          {error && <Alert variant="error">{error}</Alert>}
          <Input label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          <Input label="Password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" className="w-full" loading={loading}>
            Log in
          </Button>
          <p className="text-center text-sm text-gray-500">
            No account?{" "}
            <Link to="/register" className="font-medium text-brand-700">
              Register
            </Link>
          </p>
        </form>

        <Card className="mt-6 p-5">
          <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-400">Demo Accounts</h2>
          <div className="space-y-2">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                type="button"
                onClick={() => {
                  setEmail(account.email);
                  setPassword("Demo@1234");
                }}
                className="flex w-full items-center justify-between rounded-xl border border-gray-100 bg-gray-50 px-3 py-2 text-left text-xs font-medium text-gray-700 transition hover:bg-gray-100"
              >
                <span>{account.label}</span>
                <span className="rounded-md bg-gray-200 px-1.5 py-0.5 text-[10px] font-bold uppercase text-gray-600">
                  {account.role}
                </span>
              </button>
            ))}
          </div>
        </Card>

      </div>
    </div>
  );
}
