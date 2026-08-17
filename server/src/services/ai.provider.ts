// AIProvider abstraction — the application must function fully with zero external
// AI credentials configured. DemoAIProvider implements a rule-based, offline extractor
// that mimics the shape of a real NLP structured-extraction service, and is honestly
// labeled as such. An ExternalAIProvider can be dropped in later using the same interface
// once AI_API_KEY is configured (see @/config/env — never wired up with a placeholder that
// pretends to call a real model when it isn't).

import mongoose from "mongoose";

export interface StructuredDraft {
  patientNameGuess?: string;
  ageGuess?: number;
  conditions: string[];
  symptoms: string[];
  durationText?: string;
  riskFlag: "LOW" | "MEDIUM" | "HIGH";
  summaryNote: string;
  disclaimer: string;
}

export interface AIChatResponse {
  reply: string;
  suggestedAction?: "SOS" | "BOOK_GP" | "VIDEO_CONSULT" | "CONTINUE";
  specialization?: string;
  isEmergency?: boolean;
}

export interface AIProvider {
  extractStructuredNote(rawText: string): Promise<StructuredDraft>;
  summarizePatientHistory(notes: string[]): Promise<string>;
  chat(message: string, history: { role: string; content: string }[]): Promise<AIChatResponse>;
}

const DISCLAIMER = "AI assistance only. Final clinical decisions must be made by qualified healthcare professionals.";

const HIGH_RISK_TERMS = ["breathing difficulty", "chest pain", "unconscious", "severe bleeding", "seizure", "stroke"];
const CONDITION_TERMS = ["diabetes", "hypertension", "asthma", "tuberculosis", "anemia", "malaria", "pregnancy"];
const SYMPTOM_TERMS = ["fever", "weakness", "cough", "vomiting", "diarrhea", "pain", "swelling", "dizziness", "rash"];

export class DemoAIProvider implements AIProvider {
  async extractStructuredNote(rawText: string): Promise<StructuredDraft> {
    const text = rawText.toLowerCase();

    const ageMatch = text.match(/(\d{1,3})\s*(years?|yrs?|year old|y\/o)/);
    const nameMatch = rawText.match(/^([A-Z][a-zA-Z]+)/); // naive: first capitalized word

    const conditions = CONDITION_TERMS.filter((c) => text.includes(c));
    const symptoms = SYMPTOM_TERMS.filter((s) => text.includes(s));
    const durationMatch = text.match(/(\d+)\s*(day|days|week|weeks|month|months)/);

    const isHighRisk = HIGH_RISK_TERMS.some((t) => text.includes(t));

    return {
      patientNameGuess: nameMatch?.[1],
      ageGuess: ageMatch ? parseInt(ageMatch[1], 10) : undefined,
      conditions,
      symptoms,
      durationText: durationMatch?.[0],
      riskFlag: isHighRisk ? "HIGH" : symptoms.length >= 2 ? "MEDIUM" : "LOW",
      summaryNote: `Draft extracted from voice/text note. ${conditions.length ? `Conditions mentioned: ${conditions.join(", ")}. ` : ""}${
        symptoms.length ? `Symptoms mentioned: ${symptoms.join(", ")}. ` : ""
      }${durationMatch ? `Duration: ${durationMatch[0]}.` : ""}`.trim(),
      disclaimer: DISCLAIMER,
    };
  }

  async summarizePatientHistory(notes: string[]): Promise<string> {
    if (notes.length === 0) return "No prior recorded history.";
    const recent = notes.slice(-5);
    return `Summary of last ${recent.length} record(s): ${recent.join(" | ")}. ${DISCLAIMER}`;
  }

  async chat(message: string, history: { role: string; content: string }[]): Promise<AIChatResponse> {
    const text = message.toLowerCase();
    
    // Emergency checks
    const emergencyTerms = ["breathing difficulty", "chest pain", "unconscious", "severe bleeding", "seizure", "sudden weakness", "heart attack", "accidents"];
    const isEmergency = emergencyTerms.some(term => text.includes(term));
    if (isEmergency) {
      return {
        reply: "⚠️ WARNING: This may require urgent medical attention. If you are experiencing a life-threatening emergency, please use the JeevanSetu Emergency SOS immediately to alert your ASHA worker and dispatch the nearest ambulance.",
        suggestedAction: "SOS",
        isEmergency: true
      };
    }

    // Specialization routing based on symptom checks
    if (text.includes("heart") || text.includes("cardiac") || text.includes("palpitations")) {
      return {
        reply: "These cardiovascular symptoms can have several different causes. We recommend scheduling an appointment with a Cardiologist for a proper evaluation.",
        suggestedAction: "BOOK_GP",
        specialization: "Cardiologist"
      };
    }
    
    if (text.includes("skin") || text.includes("rash") || text.includes("itching") || text.includes("acne")) {
      return {
        reply: "Skin changes and rashes can arise from allergies, infections, or other dermatological factors. A consultation with a Dermatologist would be appropriate.",
        suggestedAction: "BOOK_GP",
        specialization: "Dermatologist"
      };
    }

    if (text.includes("child") || text.includes("baby") || text.includes("pediatric") || text.includes("son") || text.includes("daughter")) {
      return {
        reply: "For child health concerns, it is always safest to consult a Pediatrician. They can accurately assess pediatric vitals and symptoms.",
        suggestedAction: "BOOK_GP",
        specialization: "Pediatrician"
      };
    }

    if (text.includes("pregnancy") || text.includes("pregnant") || text.includes("menstrual") || text.includes("gyne")) {
      return {
        reply: "Maternal and reproductive health concerns should be evaluated by a Gynecologist to ensure specialized diagnostic care.",
        suggestedAction: "BOOK_GP",
        specialization: "Gynecologist"
      };
    }

    if (text.includes("bone") || text.includes("joint") || text.includes("fracture") || text.includes("sprain")) {
      return {
        reply: "Musculoskeletal pain, joint swelling, or bone injuries are best evaluated by an Orthopedic doctor.",
        suggestedAction: "BOOK_GP",
        specialization: "Orthopedic"
      };
    }

    if (text.includes("ear") || text.includes("nose") || text.includes("throat") || text.includes("ent") || text.includes("tonsil")) {
      return {
        reply: "Symptoms involving the ear, nose, or throat can be examined in detail by an ENT specialist.",
        suggestedAction: "BOOK_GP",
        specialization: "ENT"
      };
    }

    if (text.includes("eye") || text.includes("vision") || text.includes("blind") || text.includes("cataract")) {
      return {
        reply: "Visual disturbances, eye pain, or irritation require a comprehensive exam by an Ophthalmologist.",
        suggestedAction: "BOOK_GP",
        specialization: "Ophthalmologist"
      };
    }

    if (text.includes("nerve") || text.includes("stroke") || text.includes("paralysis") || text.includes("numbness")) {
      return {
        reply: "Neurological signs such as numbness, tingling, or sudden motor changes should be evaluated by a Neurologist.",
        suggestedAction: "BOOK_GP",
        specialization: "Neurologist"
      };
    }

    if (text.includes("tooth") || text.includes("teeth") || text.includes("gum") || text.includes("dental")) {
      return {
        reply: "Dental pain or gum issues require inspection and treatment by a Dentist.",
        suggestedAction: "BOOK_GP",
        specialization: "Dentist"
      };
    }

    if (text.includes("mental") || text.includes("depressed") || text.includes("anxiety") || text.includes("stress") || text.includes("insomnia")) {
      return {
        reply: "For emotional well-being or persistent psychological distress, consulting a Psychiatrist can help you explore supportive care.",
        suggestedAction: "BOOK_GP",
        specialization: "Psychiatrist"
      };
    }

    // Default General Physician routing for general symptoms (fever, cough, stomach pain, vomiting, dizziness)
    const generalSymptoms = ["fever", "cough", "headache", "stomach pain", "vomiting", "dizziness", "cold", "body pain", "weakness"];
    const hasGeneralSymptom = generalSymptoms.some(term => text.includes(term));
    if (hasGeneralSymptom) {
      return {
        reply: "These symptoms (like fever, cough, or pain) can have several possible causes. Rather than self-diagnosing, a consultation with a General Physician is highly recommended to safely determine the course of action.",
        suggestedAction: "BOOK_GP",
        specialization: "General Physician"
      };
    }

    // Generic friendly response if no specific symptom matches
    return {
      reply: "Hello! I am your JeevanSetu Health Assistant. I can help navigate your care by matching your symptoms to real clinical specializations. What symptoms are you experiencing today?",
      suggestedAction: "CONTINUE"
    };
  }
}

export const aiProvider: AIProvider = new DemoAIProvider();
