import { TriageRequest, TriageResult, TriageUrgency, TriageCategory, Vitals } from '../types';

export const RED_FLAG_SYMPTOMS = [
  'chest pain',
  'severe shortness of breath',
  'breathing difficulty',
  'unconscious',
  'unresponsive',
  'severe bleeding',
  'head trauma',
  'stroke symptoms',
  'slurred speech',
  'facial drooping',
  'stiff neck with high fever',
  'anaphylaxis',
  'severe allergic reaction',
  'cyanosis',
  'bluish lips',
  'seizure',
  'convulsion',
  'spo2 < 90',
  'high fever in infant',
  'poisoning'
];

export const MODERATE_SYMPTOMS = [
  'high fever',
  'persistent cough',
  'moderate abdominal pain',
  'frequent vomiting',
  'diarrhea',
  'dehydration',
  'suspected fracture',
  'deep laceration',
  'spo2 90-94',
  'burning micturition',
  'flank pain',
  'severe headache',
  'dizziness',
  'ear pain with discharge'
];

export function evaluateRuleBasedTriage(request: TriageRequest): TriageResult {
  const textLower = (request.symptomsText + ' ' + request.selectedSymptomTags.join(' ')).toLowerCase();
  const vitals: Vitals = request.vitals || {};

  const redFlags: string[] = [];
  let score = 20; // baseline

  // Check explicit red flag symptom keywords
  RED_FLAG_SYMPTOMS.forEach(rf => {
    if (textLower.includes(rf)) {
      redFlags.push(`Critical Symptom: ${rf.toUpperCase()}`);
      score += 45;
    }
  });

  // Check Vitals for Emergency Red Flags
  if (vitals.spO2 !== undefined && vitals.spO2 > 0) {
    if (vitals.spO2 < 90) {
      redFlags.push(`Critical Vitals: Low SpO2 (${vitals.spO2}%) < 90%`);
      score += 50;
    } else if (vitals.spO2 < 94) {
      score += 25;
    }
  }

  if (vitals.systolicBP !== undefined && vitals.systolicBP > 0) {
    if (vitals.systolicBP > 180 || vitals.systolicBP < 80) {
      redFlags.push(`Critical Vitals: Abnormal Systolic BP (${vitals.systolicBP} mmHg)`);
      score += 40;
    } else if (vitals.systolicBP > 140 || vitals.systolicBP < 90) {
      score += 15;
    }
  }

  if (vitals.temperature !== undefined && vitals.temperature > 0) {
    if (vitals.temperature >= 104) {
      redFlags.push(`Critical Vitals: Very High Fever (${vitals.temperature}°F)`);
      score += 35;
    } else if (vitals.temperature >= 101) {
      score += 20;
    }
  }

  // Infant high fever check
  if (request.age < 2 && vitals.temperature && vitals.temperature >= 100.4) {
    redFlags.push(`High Risk Age: Infant (<2 yrs) with fever (${vitals.temperature}°F)`);
    score += 40;
  }

  // Check Moderate Symptoms
  let moderateMatchesCount = 0;
  MODERATE_SYMPTOMS.forEach(ms => {
    if (textLower.includes(ms)) {
      moderateMatchesCount++;
    }
  });
  score += moderateMatchesCount * 15;

  // Determine final Urgency and Category
  let urgency: TriageUrgency = 'Minor';
  let category: TriageCategory = 'GREEN';
  let dept = 'General Outpatient (OPD)';
  let advice = 'Rest, stay hydrated, and monitor symptoms. A PHC doctor will review your case shortly.';

  if (redFlags.length > 0 || score >= 75) {
    urgency = 'Emergency';
    category = 'RED';
    score = Math.min(100, Math.max(85, score));
    dept = 'Emergency Trauma & Resuscitation Unit';
    advice = 'CRITICAL ALERT: Emergency case! Immediate doctor attention required. Ambulance 108 notified if transfer is required. Do not delay!';
  } else if (score >= 40 || moderateMatchesCount > 0) {
    urgency = 'Moderate';
    category = 'YELLOW';
    score = Math.min(84, Math.max(45, score));
    dept = 'Teleconsultation / Primary Care Clinic';
    advice = 'Priority Queue assigned. Please remain near the waiting room or keep phone nearby for video consult notification.';
  } else {
    urgency = 'Minor';
    category = 'GREEN';
    score = Math.min(44, Math.max(10, score));
    dept = 'General OPD / Pharmacy Guidance';
    advice = 'Standard Queue token generated. Estimated wait time under 30 minutes.';
  }

  return {
    id: 'trg_' + Date.now().toString(36),
    urgency,
    category,
    urgencyScore: score,
    redFlagsDetected: redFlags,
    summary: `${urgency} priority triage for ${request.patientName} (${request.age}y/${request.gender}). Primary complaints: ${request.selectedSymptomTags.join(', ') || request.symptomsText.slice(0, 60)}.`,
    aiExplanation: redFlags.length > 0
      ? `Rule-Based Triage Engine flagged ${redFlags.length} RED-FLAG danger sign(s): ${redFlags.join('; ')}.`
      : `Symptom and vital sign evaluation indicates ${urgency.toLowerCase()} urgency requiring standard clinical consultation.`,
    recommendedDepartment: dept,
    preConsultAdvice: advice,
    language: request.language || 'en',
    timestamp: new Date().toISOString()
  };
}
