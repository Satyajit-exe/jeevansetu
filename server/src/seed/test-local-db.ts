import mongoose from "mongoose";
import { Patient, generatePatientId } from "../models/Patient";
import { HealthRecord } from "../models/HealthRecord";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(__dirname, "../../../.env") });

async function run() {
  const uri = process.env.MONGODB_URI || "mongodb://localhost:27017/jeevansetu";
  console.log(`Connecting to database at: ${uri}`);
  
  await mongoose.connect(uri);
  console.log("Connected successfully!");

  const testName = "Merchant of Venice";
  const patientId = await generatePatientId();
  
  console.log(`Creating test patient: "${testName}" with ID: ${patientId}`);
  
  const patient = await Patient.create({
    fullName: testName,
    patientId,
    age: 45,
    gender: "MALE",
    phone: "9876543210",
    address: "123 Diagnostic Lane",
    village: "Local Test Village",
    district: "Local Test District",
    emergencyContact: { name: "Test Emergency Contact", phone: "9876543211" },
    allergies: [],
    chronicConditions: [],
    currentMedications: [],
    riskLevel: "LOW",
    isActive: true
  });

  console.log(`Success! Patient document created with MongoDB ID: ${patient._id}`);
  
  // Verify by searching for it
  const found = await Patient.findById(patient._id);
  if (found) {
    console.log("Verification Passed: Retrieved document successfully from local MongoDB!");
    console.log(`- Patient Name: ${found.fullName}`);
    console.log(`- Patient ID: ${found.patientId}`);
    console.log(`- Created At: ${found.createdAt}`);
  } else {
    console.log("Verification Failed: Could not retrieve document from local MongoDB!");
  }

  await mongoose.disconnect();
  console.log("Disconnected from database.");
}

run().catch(err => {
  console.error("Error during verification:", err);
  process.exit(1);
});
