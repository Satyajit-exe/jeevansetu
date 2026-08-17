import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/Button";
import { Input, Select, Alert } from "@/components/primitives";
import { authApi } from "@/api/auth.api";
import { useAuthStore } from "@/store/authStore";
import { connectSocket } from "@/socket";
import { ROLES, Role } from "@shared/constants";

const roleHome: Record<Role, string> = {
  PATIENT: "/patient",
  ASHA: "/asha",
  DOCTOR: "/doctor",
  AMBULANCE: "/ambulance",
  ADMIN: "/admin",
  CAREGIVER: "/patient",
};

export default function RegisterPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", role: "PATIENT" as Role });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { user, accessToken, refreshToken } = await authApi.register(form);
      setSession(user, accessToken, refreshToken);
      connectSocket(accessToken);
      navigate(roleHome[user.role]);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Registration failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-10">
      <form onSubmit={handleSubmit} className="w-full max-w-md space-y-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold text-gray-900">Create your JeevanSetu account</h1>
        {error && <Alert variant="error">{error}</Alert>}
        <Input label="Full name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Input label="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Input label="Phone" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <Input
          label="Password"
          type="password"
          required
          minLength={8}
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <Select label="I am a..." value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r.charAt(0) + r.slice(1).toLowerCase()}
            </option>
          ))}
        </Select>
        <Button type="submit" className="w-full" loading={loading}>
          Create account
        </Button>
        <p className="text-center text-sm text-gray-500">
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-brand-700">
            Log in
          </Link>
        </p>
      </form>
    </div>
  );
}
