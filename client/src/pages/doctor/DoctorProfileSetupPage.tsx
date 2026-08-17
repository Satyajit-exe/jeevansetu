import { useState, useEffect } from "react";
import { api } from "@/api/client";
import { Card, Input, Select, Alert } from "@/components/primitives";
import { Button } from "@/components/Button";
import { Stethoscope, Calendar, Clock, Building2, User } from "lucide-react";

export default function DoctorProfileSetupPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const [specialization, setSpecialization] = useState("General Physician");
  const [facility, setFacility] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [qualification, setQualification] = useState("");
  const [experienceYears, setExperienceYears] = useState(0);
  const [consultationFee, setConsultationFee] = useState(300);
  const [consultationDuration, setConsultationDuration] = useState(15);
  const [onlineConsultationAvailable, setOnlineConsultationAvailable] = useState(true);

  const [clinicName, setClinicName] = useState("");
  const [clinicAddress, setClinicAddress] = useState("");
  const [clinicCity, setClinicCity] = useState("");
  const [clinicState, setClinicState] = useState("");
  const [clinicPin, setClinicPin] = useState("");
  const [clinicPhone, setClinicPhone] = useState("");

  const [workingDays, setWorkingDays] = useState<string[]>(["MON", "TUE", "WED", "THU", "FRI", "SAT"]);
  const [workingHours, setWorkingHours] = useState({ start: "09:00", end: "17:00" });
  const [breakTime, setBreakTime] = useState({ start: "13:00", end: "14:00" });

  useEffect(() => {
    async function fetchProfile() {
      try {
        const res = await api.get("/doctors/profile/me");
        if (res.data?.success && res.data?.data) {
          const profile = res.data.data;
          setSpecialization(profile.specialization || "General Physician");
          setFacility(profile.facility || "");
          setLicenseNumber(profile.licenseNumber || "");
          setQualification(profile.qualification || "");
          setExperienceYears(profile.experienceYears || 0);
          setConsultationFee(profile.consultationFee ?? 300);
          setConsultationDuration(profile.consultationDuration ?? 15);
          setOnlineConsultationAvailable(profile.onlineConsultationAvailable ?? true);
          setClinicName(profile.clinicName || "");
          setClinicAddress(profile.clinicAddress || "");
          setClinicCity(profile.clinicCity || "");
          setClinicState(profile.clinicState || "");
          setClinicPin(profile.clinicPin || "");
          setClinicPhone(profile.clinicPhone || "");
          if (profile.workingDays) setWorkingDays(profile.workingDays);
          if (profile.workingHours) setWorkingHours(profile.workingHours);
          if (profile.breakTime) setBreakTime(profile.breakTime);
        }
      } catch (err: any) {
        console.error("Failed to load doctor profile", err);
        setError("Could not load profile configuration.");
      } finally {
        setLoading(false);
      }
    }
    fetchProfile();
  }, []);

  async function handleSave() {
    setSaving(true);
    setError("");
    setSuccess(false);
    try {
      await api.put("/doctors/profile/me", {
        specialization,
        facility: facility || clinicName || "Primary Health Centre",
        licenseNumber: licenseNumber || "JS-LIC-TEMP",
        qualification,
        experienceYears: Number(experienceYears),
        consultationFee: Number(consultationFee),
        consultationDuration: Number(consultationDuration),
        onlineConsultationAvailable,
        clinicName,
        clinicAddress,
        clinicCity,
        clinicState,
        clinicPin,
        clinicPhone,
        workingDays,
        workingHours,
        breakTime,
      });
      setSuccess(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: any) {
      console.error("Failed to save profile", err);
      setError(err.response?.data?.message || "Failed to update profile settings.");
    } finally {
      setSaving(false);
    }
  }

  const toggleDay = (day: string) => {
    setWorkingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const daysList = [
    { label: "Mon", value: "MON" },
    { label: "Tue", value: "TUE" },
    { label: "Wed", value: "WED" },
    { label: "Thu", value: "THU" },
    { label: "Fri", value: "FRI" },
    { label: "Sat", value: "SAT" },
    { label: "Sun", value: "SUN" },
  ];

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Configure Doctor Profile</h1>
        <p className="text-sm text-gray-500">Set up your credentials, clinic information, and booking availability.</p>
      </div>

      {success && <Alert variant="success">Your profile configurations have been saved and you are now active in the directory.</Alert>}
      {error && <Alert variant="error">{error}</Alert>}

      <div className="grid gap-6 md:grid-cols-2">
        {/* Professional details */}
        <Card className="space-y-4 p-5">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-2">
            <User className="h-5 w-5 text-brand-600" />
            <h2 className="font-bold text-gray-800">Personal & Professional Info</h2>
          </div>

          <Select
            label="Specialization"
            value={specialization}
            onChange={(e) => setSpecialization(e.target.value)}
          >
            <option value="General Physician">General Physician</option>
            <option value="Cardiologist">Cardiologist</option>
            <option value="Dermatologist">Dermatologist</option>
            <option value="Pediatrician">Pediatrician</option>
            <option value="Gynecologist">Gynecologist</option>
            <option value="Orthopedic">Orthopedic</option>
            <option value="ENT">ENT</option>
            <option value="Ophthalmologist">Ophthalmologist</option>
            <option value="Neurologist">Neurologist</option>
            <option value="Dentist">Dentist</option>
            <option value="Psychiatrist">Psychiatrist</option>
            <option value="Other">Other</option>
          </Select>

          <Input
            label="Qualifications"
            value={qualification}
            onChange={(e) => setQualification(e.target.value)}
            placeholder="e.g. MBBS, MD (General Medicine)"
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="License Number"
              value={licenseNumber}
              onChange={(e) => setLicenseNumber(e.target.value)}
              placeholder="Medical Council Registration"
              required
            />
            <Input
              label="Experience (Years)"
              type="number"
              value={experienceYears}
              onChange={(e) => setExperienceYears(parseInt(e.target.value) || 0)}
              required
            />
          </div>
        </Card>

        {/* Consultation configs */}
        <Card className="space-y-4 p-5">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-2">
            <Stethoscope className="h-5 w-5 text-brand-600" />
            <h2 className="font-bold text-gray-800">Consultation Settings</h2>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Consultation Fee (₹)"
              type="number"
              value={consultationFee}
              onChange={(e) => setConsultationFee(parseInt(e.target.value) || 0)}
              required
            />
            <Input
              label="Slot Duration (Mins)"
              type="number"
              value={consultationDuration}
              onChange={(e) => setConsultationDuration(parseInt(e.target.value) || 15)}
              required
            />
          </div>

          <div className="flex items-center gap-3 pt-3">
            <input
              id="onlineConsult"
              type="checkbox"
              checked={onlineConsultationAvailable}
              onChange={(e) => setOnlineConsultationAvailable(e.target.checked)}
              className="h-4.5 w-4.5 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
            />
            <label htmlFor="onlineConsult" className="text-sm font-semibold text-gray-700 select-none">
              Enable Telemedicine / Video Consultations
            </label>
          </div>
        </Card>

        {/* Clinic Info */}
        <Card className="space-y-4 p-5 md:col-span-2">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-2">
            <Building2 className="h-5 w-5 text-brand-600" />
            <h2 className="font-bold text-gray-800">Clinic / Hospital Facility Information</h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Clinic/Facility Name"
              value={clinicName}
              onChange={(e) => setClinicName(e.target.value)}
              placeholder="e.g. Apollo Clinic / PHC Odapada"
              required
            />
            <Input
              label="Clinic Contact Phone"
              value={clinicPhone}
              onChange={(e) => setClinicPhone(e.target.value)}
              placeholder="10-digit number"
            />
          </div>

          <Input
            label="Clinic Address"
            value={clinicAddress}
            onChange={(e) => setClinicAddress(e.target.value)}
            placeholder="Street address, block details"
            required
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="City"
              value={clinicCity}
              onChange={(e) => setClinicCity(e.target.value)}
              required
            />
            <Input
              label="State"
              value={clinicState}
              onChange={(e) => setClinicState(e.target.value)}
              required
            />
            <Input
              label="ZIP / PIN Code"
              value={clinicPin}
              onChange={(e) => setClinicPin(e.target.value)}
              required
            />
          </div>
        </Card>

        {/* Availability */}
        <Card className="space-y-4 p-5 md:col-span-2">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-2">
            <Calendar className="h-5 w-5 text-brand-600" />
            <h2 className="font-bold text-gray-800">Weekly Availability Hours</h2>
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold text-gray-500 uppercase tracking-wide">Working Days</label>
            <div className="flex flex-wrap gap-3">
              {daysList.map((d) => {
                const active = workingDays.includes(d.value);
                return (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => toggleDay(d.value)}
                    className={`tap-target rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                      active
                        ? "bg-brand-50 text-brand-700 border-2 border-brand-500"
                        : "bg-gray-50 text-gray-500 border border-gray-200 hover:bg-gray-100"
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <span className="flex items-center gap-1 text-xs font-bold text-gray-500 uppercase tracking-wide">
                <Clock className="h-3.5 w-3.5" /> Working Hours
              </span>
              <div className="flex gap-2 items-center">
                <Input
                  type="time"
                  value={workingHours.start}
                  onChange={(e) => setWorkingHours((prev) => ({ ...prev, start: e.target.value }))}
                />
                <span className="text-gray-400">to</span>
                <Input
                  type="time"
                  value={workingHours.end}
                  onChange={(e) => setWorkingHours((prev) => ({ ...prev, end: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-2">
              <span className="flex items-center gap-1 text-xs font-bold text-gray-500 uppercase tracking-wide">
                <Clock className="h-3.5 w-3.5" /> Break Duration
              </span>
              <div className="flex gap-2 items-center">
                <Input
                  type="time"
                  value={breakTime.start}
                  onChange={(e) => setBreakTime((prev) => ({ ...prev, start: e.target.value }))}
                />
                <span className="text-gray-400">to</span>
                <Input
                  type="time"
                  value={breakTime.end}
                  onChange={(e) => setBreakTime((prev) => ({ ...prev, end: e.target.value }))}
                />
              </div>
            </div>
          </div>
        </Card>
      </div>

      <div className="flex justify-end gap-3">
        <Button size="lg" loading={saving} onClick={handleSave} className="px-8 font-bold">
          Save Configuration
        </Button>
      </div>
    </div>
  );
}
