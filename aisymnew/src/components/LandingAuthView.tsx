import React, { useState } from 'react';
import { AppUser, AppLanguage } from '../types';
import {
  User,
  Stethoscope,
  Sparkles,
  Phone,
  Lock,
  ArrowRight,
  ShieldCheck,
  HeartPulse,
  Building2,
  BadgeCheck,
  Loader2,
  UserPlus,
  LogIn,
} from 'lucide-react';

interface LandingAuthViewProps {
  onLoginSuccess: (user: AppUser) => void;
  language: AppLanguage;
}

type AuthMode = 'login' | 'signup';

interface PatientFormState {
  name: string;
  phone: string;
  password: string;
  age: string;
  gender: 'Male' | 'Female' | 'Other';
  village: string;
}

interface DoctorFormState {
  name: string;
  phone: string;
  password: string;
  doctorSpecialty: string;
}

interface AuthApiResult {
  user: AppUser | null;
  error: string | null;
}

async function callAuthApi(
  endpoint: 'login' | 'signup',
  payload: Record<string, unknown>
): Promise<AuthApiResult> {
  try {
    const res = await fetch(`/api/auth/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      return { user: null, error: data?.error || 'Something went wrong. Please try again.' };
    }
    const user: AppUser = { ...data.user, token: data.token };
    return { user, error: null };
  } catch (err) {
    return { user: null, error: 'Could not reach the server. Check your connection and try again.' };
  }
}

export const LandingAuthView: React.FC<LandingAuthViewProps> = ({ onLoginSuccess }) => {
  const [patientMode, setPatientMode] = useState<AuthMode>('login');
  const [doctorMode, setDoctorMode] = useState<AuthMode>('login');

  const [patientForm, setPatientForm] = useState<PatientFormState>({
    name: '',
    phone: '',
    password: '',
    age: '30',
    gender: 'Male',
    village: 'Rampur Village',
  });

  const [doctorForm, setDoctorForm] = useState<DoctorFormState>({
    name: '',
    phone: '',
    password: '',
    doctorSpecialty: 'General Medicine',
  });

  const [patientLoading, setPatientLoading] = useState(false);
  const [doctorLoading, setDoctorLoading] = useState(false);
  const [patientError, setPatientError] = useState('');
  const [doctorError, setDoctorError] = useState('');

  const handlePatientSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPatientError('');

    if (!patientForm.phone.trim() || !patientForm.password.trim()) {
      setPatientError('Phone number and password are required.');
      return;
    }
    if (patientMode === 'signup' && !patientForm.name.trim()) {
      setPatientError('Please enter your full name.');
      return;
    }

    setPatientLoading(true);
    const result =
      patientMode === 'login'
        ? await callAuthApi('login', { phone: patientForm.phone, password: patientForm.password, role: 'patient' })
        : await callAuthApi('signup', {
            name: patientForm.name,
            phone: patientForm.phone,
            password: patientForm.password,
            role: 'patient',
            age: Number(patientForm.age) || 30,
            gender: patientForm.gender,
            village: patientForm.village,
          });
    setPatientLoading(false);

    if (result.user) {
      onLoginSuccess(result.user);
    } else {
      setPatientError(result.error || 'Login failed. Please try again.');
    }
  };

  const handleDoctorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDoctorError('');

    if (!doctorForm.phone.trim() || !doctorForm.password.trim()) {
      setDoctorError('Phone number and password are required.');
      return;
    }
    if (doctorMode === 'signup' && !doctorForm.name.trim()) {
      setDoctorError('Please enter your full name.');
      return;
    }

    setDoctorLoading(true);
    const result =
      doctorMode === 'login'
        ? await callAuthApi('login', { phone: doctorForm.phone, password: doctorForm.password, role: 'doctor' })
        : await callAuthApi('signup', {
            name: doctorForm.name,
            phone: doctorForm.phone,
            password: doctorForm.password,
            role: 'doctor',
            doctorSpecialty: doctorForm.doctorSpecialty,
          });
    setDoctorLoading(false);

    if (result.user) {
      onLoginSuccess(result.user);
    } else {
      setDoctorError(result.error || 'Login failed. Please try again.');
    }
  };

  const handleQuickDemo = async (role: 'patient' | 'doctor') => {
    if (role === 'patient') {
      setPatientLoading(true);
      const result = await callAuthApi('login', { phone: '9812345678', password: '123', role: 'patient' });
      setPatientLoading(false);
      if (result.user) onLoginSuccess(result.user);
      else setPatientError(result.error || 'Login failed. Please try again.');
    } else {
      setDoctorLoading(true);
      const result = await callAuthApi('login', { phone: '9988776655', password: '123', role: 'doctor' });
      setDoctorLoading(false);
      if (result.user) onLoginSuccess(result.user);
      else setDoctorError(result.error || 'Login failed. Please try again.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fadeIn py-2 sm:py-6 font-sans">

      {/* Brand Header */}
      <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-cyan-900 text-white p-6 sm:p-8 text-center rounded-3xl shadow-xl">
        <div className="flex items-center justify-center gap-2 mb-2">
          <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center">
            <HeartPulse className="w-5 h-5 text-emerald-300" />
          </div>
          <span className="font-extrabold text-2xl tracking-tight">MediQ</span>
        </div>
        <h1 className="text-base font-bold text-emerald-50">AI Symptom Checker & Teleconsultation Queue</h1>
        <p className="text-xs text-emerald-200/80 mt-1">Sign in below, or register as a new patient or doctor to continue.</p>
      </div>

      {/* Two-column registration/login */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* ---------------- PATIENT COLUMN ---------------- */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden flex flex-col">
          <div className="bg-emerald-700 text-white p-5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-sm">Patient (मरीज़)</h2>
              <p className="text-[11px] text-emerald-100/90">Book teleconsults, track your queue token, view prescriptions</p>
            </div>
          </div>

          {/* Login / Signup toggle */}
          <div className="p-3 bg-slate-100 border-b border-slate-200">
            <div className="grid grid-cols-2 p-1 bg-slate-200 rounded-xl gap-1">
              <button
                type="button"
                onClick={() => { setPatientMode('login'); setPatientError(''); }}
                className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  patientMode === 'login' ? 'bg-white text-emerald-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" /> Login
              </button>
              <button
                type="button"
                onClick={() => { setPatientMode('signup'); setPatientError(''); }}
                className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  patientMode === 'signup' ? 'bg-white text-emerald-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" /> Register
              </button>
            </div>
          </div>

          <form onSubmit={handlePatientSubmit} className="p-5 space-y-3 flex-1 flex flex-col">
            {patientError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-[11px] font-semibold">
                {patientError}
              </div>
            )}

            {patientMode === 'signup' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">Full Name</label>
                <input
                  type="text"
                  required
                  value={patientForm.name}
                  onChange={(e) => setPatientForm({ ...patientForm, name: e.target.value })}
                  placeholder="e.g. Sita Devi"
                  className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">Mobile Phone Number</label>
              <div className="relative">
                <span className="absolute left-3 top-3 text-xs font-semibold text-slate-500">+91</span>
                <input
                  type="tel"
                  required
                  value={patientForm.phone}
                  onChange={(e) => setPatientForm({ ...patientForm, phone: e.target.value })}
                  placeholder="98765 43210"
                  className="w-full pl-11 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                />
                <Phone className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">Password</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={patientForm.password}
                  onChange={(e) => setPatientForm({ ...patientForm, password: e.target.value })}
                  placeholder="••••••"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            {patientMode === 'signup' && (
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">Age</label>
                  <input
                    type="number"
                    value={patientForm.age}
                    onChange={(e) => setPatientForm({ ...patientForm, age: e.target.value })}
                    className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">Gender</label>
                  <select
                    value={patientForm.gender}
                    onChange={(e) => setPatientForm({ ...patientForm, gender: e.target.value as PatientFormState['gender'] })}
                    className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                  >
                    <option>Male</option>
                    <option>Female</option>
                    <option>Other</option>
                  </select>
                </div>
                <div className="space-y-1.5 col-span-2">
                  <label className="block text-xs font-bold text-slate-700">Village / PHC Catchment</label>
                  <input
                    type="text"
                    value={patientForm.village}
                    onChange={(e) => setPatientForm({ ...patientForm, village: e.target.value })}
                    className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                  />
                </div>
              </div>
            )}

            <div className="flex-1" />

            <button
              type="submit"
              disabled={patientLoading}
              className="w-full py-3 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.99] disabled:opacity-70"
            >
              {patientLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ArrowRight className="w-4 h-4" />
              )}
              <span>{patientMode === 'login' ? 'Login as Patient' : 'Create Patient Account'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleQuickDemo('patient')}
              className="w-full py-2 text-[11px] font-bold text-emerald-700 hover:text-emerald-900 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Quick Demo Login (Sita Devi)
            </button>
          </form>
        </div>

        {/* ---------------- DOCTOR COLUMN ---------------- */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden flex flex-col">
          <div className="bg-cyan-900 text-white p-5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-sm">Doctor (चिकित्सक)</h2>
              <p className="text-[11px] text-cyan-100/90">Manage the live queue, run video consults, issue e-prescriptions</p>
            </div>
          </div>

          {/* Login / Signup toggle */}
          <div className="p-3 bg-slate-100 border-b border-slate-200">
            <div className="grid grid-cols-2 p-1 bg-slate-200 rounded-xl gap-1">
              <button
                type="button"
                onClick={() => { setDoctorMode('login'); setDoctorError(''); }}
                className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  doctorMode === 'login' ? 'bg-white text-cyan-950 shadow-sm' : 'text-slate-600'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" /> Login
              </button>
              <button
                type="button"
                onClick={() => { setDoctorMode('signup'); setDoctorError(''); }}
                className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  doctorMode === 'signup' ? 'bg-white text-cyan-950 shadow-sm' : 'text-slate-600'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" /> Register
              </button>
            </div>
          </div>

          <form onSubmit={handleDoctorSubmit} className="p-5 space-y-3 flex-1 flex flex-col">
            {doctorError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-[11px] font-semibold">
                {doctorError}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">Full Name</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={doctorForm.name}
                  onChange={(e) => setDoctorForm({ ...doctorForm, name: e.target.value })}
                  placeholder="e.g. Dr. Suresh Verma"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-600 focus:bg-white"
                />
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">Mobile Phone Number</label>
              <div className="relative">
                <span className="absolute left-3 top-3 text-xs font-semibold text-slate-500">+91</span>
                <input
                  type="tel"
                  required
                  value={doctorForm.phone}
                  onChange={(e) => setDoctorForm({ ...doctorForm, phone: e.target.value })}
                  placeholder="99887 76655"
                  className="w-full pl-11 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-600 focus:bg-white"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">Password</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={doctorForm.password}
                  onChange={(e) => setDoctorForm({ ...doctorForm, password: e.target.value })}
                  placeholder="••••••"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-600 focus:bg-white"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            {doctorMode === 'signup' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">Specialty</label>
                <div className="relative">
                  <input
                    type="text"
                    value={doctorForm.doctorSpecialty}
                    onChange={(e) => setDoctorForm({ ...doctorForm, doctorSpecialty: e.target.value })}
                    placeholder="e.g. General Medicine"
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-600 focus:bg-white"
                  />
                  <BadgeCheck className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                </div>
                <p className="text-[11px] text-slate-500 flex items-center gap-1">
                  <Building2 className="w-3 h-3 text-slate-400" />
                  <span>National Medical Commission (NMC) verification simulated for demo</span>
                </p>
              </div>
            )}

            <div className="flex-1" />

            <button
              type="submit"
              disabled={doctorLoading}
              className="w-full py-3 px-4 bg-cyan-800 hover:bg-cyan-900 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.99] disabled:opacity-70"
            >
              {doctorLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Lock className="w-4 h-4" />
              )}
              <span>{doctorMode === 'login' ? 'Login as Doctor' : 'Create Doctor Account'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleQuickDemo('doctor')}
              className="w-full py-2 text-[11px] font-bold text-cyan-800 hover:text-cyan-950 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Quick Demo Login (Dr. Suresh Verma)
            </button>
          </form>
        </div>
      </div>

      <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
        Rural-friendly, low-bandwidth UI · Your password is stored on this demo server only
      </div>
    </div>
  );
};
