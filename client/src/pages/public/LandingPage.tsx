import { Link } from "react-router-dom";
import { HeartPulse, Siren, WifiOff, Stethoscope, ShieldCheck, Users, ArrowRight } from "lucide-react";
import { Button } from "@/components/Button";
import { Card } from "@/components/primitives";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-gray-100 bg-white/90 px-6 py-4 backdrop-blur">
        <div className="flex items-center gap-2 font-bold text-brand-700">
          <HeartPulse className="h-6 w-6" /> JeevanSetu
        </div>
        <nav className="flex items-center gap-3">
          <Link to="/login" className="tap-target px-3 py-2 text-sm font-medium text-gray-600">
            Login
          </Link>
          <Link to="/register">
            <Button size="sm">Get Started</Button>
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="bg-gradient-to-b from-brand-50 to-white px-6 py-20 text-center">
        <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl">
          Healthcare That Reaches the Last Mile.
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-gray-600">
          JeevanSetu connects villagers, ASHA workers, doctors, PHCs and emergency responders through one offline-first healthcare network.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/register">
            <Button size="lg">
              Explore Platform <ArrowRight className="h-5 w-5" />
            </Button>
          </Link>
          <Link to="/login">
            <Button size="lg" variant="danger">
              <Siren className="h-5 w-5" /> Emergency Demo
            </Button>
          </Link>
        </div>
      </section>

      {/* Problem -> Solution */}
      <section className="mx-auto max-w-5xl px-6 py-16">
        <div className="grid gap-6 sm:grid-cols-3">
          <Card>
            <WifiOff className="mb-3 h-6 w-6 text-care-600" />
            <h3 className="mb-1 font-semibold">Offline-First</h3>
            <p className="text-sm text-gray-600">ASHA workers keep registering patients, screening, and updating records even without internet — everything syncs automatically once connected.</p>
          </Card>
          <Card>
            <Siren className="mb-3 h-6 w-6 text-emergency-600" />
            <h3 className="mb-1 font-semibold">Emergency SOS</h3>
            <p className="text-sm text-gray-600">One tap alerts the assigned ASHA worker, the nearest ambulance, and the local PHC simultaneously — with live location and coordination.</p>
          </Card>
          <Card>
            <Stethoscope className="mb-3 h-6 w-6 text-brand-600" />
            <h3 className="mb-1 font-semibold">Telemedicine & EHR</h3>
            <p className="text-sm text-gray-600">A single digital health record follows the patient from village screening to doctor consultation to hospital referral and follow-up.</p>
          </Card>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-gray-50 px-6 py-16">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="mb-8 text-2xl font-bold text-gray-900">How JeevanSetu Works</h2>
          <div className="flex flex-col items-center justify-center gap-4 text-sm font-medium text-gray-700 sm:flex-row">
            <span className="rounded-full bg-white px-4 py-2 shadow-sm">Villager</span>
            <ArrowRight className="h-4 w-4 rotate-90 text-gray-300 sm:rotate-0" />
            <span className="rounded-full bg-white px-4 py-2 shadow-sm">ASHA Worker</span>
            <ArrowRight className="h-4 w-4 rotate-90 text-gray-300 sm:rotate-0" />
            <span className="rounded-full bg-white px-4 py-2 shadow-sm">Doctor / PHC</span>
            <ArrowRight className="h-4 w-4 rotate-90 text-gray-300 sm:rotate-0" />
            <span className="rounded-full bg-white px-4 py-2 shadow-sm">Treatment & Follow-up</span>
          </div>

          <h3 className="mb-3 mt-12 text-lg font-bold text-emergency-700">In an emergency</h3>
          <div className="flex flex-col items-center justify-center gap-3 text-sm font-medium sm:flex-row">
            <span className="rounded-full bg-emergency-50 px-4 py-2 text-emergency-700">Patient hits SOS</span>
            <ArrowRight className="h-4 w-4 rotate-90 text-gray-300 sm:rotate-0" />
            <span className="rounded-full bg-emergency-50 px-4 py-2 text-emergency-700">ASHA + Ambulance + PHC notified together</span>
            <ArrowRight className="h-4 w-4 rotate-90 text-gray-300 sm:rotate-0" />
            <span className="rounded-full bg-emergency-50 px-4 py-2 text-emergency-700">Hospital reached &amp; EHR updated</span>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-16">
        <div className="grid gap-6 sm:grid-cols-2">
          <Card>
            <ShieldCheck className="mb-3 h-6 w-6 text-brand-600" />
            <h3 className="mb-1 font-semibold">Consent & Security</h3>
            <p className="text-sm text-gray-600">Patients control who can see their records. Every access is logged. ABDM-ready architecture for future interoperability (currently in demo mode).</p>
          </Card>
          <Card>
            <Users className="mb-3 h-6 w-6 text-care-600" />
            <h3 className="mb-1 font-semibold">Built for Everyone</h3>
            <p className="text-sm text-gray-600">Low-literacy mode, large touch targets, and voice-assisted entry in English, Hindi and Odia — technology that adapts to the villager.</p>
          </Card>
        </div>
      </section>

      <footer className="border-t border-gray-100 px-6 py-8 text-center text-sm text-gray-500">
        © {new Date().getFullYear()} JeevanSetu — Connecting Villagers to Care, Anytime, Anywhere.
      </footer>
    </div>
  );
}
