import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { v4 as uuid } from "uuid";
import { connectDB, disconnectDB } from "@/config/db";
import { User } from "@/models/User";
import { Patient, generatePatientId } from "@/models/Patient";
import { ASHAProfile, DoctorProfile } from "@/models/StaffProfiles";
import { Ambulance, Hospital } from "@/models/Ambulance";
import { HealthRecord } from "@/models/HealthRecord";
import { logger } from "@/utils/logger";

// NOTE: All data below is FICTIONAL DEMO DATA for evaluation purposes only.
// Demo account passwords are seeded here (hashed) purely so evaluators can log in;
// this pattern is not appropriate for a real production seed.
const DEMO_PASSWORD = "Demo@1234";

async function run() {
  await connectDB();
  logger.info("Clearing existing collections for a clean demo seed...");
  await Promise.all([
    User.deleteMany({}),
    Patient.deleteMany({}),
    ASHAProfile.deleteMany({}),
    DoctorProfile.deleteMany({}),
    Ambulance.deleteMany({}),
    Hospital.deleteMany({}),
    HealthRecord.deleteMany({}),
    mongoose.connection.collection("emergencies").deleteMany({}).catch(() => {}),
  ]);

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  const [patientUser, ashaUser, doctorUser, ambulanceUser, adminUser] = await User.create([
    { name: "Ramesh Kumar", email: "patient@jeevansetu.demo", phone: "9000000001", passwordHash, role: "PATIENT", language: "hi" },
    { name: "Sunita Devi", email: "asha@jeevansetu.demo", phone: "9000000002", passwordHash, role: "ASHA", language: "hi" },
    { name: "Dr. Anil Mohapatra", email: "doctor@jeevansetu.demo", phone: "9000000003", passwordHash, role: "DOCTOR", language: "en" },
    { name: "Bikash Rana", email: "ambulance@jeevansetu.demo", phone: "9000000004", passwordHash, role: "AMBULANCE", language: "or" },
    { name: "Admin Officer", email: "admin@jeevansetu.demo", phone: "9000000005", passwordHash, role: "ADMIN", language: "en" },
  ]);

  const asha = await ASHAProfile.create({
    userId: ashaUser._id,
    ashaId: "JS-ASHA-000001",
    assignedVillage: "Example Village",
    panchayat: "Example Panchayat",
    district: "Khordha",
    availability: "AVAILABLE",
    currentLocation: { lat: 20.2961, lng: 85.8245, updatedAt: new Date() },
  });

  await DoctorProfile.create({
    userId: doctorUser._id,
    doctorId: "JS-DOC-000001",
    specialization: "General Medicine",
    facility: "Example PHC",
    licenseNumber: "DEMO-LIC-0001",
    availability: "AVAILABLE",
  });

  const hospital = await Hospital.create({
    name: "Example Primary Health Centre",
    facilityType: "PHC",
    address: "Main Road, Example Village",
    village: "Example Village",
    district: "Khordha",
    location: { lat: 20.301, lng: 85.83 },
    phone: "9000000099",
    emergencyAvailable: true,
  });

  const ambulance = await Ambulance.create({
    ambulanceId: "JS-AMB-000001",
    userId: ambulanceUser._id,
    vehicleNumber: "OD-02-AB-1234",
    driverName: "Bikash Rana",
    phone: "9000000004",
    status: "AVAILABLE",
    assignedHospital: hospital._id,
    currentLocation: { lat: 20.29, lng: 85.82, updatedAt: new Date() },
  });

  const patientId = await generatePatientId();
  const patient = await Patient.create({
    userId: patientUser._id,
    patientId,
    fullName: "Ramesh Kumar",
    age: 52,
    gender: "MALE",
    phone: "9000000001",
    address: "House No. 12, Near Primary School",
    village: "Example Village",
    panchayat: "Example Panchayat",
    district: "Khordha",
    landmark: "Near Primary School",
    emergencyContact: { name: "Geeta Kumar", phone: "9000000011", relation: "Spouse" },
    bloodGroup: "B+",
    allergies: [],
    chronicConditions: ["Diabetes", "Hypertension"],
    currentMedications: ["Metformin 500mg", "Amlodipine 5mg"],
    assignedASHA: ashaUser._id,
    riskLevel: "MEDIUM",
  });

  await HealthRecord.create({
    patientId: patient._id,
    createdBy: ashaUser._id,
    updatedBy: doctorUser._id,
    events: [
      {
        eventId: uuid(),
        eventType: "REGISTRATION",
        providerId: ashaUser._id,
        providerRole: "ASHA",
        date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 60),
        notes: "Patient registered during village health camp.",
        status: "CONFIRMED",
        aiGenerated: false,
      },
      {
        eventId: uuid(),
        eventType: "SCREENING",
        providerId: ashaUser._id,
        providerRole: "ASHA",
        date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 45),
        notes: "Hypertension and diabetes screening. BP 142/92, blood glucose (fasting) 138 mg/dL.",
        vitals: { bp: "142/92", glucose: "138 mg/dL" },
        status: "CONFIRMED",
        aiGenerated: false,
      },
      {
        eventId: uuid(),
        eventType: "CONSULTATION",
        providerId: doctorUser._id,
        providerRole: "DOCTOR",
        date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30),
        notes: "Reviewed screening results. Started on Metformin and Amlodipine. Advised follow-up in 4 weeks.",
        status: "CONFIRMED",
        aiGenerated: false,
      },
    ],
  });

  // A handful of additional demo patients for ASHA/doctor list views.
  const extraNames = [
    { fullName: "Kamala Nayak", age: 34, gender: "FEMALE", risk: "LOW" as const },
    { fullName: "Suresh Pradhan", age: 67, gender: "MALE", risk: "HIGH" as const },
    { fullName: "Anita Sahoo", age: 28, gender: "FEMALE", risk: "MEDIUM" as const },
  ];
  for (const p of extraNames) {
    const pid = await generatePatientId();
    const created = await Patient.create({
      patientId: pid,
      fullName: p.fullName,
      age: p.age,
      gender: p.gender,
      phone: "90000000" + Math.floor(10 + Math.random() * 89),
      address: "Village address, Example Village",
      village: "Example Village",
      district: "Khordha",
      emergencyContact: { name: "Family Contact", phone: "9000000000" },
      assignedASHA: ashaUser._id,
      riskLevel: p.risk,
    });
    await HealthRecord.create({
      patientId: created._id,
      createdBy: ashaUser._id,
      updatedBy: ashaUser._id,
      events: [
        {
          eventId: uuid(),
          eventType: "REGISTRATION",
          providerId: ashaUser._id,
          providerRole: "ASHA",
          date: new Date(),
          notes: "Patient registered.",
          status: "CONFIRMED",
          aiGenerated: false,
        },
      ],
    });
  }

  logger.info("Seed complete.");
  logger.info("=== DEMO ACCOUNTS (password for all: Demo@1234) ===");
  logger.info("patient@jeevansetu.demo | asha@jeevansetu.demo | doctor@jeevansetu.demo | ambulance@jeevansetu.demo | admin@jeevansetu.demo");
  logger.info(`Demo emergency scenario patient: ${patient.fullName} (${patient.patientId})`);

  await disconnectDB();
}

run().catch((err) => {
  logger.error("Seed failed", { error: (err as Error).message });
  process.exit(1);
});
