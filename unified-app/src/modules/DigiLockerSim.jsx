import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  IdCard, ShieldCheck, Lock, Download, FileText, Loader2, X,
  CheckCircle2, RefreshCw, FolderOpen,
} from 'lucide-react';

const MOCK_USER = {
  fullName: 'Aarav Sharma',
  dob:      '14/08/1992',
  gender:   'Male',
  aadhaar:  '1234 5678 9012',
  pan:      'ABCDE1234F',
  address:  '221B, MG Road, Bengaluru, Karnataka — 560001',
  phone:    '+91-9876543210',
  email:    'aarav.sharma@example.com',
};

const MOCK_DOCS = [
  { type: 'aadhaar', name: 'Aadhaar Card.pdf', size: '512 KB',
    issuer: 'UIDAI', number: 'XXXX XXXX 9012', holder: 'Aarav Sharma' },
  { type: 'pan',     name: 'PAN Card.pdf',     size: '198 KB',
    issuer: 'Income Tax Department', number: 'ABCDE1234F', holder: 'Aarav Sharma' },
];

const FORM_FIELDS = [
  { id: 'fullName', label: 'Full Name',     placeholder: 'As per Aadhaar' },
  { id: 'dob',      label: 'Date of Birth', placeholder: 'DD/MM/YYYY' },
  { id: 'gender',   label: 'Gender',        placeholder: 'Male / Female / Other' },
  { id: 'aadhaar',  label: 'Aadhaar Number',placeholder: 'XXXX XXXX XXXX' },
  { id: 'pan',      label: 'PAN Number',    placeholder: 'ABCDE1234F' },
  { id: 'address',  label: 'Address',       placeholder: 'Residential address' },
  { id: 'phone',    label: 'Phone',         placeholder: '+91-XXXXXXXXXX' },
  { id: 'email',    label: 'Email',         placeholder: 'user@example.com' },
];

const empty = Object.fromEntries(FORM_FIELDS.map(f => [f.id, '']));

export default function DigiLockerSim() {
  const [linked, setLinked]       = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [loginAad, setLoginAad]   = useState('123412341234');
  const [otp, setOtp]             = useState('');
  const [verifying, setVerifying] = useState(false);
  const [form, setForm]           = useState(empty);
  const [filled, setFilled]       = useState({});
  const [docs, setDocs]           = useState(null); // null | 'loading' | array
  const [toast, setToast]         = useState(null);

  function showToast(msg) {
    setToast({ id: crypto.randomUUID(), msg });
    setTimeout(() => setToast(null), 2500);
  }

  function unlink() {
    setLinked(false); setForm(empty); setFilled({}); setDocs(null);
    showToast('DigiLocker account unlinked.');
  }

  function confirmLogin() {
    if (otp.trim() !== '123456') { showToast('Invalid OTP. Hint: 123456'); return; }
    setVerifying(true);
    setTimeout(() => {
      setVerifying(false); setShowLogin(false); setLinked(true);
      showToast('DigiLocker linked successfully.');
    }, 1100);
  }

  function autofill() {
    if (!linked) return;
    FORM_FIELDS.forEach((f, i) => {
      setTimeout(() => {
        setForm(s => ({ ...s, [f.id]: MOCK_USER[f.id] }));
        setFilled(s => ({ ...s, [f.id]: true }));
      }, i * 80);
    });
    setTimeout(() => showToast('KYC details autofilled from DigiLocker.'), FORM_FIELDS.length * 80 + 100);
  }

  function clearForm() {
    setForm(empty); setFilled({});
  }

  function fetchDocs() {
    if (!linked) return;
    setDocs('loading');
    setTimeout(() => { setDocs(MOCK_DOCS); showToast('Documents fetched successfully.'); }, 1000);
  }

  return (
    <div className="min-h-full text-slate-100">
      {/* Header */}
      <header className="rounded-2xl bg-gradient-to-br from-fintech-500 to-fintech-700 px-6 py-5 mb-6 shadow-xl flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 grid place-items-center rounded-xl bg-white text-fintech-700 font-bold">DL</div>
          <div>
            <h1 className="text-xl font-bold">DigiLocker Integration — Simulation</h1>
            <p className="text-xs opacity-80">Link your account, autofill KYC, and fetch government-issued documents.</p>
          </div>
        </div>
        <span className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border
          ${linked ? 'bg-emerald-500/20 border-emerald-300 text-emerald-100'
                   : 'bg-white/15 border-white/30 text-white/90'}`}>
          <span className={`w-2 h-2 rounded-full ${linked ? 'bg-emerald-300' : 'bg-rose-300'}`} />
          {linked ? 'Linked' : 'Not Linked'}
        </span>
      </header>

      {/* Step 1 */}
      <Section title="Step 1 — Link your DigiLocker account"
        sub="Connect your DigiLocker account to securely fetch government-issued documents for KYC verification.">
        <div className="flex flex-wrap gap-2">
          {!linked ? (
            <button onClick={() => { setOtp(''); setShowLogin(true); }}
              className="px-4 py-2 rounded-lg bg-fintech-500 hover:bg-fintech-600 text-white font-semibold text-sm">
              Link DigiLocker
            </button>
          ) : (
            <button onClick={unlink}
              className="px-4 py-2 rounded-lg border border-fintech-400 text-fintech-200 hover:bg-fintech-500/15 text-sm font-semibold">
              Unlink Account
            </button>
          )}
        </div>
      </Section>

      {/* Step 2 */}
      <Section title="Step 2 — KYC Details">
        <div className="flex flex-wrap gap-2 mb-4">
          <button onClick={autofill} disabled={!linked}
            className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed">
            Autofill KYC from DigiLocker
          </button>
          <button onClick={clearForm}
            className="px-4 py-2 rounded-lg border border-fintech-400 text-fintech-200 hover:bg-fintech-500/15 text-sm font-semibold">
            Clear Form
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FORM_FIELDS.map(f => (
            <label key={f.id} className="block">
              <span className="block text-[11px] font-medium text-slate-400 mb-1 uppercase tracking-wide">{f.label}</span>
              <input
                value={form[f.id]}
                onChange={e => setForm(s => ({ ...s, [f.id]: e.target.value }))}
                placeholder={f.placeholder}
                className={`w-full px-3 py-2 text-sm rounded-lg border bg-slate-900/60 focus:outline-none focus:ring-2 focus:ring-fintech-500 transition
                  ${filled[f.id]
                    ? 'border-emerald-500 bg-emerald-500/10 text-emerald-100'
                    : 'border-slate-700 text-slate-100'}`}
              />
            </label>
          ))}
        </div>
      </Section>

      {/* Step 3 */}
      <Section title="Step 3 — Fetch Documents">
        <div className="flex flex-wrap gap-2 mb-4">
          <button onClick={fetchDocs} disabled={!linked || docs === 'loading'}
            className="px-4 py-2 rounded-lg bg-fintech-500 hover:bg-fintech-600 text-white text-sm font-semibold disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed">
            Fetch Documents
          </button>
        </div>

        {(!linked || docs === null) && (
          <EmptyState
            icon={<FolderOpen className="w-10 h-10 text-slate-500" />}
            text={linked ? 'Click "Fetch Documents" to load your Aadhaar and PAN.' : 'Link your DigiLocker account to fetch documents.'} />
        )}

        {docs === 'loading' && (
          <div className="flex items-center gap-3 px-4 py-6 rounded-xl border border-dashed border-slate-700 text-slate-300">
            <Loader2 className="w-5 h-5 animate-spin text-fintech-300" />
            Fetching documents from DigiLocker…
          </div>
        )}

        {Array.isArray(docs) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {docs.map(doc => (
              <DocCard key={doc.type} doc={doc} onDownload={() => showToast(`Downloading ${doc.name} (simulated).`)} />
            ))}
          </div>
        )}
      </Section>

      {/* Login modal */}
      <AnimatePresence>
        {showLogin && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
            className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm grid place-items-center p-4">
            <motion.div initial={{scale:0.9, y:10}} animate={{scale:1, y:0}}
              className="w-full max-w-sm rounded-2xl overflow-hidden bg-slate-900 border border-slate-700 shadow-2xl">
              <div className="flex items-center gap-3 px-5 py-4 bg-gradient-to-br from-fintech-500 to-fintech-700">
                <div className="w-9 h-9 grid place-items-center rounded-lg bg-white text-fintech-700 font-bold">DL</div>
                <h3 className="font-semibold">Sign in to DigiLocker</h3>
                <button onClick={() => setShowLogin(false)} className="ml-auto text-white/80 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-5 space-y-3">
                <p className="text-xs text-slate-400">Simulated login. Enter any 12-digit Aadhaar/Mobile and the demo OTP.</p>
                <Field label="Aadhaar / Mobile" value={loginAad} setValue={setLoginAad} maxLength={12} />
                <Field label="OTP" value={otp} setValue={setOtp} placeholder="6-digit OTP" maxLength={6} />
                <div className="text-[11px] px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-400/40 text-amber-200">
                  Demo OTP: <strong>123456</strong>
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button onClick={() => setShowLogin(false)}
                    className="px-3 py-1.5 rounded-lg border border-slate-600 text-slate-200 text-sm">Cancel</button>
                  <button onClick={confirmLogin} disabled={verifying}
                    className="px-3 py-1.5 rounded-lg bg-fintech-500 hover:bg-fintech-600 text-white text-sm font-semibold flex items-center gap-2">
                    {verifying && <Loader2 className="w-4 h-4 animate-spin" />}
                    {verifying ? 'Verifying…' : 'Sign In'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div key={toast.id}
            initial={{opacity:0, y:30}} animate={{opacity:1, y:0}} exit={{opacity:0}}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg bg-slate-800 text-white text-sm shadow-2xl z-50">
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Section({ title, sub, children }) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5 mb-5">
      <h2 className="text-base font-semibold text-slate-100">{title}</h2>
      {sub && <p className="text-xs text-slate-400 mt-1 mb-4">{sub}</p>}
      {!sub && <div className="h-3" />}
      {children}
    </section>
  );
}

function Field({ label, value, setValue, placeholder, maxLength }) {
  return (
    <label className="block">
      <span className="block text-[11px] uppercase tracking-wide text-slate-400 mb-1">{label}</span>
      <input
        value={value} maxLength={maxLength} placeholder={placeholder}
        onChange={e => setValue(e.target.value)}
        className="w-full px-3 py-2 text-sm rounded-lg bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:ring-2 focus:ring-fintech-500"
      />
    </label>
  );
}

function EmptyState({ icon, text }) {
  return (
    <div className="flex flex-col items-center justify-center text-center px-6 py-10 rounded-xl border-2 border-dashed border-slate-800 text-slate-400">
      {icon}
      <p className="mt-3 text-sm">{text}</p>
    </div>
  );
}

function DocCard({ doc, onDownload }) {
  const gradient =
    doc.type === 'aadhaar'
      ? 'from-orange-500 to-orange-700'
      : 'from-fintech-500 to-fintech-700';
  return (
    <motion.div
      whileHover={{ y: -3 }}
      className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950 shadow-lg">
      <div className={`p-5 text-white bg-gradient-to-br ${gradient} min-h-[170px] flex flex-col justify-between`}>
        <div className="text-[10px] uppercase tracking-widest opacity-80">
          Government of India · {doc.issuer}
        </div>
        <div>
          <div className="font-mono text-lg tracking-widest">{doc.number}</div>
          <div className="font-semibold mt-1">{doc.holder}</div>
        </div>
      </div>
      <div className="flex items-center justify-between px-4 py-3 bg-slate-900 border-t border-slate-800">
        <div>
          <div className="text-sm font-medium text-slate-100 flex items-center gap-2">
            <FileText className="w-4 h-4 text-fintech-300" />
            {doc.name}
          </div>
          <div className="text-[11px] text-slate-400">{doc.size}</div>
        </div>
        <button onClick={onDownload}
          className="px-3 py-1.5 rounded-lg border border-fintech-400 text-fintech-200 hover:bg-fintech-500/15 text-xs font-semibold inline-flex items-center gap-1.5">
          <Download className="w-3.5 h-3.5" /> Download
        </button>
      </div>
    </motion.div>
  );
}
