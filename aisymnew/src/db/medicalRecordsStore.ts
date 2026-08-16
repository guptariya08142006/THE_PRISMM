// ---------------------------------------------------------------------------
// Medical Records Persistent Store
// ---------------------------------------------------------------------------
// This is a NEW, additive persistence layer for the Patient Medical History
// feature. It intentionally does NOT touch the existing in-memory
// patientsStore / queueTokensStore / visitsStore in server.ts.
//
// Why a JSON file instead of the existing in-memory arrays?
//   The rest of this app keeps its data only in memory (comment in
//   server.ts: "In-Memory Data Store — State persistence during server
//   lifecycle"), which means it's wiped on every server restart. The
//   medical-history spec requires records to actually survive, so this
//   module writes every change straight to a JSON file on disk
//   (data/medical-records.json) and reloads it on startup.
//
// Why JSON-file instead of a real SQLite file?
//   Real SQLite drivers (better-sqlite3, node:sqlite) rely on native
//   binaries or Node build flags that are unreliable inside browser-based
//   dev sandboxes such as AI Studio's "Build" preview container. A plain
//   JSON file has zero dependencies and works everywhere Node runs.
//   The data below is modeled exactly like relational tables (separate
//   arrays per entity, all linked by patientId as a foreign key), so
//   swapping this module for real SQLite/Postgres/MySQL later only means
//   replacing the functions in this file — nothing in server.ts's routes
//   or the frontend would need to change.
// ---------------------------------------------------------------------------

import fs from "fs";
import path from "path";
import {
  MedicalPatientProfile,
  MedicalSymptomRecord,
  MedicalDoctorVisit,
  MedicalAppointment
} from "../types";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "medical-records.json");

interface MedicalRecordsDB {
  profiles: MedicalPatientProfile[];
  symptoms: MedicalSymptomRecord[];
  visits: MedicalDoctorVisit[];
  appointments: MedicalAppointment[];
}

function emptyDb(): MedicalRecordsDB {
  return { profiles: [], symptoms: [], visits: [], appointments: [] };
}

function loadDb(): MedicalRecordsDB {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      return emptyDb();
    }
    const raw = fs.readFileSync(DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return {
      profiles: parsed.profiles || [],
      symptoms: parsed.symptoms || [],
      visits: parsed.visits || [],
      appointments: parsed.appointments || []
    };
  } catch (err) {
    console.error("[MedicalRecordsStore] Failed to load data file, starting fresh:", err);
    return emptyDb();
  }
}

function saveDb() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), "utf-8");
  } catch (err) {
    console.error("[MedicalRecordsStore] Failed to save data file:", err);
  }
}

// In-memory cache, hydrated from disk on module load, written through on every mutation.
const db: MedicalRecordsDB = loadDb();

function genId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`;
}

// --- Patient Profile -------------------------------------------------------

export function getProfile(patientId: string): MedicalPatientProfile | undefined {
  return db.profiles.find(p => p.patientId === patientId);
}

export function upsertProfile(
  patientId: string,
  data: Partial<MedicalPatientProfile>
): MedicalPatientProfile {
  const now = new Date().toISOString();
  const existingIdx = db.profiles.findIndex(p => p.patientId === patientId);

  if (existingIdx >= 0) {
    const updated: MedicalPatientProfile = {
      ...db.profiles[existingIdx],
      ...data,
      patientId,
      updatedAt: now
    };
    db.profiles[existingIdx] = updated;
    saveDb();
    return updated;
  }

  const created: MedicalPatientProfile = {
    patientId,
    fullName: data.fullName || "Unnamed Patient",
    age: data.age ?? 0,
    gender: data.gender || "Other",
    phoneNumber: data.phoneNumber || "",
    email: data.email,
    address: data.address,
    bloodGroup: data.bloodGroup,
    existingConditions: data.existingConditions,
    allergies: data.allergies,
    currentMedications: data.currentMedications,
    emergencyContactName: data.emergencyContactName,
    emergencyContactPhone: data.emergencyContactPhone,
    registeredDate: now.split("T")[0],
    updatedAt: now
  };
  db.profiles.push(created);
  saveDb();
  return created;
}

// --- Symptoms ----------------------------------------------------------

export function listSymptoms(patientId: string): MedicalSymptomRecord[] {
  return db.symptoms
    .filter(s => s.patientId === patientId)
    .sort((a, b) => (a.dateStarted < b.dateStarted ? 1 : -1));
}

export function addSymptom(
  data: Omit<MedicalSymptomRecord, "id" | "createdAt">
): MedicalSymptomRecord {
  const record: MedicalSymptomRecord = {
    ...data,
    id: genId("sym"),
    createdAt: new Date().toISOString()
  };
  db.symptoms.unshift(record);
  saveDb();
  return record;
}

export function updateSymptom(
  id: string,
  data: Partial<MedicalSymptomRecord>
): MedicalSymptomRecord | undefined {
  const idx = db.symptoms.findIndex(s => s.id === id);
  if (idx < 0) return undefined;
  db.symptoms[idx] = { ...db.symptoms[idx], ...data, id };
  saveDb();
  return db.symptoms[idx];
}

export function deleteSymptom(id: string): boolean {
  const before = db.symptoms.length;
  db.symptoms = db.symptoms.filter(s => s.id !== id);
  saveDb();
  return db.symptoms.length < before;
}

// --- Doctor Visits / Consultations -----------------------------------------

export function listVisits(patientId: string): MedicalDoctorVisit[] {
  return db.visits
    .filter(v => v.patientId === patientId)
    .sort((a, b) => (a.consultationDate < b.consultationDate ? 1 : -1));
}

export function addVisit(
  data: Omit<MedicalDoctorVisit, "id" | "createdAt">
): MedicalDoctorVisit {
  const record: MedicalDoctorVisit = {
    ...data,
    id: genId("visit"),
    createdAt: new Date().toISOString()
  };
  db.visits.unshift(record);
  saveDb();
  return record;
}

export function updateVisit(
  id: string,
  data: Partial<MedicalDoctorVisit>
): MedicalDoctorVisit | undefined {
  const idx = db.visits.findIndex(v => v.id === id);
  if (idx < 0) return undefined;
  db.visits[idx] = { ...db.visits[idx], ...data, id };
  saveDb();
  return db.visits[idx];
}

export function deleteVisit(id: string): boolean {
  const before = db.visits.length;
  db.visits = db.visits.filter(v => v.id !== id);
  saveDb();
  return db.visits.length < before;
}

export function listKnownDoctors(patientId: string): Array<{ doctorName: string; specialization?: string; hospitalClinicName?: string }> {
  const seen = new Map<string, { doctorName: string; specialization?: string; hospitalClinicName?: string }>();
  db.visits
    .filter(v => v.patientId === patientId)
    .forEach(v => {
      if (!seen.has(v.doctorName)) {
        seen.set(v.doctorName, {
          doctorName: v.doctorName,
          specialization: v.specialization,
          hospitalClinicName: v.hospitalClinicName
        });
      }
    });
  return Array.from(seen.values());
}

// --- Appointments ------------------------------------------------------

export function listAppointments(patientId: string): MedicalAppointment[] {
  return db.appointments
    .filter(a => a.patientId === patientId)
    .sort((a, b) => (a.date + a.time < b.date + b.time ? 1 : -1));
}

export function addAppointment(
  data: Omit<MedicalAppointment, "id" | "createdAt">
): MedicalAppointment {
  const record: MedicalAppointment = {
    ...data,
    id: genId("appt"),
    createdAt: new Date().toISOString()
  };
  db.appointments.unshift(record);
  saveDb();
  return record;
}

export function updateAppointment(
  id: string,
  data: Partial<MedicalAppointment>
): MedicalAppointment | undefined {
  const idx = db.appointments.findIndex(a => a.id === id);
  if (idx < 0) return undefined;
  db.appointments[idx] = { ...db.appointments[idx], ...data, id };
  saveDb();
  return db.appointments[idx];
}

export function deleteAppointment(id: string): boolean {
  const before = db.appointments.length;
  db.appointments = db.appointments.filter(a => a.id !== id);
  saveDb();
  return db.appointments.length < before;
}

// --- Combined timeline for the dashboard ------------------------------------

export function getTimeline(patientId: string) {
  const symptoms = listSymptoms(patientId);
  const visits = listVisits(patientId);
  const appointments = listAppointments(patientId);

  type TimelineEntry =
    | { type: "symptom"; date: string; data: MedicalSymptomRecord }
    | { type: "visit"; date: string; data: MedicalDoctorVisit }
    | { type: "appointment"; date: string; data: MedicalAppointment };

  const entries: TimelineEntry[] = [
    ...symptoms.map(s => ({ type: "symptom" as const, date: s.dateStarted, data: s })),
    ...visits.map(v => ({ type: "visit" as const, date: v.consultationDate, data: v })),
    ...appointments.map(a => ({ type: "appointment" as const, date: a.date, data: a }))
  ].sort((a, b) => (a.date < b.date ? 1 : -1));

  return {
    profile: getProfile(patientId) || null,
    symptoms,
    visits,
    appointments,
    entries
  };
}
