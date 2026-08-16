import React from 'react';
import { AppLanguage } from '../types';
import { 
  FileCode, 
  Layers, 
  Database, 
  Server, 
  CheckCircle, 
  ShieldCheck, 
  Workflow, 
  Cpu, 
  Lock, 
  Zap, 
  Code2,
  FileText,
  Activity,
  Award
} from 'lucide-react';

interface ArchitecturePitchViewProps {
  language: AppLanguage;
}

export const ArchitecturePitchView: React.FC<ArchitecturePitchViewProps> = () => {
  const [activeTab, setActiveTab] = React.useState<'lean' | 'full'>('lean');

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="bg-amber-900/80 text-amber-300 text-xs px-2.5 py-0.5 rounded-full border border-amber-700/50 font-bold">
              SIH 2026 Problem Statement PS-03
            </span>
            <span className="text-xs text-slate-400">Healthcare / Software - Fast-Track MVP</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight">System Architecture & Hackathon Pitch Documentation</h2>
          <p className="text-sm text-slate-300 mt-1 max-w-3xl">
            Technical blueprint and hackathon speed-run execution plan for the AI Symptom Checker & Teleconsultation Queue for Rural Primary Health Centres (PHCs).
          </p>
        </div>

        {/* View Switcher */}
        <div className="flex items-center gap-2 bg-slate-800 p-1 rounded-2xl border border-slate-700">
          <button
            type="button"
            onClick={() => setActiveTab('lean')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'lean' ? 'bg-amber-500 text-slate-950 shadow-md' : 'text-slate-300 hover:text-white'
            }`}
          >
            ⚡ Hackathon Lean MVP (24h)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('full')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'full' ? 'bg-teal-600 text-white shadow-md' : 'text-slate-300 hover:text-white'
            }`}
          >
            🏗️ Full Architecture Spec
          </button>
        </div>
      </div>

      {activeTab === 'lean' ? (
        <div className="space-y-6 animate-fadeIn">
          {/* Hackathon Fast-Track Blueprint Card */}
          <div className="bg-gradient-to-br from-amber-950/40 via-slate-900 to-slate-950 border-2 border-amber-500/40 rounded-3xl p-6 text-white space-y-4 shadow-xl">
            <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
              <Zap className="w-5 h-5" />
              <span>HACKATHON SPEED-RUN BLUEPRINT (Build in 24 Hours)</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              To win a hackathon, prioritize a rock-solid, non-breaking end-to-end demo over brittle ML pipelines. Below is the simplified architecture that satisfies all 4 problem statement requirements without risk of live demo failure.
            </p>
          </div>

          {/* Minimal 5-Step Pipeline Cards */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3 text-xs">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1.5">
              <span className="bg-teal-100 text-teal-800 font-black text-[10px] px-2 py-0.5 rounded-md">STEP 1</span>
              <div className="font-bold text-slate-900">Intake</div>
              <p className="text-slate-600 text-[11px]">Phone number lookup + 6-symptom checklist checkboxes + manual vitals inputs.</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1.5">
              <span className="bg-amber-100 text-amber-800 font-black text-[10px] px-2 py-0.5 rounded-md">STEP 2</span>
              <div className="font-bold text-slate-900">Rule Triage</div>
              <p className="text-slate-600 text-[11px]">Pure TypeScript decision matrix (SpO2 &lt; 90% or Chest Pain = RED 100).</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1.5">
              <span className="bg-rose-100 text-rose-800 font-black text-[10px] px-2 py-0.5 rounded-md">STEP 3</span>
              <div className="font-bold text-slate-900">Token & Queue</div>
              <p className="text-slate-600 text-[11px]">Sorted priority array in React state: Emergency bypasses to top of list.</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1.5">
              <span className="bg-blue-100 text-blue-800 font-black text-[10px] px-2 py-0.5 rounded-md">STEP 4</span>
              <div className="font-bold text-slate-900">Video Consult</div>
              <p className="text-slate-600 text-[11px]">Lightweight WebRTC canvas / Jitsi iframe embed for live Doctor &lt;-&gt; Patient call.</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1.5">
              <span className="bg-emerald-100 text-emerald-800 font-black text-[10px] px-2 py-0.5 rounded-md">STEP 5</span>
              <div className="font-bold text-slate-900">Doctor Rx</div>
              <p className="text-slate-600 text-[11px]">1-tap Rx generator + SMS token confirmation for low-end feature phones.</p>
            </div>
          </div>

          {/* Feature Prioritization Matrix: Core vs Cut */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Award className="w-4 h-4 text-teal-600" />
              Feature Prioritization Matrix (Effort vs Impact)
            </h3>
            
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="p-3">Feature</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Effort</th>
                    <th className="p-3">Judge Impact</th>
                    <th className="p-3">Hackathon Recommendation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr className="bg-emerald-50/50">
                    <td className="p-3 font-bold text-slate-900">Rule-Based Triage (SpO2, Chest Pain, Fever)</td>
                    <td className="p-3"><span className="bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-md text-[10px]">CORE DEMO</span></td>
                    <td className="p-3 text-emerald-700 font-bold">Low (1-2 hrs)</td>
                    <td className="p-3 text-emerald-700 font-bold">High (100% deterministic)</td>
                    <td className="p-3 text-slate-700">Must build. Zero latency, no API limits during live pitch.</td>
                  </tr>
                  <tr className="bg-emerald-50/50">
                    <td className="p-3 font-bold text-slate-900">Priority Token Queue (EMG-01 &gt; MOD-02)</td>
                    <td className="p-3"><span className="bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-md text-[10px]">CORE DEMO</span></td>
                    <td className="p-3 text-emerald-700 font-bold">Low (1 hr)</td>
                    <td className="p-3 text-emerald-700 font-bold">High (Visual queue movement)</td>
                    <td className="p-3 text-slate-700">Show emergency tokens instantly jumping to the front of the line.</td>
                  </tr>
                  <tr className="bg-emerald-50/50">
                    <td className="p-3 font-bold text-slate-900">Lightweight WebRTC / Jitsi Video Call</td>
                    <td className="p-3"><span className="bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-md text-[10px]">CORE DEMO</span></td>
                    <td className="p-3 text-amber-700 font-bold">Med (2-3 hrs)</td>
                    <td className="p-3 text-emerald-700 font-bold">High (Proof of teleconsult)</td>
                    <td className="p-3 text-slate-700">Use pre-built WebRTC/Jitsi meeting link to avoid complex signaling bugs.</td>
                  </tr>
                  <tr className="bg-emerald-50/50">
                    <td className="p-3 font-bold text-slate-900">Phone Number Patient Lookup</td>
                    <td className="p-3"><span className="bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-md text-[10px]">CORE DEMO</span></td>
                    <td className="p-3 text-emerald-700 font-bold">Low (30 mins)</td>
                    <td className="p-3 text-slate-700 font-medium">Med</td>
                    <td className="p-3 text-slate-700">Keypad-friendly 10-digit number lookup replaces slow QR/biometrics.</td>
                  </tr>
                  <tr className="bg-amber-50/40">
                    <td className="p-3 font-medium text-slate-900">Browser Speech-to-Text / Audio Prompts</td>
                    <td className="p-3"><span className="bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-md text-[10px]">BONUS POLISH</span></td>
                    <td className="p-3 text-emerald-700 font-bold">Low (Native Web Speech API)</td>
                    <td className="p-3 text-emerald-700 font-bold">High for Rural Theme</td>
                    <td className="p-3 text-slate-700">Use browser `webkitSpeechRecognition` & `speechSynthesis` (0 npm packages).</td>
                  </tr>
                  <tr className="bg-rose-50/40 text-slate-500">
                    <td className="p-3 line-through">Custom PyTorch / BioBERT NLP Models</td>
                    <td className="p-3"><span className="bg-rose-100 text-rose-800 font-bold px-2 py-0.5 rounded-md text-[10px]">CUT / SKIP</span></td>
                    <td className="p-3 text-rose-700 font-bold">Very High (10+ hrs)</td>
                    <td className="p-3 text-rose-700 font-bold">Low (Prone to demo hallucination)</td>
                    <td className="p-3 text-slate-600">Cut. Replace with rule matrix or optional server-side Gemini prompt.</td>
                  </tr>
                  <tr className="bg-rose-50/40 text-slate-500">
                    <td className="p-3 line-through">Complex Multi-Master Offline CRDT Sync</td>
                    <td className="p-3"><span className="bg-rose-100 text-rose-800 font-bold px-2 py-0.5 rounded-md text-[10px]">CUT / SKIP</span></td>
                    <td className="p-3 text-rose-700 font-bold">High (6+ hrs)</td>
                    <td className="p-3 text-slate-600 font-medium">Low for 5-min demo</td>
                    <td className="p-3 text-slate-600">Simulate with a simple localStorage array buffer and 1-tap "Sync" button.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}

      {/* Section 1: System Architecture & Data Flow */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
          <Layers className="w-5 h-5 text-teal-600" />
          1. System Architecture & High-Level Data Flow
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-700">
          <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-2">
            <div className="font-bold text-slate-900 flex items-center gap-1.5 text-sm">
              <Cpu className="w-4 h-4 text-teal-600" />
              Client Intake Layer
            </div>
            <p className="text-slate-600 leading-relaxed">
              Supports web React UI, Speech-to-Text voice symptom input (Hindi/English/Regional), low-literacy icon picker, and ASHA health worker doorstep portal with offline IndexedDB storage.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-2">
            <div className="font-bold text-slate-900 flex items-center gap-1.5 text-sm">
              <Server className="w-4 h-4 text-amber-600" />
              Express & Gemini AI Backend
            </div>
            <p className="text-slate-600 leading-relaxed">
              Express Node.js server executing a <strong>Dual Triage Engine</strong>: Deterministic Rule-Based Decision Tree (Red-Flag detection, SpO2 & BP scoring) + Server-Side Gemini 3.6 Flash for clinical reasoning.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-2">
            <div className="font-bold text-slate-900 flex items-center gap-1.5 text-sm">
              <Workflow className="w-4 h-4 text-rose-600" />
              Queue & Teleconsult Layer
            </div>
            <p className="text-slate-600 leading-relaxed">
              Priority queue data structure automatically bypassing emergency cases (EMG-001), WebRTC P2P video teleconsultation room, audio announcements, and SMS/IVR gateway fallback.
            </p>
          </div>
        </div>

        {/* Data Flow Diagram Representation */}
        <div className="bg-slate-900 text-slate-100 p-5 rounded-xl text-xs font-mono border border-slate-800 space-y-2">
          <span className="text-amber-300 font-bold block mb-1">Data Flow Sequence:</span>
          <p className="text-slate-300">[Patient / ASHA] ──(Voice/Text/Icons)──&gt; [Rule Triage Engine] ──(Red Flag Check)──&gt; [Gemini 3.6 Flash]</p>
          <p className="text-slate-300">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;│</p>
          <p className="text-slate-300">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;▼</p>
          <p className="text-slate-300">[Queue Engine] &lt;──(Assign Token: EMG/MOD/MIN)── [Urgency Classification: Emergency | Moderate | Minor]</p>
          <p className="text-slate-300">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;│</p>
          <p className="text-slate-300">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;├──&gt; Emergency (RED): Immediate Bypass + Ambulance 108 Alert</p>
          <p className="text-slate-300">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;└──&gt; Moderate/Minor (YELLOW/GREEN): Live Waiting Board + WebRTC Doctor Teleconsult + SMS Fallback</p>
        </div>
      </div>

      {/* Section 2: Triage Decision Logic */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
          <Zap className="w-5 h-5 text-amber-600" />
          2. Triage Decision Logic (Symptom to Urgency Mapping)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-900 space-y-2">
            <span className="font-bold text-sm text-red-700 block">🔴 Emergency (Priority 1)</span>
            <p><strong>Red Flag Symptoms:</strong> Chest pain, severe dyspnea, SpO2 &lt; 90%, unconsciousness, BP &gt; 180 or &lt; 80, infant fever &gt; 100.4°F, stroke signs.</p>
            <p><strong>Action:</strong> Bypasses queue immediately, triggers 108 ambulance dispatch, alerts Duty MO.</p>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-900 space-y-2">
            <span className="font-bold text-sm text-amber-800 block">🟡 Moderate (Priority 2)</span>
            <p><strong>Symptoms:</strong> High fever &gt; 101°F &gt; 3 days, SpO2 90-94%, wheezing cough, severe abdominal pain, persistent vomiting, deep laceration.</p>
            <p><strong>Action:</strong> Placed in priority teleconsult queue (~10-15 min wait time).</p>
          </div>

          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-emerald-900 space-y-2">
            <span className="font-bold text-sm text-emerald-800 block">🟢 Minor (Priority 3)</span>
            <p><strong>Symptoms:</strong> Mild cold/flu, superficial cuts, routine diabetes/hypertension refill, general fatigue.</p>
            <p><strong>Action:</strong> Standard OPD queue (~20-30 min wait time).</p>
          </div>
        </div>
      </div>

      {/* Section 3: Database Schema */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
          <Database className="w-5 h-5 text-teal-600" />
          3. Database Schema Specification (PostgreSQL / Firestore)
        </h3>

        <div className="bg-slate-900 text-slate-100 p-5 rounded-xl text-xs font-mono border border-slate-800 space-y-3 overflow-x-auto">
          <div>
            <span className="text-teal-400 font-bold">-- PATIENTS TABLE</span>
            <p className="text-slate-300">Patients (id VARCHAR PK, abha_id VARCHAR, name VARCHAR, age INT, gender VARCHAR, village VARCHAR, contact VARCHAR, history TEXT[]);</p>
          </div>

          <div>
            <span className="text-teal-400 font-bold">-- QUEUE_TOKENS TABLE</span>
            <p className="text-slate-300">QueueTokens (token_id VARCHAR PK, patient_id FK, urgency VARCHAR, category VARCHAR, urgency_score INT, status VARCHAR, room VARCHAR, est_wait_mins INT);</p>
          </div>

          <div>
            <span className="text-teal-400 font-bold">-- TRIAGE_RESULTS TABLE</span>
            <p className="text-slate-300">TriageResults (id VARCHAR PK, urgency VARCHAR, red_flags TEXT[], summary TEXT, ai_explanation TEXT, recommended_dept VARCHAR, advice TEXT);</p>
          </div>

          <div>
            <span className="text-teal-400 font-bold">-- VISITS & PRESCRIPTIONS TABLE</span>
            <p className="text-slate-300">Visits (id VARCHAR PK, patient_id FK, date DATE, phc_name VARCHAR, doctor_name VARCHAR, diagnosis TEXT);</p>
            <p className="text-slate-300">Prescriptions (id VARCHAR PK, visit_id FK, patient_id FK, doctor_name VARCHAR, diagnosis TEXT, medications JSONB, advice TEXT);</p>
          </div>
        </div>
      </div>

      {/* Section 4: Scaffolded REST API Endpoints Directory */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
          <Code2 className="w-5 h-5 text-teal-600" />
          4. Scaffolded REST Backend API Endpoints Directory
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="p-3">Method</th>
                <th className="p-3">Endpoint</th>
                <th className="p-3">Description</th>
                <th className="p-3">Response Payload</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              <tr>
                <td className="p-3 font-bold text-emerald-600">POST</td>
                <td className="p-3 text-slate-900">/api/triage</td>
                <td className="p-3 font-sans text-slate-600">Submits symptoms & vitals for dual triage classification</td>
                <td className="p-3 text-slate-500">{`{ triageResult, queueToken, smsPayload }`}</td>
              </tr>
              <tr>
                <td className="p-3 font-bold text-emerald-600">POST</td>
                <td className="p-3 text-slate-900">/api/voice/parse</td>
                <td className="p-3 font-sans text-slate-600">Uses Gemini AI to extract symptoms from Hindi/Regional speech</td>
                <td className="p-3 text-slate-500">{`{ extractedSymptoms, severity, confidence }`}</td>
              </tr>
              <tr>
                <td className="p-3 font-bold text-blue-600">GET</td>
                <td className="p-3 text-slate-900">/api/queue</td>
                <td className="p-3 font-sans text-slate-600">Returns live active queue, now calling token, and wait times</td>
                <td className="p-3 text-slate-500">{`{ nowCalling, waitingQueue, totalWaiting }`}</td>
              </tr>
              <tr>
                <td className="p-3 font-bold text-emerald-600">POST</td>
                <td className="p-3 text-slate-900">/api/queue/call-next</td>
                <td className="p-3 font-sans text-slate-600">Advances queue to next token and triggers audio announcement</td>
                <td className="p-3 text-slate-500">{`{ nowCalling, remainingCount }`}</td>
              </tr>
              <tr>
                <td className="p-3 font-bold text-emerald-600">POST</td>
                <td className="p-3 text-slate-900">/api/consult/prescription</td>
                <td className="p-3 font-sans text-slate-600">Saves prescription to patient EHR and marks token completed</td>
                <td className="p-3 text-slate-500">{`{ prescription, visitRecord }`}</td>
              </tr>
              <tr>
                <td className="p-3 font-bold text-blue-600">GET</td>
                <td className="p-3 text-slate-900">/api/analytics/outbreaks</td>
                <td className="p-3 font-sans text-slate-600">Returns epidemiological symptom trends & outbreak alerts</td>
                <td className="p-3 text-slate-500">{`{ clusters, districtAlerts }`}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 5 & 6: Minimal Demo Flow & Real-World Validation */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            5. Minimal Demo Flow Walkthrough
          </h3>
          <ol className="list-decimal list-inside text-xs text-slate-700 space-y-2 leading-relaxed">
            <li><strong>Patient Intake:</strong> Speak symptoms in Hindi or select visual icon badges (Chest Pain / Fever).</li>
            <li><strong>Dual Triage & Token:</strong> Engine evaluates vitals & symptoms, producing instant Token MOD-012 with ~8 min wait.</li>
            <li><strong>Queue Board:</strong> View token moving on live PHC waiting room board with audio announcement.</li>
            <li><strong>Teleconsult:</strong> Doctor enters WebRTC room, reviews Gemini Copilot advice, and issues digital prescription.</li>
          </ol>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
            <ShieldCheck className="w-4 h-4 text-teal-600" />
            6. Real-World Validation & Compliance Roadmap
          </h3>
          <ul className="list-disc list-inside text-xs text-slate-700 space-y-2 leading-relaxed">
            <li><strong>Medical Accuracy:</strong> Validated against AIIMS / ICMR rural triage guidelines; deterministic rule safety net prevents AI hallucinations.</li>
            <li><strong>ABDM & DISHA Compliance:</strong> End-to-end AES-256 encryption for patient EHR records tied to ABHA Health IDs.</li>
            <li><strong>Connectivity Resilience:</strong> Local-first IndexedDB storage with SMS/USSD fallback for 2G network areas.</li>
          </ul>
        </div>
      </div>

    </div>
  );
};
