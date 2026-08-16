import React, { useState } from 'react';
import { AppUser, QueueToken, Patient, Prescription, AppLanguage } from '../types';
import { 
  Stethoscope, 
  Video, 
  FileText, 
  Users, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Phone, 
  Mic, 
  MicOff, 
  VideoOff, 
  PhoneOff, 
  Plus, 
  Trash2, 
  Printer, 
  ShieldAlert, 
  Activity, 
  Heart, 
  ChevronRight,
  Send,
  Sparkles
} from 'lucide-react';
import { LiveVideoCall } from './LiveVideoCall';

interface DoctorDashboardViewProps {
  currentUser: AppUser;
  queueTokens: QueueToken[];
  onCallNext: () => void;
  onSelectPatientToConsult: (token: QueueToken) => void;
  onSavePrescription: (rx: Partial<Prescription>) => void;
  language: AppLanguage;
}

export const DoctorDashboardView: React.FC<DoctorDashboardViewProps> = ({
  currentUser,
  queueTokens,
  onCallNext,
  onSelectPatientToConsult,
  onSavePrescription,
  language
}) => {
  const [activeTab, setActiveTab] = useState<'queue' | 'consult' | 'prescription'>('queue');
  
  // Currently consulting patient
  const inConsultToken = queueTokens.find(q => q.status === 'In Consult') || queueTokens[0];
  const [selectedToken, setSelectedToken] = useState<QueueToken>(inConsultToken || queueTokens[0]);

  // Video call local controls
  const [isMicOn, setIsMicOn] = useState(true);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [callConnected, setCallConnected] = useState(false);

  // Prescription Form State
  const [diagnosis, setDiagnosis] = useState(
    selectedToken?.urgency === 'Emergency' ? 'Suspected Acute Coronary Syndrome' : 'Acute Upper Respiratory Tract Infection with Mild Bronchospasm'
  );
  const [advice, setAdvice] = useState('Rest adequately, drink lukewarm water, avoid cold foods, and return if high fever persists.');
  const [followUpDays, setFollowUpDays] = useState(5);
  const [medications, setMedications] = useState([
    {
      name: 'Paracetamol 500mg (पैरासिटामोल)',
      dosage: '1 tablet',
      frequency: 'Thrice daily after meals (सुबह / दोपहर / रात)',
      duration: '3 days',
      instructions: 'For fever above 100°F'
    },
    {
      name: 'Cetirizine 10mg (सिट्रीज़िन)',
      dosage: '1 tablet',
      frequency: 'Once at bedtime (रात को)',
      duration: '5 days',
      instructions: 'For rhinitis / runny nose'
    },
    {
      name: 'ORS Sachet (ओ.आर.एस.)',
      dosage: '1 packet in 1L water',
      frequency: 'Sip throughout the day',
      duration: '2 days',
      instructions: 'Electrolyte hydration'
    }
  ]);

  const [savedSuccessMsg, setSavedSuccessMsg] = useState(false);

  // Filter and sort tokens by urgency
  const waitingTokens = queueTokens
    .filter(q => q.status === 'Waiting')
    .sort((a, b) => {
      const priority = { Emergency: 0, Moderate: 1, Minor: 2 };
      if (priority[a.urgency] !== priority[b.urgency]) {
        return priority[a.urgency] - priority[b.urgency];
      }
      return b.urgencyScore - a.urgencyScore;
    });

  const completedTokens = queueTokens.filter(q => q.status === 'Completed');
  const emergencyCount = queueTokens.filter(q => q.urgency === 'Emergency' && q.status !== 'Completed').length;

  const handleStartConsultWithToken = (token: QueueToken) => {
    setSelectedToken(token);
    onSelectPatientToConsult(token);
    setActiveTab('consult');
    setCallConnected(true);
  };

  const handleAddMedicine = () => {
    setMedications(prev => [
      ...prev,
      {
        name: 'Amoxicillin 500mg',
        dosage: '1 capsule',
        frequency: 'Twice daily (सुबह / रात)',
        duration: '5 days',
        instructions: 'After meals'
      }
    ]);
  };

  const handleRemoveMedicine = (index: number) => {
    setMedications(prev => prev.filter((_, i) => i !== index));
  };

  const handleMedicineChange = (index: number, field: string, value: string) => {
    setMedications(prev => prev.map((m, i) => i === index ? { ...m, [field]: value } : m));
  };

  const handleSaveRx = (e: React.FormEvent) => {
    e.preventDefault();
    onSavePrescription({
      patientId: selectedToken?.patientId,
      patientName: selectedToken?.patientName,
      doctorName: currentUser.name || 'Dr. Suresh Verma',
      diagnosis,
      medications,
      advice,
      followUpDays
    });
    setSavedSuccessMsg(true);
    setTimeout(() => {
      setSavedSuccessMsg(false);
      setActiveTab('queue');
    }, 2000);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fadeIn">
      
      {/* Doctor Header Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="bg-indigo-900/80 text-indigo-300 text-xs px-2.5 py-0.5 rounded-full border border-indigo-700/50 font-bold flex items-center gap-1">
              <Stethoscope className="w-3.5 h-3.5" />
              Doctor Teleconsultation Desk
            </span>
            <span className="text-xs text-slate-400">Rampur PHC Block</span>
          </div>
          <h2 className="text-2xl font-black tracking-tight">{currentUser.name}</h2>
          <p className="text-xs text-slate-300">
            {currentUser.doctorSpecialty || 'Medical Officer (In-Charge)'} • Active Queue: <span className="font-bold text-amber-300">{waitingTokens.length} Waiting</span>
          </p>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex items-center gap-1 bg-slate-800 p-1.5 rounded-2xl border border-slate-700 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('queue')}
            className={`px-3 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'queue' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>1. Priority Queue ({waitingTokens.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('consult')}
            className={`px-3 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'consult' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Video className="w-4 h-4" />
            <span>2. Video Consult</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('prescription')}
            className={`px-3 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'prescription' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-300 hover:text-white'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>3. Online Rx Pad</span>
          </button>
        </div>
      </div>

      {/* Emergency Alert Banner */}
      {emergencyCount > 0 && (
        <div className="bg-rose-600 text-white p-3.5 rounded-2xl flex items-center justify-between shadow-lg animate-pulse">
          <div className="flex items-center gap-2 font-bold text-xs sm:text-sm">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <span>CRITICAL: {emergencyCount} Emergency Token in queue! Immediate medical attention required.</span>
          </div>
          <button
            type="button"
            onClick={() => {
              const emg = queueTokens.find(q => q.urgency === 'Emergency' && q.status !== 'Completed');
              if (emg) handleStartConsultWithToken(emg);
            }}
            className="bg-white text-rose-700 px-3 py-1 rounded-xl text-xs font-black hover:bg-rose-50 cursor-pointer shadow-sm"
          >
            Admit Emergency Patient Now
          </button>
        </div>
      )}

      {/* TAB 1: LIVE PRIORITY QUEUE INTAKE */}
      {activeTab === 'queue' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-600" />
                Live Patient Intake Queue
              </h3>
              <p className="text-xs text-slate-500">
                Sorted by clinical urgency rules (Emergency &gt; Moderate &gt; Minor).
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onCallNext}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold px-4 py-2.5 rounded-2xl text-xs flex items-center gap-1.5 shadow-md shadow-indigo-600/30 cursor-pointer transition-all"
              >
                <span>Call Next Patient</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Left 2 Cols: Queue Cards */}
            <div className="md:col-span-2 space-y-3">
              {waitingTokens.length === 0 ? (
                <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center text-slate-500">
                  <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-2 opacity-60" />
                  <p className="font-bold">No waiting patients in queue.</p>
                  <p className="text-xs text-slate-400 mt-1">All registered patients have been consulted.</p>
                </div>
              ) : (
                waitingTokens.map(token => {
                  const isEmergency = token.urgency === 'Emergency';
                  const isModerate = token.urgency === 'Moderate';

                  return (
                    <div
                      key={token.tokenId}
                      className={`bg-white rounded-2xl p-4 border transition-all shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                        isEmergency 
                          ? 'border-rose-300 bg-rose-50/40 hover:border-rose-500 ring-2 ring-rose-400/30' 
                          : isModerate 
                            ? 'border-amber-200 hover:border-amber-400' 
                            : 'border-slate-200 hover:border-teal-300'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`px-3 py-2 rounded-xl text-center shrink-0 font-mono font-black text-xs ${
                          isEmergency 
                            ? 'bg-rose-600 text-white shadow-xs' 
                            : isModerate 
                              ? 'bg-amber-500 text-slate-950 shadow-xs' 
                              : 'bg-emerald-600 text-white shadow-xs'
                        }`}>
                          <div className="text-[10px] uppercase font-bold">{token.urgency}</div>
                          <div className="text-sm">{token.tokenId}</div>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-sm text-slate-900">{token.patientName}</span>
                            <span className="text-xs text-slate-500 font-medium">({token.age}y / {token.gender})</span>
                            <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-mono">{token.village}</span>
                          </div>

                          <p className="text-xs text-slate-700 line-clamp-1">
                            <span className="font-semibold text-slate-900">Symptoms:</span> {token.symptomsSummary}
                          </p>

                          {token.vitals && (
                            <div className="flex items-center gap-3 text-[11px] text-slate-600 font-medium">
                              {token.vitals.spO2 && (
                                <span className={token.vitals.spO2 < 92 ? 'text-rose-600 font-bold' : ''}>
                                  SpO2: {token.vitals.spO2}%
                                </span>
                              )}
                              {token.vitals.temperature && (
                                <span className={token.vitals.temperature >= 101 ? 'text-amber-600 font-bold' : ''}>
                                  Temp: {token.vitals.temperature}°F
                                </span>
                              )}
                              {token.vitals.systolicBP && (
                                <span>BP: {token.vitals.systolicBP}/{token.vitals.diastolicBP || 80}</span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 shrink-0">
                        <div className="text-right text-[11px] text-slate-500">
                          <span className="flex items-center gap-1 font-medium">
                            <Clock className="w-3.5 h-3.5" />
                            Est. {token.estimatedWaitMinutes} mins
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleStartConsultWithToken(token)}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 shadow-xs cursor-pointer"
                        >
                          <Video className="w-3.5 h-3.5" />
                          <span>Admit to Consult</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Right Col: Currently In-Consult Status Card */}
            <div className="space-y-4">
              <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white rounded-3xl p-5 shadow-xl space-y-4 border border-indigo-800">
                <div className="flex items-center justify-between border-b border-indigo-800/80 pb-3">
                  <span className="text-xs uppercase font-bold text-indigo-300 tracking-wider">Active Teleconsult Booth</span>
                  <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] px-2 py-0.5 rounded-full font-bold animate-pulse">
                    LIVE
                  </span>
                </div>

                {inConsultToken ? (
                  <div className="space-y-3">
                    <div>
                      <div className="text-xs text-indigo-300 font-mono">TOKEN: {inConsultToken.tokenId}</div>
                      <div className="text-lg font-black">{inConsultToken.patientName}</div>
                      <div className="text-xs text-slate-300">{inConsultToken.age} yrs • {inConsultToken.gender} • {inConsultToken.village}</div>
                    </div>

                    <div className="bg-indigo-950/60 p-3 rounded-2xl border border-indigo-800/50 text-xs space-y-1">
                      <div className="font-bold text-indigo-200">Reported Symptoms:</div>
                      <div className="text-slate-300 text-[11px]">{inConsultToken.symptomsSummary}</div>
                    </div>

                    <div className="pt-2 flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedToken(inConsultToken);
                          setActiveTab('consult');
                          setCallConnected(true);
                        }}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                      >
                        <Video className="w-4 h-4" />
                        <span>Open Teleconsult Screen</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedToken(inConsultToken);
                          setActiveTab('prescription');
                        }}
                        className="w-full bg-white/10 hover:bg-white/20 text-white font-bold py-2 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <FileText className="w-4 h-4" />
                        <span>Write Prescription (Rx)</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-6 text-indigo-300 text-xs">
                    No active consult. Click "Call Next" or "Admit" to begin.
                  </div>
                )}
              </div>

              {/* Quick Summary Stats */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 text-xs">
                <div className="font-bold text-slate-900">Today's Session Stats</div>
                <div className="flex justify-between text-slate-600">
                  <span>Completed Consults:</span>
                  <span className="font-bold text-slate-900">{completedTokens.length}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Average Wait Time:</span>
                  <span className="font-bold text-teal-700">8.4 mins</span>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* TAB 2: VIDEO CONSULTATION ROOM */}
      {activeTab === 'consult' && (
        <div className="space-y-6">

          {/* Patient Triage HUD */}
          <div className="bg-slate-900 border border-slate-800 p-3 rounded-2xl text-xs space-y-1">
            <div className="font-bold text-indigo-300 text-[11px] flex items-center justify-between">
              <span>Patient Triage HUD — {selectedToken?.patientName || 'Patient'}</span>
              <span className="font-mono text-emerald-400">{selectedToken?.tokenId}</span>
            </div>
            <div className="text-[11px] text-slate-200">{selectedToken?.symptomsSummary}</div>
            <div className="flex gap-3 text-[10px] pt-1 text-slate-400">
              <span>SpO2: <strong className="text-white">{selectedToken?.vitals?.spO2 || 97}%</strong></span>
              <span>Temp: <strong className="text-white">{selectedToken?.vitals?.temperature || 98.6}°F</strong></span>
              <span>{selectedToken?.village || 'Rampur Village'}</span>
            </div>
          </div>

          <LiveVideoCall
            roomId={selectedToken?.tokenId || ''}
            displayName={currentUser.name}
            role="doctor"
            remoteLabel={selectedToken?.patientName || 'the patient'}
            accent="indigo"
            onCallEnded={() => setActiveTab('prescription')}
          />

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setActiveTab('prescription')}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-3 rounded-2xl text-xs flex items-center gap-2 cursor-pointer shadow-lg shadow-indigo-600/30"
            >
              <FileText className="w-4 h-4" />
              <span>Proceed to Digital Prescription Form</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: ONLINE PRESCRIPTION FORM (RX PAD) */}
      {activeTab === 'prescription' && (
        <form onSubmit={handleSaveRx} className="space-y-6">
          
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-8 space-y-6">
            
            {/* Rx Header */}
            <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider">Government of India • Ministry of Health & Family Welfare</span>
                <h3 className="text-xl font-black text-slate-900">Rampur Primary Health Centre (PHC) E-Prescription</h3>
                <p className="text-xs text-slate-500">Telemedicine Consultation Record • ABDM / Ayushman Bharat Compliant</p>
              </div>

              <div className="text-right text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <div className="font-bold text-slate-900">{currentUser.name}</div>
                <div className="text-slate-500 text-[11px]">Reg: MCI/UP/84920</div>
                <div className="text-slate-500 text-[11px]">Date: {new Date().toLocaleDateString('en-IN')}</div>
              </div>
            </div>

            {/* Patient Details Row */}
            <div className="bg-indigo-50/60 rounded-2xl p-4 border border-indigo-100 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Patient Name</span>
                <span className="font-bold text-slate-900">{selectedToken?.patientName}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Age / Gender</span>
                <span className="font-bold text-slate-900">{selectedToken?.age} yrs / {selectedToken?.gender}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Village</span>
                <span className="font-bold text-slate-900">{selectedToken?.village}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Token ID</span>
                <span className="font-mono font-bold text-indigo-700">{selectedToken?.tokenId}</span>
              </div>
            </div>

            {savedSuccessMsg && (
              <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 p-4 rounded-2xl text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>Prescription saved successfully! Patient EHR updated and digital copy sent via SMS.</span>
              </div>
            )}

            {/* Clinical Diagnosis */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-900 uppercase tracking-wider">Clinical Diagnosis *</label>
              <input
                type="text"
                required
                value={diagnosis}
                onChange={e => setDiagnosis(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Medications Table */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-900 uppercase tracking-wider">Rx - Prescribed Medications</label>
                <button
                  type="button"
                  onClick={handleAddMedicine}
                  className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-3 py-1 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Medicine</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {medications.map((med, idx) => (
                  <div key={idx} className="bg-slate-50 p-3 rounded-2xl border border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs items-center">
                    <div className="sm:col-span-4">
                      <label className="text-[10px] text-slate-500 block">Medicine & Strength</label>
                      <input
                        type="text"
                        value={med.name}
                        onChange={e => handleMedicineChange(idx, 'name', e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-900"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[10px] text-slate-500 block">Dosage</label>
                      <input
                        type="text"
                        value={med.dosage}
                        onChange={e => handleMedicineChange(idx, 'dosage', e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-800"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="text-[10px] text-slate-500 block">Frequency</label>
                      <input
                        type="text"
                        value={med.frequency}
                        onChange={e => handleMedicineChange(idx, 'frequency', e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-800"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[10px] text-slate-500 block">Duration</label>
                      <input
                        type="text"
                        value={med.duration}
                        onChange={e => handleMedicineChange(idx, 'duration', e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-800"
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleRemoveMedicine(idx)}
                        className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                        title="Remove"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Advice & Follow-Up */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="block text-xs font-bold text-slate-900 uppercase tracking-wider">Lifestyle / Dietary Advice</label>
                <textarea
                  rows={2}
                  value={advice}
                  onChange={e => setAdvice(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-900 uppercase tracking-wider">Follow-Up In (Days)</label>
                <input
                  type="number"
                  value={followUpDays}
                  onChange={e => setFollowUpDays(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:border-indigo-500 font-bold"
                />
              </div>
            </div>

            {/* Save & Issue Actions */}
            <div className="border-t border-slate-200 pt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-xs text-slate-500 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Digitally signed with PHC Medical Officer ABDM Key</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-4 py-3 rounded-2xl text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Slip</span>
                </button>

                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold px-6 py-3 rounded-2xl text-xs flex items-center gap-2 cursor-pointer shadow-lg shadow-indigo-600/30"
                >
                  <Send className="w-4 h-4" />
                  <span>Save & Complete Consultation</span>
                </button>
              </div>
            </div>

          </div>

        </form>
      )}

    </div>
  );
};
