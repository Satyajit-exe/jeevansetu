import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { Card, Input, Alert } from "@/components/primitives";
import { Button } from "@/components/Button";
import { useAuthStore } from "@/store/authStore";
import { 
  Stethoscope, Calendar, Clock, MapPin, Phone, Building2, Search, ArrowLeft, CheckCircle2 
} from "lucide-react";
import { patientApi } from "@/api";

const SPECIALIZATIONS = [
  "General Physician",
  "Cardiologist",
  "Dermatologist",
  "Pediatrician",
  "Gynecologist",
  "Orthopedic",
  "ENT",
  "Ophthalmologist",
  "Neurologist",
  "Dentist",
  "Psychiatrist"
];

export default function BookAppointmentPage() {
  const user = useAuthStore((s) => s.user);
  const isASHA = user?.role === "ASHA";
  const queryClient = useQueryClient();

  // Search & Filtering State
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSpecialization, setSelectedSpecialization] = useState("");
  const [cityFilter, setCityFilter] = useState("");

  // Booking process state
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTimeSlot, setSelectedTimeSlot] = useState("");
  const [reason, setReason] = useState("");
  const [patientId, setPatientId] = useState(""); // If ASHA books

  // Success / Error
  const [successTicket, setSuccessTicket] = useState<any>(null);
  const [bookingError, setBookingError] = useState("");

  // Fetching profiles
  const patientsQuery = useQuery({
    queryKey: ["asha-patients-list"],
    queryFn: () => patientApi.list(),
    enabled: isASHA
  });

  const doctorsQuery = useQuery({
    queryKey: ["doctors-directory", selectedSpecialization, cityFilter],
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (selectedSpecialization) params.specialization = selectedSpecialization;
      if (cityFilter) params.city = cityFilter;
      const res = await api.get("/doctors", { params });
      return res.data.data;
    }
  });

  // Resolve current Patient ID if patient logs in directly
  const myPatientRecordQuery = useQuery({
    queryKey: ["my-patient-record-booking", user?.id],
    queryFn: () => patientApi.list({ search: user?.name ?? "" }),
    enabled: !isASHA && Boolean(user)
  });

  const resolvedPatientId = isASHA 
    ? patientId 
    : myPatientRecordQuery.data?.data?.[0]?._id;

  // Book Mutation
  const bookMutation = useMutation({
    mutationFn: async (payload: any) => {
      const res = await api.post("/appointments", payload);
      return res.data.data;
    },
    onSuccess: (data) => {
      setSuccessTicket(data);
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
    },
    onError: (err: any) => {
      setBookingError(err.response?.data?.message || "This appointment slot is no longer available.");
    }
  });

  // Generate Slots dynamically based on selected doctor settings
  const generateSlots = () => {
    if (!selectedDoctor) return [];
    const workingHours = selectedDoctor.workingHours || { start: "09:00", end: "17:00" };
    const breakTime = selectedDoctor.breakTime || { start: "13:00", end: "14:00" };
    const duration = selectedDoctor.consultationDuration || 15;

    const slots: string[] = [];
    const [startH, startM] = workingHours.start.split(":").map(Number);
    const [endH, endM] = workingHours.end.split(":").map(Number);
    const [breakStartH, breakStartM] = breakTime.start.split(":").map(Number);
    const [breakEndH, breakEndM] = breakTime.end.split(":").map(Number);

    let current = new Date();
    current.setHours(startH, startM, 0, 0);

    const end = new Date();
    end.setHours(endH, endM, 0, 0);

    const breakStart = new Date();
    breakStart.setHours(breakStartH, breakStartM, 0, 0);

    const breakEnd = new Date();
    breakEnd.setHours(breakEndH, breakEndM, 0, 0);

    while (current < end) {
      // Check if slot falls in break time
      if (current >= breakStart && current < breakEnd) {
        current.setMinutes(current.getMinutes() + duration);
        continue;
      }
      
      const hours = String(current.getHours()).padStart(2, "0");
      const minutes = String(current.getMinutes()).padStart(2, "0");
      slots.push(`${hours}:${minutes}`);
      
      current.setMinutes(current.getMinutes() + duration);
    }
    return slots;
  };

  const timeSlots = generateSlots();

  async function handleBook() {
    setBookingError("");
    let patientDbId = resolvedPatientId;

    if (!patientDbId && !isASHA && user) {
      // Auto-create Patient clinical profile on the fly if the patient logs in directly
      try {
        const newPatient = await patientApi.create({
          fullName: user.name,
          age: 30, // default placeholder
          gender: "MALE", // default placeholder
          phone: user.phone || "0000000000",
          address: "Registered Address",
          village: "Registered Village",
          district: "Registered District",
          emergencyContact: { name: "Self", phone: user.phone || "0000000000" },
          allergies: [],
          chronicConditions: [],
          currentMedications: []
        });
        patientDbId = newPatient._id;
        queryClient.invalidateQueries({ queryKey: ["my-patient-record-booking"] });
      } catch (err: any) {
        console.error("Auto patient creation failed", err);
        setBookingError("Could not initialize your clinical record. Please contact your ASHA worker to register your profile.");
        return;
      }
    }

    if (!patientDbId) {
      setBookingError("Please select a patient before booking.");
      return;
    }
    if (!selectedDate || !selectedTimeSlot) {
      setBookingError("Please select both a date and a time slot.");
      return;
    }
    if (!reason.trim()) {
      setBookingError("Please enter a reason/symptom for the consultation.");
      return;
    }

    const apptDateTime = new Date(`${selectedDate}T${selectedTimeSlot}`);
    bookMutation.mutate({
      patientId: patientDbId,
      doctorId: selectedDoctor.userId?._id || selectedDoctor.userId,
      appointmentDate: apptDateTime.toISOString(),
      reason,
      mode: selectedDoctor.onlineConsultationAvailable ? "TELEMEDICINE" : "IN_PERSON"
    });
  }

  // Filter list locally based on search term
  const filteredDoctors = (doctorsQuery.data || []).filter((doc: any) => {
    const term = searchTerm.toLowerCase();
    return (
      (doc.userId?.name || "").toLowerCase().includes(term) ||
      (doc.specialization || "").toLowerCase().includes(term) ||
      (doc.clinicName || "").toLowerCase().includes(term)
    );
  });

  // Reset Booking view
  const resetFlow = () => {
    setSelectedDoctor(null);
    setSelectedDate("");
    setSelectedTimeSlot("");
    setReason("");
    setSuccessTicket(null);
    setBookingError("");
  };

  // 1. Success Screen
  if (successTicket) {
    return (
      <div className="mx-auto max-w-xl space-y-6 pb-12">
        <Card className="text-center p-8 space-y-4 border border-emerald-100 bg-emerald-50/10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
            <CheckCircle2 className="h-10 w-10 text-emerald-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Appointment Booked Successfully!</h1>
          <p className="text-sm text-gray-500">Your consultation has been scheduled with the healthcare provider.</p>
          
          <div className="border-t border-dashed border-gray-200 pt-4 text-left space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Doctor:</span>
              <span className="font-semibold text-gray-900">{selectedDoctor.userId?.name}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Specialization:</span>
              <span className="font-semibold text-gray-900">{selectedDoctor.specialization}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Date & Time:</span>
              <span className="font-semibold text-gray-900">
                {new Date(successTicket.appointmentDate).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Consultation Type:</span>
              <span className="font-semibold text-emerald-600">{successTicket.mode}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Clinic Name:</span>
              <span className="font-semibold text-gray-900">{selectedDoctor.clinicName}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Fee:</span>
              <span className="font-semibold text-gray-900">₹{selectedDoctor.consultationFee}</span>
            </div>
          </div>

          <Button className="w-full mt-4" onClick={resetFlow}>
            Book Another Appointment
          </Button>
        </Card>
      </div>
    );
  }

  // 2. Booking Slot Selector & Doctor Profile Page
  if (selectedDoctor) {
    return (
      <div className="mx-auto max-w-3xl space-y-6 pb-12">
        <button 
          onClick={() => setSelectedDoctor(null)} 
          className="flex items-center gap-1 text-sm font-bold text-brand-700 hover:text-brand-800"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Directory
        </button>

        {bookingError && <Alert variant="error">{bookingError}</Alert>}

        <div className="grid gap-6 md:grid-cols-3">
          {/* Profile Card */}
          <Card className="p-5 md:col-span-1 space-y-4 h-fit">
            <div className="text-center border-b border-gray-100 pb-4">
              <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-full bg-brand-50 border border-brand-200">
                <Stethoscope className="h-10 w-10 text-brand-600" />
              </div>
              <h2 className="font-bold text-gray-900 text-lg">{selectedDoctor.userId?.name}</h2>
              <p className="text-xs font-bold text-brand-700 uppercase tracking-wide">{selectedDoctor.specialization}</p>
            </div>

            <div className="space-y-2 text-xs text-gray-600">
              <p><strong>Qualification:</strong> {selectedDoctor.qualification || "MBBS"}</p>
              <p><strong>Experience:</strong> {selectedDoctor.experienceYears || 0} years</p>
              <p><strong>Fee:</strong> ₹{selectedDoctor.consultationFee}</p>
            </div>

            <div className="border-t border-gray-100 pt-3 space-y-2 text-xs text-gray-600">
              <p className="flex items-center gap-1.5 font-semibold text-gray-800">
                <Building2 className="h-3.5 w-3.5 text-gray-400" /> {selectedDoctor.clinicName}
              </p>
              <p className="flex items-start gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-gray-400 mt-0.5" />
                <span>{selectedDoctor.clinicAddress}, {selectedDoctor.clinicCity}, {selectedDoctor.clinicState}</span>
              </p>
              <p className="flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-gray-400" /> {selectedDoctor.clinicPhone || "N/A"}
              </p>
            </div>
          </Card>

          {/* Slot Form */}
          <Card className="p-5 md:col-span-2 space-y-4">
            <h3 className="font-bold text-gray-900 border-b border-gray-100 pb-2">Schedule Consultation</h3>

            {isASHA && (
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Select Patient</label>
                <select 
                  value={patientId} 
                  onChange={(e) => setPatientId(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 p-2.5 text-sm focus:border-brand-500 focus:ring-brand-500"
                >
                  <option value="">-- Select Patient --</option>
                  {patientsQuery.data?.data.map((p: any) => (
                    <option key={p._id} value={p._id}>{p.fullName} ({p.village})</option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Consultation Date</label>
                <input 
                  type="date"
                  value={selectedDate}
                  min={new Date().toISOString().split("T")[0]}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 p-2.5 text-sm focus:border-brand-500 focus:ring-brand-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Available Time Slot</label>
                <select
                  value={selectedTimeSlot}
                  onChange={(e) => setSelectedTimeSlot(e.target.value)}
                  disabled={!selectedDate}
                  className="w-full rounded-xl border border-gray-200 p-2.5 text-sm focus:border-brand-500 focus:ring-brand-500 disabled:opacity-50"
                >
                  <option value="">-- Choose Slot --</option>
                  {timeSlots.map((slot) => (
                    <option key={slot} value={slot}>{slot}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Symptoms / Reason for Consult</label>
              <textarea 
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Brief description of complaints (e.g. fever, headache, checkup)"
                className="w-full rounded-xl border border-gray-200 p-2.5 text-sm focus:border-brand-500 focus:ring-brand-500"
              />
            </div>

            <Button 
              className="w-full mt-2 font-bold" 
              loading={bookMutation.isPending}
              onClick={handleBook}
            >
              Confirm Booking
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  // 3. Find Doctor & Directory List View
  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Find a Doctor</h1>
        <p className="text-sm text-gray-500">Search and schedule consultations directly with registered clinic specialists.</p>
      </div>

      {/* Directory filters */}
      <Card className="p-4 space-y-3">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name, specialization..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-gray-200 pl-9 pr-3 py-2.5 text-sm focus:border-brand-500 focus:ring-brand-500"
            />
          </div>

          <select
            value={selectedSpecialization}
            onChange={(e) => setSelectedSpecialization(e.target.value)}
            className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm focus:border-brand-500 focus:ring-brand-500"
          >
            <option value="">All Specializations</option>
            {SPECIALIZATIONS.map((spec) => (
              <option key={spec} value={spec}>{spec}</option>
            ))}
          </select>

          <input
            type="text"
            placeholder="Filter by city/location"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm focus:border-brand-500 focus:ring-brand-500"
          />
        </div>

        {/* Specialization pills for mobile accessibility */}
        <div className="flex gap-2 overflow-x-auto pb-1 select-none no-scrollbar">
          {SPECIALIZATIONS.slice(0, 6).map((spec) => {
            const active = selectedSpecialization === spec;
            return (
              <button
                key={spec}
                onClick={() => setSelectedSpecialization(active ? "" : spec)}
                className={`tap-target rounded-full px-3.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors border ${
                  active 
                    ? "bg-brand-600 text-white border-brand-600" 
                    : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                }`}
              >
                {spec}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Directory Grid */}
      {doctorsQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <Card key={n} className="h-44 animate-pulse bg-gray-50" />
          ))}
        </div>
      ) : filteredDoctors.length === 0 ? (
        <Card className="text-center p-12 text-gray-500">
          No registered specialists found matching your search.
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDoctors.map((doc: any) => (
            <Card key={doc._id} className="flex flex-col justify-between p-5 space-y-4 hover:shadow-md transition-shadow">
              <div className="space-y-2">
                <div className="flex gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 border border-brand-100">
                    <Stethoscope className="h-5.5 w-5.5 text-brand-600" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 text-sm">{doc.userId?.name}</h3>
                    <p className="text-xs font-bold text-brand-600 uppercase tracking-wide">{doc.specialization}</p>
                  </div>
                </div>

                <div className="text-xs space-y-1 text-gray-500 pt-1">
                  <p className="flex items-center gap-1">
                    <Building2 className="h-3 w-3 shrink-0" /> {doc.clinicName || doc.facility}
                  </p>
                  <p className="flex items-center gap-1">
                    <MapPin className="h-3 w-3 shrink-0" /> {doc.clinicCity || "Balasore"}, {doc.clinicState || "Odisha"}
                  </p>
                  <p className="font-semibold text-gray-700">₹{doc.consultationFee} Consultation</p>
                </div>
              </div>

              <div className="flex gap-2">
                <Button 
                  size="sm" 
                  className="w-full font-bold" 
                  onClick={() => setSelectedDoctor(doc)}
                >
                  Book Appointment
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
