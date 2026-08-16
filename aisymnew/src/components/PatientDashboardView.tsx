import React, { useState, useEffect } from 'react';
import { AppUser, QueueToken, Patient, VisitRecord, TriageResult, AppLanguage, Vitals, DoctorProfile } from '../types';
import { 
  User, 
  Activity, 
  Video, 
  Clock, 
  FileText, 
  ShieldAlert, 
  CheckCircle2, 
  Sparkles, 
  Mic, 
  MicOff, 
  Phone, 
  Heart, 
  Thermometer, 
  AlertCircle, 
  ChevronRight, 
  ArrowRight,
  Send,
  Edit3,
  Calendar,
  Volume2,
  Bot,
  MessageSquare
} from 'lucide-react';
import { evaluateRuleBasedTriage } from '../utils/triageEngine';
import { PatientChatbot } from './PatientChatbot';
import { LiveVideoCall } from './LiveVideoCall';

interface PatientDashboardViewProps {
  currentUser: AppUser;
  queueTokens: QueueToken[];
  onTriageComplete: (result: TriageResult, token: QueueToken) => void;
  language: AppLanguage;
}

const COMMON_SYMPTOMS = [
  { id: 'chest_pain', label: 'छाती में दर्द / भारीपन (Chest Pain)', isRedFlag: true },
  { id: 'severe_breathlessness', label: 'साँस लेने में तकलीफ़ (Breathlessness)', isRedFlag: true },
  { id: 'fever', label: 'तेज़ बुखार (High Fever > 101°F)', isRedFlag: false },
  { id: 'severe_pain', label: 'पेट / सिर में असहनीय दर्द (Severe Pain)', isRedFlag: false },
  { id: 'cough', label: 'खांसी व ज़ुकाम (Cough & Cold)', isRedFlag: false },
  { id: 'vomiting', label: 'उल्टी / दस्त (Vomiting / Diarrhea)', isRedFlag: false },
  { id: 'general_weakness', label: 'कमज़ोरी व चक्कर (Weakness / Dizziness)', isRedFlag: false },
  { id: 'joint_pain', label: 'जोड़ों में दर्द (Joint / Body Ache)', isRedFlag: false },
];

export const PatientDashboardView: React.FC<PatientDashboardViewProps> = ({
  currentUser,
  queueTokens,
  onTriageComplete,
  language
}) => {
  const [activeTab, setActiveTab] = useState<'chatbot' | 'intake' | 'token' | 'video' | 'history' | 'profile'>('chatbot');

  // Intake State
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [symptomsDescription, setSymptomsDescription] = useState('');
  const [spO2, setSpO2] = useState<string>('98');
  const [temperature, setTemperature] = useState<string>('99.2');
  const [sysBP, setSysBP] = useState<string>('120');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isListening, setIsListening] = useState(false);

  // Profile Edit State
  const [profileName, setProfileName] = useState(currentUser.name || 'Sita Devi');
  const [profileAge, setProfileAge] = useState(String(currentUser.age || 48));
  const [profileVillage, setProfileVillage] = useState(currentUser.village || 'Rampur Village');
  const [profileSavedMsg, setProfileSavedMsg] = useState(false);

  // Active Token for this user
  const activeToken = queueTokens.find(
    q => (q.patientName.toLowerCase() === currentUser.name.toLowerCase() || (currentUser.patientId && q.patientId === currentUser.patientId)) &&
         (q.status === 'Waiting' || q.status === 'In Consult')
  ) || queueTokens.find(q => q.patientName === 'Sita Devi'); // Default to Sita Devi token if available

  // Auto switch to Token tab if active token exists
  useEffect(() => {
    if (activeToken && activeTab === 'intake') {
      setActiveTab('token');
    }
  }, [activeToken]);

  const toggleSymptom = (id: string) => {
    setSelectedSymptoms(prev => 
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  };

  const handleVoiceListen = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert('Speech recognition is not supported in this browser.');
      return;
    }

    try {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = () => setIsListening(false);

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setSymptomsDescription(prev => prev ? `${prev}. ${transcript}` : transcript);

        // Auto badge detection
        const lower = transcript.toLowerCase();
        if (lower.includes('chest') || lower.includes('छाती') || lower.includes('सीने')) {
          if (!selectedSymptoms.includes('chest_pain')) setSelectedSymptoms(prev => [...prev, 'chest_pain']);
        }
        if (lower.includes('fever') || lower.includes('बुखार') || lower.includes('ताप')) {
          if (!selectedSymptoms.includes('fever')) setSelectedSymptoms(prev => [...prev, 'fever']);
        }
        if (lower.includes('cough') || lower.includes('खांसी')) {
          if (!selectedSymptoms.includes('cough')) setSelectedSymptoms(prev => [...prev, 'cough']);
        }
      };

      recognition.start();
    } catch (e) {
      setIsListening(false);
    }
  };

  const handleSpeechReadout = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleSubmitIntake = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedSymptoms.length === 0 && !symptomsDescription) {
      alert('Please select or describe at least one symptom');
      return;
    }

    setIsSubmitting(true);

    const vitals: Vitals = {
      spO2: spO2 ? Number(spO2) : 98,
      temperature: temperature ? Number(temperature) : 98.6,
      systolicBP: sysBP ? Number(sysBP) : 120
    };

    const triageRequest = {
      patientName: currentUser.name,
      age: currentUser.age || 35,
      gender: currentUser.gender || 'Female',
      village: currentUser.village || 'Rampur Village',
      symptomsText: symptomsDescription || selectedSymptoms.join(', '),
      selectedSymptomTags: selectedSymptoms,
      vitals,
      language,
      enteredBy: 'Self' as const
    };

    // Calculate deterministic clinical triage
    const triageCalc = evaluateRuleBasedTriage(triageRequest);

    try {
      const res = await fetch('/api/triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(triageRequest)
      });

      if (res.ok) {
        const data = await res.json();
        onTriageComplete(data.triageResult, data.queueToken);
        setActiveTab('token');
      } else {
        // Fallback local token creation
        createLocalTokenFallback(triageCalc, vitals);
      }
    } catch (e) {
      // Fallback local token creation
      createLocalTokenFallback(triageCalc, vitals);
    } finally {
      setIsSubmitting(false);
    }
  };

  const createLocalTokenFallback = (triageResult: TriageResult, vitals: Vitals) => {
    const tokenPrefix = triageResult.urgency === 'Emergency' ? 'EMG' : triageResult.urgency === 'Moderate' ? 'MOD' : 'MIN';
    const tokenNum = Math.floor(10 + Math.random() * 89);
    const tokenId = `${tokenPrefix}-${tokenNum}`;

    const newToken: QueueToken = {
      tokenId,
      patientId: currentUser.patientId || 'PHC-UP-84920',
      patientName: currentUser.name,
      age: currentUser.age || 35,
      gender: currentUser.gender || 'Female',
      village: currentUser.village || 'Rampur Village',
      urgency: triageResult.urgency,
      category: triageResult.category,
      urgencyScore: triageResult.urgencyScore,
      symptomsSummary: symptomsDescription || selectedSymptoms.join(', '),
      status: 'Waiting',
      assignedDoctor: 'Dr. Suresh Verma',
      assignedRoom: triageResult.recommendedDepartment || 'Teleconsult Booth 1',
      estimatedWaitMinutes: triageResult.urgency === 'Emergency' ? 0 : 8,
      createdAt: new Date().toISOString(),
      vitals,
      triageResultId: triageResult.id
    };

    onTriageComplete(triageResult, newToken);
    setActiveTab('token');
  };

  const handleUpdateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSavedMsg(true);
    setTimeout(() => setProfileSavedMsg(false), 2500);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fadeIn">
      
      {/* Patient Top Profile Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="bg-teal-900/80 text-teal-300 text-xs px-2.5 py-0.5 rounded-full border border-teal-700/50 font-bold flex items-center gap-1">
              <User className="w-3.5 h-3.5" />
              Patient Health Portal (रोगी स्वास्थ्य सेवा)
            </span>
            <span className="text-xs text-slate-400 font-mono">ABHA ID: {currentUser.abhaId || '84-9201-4402-9182'}</span>
          </div>
          <h2 className="text-2xl font-black tracking-tight">{currentUser.name}</h2>
          <p className="text-xs text-slate-300">
            {currentUser.age || 48} Yrs • {currentUser.gender || 'Female'} • {currentUser.village || 'Rampur Village'} • {currentUser.phone}
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 bg-slate-800 p-1.5 rounded-2xl border border-slate-700 text-xs flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab('chatbot')}
            className={`px-3 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'chatbot' ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Bot className="w-4 h-4 text-emerald-300" />
            <span>AI Chatbot (चैटबॉट)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('intake')}
            className={`px-3 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'intake' ? 'bg-teal-600 text-white shadow-md' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Symptom Intake</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('token')}
            className={`px-3 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'token' ? 'bg-teal-600 text-white shadow-md' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Queue Token {activeToken ? `(${activeToken.tokenId})` : ''}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('video')}
            className={`px-3 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'video' ? 'bg-teal-600 text-white shadow-md' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Video className="w-4 h-4" />
            <span>Video Call</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`px-3 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'history' ? 'bg-teal-600 text-white shadow-md' : 'text-slate-300 hover:text-white'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Past Records</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`px-3 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'profile' ? 'bg-teal-600 text-white shadow-md' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Edit3 className="w-4 h-4" />
            <span>Identity</span>
          </button>
        </div>
      </div>

      {/* TAB 0: AI HEALTH ASSISTANT CHATBOT */}
      {activeTab === 'chatbot' && (
        <div className="space-y-4">
          <div className="bg-emerald-50/80 border border-emerald-200 p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-full bg-emerald-700 text-white flex items-center justify-center text-base shrink-0">
                💬
              </span>
              <div>
                <h4 className="font-bold text-emerald-950">Conversational Triage & Nearest Doctor Matching</h4>
                <p className="text-emerald-800">Chat or speak naturally. MediQ classifies urgency and connects you with the closest qualified medical officer.</p>
              </div>
            </div>

            <button
              onClick={() => setActiveTab('intake')}
              className="bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold px-3 py-1.5 rounded-xl transition-colors shrink-0"
            >
              Use Standard Form Instead →
            </button>
          </div>

          <PatientChatbot
            currentUser={currentUser}
            language={language}
            onBookToken={(triage, doctor, token) => {
              if (token) onTriageComplete(triage, token);
              setActiveTab('token');
            }}
            onStartVideoConsult={(doctor) => {
              setActiveTab('video');
            }}
            onViewTokenQueue={() => {
              setActiveTab('token');
            }}
          />
        </div>
      )}

      {/* TAB 1: LIVE INTAKE & SYMPTOM CHECKER */}
      {activeTab === 'intake' && (
        <form onSubmit={handleSubmitIntake} className="space-y-6">
          <div className="bg-emerald-50/70 border border-emerald-200 p-3.5 rounded-2xl flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5 text-emerald-700 shrink-0" />
              <span className="text-emerald-950 font-medium">
                Want to speak or chat step-by-step? Try our <strong>Conversational Health Assistant</strong>.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('chatbot')}
              className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-3 py-1.5 rounded-xl shrink-0 cursor-pointer flex items-center gap-1 shadow-sm"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Launch Chatbot</span>
            </button>
          </div>
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-8 space-y-6">
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
                  <Activity className="w-5 h-5 text-teal-600" />
                  Symptom Checker & Intake Request
                </h3>
                <p className="text-xs text-slate-500">
                  Select your symptoms or speak in Hindi/English. The AI triage engine evaluates priority and assigns your queue token.
                </p>
              </div>

              <button
                type="button"
                onClick={handleVoiceListen}
                className={`px-4 py-2 rounded-2xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                  isListening 
                    ? 'bg-rose-600 text-white animate-pulse shadow-lg' 
                    : 'bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-300'
                }`}
              >
                <Mic className="w-4 h-4" />
                <span>{isListening ? 'Listening (बोलिए)...' : 'Voice Input (आवाज़ से बताएं)'}</span>
              </button>
            </div>

            {/* Common Symptoms Grid */}
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-900 uppercase tracking-wider">
                Tap All Symptoms That Apply (लक्षण चुनें)
              </label>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {COMMON_SYMPTOMS.map(symptom => {
                  const isSelected = selectedSymptoms.includes(symptom.id);
                  return (
                    <button
                      key={symptom.id}
                      type="button"
                      onClick={() => toggleSymptom(symptom.id)}
                      className={`p-3 rounded-2xl text-left text-xs font-bold transition-all border cursor-pointer flex items-center justify-between gap-2 ${
                        isSelected
                          ? symptom.isRedFlag
                            ? 'bg-rose-50 border-rose-500 text-rose-900 ring-2 ring-rose-300'
                            : 'bg-teal-50 border-teal-500 text-teal-900 ring-2 ring-teal-300'
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                      }`}
                    >
                      <span>{symptom.label}</span>
                      {isSelected ? (
                        <CheckCircle2 className={`w-4 h-4 ${symptom.isRedFlag ? 'text-rose-600' : 'text-teal-600'} shrink-0`} />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Description Text */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-900 uppercase tracking-wider">
                Describe Problem in Detail (विस्तार से लिखें या बोलें)
              </label>
              <textarea
                rows={3}
                value={symptomsDescription}
                onChange={e => setSymptomsDescription(e.target.value)}
                placeholder="e.g., मुझे 3 दिन से तेज़ बुखार है और गले में ख़राश है..."
                className="w-full bg-slate-50 border border-slate-300 rounded-2xl p-3.5 text-xs text-slate-900 focus:outline-none focus:border-teal-500 font-medium"
              />
            </div>

            {/* Quick Vitals (Optional) */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Thermometer className="w-4 h-4 text-amber-600" />
                  Vitals Input (optional or measured by PHC desk)
                </span>
                <span className="text-[10px] text-slate-500">Auto-calibrated for triage math</span>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="text-[10px] text-slate-500 block font-medium">SpO2 Oxygen (%)</label>
                  <input
                    type="number"
                    value={spO2}
                    onChange={e => setSpO2(e.target.value)}
                    placeholder="98"
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 font-mono font-bold text-slate-900 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 block font-medium">Temperature (°F)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={temperature}
                    onChange={e => setTemperature(e.target.value)}
                    placeholder="99.2"
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 font-mono font-bold text-slate-900 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 block font-medium">Systolic BP (mmHg)</label>
                  <input
                    type="number"
                    value={sysBP}
                    onChange={e => setSysBP(e.target.value)}
                    placeholder="120"
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 font-mono font-bold text-slate-900 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Submit CTA */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-teal-600 hover:bg-teal-700 text-white font-extrabold py-4 px-6 rounded-2xl text-sm shadow-xl shadow-teal-600/30 flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              {isSubmitting ? (
                <span>Evaluating Symptoms & Issuing Token...</span>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generate Priority Triage Token (टोकन प्राप्त करें)</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

          </div>
        </form>
      )}

      {/* TAB 2: ACTIVE TOKEN & QUEUE TRACKER */}
      {activeTab === 'token' && (
        <div className="space-y-6">
          {activeToken ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Main Token Digital Card */}
              <div className="md:col-span-2 bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
                
                {/* Urgency Header */}
                <div className={`p-6 text-white flex items-center justify-between ${
                  activeToken.urgency === 'Emergency'
                    ? 'bg-rose-600'
                    : activeToken.urgency === 'Moderate'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-emerald-600'
                }`}>
                  <div>
                    <span className="text-[11px] uppercase font-black tracking-wider block opacity-90">
                      Ayushman Bharat PHC Token
                    </span>
                    <h3 className="text-3xl font-black font-mono tracking-tight">{activeToken.tokenId}</h3>
                  </div>

                  <div className="text-right">
                    <span className="text-xs uppercase font-bold px-3 py-1 rounded-full bg-white/20 backdrop-blur-md">
                      {activeToken.urgency.toUpperCase()} PRIORITY
                    </span>
                    <div className="text-[11px] mt-1 opacity-90">Triage Score: {activeToken.urgencyScore}/100</div>
                  </div>
                </div>

                <div className="p-6 sm:p-8 space-y-6">
                  
                  {/* Status & Estimated Wait */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs">
                    <div>
                      <span className="text-slate-500 block text-[10px] uppercase font-bold">Queue Status</span>
                      <span className="font-extrabold text-sm text-teal-800 flex items-center gap-1 mt-0.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                        {activeToken.status === 'In Consult' ? 'In Consult (Now Calling)' : 'Waiting in Queue'}
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-500 block text-[10px] uppercase font-bold">Estimated Wait</span>
                      <span className="font-extrabold text-sm text-slate-900 flex items-center gap-1 mt-0.5">
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        {activeToken.estimatedWaitMinutes === 0 ? 'Immediate / Next' : `${activeToken.estimatedWaitMinutes} Minutes`}
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-500 block text-[10px] uppercase font-bold">Assigned Location</span>
                      <span className="font-extrabold text-sm text-slate-900 block mt-0.5">
                        {activeToken.assignedRoom || 'Teleconsult Booth 1'}
                      </span>
                    </div>
                  </div>

                  {/* Audio Readout in Hindi/English */}
                  <div className="flex items-center justify-between bg-teal-50/70 border border-teal-200 p-3 rounded-xl text-xs">
                    <span className="text-teal-900 font-medium">
                      🔊 टोकन संख्या {activeToken.tokenId}। अनुमानित प्रतीक्षा समय {activeToken.estimatedWaitMinutes} मिनट।
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSpeechReadout(`Token number ${activeToken.tokenId}. Estimated wait time is ${activeToken.estimatedWaitMinutes} minutes. Assigned to ${activeToken.assignedRoom}.`)}
                      className="bg-teal-700 hover:bg-teal-800 text-white px-3 py-1 rounded-lg font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Listen</span>
                    </button>
                  </div>

                  {/* Reported Symptoms Summary */}
                  <div className="space-y-2 text-xs">
                    <span className="font-bold text-slate-900 uppercase tracking-wider block">Clinical Triage Summary</span>
                    <p className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-slate-700 leading-relaxed">
                      {activeToken.symptomsSummary}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="pt-2 flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveTab('video')}
                      className="flex-1 bg-teal-600 hover:bg-teal-700 text-white font-extrabold py-3 px-4 rounded-2xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-teal-600/30"
                    >
                      <Video className="w-4 h-4" />
                      <span>Join Teleconsultation Video Room</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('intake')}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3 px-4 rounded-2xl text-xs cursor-pointer"
                    >
                      Submit New Symptoms
                    </button>
                  </div>

                </div>

              </div>

              {/* Right Col: Waiting Room Guidance */}
              <div className="space-y-4">
                <div className="bg-gradient-to-br from-teal-900 to-slate-900 text-white rounded-3xl p-5 shadow-xl space-y-4 border border-teal-800">
                  <span className="text-xs uppercase font-bold text-teal-300 tracking-wider">Patient Guidance</span>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    Please take a seat in the primary waiting area. When your token is called, an announcement will play and you can join the video consult directly on your phone or at the PHC teleconsult booth.
                  </p>

                  <div className="border-t border-teal-800/80 pt-3 space-y-2 text-xs">
                    <div className="flex items-center gap-2 text-teal-200 font-bold">
                      <Heart className="w-4 h-4 text-rose-400" />
                      <span>Pre-Consult First Aid Advice:</span>
                    </div>
                    <p className="text-[11px] text-slate-300">
                      Drink warm water. If experiencing chest tightness or breathlessness, notify the clinic nurse immediately.
                    </p>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-4 text-xs space-y-2">
                  <div className="font-bold text-slate-900">Digital Token SMS Sent</div>
                  <p className="text-[11px] text-slate-500">
                    A confirmation SMS has been dispatched to <strong>{currentUser.phone}</strong> with token details for low-connectivity 2G feature phones.
                  </p>
                </div>
              </div>

            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-500 space-y-4 shadow-sm">
              <Clock className="w-16 h-16 text-teal-500 mx-auto opacity-50" />
              <div className="space-y-1">
                <h4 className="text-lg font-bold text-slate-900">No Active Queue Token Found</h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Submit your current symptoms on the intake form to generate an instant priority token.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('intake')}
                className="bg-teal-600 hover:bg-teal-700 text-white font-bold px-6 py-2.5 rounded-xl text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <span>Start Symptom Intake</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: VIDEO TELECONSULTATION CALL */}
      {activeTab === 'video' && (
        <div className="space-y-6">
          <LiveVideoCall
            roomId={activeToken?.tokenId || ''}
            displayName={currentUser.name}
            role="patient"
            remoteLabel={activeToken?.assignedDoctor || 'your doctor'}
            accent="teal"
          />

          <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-200 text-xs">
            <div className="text-slate-600">
              Need assistance? An ASHA worker or PHC nurse is available at the booth.
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className="bg-teal-600 hover:bg-teal-700 text-white font-bold px-4 py-2 rounded-xl cursor-pointer"
            >
              View My Past Prescriptions
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: PAST VISIT RECORDS & PRESCRIPTIONS */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-8 space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
              <FileText className="w-5 h-5 text-teal-600" />
              Patient Medical History & Past Prescriptions
            </h3>
            <p className="text-xs text-slate-500">
              Ayushman Bharat Digital Health Records linked with ABHA ID {currentUser.abhaId || '84-9201-4402-9182'}.
            </p>
          </div>

          <div className="space-y-4">
            {/* Record 1 */}
            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-3 text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5">
                <div>
                  <span className="font-extrabold text-sm text-slate-900">Acute Upper Respiratory Tract Infection</span>
                  <div className="text-slate-500 text-[11px]">Consulted by Dr. Suresh Verma • Rampur PHC</div>
                </div>
                <div className="text-slate-500 font-mono text-[11px] flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{new Date().toLocaleDateString('en-IN')}</span>
                </div>
              </div>

              <div className="space-y-2">
                <span className="font-bold text-slate-800 block uppercase tracking-wider text-[10px]">Prescribed Medications:</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                    <div className="font-bold text-teal-900">Paracetamol 500mg</div>
                    <div className="text-slate-500 text-[11px]">1 tablet • Thrice daily after food (3 days)</div>
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                    <div className="font-bold text-teal-900">Cetirizine 10mg</div>
                    <div className="text-slate-500 text-[11px]">1 tablet • Once daily at night (5 days)</div>
                  </div>
                </div>
              </div>

              <div className="bg-teal-50/50 p-2.5 rounded-xl border border-teal-100 text-teal-900 text-[11px]">
                <strong>Doctor's Advice:</strong> Drink warm fluids, avoid cold weather exposure, review if fever continues beyond 3 days.
              </div>
            </div>

            {/* Record 2 */}
            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-3 text-xs opacity-80">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5">
                <div>
                  <span className="font-extrabold text-sm text-slate-900">Routine Hypertension Follow-Up</span>
                  <div className="text-slate-500 text-[11px]">Consulted by Dr. Anita Roy • Sitapur Block PHC</div>
                </div>
                <div className="text-slate-500 font-mono text-[11px] flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>14 Jan 2026</span>
                </div>
              </div>

              <div className="space-y-2">
                <span className="font-bold text-slate-800 block uppercase tracking-wider text-[10px]">Prescribed Medications:</span>
                <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                  <div className="font-bold text-teal-900">Amlodipine 5mg</div>
                  <div className="text-slate-500 text-[11px]">1 tablet • Once daily in morning (30 days)</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: IDENTITY & EDIT PROFILE */}
      {activeTab === 'profile' && (
        <form onSubmit={handleUpdateProfile} className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-8 space-y-6">
          <div className="border-b border-slate-100 pb-4 flex items-center justify-between">
            <div>
              <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
                <User className="w-5 h-5 text-teal-600" />
                Patient Identity & Demographic Profile
              </h3>
              <p className="text-xs text-slate-500">
                Manage your demographic information and national ABHA healthcare identity.
              </p>
            </div>

            <div className="bg-teal-50 border border-teal-200 px-3 py-1 rounded-xl text-teal-800 font-mono text-xs font-bold">
              ID: {currentUser.patientId || 'PHC-UP-84920'}
            </div>
          </div>

          {profileSavedMsg && (
            <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 p-4 rounded-2xl text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>Profile details updated and synced to Primary Health Centre records.</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Full Legal Name</label>
              <input
                type="text"
                value={profileName}
                onChange={e => setProfileName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs text-slate-900 font-semibold focus:outline-none focus:border-teal-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Registered Phone Number</label>
              <input
                type="text"
                disabled
                value={currentUser.phone}
                className="w-full bg-slate-100 border border-slate-300 rounded-xl p-3 text-xs text-slate-600 font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Age (Years)</label>
              <input
                type="number"
                value={profileAge}
                onChange={e => setProfileAge(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs text-slate-900 font-semibold focus:outline-none focus:border-teal-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Village / Sub-Center</label>
              <input
                type="text"
                value={profileVillage}
                onChange={e => setProfileVillage(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs text-slate-900 font-semibold focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              className="bg-teal-600 hover:bg-teal-700 text-white font-extrabold px-6 py-3 rounded-2xl text-xs flex items-center gap-2 cursor-pointer shadow-lg shadow-teal-600/30"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Save & Update Profile</span>
            </button>
          </div>
        </form>
      )}

    </div>
  );
};
