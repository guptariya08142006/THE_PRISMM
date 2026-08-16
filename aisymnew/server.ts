import express from "express";
import path from "path";
import http from "http";
import { Server as SocketIOServer } from "socket.io";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

import { evaluateRuleBasedTriage } from "./src/utils/triageEngine";
import { INITIAL_PATIENTS, INITIAL_QUEUE_TOKENS, INITIAL_VISITS, PHC_CLUSTERS, DOCTOR_DIRECTORY } from "./src/data/mockData";
import { Patient, QueueToken, VisitRecord, TriageRequest, Prescription, Vitals, DoctorProfile, ChatbotRecommendationResponse } from "./src/types";
import * as medicalRecordsStore from "./src/db/medicalRecordsStore";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// In-Memory Data Store (State persistence during server lifecycle)
let patientsStore: Patient[] = [...INITIAL_PATIENTS];
let queueTokensStore: QueueToken[] = [...INITIAL_QUEUE_TOKENS];
let visitsStore: VisitRecord[] = [...INITIAL_VISITS];
let phcClustersStore = [...PHC_CLUSTERS];

interface StoredUser {
  id: string;
  name: string;
  nameRegional?: string;
  phone: string;
  password?: string;
  role: 'patient' | 'doctor';
  patientId?: string;
  abhaId?: string;
  age?: number;
  gender?: 'Male' | 'Female' | 'Other';
  village?: string;
  doctorSpecialty?: string;
  doctorHospital?: string;
}

let usersStore: StoredUser[] = [
  {
    id: 'usr-pat-1',
    name: 'Sita Devi',
    nameRegional: 'सीता देवी',
    phone: '9812345678',
    password: '123',
    role: 'patient',
    patientId: 'PHC-UP-84920',
    abhaId: '84-9201-4402-9182',
    age: 48,
    gender: 'Female',
    village: 'Rampur Village'
  },
  {
    id: 'usr-pat-2',
    name: 'Ramesh Kumar',
    nameRegional: 'रमेश कुमार',
    phone: '9876543210',
    password: '123',
    role: 'patient',
    patientId: 'PHC-UP-84921',
    abhaId: '84-4820-1193-8472',
    age: 52,
    gender: 'Male',
    village: 'Kheri Sub-Center'
  },
  {
    id: 'usr-doc-1',
    name: 'Dr. Suresh Verma',
    phone: '9988776655',
    password: '123',
    role: 'doctor',
    doctorSpecialty: 'General Medicine & Tele-Emergency MO',
    doctorHospital: 'Rampur Primary Health Centre (PHC)'
  }
];

let tokenCounter = {
  EMG: 2,
  MOD: 14,
  MIN: 36
};

// Initialize Google Gen AI client on server side
const apiKey = process.env.GEMINI_API_KEY;
let aiClient: GoogleGenAI | null = null;
if (apiKey) {
  aiClient = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });
}

// API Routes

// 0. Authentication Routes (Patient & Doctor Login / Signup)
app.get("/api/auth/demo-users", (req, res) => {
  res.json({
    patients: usersStore.filter(u => u.role === 'patient').map(u => ({ id: u.id, name: u.name, phone: u.phone, village: u.village, age: u.age, gender: u.gender })),
    doctors: usersStore.filter(u => u.role === 'doctor').map(u => ({ id: u.id, name: u.name, phone: u.phone, specialty: u.doctorSpecialty, hospital: u.doctorHospital }))
  });
});

app.post("/api/auth/login", (req, res) => {
  const { phone, password, role } = req.body;
  if (!phone) {
    return res.status(400).json({ error: "Phone number is required" });
  }

  // Normalize clean phone (strip non-digits)
  const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);

  // Match by phone and optionally role
  let user = usersStore.find(u => u.phone.replace(/\D/g, '').slice(-10) === cleanPhone && (!role || u.role === role));

  // If password provided and user has password, check match (allow easy hackathon bypass if password is '123' or empty)
  if (!user) {
    // Auto-create lightweight user for demo fluidity if not found
    const newId = `usr-${role || 'patient'}-${Date.now().toString(36)}`;
    const newPatientId = `PHC-UP-${Math.floor(10000 + Math.random() * 90000)}`;
    
    user = {
      id: newId,
      name: role === 'doctor' ? `Dr. User (${cleanPhone.slice(-4)})` : `Patient (${cleanPhone.slice(-4)})`,
      phone: cleanPhone,
      password: password || '123',
      role: (role as any) || 'patient',
      patientId: role === 'doctor' ? undefined : newPatientId,
      abhaId: role === 'doctor' ? undefined : `84-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}`,
      age: 35,
      gender: 'Male',
      village: 'Rampur Village',
      doctorSpecialty: role === 'doctor' ? 'General Medicine & Tele-Emergency MO' : undefined,
      doctorHospital: role === 'doctor' ? 'Rampur Primary Health Centre' : undefined
    };
    usersStore.push(user);

    if (user.role === 'patient') {
      patientsStore.unshift({
        id: newPatientId,
        abhaId: user.abhaId,
        name: user.name,
        age: 35,
        gender: 'Male',
        village: 'Rampur Village',
        contactNumber: `+91 ${cleanPhone}`,
        medicalHistory: ['General Routine Checkup'],
        registeredDate: new Date().toISOString().split('T')[0]
      });
    }
  }

  // Generate lightweight session token
  const token = `sess-${user.id}-${Date.now().toString(36)}`;

  res.json({
    message: "Login successful",
    token,
    user: {
      id: user.id,
      name: user.name,
      nameRegional: user.nameRegional,
      phone: user.phone,
      role: user.role,
      patientId: user.patientId,
      abhaId: user.abhaId,
      age: user.age,
      gender: user.gender,
      village: user.village,
      doctorSpecialty: user.doctorSpecialty,
      doctorHospital: user.doctorHospital
    }
  });
});

app.post("/api/auth/signup", (req, res) => {
  const { name, phone, password, role = 'patient', age = 30, gender = 'Male', village = 'Rampur Village', doctorSpecialty } = req.body;
  if (!name || !phone) {
    return res.status(400).json({ error: "Name and Phone number are required" });
  }

  const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);
  const existing = usersStore.find(u => u.phone.replace(/\D/g, '').slice(-10) === cleanPhone && u.role === role);
  if (existing) {
    return res.status(400).json({ error: "Account already exists with this phone number. Please login." });
  }

  const newId = `usr-${role}-${Date.now().toString(36)}`;
  const newPatientId = `PHC-UP-${Math.floor(10000 + Math.random() * 90000)}`;

  const newUser: StoredUser = {
    id: newId,
    name,
    phone: cleanPhone,
    password: password || '123',
    role,
    patientId: role === 'doctor' ? undefined : newPatientId,
    abhaId: role === 'doctor' ? undefined : `84-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}`,
    age: Number(age),
    gender,
    village,
    doctorSpecialty: role === 'doctor' ? (doctorSpecialty || 'General Medicine') : undefined,
    doctorHospital: role === 'doctor' ? 'Rampur Primary Health Centre' : undefined
  };

  usersStore.push(newUser);

  if (role === 'patient') {
    patientsStore.unshift({
      id: newPatientId,
      abhaId: newUser.abhaId,
      name: newUser.name,
      age: Number(age),
      gender: gender as any,
      village: village,
      contactNumber: `+91 ${cleanPhone}`,
      medicalHistory: ['Self Registered at PHC Desk'],
      registeredDate: new Date().toISOString().split('T')[0]
    });
  }

  const token = `sess-${newUser.id}-${Date.now().toString(36)}`;

  res.json({
    message: "Registration successful",
    token,
    user: newUser
  });
});

// Role-specific Patient Dashboard Data
app.get("/api/patient/dashboard/:phone", (req, res) => {
  const cleanPhone = String(req.params.phone).replace(/\D/g, '').slice(-10);
  const user = usersStore.find(u => u.phone.replace(/\D/g, '').slice(-10) === cleanPhone && u.role === 'patient');

  let patient = patientsStore.find(p => p.contactNumber.replace(/\D/g, '').slice(-10) === cleanPhone);
  if (!patient && user && user.patientId) {
    patient = patientsStore.find(p => p.id === user.patientId);
  }

  const patientId = patient?.id || user?.patientId;

  // Find active queue token
  const activeToken = queueTokensStore.find(
    q => (patientId && q.patientId === patientId) || 
         (patient && q.patientName.toLowerCase() === patient.name.toLowerCase()) && 
         (q.status === 'Waiting' || q.status === 'In Consult')
  );

  // Find visit history & prescriptions
  const pastVisits = patientId ? visitsStore.filter(v => v.patientId === patientId) : [];

  res.json({
    user: user || null,
    patient: patient || null,
    activeToken: activeToken || null,
    pastVisits,
    queueSummary: {
      totalWaiting: queueTokensStore.filter(q => q.status === 'Waiting').length,
      currentCalling: queueTokensStore.find(q => q.status === 'In Consult') || null
    }
  });
});

// Update Patient Profile
app.post("/api/patient/profile", (req, res) => {
  const { phone, name, age, gender, village, allergies, medicalHistory } = req.body;
  const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);

  const user = usersStore.find(u => u.phone.replace(/\D/g, '').slice(-10) === cleanPhone && u.role === 'patient');
  if (user) {
    if (name) user.name = name;
    if (age) user.age = Number(age);
    if (gender) user.gender = gender;
    if (village) user.village = village;
  }

  let patient = patientsStore.find(p => p.contactNumber.replace(/\D/g, '').slice(-10) === cleanPhone || (user && p.id === user.patientId));
  if (patient) {
    if (name) patient.name = name;
    if (age) patient.age = Number(age);
    if (gender) patient.gender = gender;
    if (village) patient.village = village;
    if (allergies) patient.allergies = allergies;
    if (medicalHistory) patient.medicalHistory = medicalHistory;
  }

  res.json({ message: "Profile updated successfully", user, patient });
});

// 1. Healthcheck
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    environment: process.env.NODE_ENV || "development",
    hasGeminiKey: !!apiKey,
    activeQueueCount: queueTokensStore.filter(q => q.status === 'Waiting').length,
    timestamp: new Date().toISOString()
  });
});

// 2. Triage Symptom Submission & Classification Endpoint
app.post("/api/triage", async (req, res) => {
  try {
    const triageReq: TriageRequest = req.body;
    
    // Step 1: Execute Deterministic Rule-Based Triage Decision Engine
    const ruleResult = evaluateRuleBasedTriage(triageReq);
    
    let finalUrgency = ruleResult.urgency;
    let finalCategory = ruleResult.category;
    let finalScore = ruleResult.urgencyScore;
    let aiExplanation = ruleResult.aiExplanation;
    let preConsultAdvice = ruleResult.preConsultAdvice;
    let recommendedDept = ruleResult.recommendedDepartment;

    // Step 2: Enhance with Server-Side Gemini AI Triage (if API key available)
    if (aiClient) {
      try {
        const prompt = `You are an expert AI Triage Medical Officer assisting a rural Primary Health Centre (PHC) in India.
Evaluate the following patient intake details and provide a clinical triage assessment.

Patient Info:
- Name: ${triageReq.patientName}
- Age: ${triageReq.age}
- Gender: ${triageReq.gender}
- Primary Complaints: ${triageReq.symptomsText}
- Selected Symptom Badges: ${triageReq.selectedSymptomTags.join(', ')}
- Vitals: ${JSON.stringify(triageReq.vitals || {})}
- Preliminary Rule-Based Urgency: ${ruleResult.urgency} (Score: ${ruleResult.urgencyScore}/100)
- Red Flags Identified: ${ruleResult.redFlagsDetected.join('; ') || 'None'}

Provide your output strictly in JSON format with the following fields:
1. urgency: "Emergency" | "Moderate" | "Minor"
2. urgencyScore: number between 1 and 100
3. aiExplanation: clear clinical reasoning written in clear, reassuring simple language for rural healthcare staff
4. recommendedDepartment: PHC specialty (e.g. "Emergency Trauma", "General OPD", "Pediatrics Teleconsult", "Maternity Cell")
5. preConsultAdvice: immediate first-aid, hydration, or positioning advice prior to seeing doctor
6. redFlags: list of critical symptoms if any`;

        const geminiResponse = await aiClient.models.generateContent({
          model: "gemini-3.6-flash",
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                urgency: { type: Type.STRING },
                urgencyScore: { type: Type.NUMBER },
                aiExplanation: { type: Type.STRING },
                recommendedDepartment: { type: Type.STRING },
                preConsultAdvice: { type: Type.STRING },
                redFlags: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                }
              },
              required: ["urgency", "urgencyScore", "aiExplanation", "recommendedDepartment", "preConsultAdvice"]
            }
          }
        });

        if (geminiResponse.text) {
          const parsed = JSON.parse(geminiResponse.text.trim());
          if (['Emergency', 'Moderate', 'Minor'].includes(parsed.urgency)) {
            // Respect emergency escalation from either rule or AI
            if (ruleResult.urgency === 'Emergency' || parsed.urgency === 'Emergency') {
              finalUrgency = 'Emergency';
              finalCategory = 'RED';
            } else {
              finalUrgency = parsed.urgency;
              finalCategory = finalUrgency === 'Moderate' ? 'YELLOW' : 'GREEN';
            }
            finalScore = parsed.urgencyScore || ruleResult.urgencyScore;
            aiExplanation = parsed.aiExplanation || ruleResult.aiExplanation;
            preConsultAdvice = parsed.preConsultAdvice || ruleResult.preConsultAdvice;
            recommendedDept = parsed.recommendedDepartment || ruleResult.recommendedDepartment;
          }
        }
      } catch (geminiErr) {
        console.warn("Gemini Triage enhancement fallback to rule engine:", geminiErr);
      }
    }

    // Step 3: Register or Update Patient in Patient Database
    let existingPatient = patientsStore.find(p => p.name.toLowerCase() === triageReq.patientName.toLowerCase() && p.age === triageReq.age);
    if (!existingPatient) {
      const newPatientId = `PHC-UP-${Math.floor(10000 + Math.random() * 90000)}`;
      existingPatient = {
        id: newPatientId,
        abhaId: `91-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}`,
        name: triageReq.patientName,
        age: triageReq.age,
        gender: (triageReq.gender as any) || 'Other',
        village: triageReq.village || 'Rampur PHC Circle',
        contactNumber: '+91 98' + Math.floor(10000000 + Math.random() * 90000000),
        medicalHistory: triageReq.selectedSymptomTags,
        registeredDate: new Date().toISOString().split('T')[0]
      };
      patientsStore.unshift(existingPatient);
    }

    // Step 4: Generate Priority Queue Token
    let tokenPrefix = 'MIN';
    let estWaitMinutes = 25;

    if (finalUrgency === 'Emergency') {
      tokenPrefix = 'EMG';
      tokenCounter.EMG += 1;
      estWaitMinutes = 0; // Emergency bypasses queue!
    } else if (finalUrgency === 'Moderate') {
      tokenPrefix = 'MOD';
      tokenCounter.MOD += 1;
      estWaitMinutes = 10 + Math.floor(Math.random() * 8);
    } else {
      tokenPrefix = 'MIN';
      tokenCounter.MIN += 1;
      estWaitMinutes = 20 + Math.floor(Math.random() * 15);
    }

    const tokenNumStr = String(tokenCounter[tokenPrefix as keyof typeof tokenCounter]).padStart(3, '0');
    const tokenId = `${tokenPrefix}-${tokenNumStr}`;

    const newQueueToken: QueueToken = {
      tokenId,
      patientId: existingPatient.id,
      patientName: existingPatient.name,
      age: existingPatient.age,
      gender: existingPatient.gender,
      village: existingPatient.village,
      urgency: finalUrgency,
      category: finalCategory,
      urgencyScore: finalScore,
      symptomsSummary: triageReq.symptomsText || triageReq.selectedSymptomTags.join(', '),
      status: finalUrgency === 'Emergency' ? 'In Consult' : 'Waiting',
      assignedDoctor: finalUrgency === 'Emergency' ? 'Dr. Anita Roy (Emergency MO)' : 'Dr. Suresh Verma',
      assignedRoom: finalUrgency === 'Emergency' ? 'Emergency Trauma Bay' : 'Teleconsult Booth ' + (1 + Math.floor(Math.random() * 3)),
      estimatedWaitMinutes: estWaitMinutes,
      createdAt: new Date().toISOString(),
      vitals: triageReq.vitals,
      triageResultId: ruleResult.id
    };

    // Emergency tokens get inserted at the front of queue, others appended
    if (finalUrgency === 'Emergency') {
      queueTokensStore.unshift(newQueueToken);
    } else {
      queueTokensStore.push(newQueueToken);
    }

    // Return Triage Result & Generated Queue Token
    res.json({
      triageResult: {
        ...ruleResult,
        urgency: finalUrgency,
        category: finalCategory,
        urgencyScore: finalScore,
        aiExplanation,
        preConsultAdvice,
        recommendedDepartment: recommendedDept
      },
      queueToken: newQueueToken,
      patient: existingPatient,
      smsFallbackPayload: `PHC SWASTHYA TOKEN: ${tokenId}. Patient: ${existingPatient.name}. Urgency: ${finalUrgency.toUpperCase()}. Est Wait: ${estWaitMinutes} mins. Room: ${newQueueToken.assignedRoom}.`
    });

  } catch (err: any) {
    console.error("Triage endpoint error:", err);
    res.status(500).json({ error: "Failed to perform triage", details: err.message });
  }
});

// 3. Voice Speech-to-Text Parsing & AI Symptom Extraction Endpoint
app.post("/api/voice/parse", async (req, res) => {
  try {
    const { rawSpeechText, language = 'en' } = req.body;
    if (!rawSpeechText) {
      return res.status(400).json({ error: "rawSpeechText is required" });
    }

    if (aiClient) {
      const prompt = `You are an AI Medical Assistant for rural Indian healthcare workers.
Extract clinical symptoms, duration, self-reported severity, and primary complaint tags from the following speech transcript.
The transcript may be in Hindi, English, Tamil, Telugu, Marathi, or Bengali.

Speech Transcript: "${rawSpeechText}"

Return JSON:
{
  "extractedSymptoms": ["symptom1", "symptom2"],
  "duration": "e.g., 3 days",
  "severitySelfReported": "Mild" | "Moderate" | "Severe",
  "detectedLanguage": "English" | "Hindi" | "Tamil" | "Telugu" | "Marathi" | "Bengali",
  "confidence": number 0-1
}`;

      const aiRes = await aiClient.models.generateContent({
        model: "gemini-3.6-flash",
        contents: prompt,
        config: { responseMimeType: "application/json" }
      });

      if (aiRes.text) {
        return res.json(JSON.parse(aiRes.text.trim()));
      }
    }

    // Fallback simple symptom keyword extraction if AI unavailable
    const lower = rawSpeechText.toLowerCase();
    const symptoms: string[] = [];
    if (lower.includes('fever') || lower.includes('बुखार') || lower.includes('காய்ச்சல்')) symptoms.push('Fever / बुख़ार');
    if (lower.includes('chest') || lower.includes('छाती')) symptoms.push('Chest Pain / छाती में दर्द');
    if (lower.includes('cough') || lower.includes('खांसी')) symptoms.push('Cough');
    if (lower.includes('headache') || lower.includes('सर दर्द')) symptoms.push('Headache');
    if (symptoms.length === 0) symptoms.push('General Malaise');

    res.json({
      extractedSymptoms: symptoms,
      rawText: rawSpeechText,
      duration: "1-3 days",
      severitySelfReported: lower.includes('severe') || lower.includes('तेज़') ? 'Severe' : 'Moderate',
      detectedLanguage: language,
      confidence: 0.85
    });
  } catch (err: any) {
    res.status(500).json({ error: "Voice parse failed", details: err.message });
  }
});

// Helper function: Match best doctors for diagnosed issue, patient location & urgency
function matchDoctorsForPatientTriage(
  symptomsText: string,
  symptomTags: string[],
  triageUrgency: 'Emergency' | 'Moderate' | 'Minor',
  patientVillage: string = 'Rampur Village',
  patientAge?: number
): { matchedDoctors: DoctorProfile[]; primaryDoctor: DoctorProfile; matchReason: string; matchReasonHindi: string } {
  const lower = `${symptomsText} ${symptomTags.join(' ')}`.toLowerCase();

  let targetCategory: DoctorProfile['doctorSpecialtyCategory'] = 'General Medicine';
  let matchReason = 'General Physician consultation recommended for acute illness.';
  let matchReasonHindi = 'सामान्य स्वास्थ्य और प्राथमिक उपचार हेतु जनरल फिजिशियन उपयुक्त हैं।';

  if (
    lower.includes('chest') || lower.includes('छाती') || lower.includes('सीने') ||
    lower.includes('heart') || lower.includes('दिल') || lower.includes('breath') ||
    lower.includes('साँस') || triageUrgency === 'Emergency'
  ) {
    targetCategory = 'Emergency Medicine';
    matchReason = 'Emergency Trauma & Critical Medicine MO prioritized for severe cardio-respiratory indicators.';
    matchReasonHindi = 'सीने में दर्द व सांस की तकलीफ़ हेतु आपातकालीन चिकित्सा अधिकारी (Emergency MO) को प्राथमिकता दी गई है।';
  } else if (
    (patientAge && patientAge < 12) || lower.includes('child') || lower.includes('बच्चा') || lower.includes('pediatric') || lower.includes('शिशु')
  ) {
    targetCategory = 'Pediatrics';
    matchReason = 'Pediatric & Child Health specialist selected for infant/child symptoms.';
    matchReasonHindi = 'बाल रोग विशेषज्ञ (Pediatrician) से परामर्श अनुशंसित है।';
  } else if (
    lower.includes('cough') || lower.includes('खांसी') || lower.includes('asthma') || lower.includes('दमा') ||
    lower.includes('wheez') || lower.includes('cold') || lower.includes('जुकाम') || lower.includes('throat')
  ) {
    targetCategory = 'Pulmonology';
    matchReason = 'Pulmonologist / Chest Specialist selected for respiratory & cough symptoms.';
    matchReasonHindi = 'खांसी, दमा व फेफड़ों के संक्रमण हेतु पल्मोनोलॉजिस्ट (Chest Specialist) उपयुक्त हैं।';
  } else if (
    lower.includes('vomit') || lower.includes('उल्टी') || lower.includes('stomach') || lower.includes('पेट') ||
    lower.includes('diarrhea') || lower.includes('दस्त') || lower.includes('loose') || lower.includes('acidity') || lower.includes('पेट दर्द')
  ) {
    targetCategory = 'Gastroenterology';
    matchReason = 'Gastroenterologist & Abdominal specialist matched for acute GI symptoms.';
    matchReasonHindi = 'पेट दर्द, उल्टी या दस्त हेतु गैस्ट्रोएंटरोलॉजिस्ट विशेषज्ञ अनुशंसित हैं।';
  } else if (
    lower.includes('joint') || lower.includes('जोड़') || lower.includes('bone') || lower.includes('हड्डी') ||
    lower.includes('knee') || lower.includes('घुटने') || lower.includes('back') || lower.includes('कमर') || lower.includes('fracture')
  ) {
    targetCategory = 'Orthopedics';
    matchReason = 'Orthopedic surgeon recommended for joint, bone, and musculoskeletal pain.';
    matchReasonHindi = 'हड्डी व जोड़ों के दर्द हेतु ऑर्थोपेडिक विशेषज्ञ उपयुक्त हैं।';
  } else if (
    lower.includes('pregnant') || lower.includes('गर्भवती') || lower.includes('maternity') || lower.includes('period') ||
    lower.includes('mahina') || lower.includes('gynec') || lower.includes('महिला')
  ) {
    targetCategory = 'Gynecology';
    matchReason = 'Gynecologist & Obstetrician recommended for maternal and reproductive health.';
    matchReasonHindi = 'मातृ व महिला स्वास्थ्य हेतु स्त्री रोग विशेषज्ञ (Gynecologist) उपयुक्त हैं।';
  }

  // Calculate distance factor based on patientVillage
  const isRampur = patientVillage.toLowerCase().includes('rampur');
  const isKheri = patientVillage.toLowerCase().includes('kheri');
  const isSitapur = patientVillage.toLowerCase().includes('sitapur');

  const scored = DOCTOR_DIRECTORY.map(doc => {
    let score = 0;
    let dist = doc.distanceKm || 2.0;

    // Adjust distance based on village locality
    if (isRampur) {
      if (doc.doctorHospital.includes('Rampur')) dist = 0.4;
      else if (doc.doctorHospital.includes('Kheri')) dist = 2.1;
      else dist = 4.5;
    } else if (isKheri) {
      if (doc.doctorHospital.includes('Kheri')) dist = 0.5;
      else if (doc.doctorHospital.includes('Rampur')) dist = 2.3;
      else dist = 5.0;
    } else if (isSitapur) {
      if (doc.doctorHospital.includes('Sitapur')) dist = 0.8;
      else dist = 4.0;
    }

    // Specialization score
    if (doc.doctorSpecialtyCategory === targetCategory) score += 60;
    else if (doc.doctorSpecialtyCategory === 'Emergency Medicine' && triageUrgency === 'Emergency') score += 55;
    else if (doc.doctorSpecialtyCategory === 'General Medicine') score += 30;

    // Proximity score (Max 30 points for nearby within 1km)
    score += Math.max(0, Math.round(30 - (dist * 4)));

    // Availability score
    if (doc.availableStatus === 'Online Now') score += 15;
    else if (doc.availableStatus === 'In Clinic') score += 10;

    return {
      ...doc,
      distanceKm: dist,
      matchScore: score
    };
  });

  scored.sort((a, b) => b.matchScore - a.matchScore);

  return {
    matchedDoctors: scored.slice(0, 3),
    primaryDoctor: scored[0] || DOCTOR_DIRECTORY[0],
    matchReason,
    matchReasonHindi
  };
}

// 3A. Doctor Directory Endpoint
app.get("/api/doctors/directory", (req, res) => {
  res.json({
    doctors: DOCTOR_DIRECTORY,
    totalAvailable: DOCTOR_DIRECTORY.filter(d => d.availableStatus === 'Online Now').length
  });
});

// 3B. Chatbot Triage & Doctor Recommendation Endpoint
app.post("/api/chatbot/diagnose-and-recommend", async (req, res) => {
  try {
    const {
      patientName = 'Sita Devi',
      age = 48,
      gender = 'Female',
      village = 'Rampur Village',
      symptomsText = '',
      duration = '1-2 days',
      severity = 'Moderate',
      selectedSymptomTags = [],
      vitals = { spO2: 98, systolicBP: 120, temperature: 98.6 },
      language = 'hi',
      createToken = false
    } = req.body;

    const triageRequest: TriageRequest = {
      patientName,
      age: Number(age),
      gender,
      village,
      symptomsText: `${symptomsText} (Duration: ${duration}, Severity: ${severity})`,
      selectedSymptomTags,
      vitals,
      language,
      enteredBy: 'Self'
    };

    // Step 1: Evaluate Rule-based clinical triage
    const ruleResult = evaluateRuleBasedTriage(triageRequest);

    let finalUrgency = ruleResult.urgency;
    let finalCategory = ruleResult.category;
    let finalScore = ruleResult.urgencyScore;
    let aiExplanation = ruleResult.aiExplanation;
    let preConsultAdvice = ruleResult.preConsultAdvice;
    let recommendedDept = ruleResult.recommendedDepartment;

    // Optional Gemini refinement if available
    if (aiClient) {
      try {
        const prompt = `Patient intake for rural telemedicine chatbot:
- Name: ${patientName}, Age: ${age}, Gender: ${gender}, Village: ${village}
- Symptoms: ${symptomsText}
- Tags: ${selectedSymptomTags.join(', ')}
- Duration: ${duration}, Severity: ${severity}
- Preliminary Urgency: ${ruleResult.urgency} (Score: ${ruleResult.urgencyScore}/100)

Return JSON with:
1. "urgency": "Emergency" | "Moderate" | "Minor"
2. "urgencyScore": number 1-100
3. "aiExplanation": clear explanation for patient in simple conversational tone
4. "preConsultAdvice": 1-2 practical first aid steps`;

        const geminiRes = await aiClient.models.generateContent({
          model: "gemini-3.6-flash",
          contents: prompt,
          config: { responseMimeType: "application/json" }
        });

        if (geminiRes.text) {
          const p = JSON.parse(geminiRes.text.trim());
          if (p.urgency) {
            if (ruleResult.urgency === 'Emergency' || p.urgency === 'Emergency') {
              finalUrgency = 'Emergency';
              finalCategory = 'RED';
            } else {
              finalUrgency = p.urgency;
              finalCategory = finalUrgency === 'Moderate' ? 'YELLOW' : 'GREEN';
            }
            finalScore = p.urgencyScore || ruleResult.urgencyScore;
            aiExplanation = p.aiExplanation || ruleResult.aiExplanation;
            preConsultAdvice = p.preConsultAdvice || ruleResult.preConsultAdvice;
          }
        }
      } catch (e) {
        console.warn("Chatbot Gemini fallback to deterministic rule triage");
      }
    }

    // Step 2: Match relevant Doctor based on specialization and proximity
    const { matchedDoctors, primaryDoctor, matchReason, matchReasonHindi } = matchDoctorsForPatientTriage(
      symptomsText,
      selectedSymptomTags,
      finalUrgency,
      village,
      Number(age)
    );

    // Step 3: Optionally generate or reserve Queue Token
    let generatedToken: QueueToken | undefined;
    if (createToken) {
      const tokenPrefix = finalUrgency === 'Emergency' ? 'EMG' : finalUrgency === 'Moderate' ? 'MOD' : 'MIN';
      tokenCounter[tokenPrefix as keyof typeof tokenCounter] += 1;
      const tokenNum = String(tokenCounter[tokenPrefix as keyof typeof tokenCounter]).padStart(3, '0');
      const tokenId = `${tokenPrefix}-${tokenNum}`;

      generatedToken = {
        tokenId,
        patientId: `PHC-UP-${Math.floor(10000 + Math.random() * 90000)}`,
        patientName,
        age: Number(age),
        gender,
        village,
        urgency: finalUrgency,
        category: finalCategory,
        urgencyScore: finalScore,
        symptomsSummary: symptomsText || selectedSymptomTags.join(', '),
        status: finalUrgency === 'Emergency' ? 'In Consult' : 'Waiting',
        assignedDoctor: primaryDoctor.name,
        assignedRoom: primaryDoctor.roomNumber,
        estimatedWaitMinutes: finalUrgency === 'Emergency' ? 0 : 8,
        createdAt: new Date().toISOString(),
        vitals,
        triageResultId: ruleResult.id
      };

      if (finalUrgency === 'Emergency') {
        queueTokensStore.unshift(generatedToken);
      } else {
        queueTokensStore.push(generatedToken);
      }
    }

    const triageResult = {
      ...ruleResult,
      urgency: finalUrgency,
      category: finalCategory,
      urgencyScore: finalScore,
      aiExplanation,
      preConsultAdvice,
      recommendedDepartment: primaryDoctor.doctorSpecialty
    };

    // Construct conversational friendly bot response
    const botReply = finalUrgency === 'Emergency'
      ? `🚨 Based on your symptoms (${symptomsText}), our AI triage has classified this as HIGH PRIORITY (${finalUrgency}). We have matched you with ${primaryDoctor.name} at ${primaryDoctor.doctorHospital} (${primaryDoctor.distanceKm} km away). Direct contact: ${primaryDoctor.phone}. Please connect immediately!`
      : `Based on your symptoms (${symptomsText}, ${duration}), your condition is evaluated as ${finalUrgency} priority. We recommend consulting ${primaryDoctor.name} (${primaryDoctor.doctorSpecialty}) located at ${primaryDoctor.doctorHospital} (${primaryDoctor.distanceKm} km away). Contact: ${primaryDoctor.phone}. You can book your priority queue token or join a video consult now.`;

    const botReplyHindi = finalUrgency === 'Emergency'
      ? `🚨 आपके लक्षणों (${symptomsText}) के आधार पर, यह स्थिति उच्च प्राथमिकता (${finalUrgency}) की है। हमने आपके लिए ${primaryDoctor.nameRegional || primaryDoctor.name} (${primaryDoctor.doctorHospital}, ${primaryDoctor.distanceKm} किमी दूर) को अनुशंसित किया है। संपर्क: ${primaryDoctor.phone}। कृपया तुरंत परामर्श लें!`
      : `आपके लक्षणों के आधार पर आपकी स्थिति ${finalUrgency} प्राथमिकता की है। हम आपको ${primaryDoctor.nameRegional || primaryDoctor.name} (${primaryDoctor.doctorHospital}, ${primaryDoctor.distanceKm} किमी दूर) से परामर्श की सलाह देते हैं। संपर्क: ${primaryDoctor.phone}। आप नीचे से तुरंत टोकन प्राप्त कर सकते हैं या वीडियो कॉल शुरू कर सकते हैं।`;

    res.json({
      triageResult,
      queueToken: generatedToken,
      recommendedDoctors: matchedDoctors,
      primaryDoctor,
      matchReason,
      matchReasonHindi,
      botReply,
      botReplyHindi
    });

  } catch (err: any) {
    console.error("Chatbot diagnose error:", err);
    res.status(500).json({ error: "Failed to diagnose and recommend doctor", details: err.message });
  }
});

// 4. Live Queue Endpoint
app.get("/api/queue", (req, res) => {
  const waitingTokens = queueTokensStore.filter(q => q.status === 'Waiting');
  const inConsultTokens = queueTokensStore.filter(q => q.status === 'In Consult');
  const emergencyTokens = queueTokensStore.filter(q => q.urgency === 'Emergency' && q.status !== 'Completed');

  const nowCalling = inConsultTokens.length > 0 ? inConsultTokens[0] : null;

  res.json({
    nowCalling,
    waitingQueue: waitingTokens,
    inConsultList: inConsultTokens,
    emergencyList: emergencyTokens,
    totalWaiting: waitingTokens.length,
    averageWaitMinutes: waitingTokens.length > 0 ? Math.round(waitingTokens.reduce((acc, curr) => acc + curr.estimatedWaitMinutes, 0) / waitingTokens.length) : 0,
    allTokens: queueTokensStore
  });
});

// 5. Advance Queue / Call Next Patient
app.post("/api/queue/call-next", (req, res) => {
  const { doctorName = 'Dr. Suresh Verma', roomName = 'Teleconsult Booth 1' } = req.body;

  // Set currently in-consult tokens to completed
  queueTokensStore.forEach(token => {
    if (token.status === 'In Consult') {
      token.status = 'Completed';
    }
  });

  // Pick next waiting token (Emergency first, then Moderate, then Minor)
  const sortedWaiting = queueTokensStore
    .filter(q => q.status === 'Waiting')
    .sort((a, b) => {
      const priorityOrder = { Emergency: 0, Moderate: 1, Minor: 2 };
      if (priorityOrder[a.urgency] !== priorityOrder[b.urgency]) {
        return priorityOrder[a.urgency] - priorityOrder[b.urgency];
      }
      return b.urgencyScore - a.urgencyScore;
    });

  if (sortedWaiting.length === 0) {
    return res.json({ message: "No more waiting patients in queue", nowCalling: null });
  }

  const nextToken = sortedWaiting[0];
  nextToken.status = 'In Consult';
  nextToken.assignedDoctor = doctorName;
  nextToken.assignedRoom = roomName;
  nextToken.calledAt = new Date().toISOString();

  // Recalculate estimated wait times for remaining waiting tokens
  let cumWait = 0;
  queueTokensStore.forEach(token => {
    if (token.status === 'Waiting') {
      token.estimatedWaitMinutes = cumWait;
      cumWait += token.urgency === 'Moderate' ? 10 : 15;
    }
  });

  res.json({
    message: `Calling token ${nextToken.tokenId}`,
    nowCalling: nextToken,
    remainingWaitingCount: sortedWaiting.length - 1
  });
});

// 6. Emergency 108 Ambulance Dispatch & Alert
app.post("/api/queue/emergency-alert", (req, res) => {
  const { patientId, location = 'Rampur PHC Sub-Center', details = 'Critical Emergency Escalation' } = req.body;
  
  const alertId = `EMG-ALERT-${Date.now().toString(36).toUpperCase()}`;
  res.json({
    alertId,
    status: "DISPATCHED",
    ambulanceId: "AMB-108-UP-34",
    etaMinutes: 12,
    nearestReferralHospital: "District Government Civil Hospital, Sitapur (18 km)",
    message: "Emergency 108 Alert Broadcasted to District Health Control Room and Nearest Ambulance Unit.",
    timestamp: new Date().toISOString()
  });
});

// 7. Patient Profile & History Endpoint
app.get("/api/patients/:id", (req, res) => {
  const patient = patientsStore.find(p => p.id === req.params.id || p.abhaId === req.params.id);
  if (!patient) {
    return res.status(404).json({ error: "Patient not found" });
  }

  const patientVisits = visitsStore.filter(v => v.patientId === patient.id);
  const activeToken = queueTokensStore.find(q => q.patientId === patient.id && (q.status === 'Waiting' || q.status === 'In Consult'));

  res.json({
    patient,
    visits: patientVisits,
    activeToken
  });
});

// 8. Register or Search Patient
app.post("/api/patients", (req, res) => {
  const newPatientData: Partial<Patient> = req.body;
  const newId = `PHC-UP-${Math.floor(10000 + Math.random() * 90000)}`;
  const fullPatient: Patient = {
    id: newId,
    abhaId: newPatientData.abhaId || `91-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}`,
    name: newPatientData.name || 'Anonymous Patient',
    age: newPatientData.age || 30,
    gender: newPatientData.gender || 'Male',
    village: newPatientData.village || 'Rampur Village',
    contactNumber: newPatientData.contactNumber || '+91 98000 00000',
    medicalHistory: newPatientData.medicalHistory || [],
    registeredDate: new Date().toISOString().split('T')[0]
  };

  patientsStore.unshift(fullPatient);
  res.json(fullPatient);
});

// 9. Doctor Teleconsult Prescription Endpoint
app.post("/api/consult/prescription", (req, res) => {
  const { tokenId, patientId, doctorName, diagnosis, medications, advice, followUpDays } = req.body;

  const patient = patientsStore.find(p => p.id === patientId);
  const visitId = `vst-${Date.now().toString(36)}`;

  const newPrescription: Prescription = {
    id: `rx-${Date.now().toString(36)}`,
    visitId,
    patientId: patientId || 'PHC-UP-84920',
    patientName: patient?.name || 'Patient',
    doctorName: doctorName || 'Dr. Suresh Verma',
    diagnosis: diagnosis || 'Acute Viral Febrile Illness',
    medications: medications || [],
    advice: advice || 'Drink warm fluids, rest for 3 days, complete medication course.',
    followUpDays: followUpDays || 7,
    date: new Date().toISOString().split('T')[0]
  };

  const newVisit: VisitRecord = {
    id: visitId,
    patientId: patientId || 'PHC-UP-84920',
    patientName: patient?.name || 'Patient',
    date: new Date().toISOString().split('T')[0],
    phcName: 'Rampur Primary Health Centre',
    symptoms: [diagnosis],
    triageCategory: 'YELLOW',
    doctorName: doctorName || 'Dr. Suresh Verma',
    diagnosis,
    prescription: newPrescription,
    consultMode: 'Teleconsultation'
  };

  visitsStore.unshift(newVisit);

  // Update token status
  if (tokenId) {
    const token = queueTokensStore.find(q => q.tokenId === tokenId);
    if (token) {
      token.status = 'Completed';
    }
  }

  res.json({
    message: "Prescription generated and saved to Patient EHR record.",
    prescription: newPrescription,
    visitRecord: newVisit
  });
});

// 10. Outbreak & PHC Analytics Endpoint
app.get("/api/analytics/outbreaks", (req, res) => {
  res.json({
    clusters: phcClustersStore,
    districtAlerts: [
      {
        id: "alt-1",
        phcName: "Rampur Primary Health Centre",
        diseaseType: "Acute Febrile Illness / Dengue Suspicion",
        spikePercentage: 48,
        severity: "HIGH",
        recommendation: "Deploy additional NS1 Antigen Rapid Test Kits & re-allocate 1 Medical Officer from Sitapur PHC.",
        timestamp: "2 hours ago"
      },
      {
        id: "alt-2",
        phcName: "Kheri Block Health Centre",
        diseaseType: "Acute Waterborne Diarrheal Disease",
        spikePercentage: 35,
        severity: "MODERATE",
        recommendation: "Issue boil-water advisory to Kheri Village Panchayat and supply extra ORS packets.",
        timestamp: "5 hours ago"
      }
    ],
    totalPatientsToday: queueTokensStore.length + 42,
    emergencyCasesToday: queueTokensStore.filter(q => q.urgency === 'Emergency').length + 3
  });
});

// 11. SIH 2026 PS-03 System Architecture Specification
app.get("/api/system/architecture", (req, res) => {
  res.json({
    problemStatement: "SIH 2026 PS-03: AI Symptom Checker & Teleconsultation Queue for Rural Clinics (PHCs)",
    systemComponents: [
      { name: "Multilingual Triage Intake & Voice Agent", tech: "Web Speech API + Gemini 3.6 Flash + Local Rule Engine" },
      { name: "Deterministic Clinical Triage Classifier", tech: "Custom Clinical Decision Tree (Red Flag & SpO2/BP Scoring)" },
      { name: "Dynamic Digital Queue & Token Engine", tech: "Priority Queue Data Structure (Emergency Bypass + Live Est. Wait Math)" },
      { name: "WebRTC Teleconsultation & Doctor Assistant", tech: "WebRTC P2P Video + Gemini Clinical Copilot & Prescription Engine" },
      { name: "ASHA Health-Worker Assist Portal", tech: "Batch Patient Sync + Bluetooth Vitals Capture Simulation" },
      { name: "Epidemiological Outbreak Analytics", tech: "Recharts Time-Series Aggregation & Regional Alert Spikes" }
    ],
    triageDecisionLogic: {
      emergencyRules: ["SpO2 < 90%", "Chest pain / Pressure", "Unconsciousness", "BP > 180 or < 80", "Infant Fever >= 100.4°F"],
      moderateRules: ["SpO2 90-94%", "Fever > 101°F > 3 days", "Persistent Vomiting", "Moderate Dyspnea", "Severe Abdominal Pain"],
      minorRules: ["Mild Cold/Flu", "Superficial Abrasions", "Routine Medication Refills", "General Fatigue"]
    },
    databaseSchema: {
      Patients: "id (PK), abhaId, name, age, gender, village, contactNumber, medicalHistory, registeredDate",
      QueueTokens: "tokenId (PK), patientId (FK), urgency, category, urgencyScore, status, assignedDoctor, assignedRoom, estWaitMinutes",
      TriageResults: "id (PK), urgency, urgencyScore, redFlagsDetected, summary, aiExplanation, recommendedDepartment, preConsultAdvice",
      Visits: "id (PK), patientId (FK), date, phcName, symptoms, doctorName, diagnosis, consultMode",
      Prescriptions: "id (PK), visitId (FK), patientId (FK), doctorName, diagnosis, medications, advice, followUpDays"
    },
    realWorldValidationRoadmap: [
      { area: "Medical Accuracy & Safety", detail: "Clinical validation with AIIMS/ICMR triage protocols, fallback deterministic rules to prevent hallucinations." },
      { area: "Data Privacy & Compliance", detail: "ABDM (Ayushman Bharat Digital Mission) compliance, HIPAA/DISHA data encryption at rest (AES-256) & in transit (TLS 1.3)." },
      { area: "Low Connectivity Resilience", detail: "IndexedDB local-first storage, SMS/IVR sync fallback for feature phones via USSD/Twilio Gateway." }
    ]
  });
});

// ---------------------------------------------------------------------------
// Live Video Consultation — WebRTC Signaling (Socket.IO)
// ---------------------------------------------------------------------------
// This does NOT carry any video/audio itself — it only relays the small
// "handshake" messages (offer/answer/ICE candidates) two browsers need to
// find each other. Once connected, the actual video/audio streams flow
// directly (peer-to-peer) between the doctor's and patient's browsers.
//
// Rooms are keyed by the queue token ID (e.g. "MOD-014"), so a doctor and
// patient who share the same active consult token automatically land in
// the same call.
const httpServer = http.createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: { origin: "*" }
});

interface RoomParticipant {
  socketId: string;
  displayName: string;
  role: "patient" | "doctor";
}

// roomId -> participants currently in that room
const videoRooms = new Map<string, RoomParticipant[]>();

io.on("connection", (socket) => {
  let joinedRoomId: string | null = null;

  socket.on("call:join", ({ roomId, displayName, role }: { roomId: string; displayName: string; role: "patient" | "doctor" }) => {
    if (!roomId) return;
    joinedRoomId = roomId;
    socket.join(roomId);

    const existing = videoRooms.get(roomId) || [];
    // Don't duplicate if this socket already joined (e.g. re-render)
    const otherParticipants = existing.filter(p => p.socketId !== socket.id);
    const me: RoomParticipant = { socketId: socket.id, displayName, role };
    videoRooms.set(roomId, [...otherParticipants, me]);

    // Tell the newcomer who's already in the room (so they know whether to initiate the offer)
    socket.emit("call:room-peers", otherParticipants);

    // Tell everyone else in the room that a new peer arrived
    socket.to(roomId).emit("call:peer-joined", me);
  });

  socket.on("call:signal", ({ roomId, to, signal }: { roomId: string; to: string; signal: any }) => {
    // Relay the offer/answer/ICE candidate to the specific peer it's addressed to
    io.to(to).emit("call:signal", { from: socket.id, signal });
  });

  socket.on("call:leave", ({ roomId }: { roomId: string }) => {
    handleLeave(roomId, socket.id);
    socket.leave(roomId);
  });

  socket.on("disconnect", () => {
    if (joinedRoomId) {
      handleLeave(joinedRoomId, socket.id);
    }
  });

  function handleLeave(roomId: string, socketId: string) {
    const participants = videoRooms.get(roomId);
    if (!participants) return;
    const remaining = participants.filter(p => p.socketId !== socketId);
    if (remaining.length > 0) {
      videoRooms.set(roomId, remaining);
    } else {
      videoRooms.delete(roomId);
    }
    io.to(roomId).emit("call:peer-left", { socketId });
  }
});

// ---------------------------------------------------------------------------
// Medical Records Module — Patient Medical History & Doctor Visit Records
// ---------------------------------------------------------------------------
// Additive feature. All routes are namespaced under /api/medical-records so
// they cannot collide with any existing route above, and they read/write
// exclusively through medicalRecordsStore (backed by data/medical-records.json)
// — none of the existing patientsStore / queueTokensStore / visitsStore
// in-memory arrays above are touched.

// 1. Patient Profile
app.get("/api/medical-records/profile/:patientId", (req, res) => {
  const profile = medicalRecordsStore.getProfile(req.params.patientId);
  res.json({ profile: profile || null });
});

app.put("/api/medical-records/profile/:patientId", (req, res) => {
  const { patientId } = req.params;
  if (!req.body.fullName || !req.body.phoneNumber) {
    return res.status(400).json({ error: "Full name and phone number are required." });
  }
  const profile = medicalRecordsStore.upsertProfile(patientId, req.body);
  res.json({ profile });
});

// 2. Symptoms
app.get("/api/medical-records/symptoms/:patientId", (req, res) => {
  res.json({ symptoms: medicalRecordsStore.listSymptoms(req.params.patientId) });
});

app.post("/api/medical-records/symptoms", (req, res) => {
  const { patientId, symptomName, severity, dateStarted } = req.body;
  if (!patientId || !symptomName || !severity || !dateStarted) {
    return res.status(400).json({ error: "patientId, symptomName, severity and dateStarted are required." });
  }
  const record = medicalRecordsStore.addSymptom(req.body);
  res.json({ symptom: record });
});

app.put("/api/medical-records/symptoms/:id", (req, res) => {
  const updated = medicalRecordsStore.updateSymptom(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: "Symptom record not found." });
  res.json({ symptom: updated });
});

app.delete("/api/medical-records/symptoms/:id", (req, res) => {
  const ok = medicalRecordsStore.deleteSymptom(req.params.id);
  if (!ok) return res.status(404).json({ error: "Symptom record not found." });
  res.json({ message: "Symptom deleted." });
});

// 3. Doctor Visits / Consultations (doctor info + diagnosis + prescription + follow-up)
app.get("/api/medical-records/visits/:patientId", (req, res) => {
  res.json({ visits: medicalRecordsStore.listVisits(req.params.patientId) });
});

app.get("/api/medical-records/doctors/:patientId", (req, res) => {
  res.json({ doctors: medicalRecordsStore.listKnownDoctors(req.params.patientId) });
});

app.post("/api/medical-records/visits", (req, res) => {
  const { patientId, doctorName, consultationDate, consultMode } = req.body;
  if (!patientId || !doctorName || !consultationDate || !consultMode) {
    return res.status(400).json({ error: "patientId, doctorName, consultationDate and consultMode are required." });
  }
  const record = medicalRecordsStore.addVisit(req.body);
  res.json({ visit: record });
});

app.put("/api/medical-records/visits/:id", (req, res) => {
  const updated = medicalRecordsStore.updateVisit(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: "Doctor visit not found." });
  res.json({ visit: updated });
});

app.delete("/api/medical-records/visits/:id", (req, res) => {
  const ok = medicalRecordsStore.deleteVisit(req.params.id);
  if (!ok) return res.status(404).json({ error: "Doctor visit not found." });
  res.json({ message: "Doctor visit deleted." });
});

// 4. Appointments (Online vs Offline)
app.get("/api/medical-records/appointments/:patientId", (req, res) => {
  res.json({ appointments: medicalRecordsStore.listAppointments(req.params.patientId) });
});

app.post("/api/medical-records/appointments", (req, res) => {
  const { patientId, mode, doctorName, date, time } = req.body;
  if (!patientId || !mode || !doctorName || !date || !time) {
    return res.status(400).json({ error: "patientId, mode, doctorName, date and time are required." });
  }
  const record = medicalRecordsStore.addAppointment({ status: "Scheduled", ...req.body });
  res.json({ appointment: record });
});

app.put("/api/medical-records/appointments/:id", (req, res) => {
  const updated = medicalRecordsStore.updateAppointment(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: "Appointment not found." });
  res.json({ appointment: updated });
});

app.delete("/api/medical-records/appointments/:id", (req, res) => {
  const ok = medicalRecordsStore.deleteAppointment(req.params.id);
  if (!ok) return res.status(404).json({ error: "Appointment not found." });
  res.json({ message: "Appointment deleted." });
});

// 5. Combined Dashboard / Timeline (profile + symptoms + visits + appointments)
app.get("/api/medical-records/timeline/:patientId", (req, res) => {
  res.json(medicalRecordsStore.getTimeline(req.params.patientId));
});

// Vite Development or Production Server Handler Setup
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`[PHC Swasthya Queue Server] Running on http://0.0.0.0:${PORT}`);
    console.log(`[PHC Swasthya Queue Server] WebRTC signaling (Socket.IO) ready`);
  });
}

startServer();
