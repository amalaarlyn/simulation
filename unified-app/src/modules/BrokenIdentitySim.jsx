import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useAnimation } from 'framer-motion';
import {
  Smartphone, Camera, Upload, ShieldAlert, Skull, Terminal,
  Eye, Lock, AlertTriangle, CreditCard, Video, Wifi, Activity,
  ChevronRight, Bug, FileWarning, RefreshCw,
} from 'lucide-react';

/* -------------------------------------------------------------------------- *
 *  Single-file simulation: "The Current Broken Identity System"
 *  Phone (left) cycles FastLoan -> CryptoTrade -> EasyBank.
 *  Hacker terminal (right) ingests every leak in real time.
 * -------------------------------------------------------------------------- */

const APPS = [
  {
    id: 'fastloan',
    name: 'FastLoan',
    tagline: 'Instant ₹5L loans • 2-min KYC',
    accent: 'from-fintech-500 to-fintech-700',
    icon: CreditCard,
  },
  {
    id: 'cryptotrade',
    name: 'CryptoTrade',
    tagline: 'Buy. Sell. HODL.',
    accent: 'from-cyan-500 to-fintech-700',
    icon: Activity,
  },
  {
    id: 'easybank',
    name: 'EasyBank',
    tagline: 'Open account in 60s',
    accent: 'from-emerald-500 to-fintech-700',
    icon: Video,
  },
];

const initialForm = { name: '', aadhaar: '', pan: '' };
const PRESET     = { name: 'Aarav Sharma', aadhaar: '1234 5678 9012', pan: 'ABCDE1234F' };

export default function BrokenIdentitySim() {
  const [step, setStep]               = useState(0);          // 0,1,2 -> apps
  const [form, setForm]               = useState(initialForm);
  const [hasSelfie, setHasSelfie]     = useState(false);
  const [submitting, setSubmitting]   = useState(false);
  const [leakCount, setLeakCount]     = useState(0);
  const [terminal, setTerminal]       = useState(() => bootLines());
  const [friction, setFriction]       = useState(0);
  const [shake, setShake]             = useState(false);
  const [flying, setFlying]           = useState([]);
  const [deepfakeRunning, setDeepfake]= useState(false);
  const [deepfakeProgress, setDfProg] = useState(0);
  const [identityGhost, setGhost]     = useState(false);
  const [stolenSelfie, setStolenSelfie] = useState(false);

  const phoneRef   = useRef(null);
  const termRef    = useRef(null);
  const termScroll = useRef(null);
  const meterCtl   = useAnimation();

  const currentApp = APPS[step];

  /* ----- helpers ----- */
  function pushTerm(line, kind = 'info') {
    setTerminal(t => [...t, { id: crypto.randomUUID(), text: line, kind, ts: nowStamp() }]);
  }

  useEffect(() => {
    if (termScroll.current) termScroll.current.scrollTop = termScroll.current.scrollHeight;
  }, [terminal]);

  /* ----- shake + redden friction meter (App 2) ----- */
  useEffect(() => {
    if (step === 1 && friction > 60) {
      setShake(true);
      meterCtl.start({
        x: [0, -8, 8, -6, 6, -4, 4, 0],
        transition: { duration: 0.6 },
      });
      setTimeout(() => setShake(false), 700);
    }
  }, [friction, step, meterCtl]);

  /* ----- App 2: bump friction over time as user re-types same data ----- */
  useEffect(() => {
    if (step !== 1) return;
    const filledChars = (form.name + form.aadhaar + form.pan).length;
    setFriction(Math.min(100, filledChars * 2.4));
  }, [form, step]);

  /* ----- App 3: simulated deepfake injection ----- */
  function runDeepfake() {
    if (!stolenSelfie) {
      pushTerm('! No stolen selfie buffer found. Cannot run deepfake.', 'warn');
      return;
    }
    setDeepfake(true);
    setDfProg(0);
    pushTerm('> deepfake.inject --src=selfie_FastLoan_001.jpg --target=EasyBank/VideoKYC', 'cmd');
    let p = 0;
    const interval = setInterval(() => {
      p += Math.random() * 9 + 3;
      if (p >= 100) {
        p = 100;
        clearInterval(interval);
        setDfProg(100);
        setTimeout(() => {
          setDeepfake(false);
          pushTerm('✓ Deepfake stream injected. EasyBank Video-KYC marked PASS.', 'ok');
          pushTerm('  -> Bank believes "Aarav Sharma" is live on camera.', 'ok');
          setLeakCount(c => c + 1);
          setTimeout(() => setGhost(true), 1200);
        }, 350);
      }
      setDfProg(p);
    }, 180);
  }

  /* ----- core: submit handler for App 1 & App 2 ----- */
  function submitApp(appId) {
    if (submitting) return;
    if (!form.name || !form.aadhaar || !form.pan) {
      pushTerm(`! ${appId} submit blocked: incomplete form.`, 'warn');
      return;
    }
    setSubmitting(true);

    const fields = [
      { key: 'name',     label: `name="${form.name}"` },
      { key: 'aadhaar',  label: `aadhaar="${form.aadhaar}"` },
      { key: 'pan',      label: `pan="${form.pan}"` },
    ];
    if (appId === 'fastloan' && hasSelfie) {
      fields.push({ key: 'selfie', label: `selfie.jpg (1.2 MB)` });
    }

    fields.forEach((f, idx) => {
      setTimeout(() => {
        const id = crypto.randomUUID();
        setFlying(arr => [...arr, { id, ...f, app: appId }]);
        setTimeout(() => {
          setFlying(arr => arr.filter(x => x.id !== id));
          pushTerm(`<- ${appId.toUpperCase()} :: leaked ${f.label}`, 'leak');
          setLeakCount(c => c + 1);
          if (f.key === 'selfie') setStolenSelfie(true);
        }, 1100);
      }, idx * 220);
    });

    setTimeout(() => {
      setSubmitting(false);
      if (appId === 'fastloan') {
        pushTerm('# FastLoan API: storing PII in plaintext bucket s3://fastloan-public-kyc/', 'warn');
      } else if (appId === 'cryptotrade') {
        pushTerm('# CryptoTrade: third-party KYC vendor (unaudited) accepts data.', 'warn');
      }
    }, fields.length * 220 + 1300);
  }

  /* ----- step navigation ----- */
  function nextStep() {
    if (step === 0) {
      setStep(1);
      setForm(initialForm); // pretend a different app, but they re-type same data
      pushTerm('// User opens CryptoTrade — 2 minutes later.', 'sys');
      pushTerm('// Same Aadhaar/PAN/name will be entered AGAIN.', 'sys');
    } else if (step === 1) {
      setStep(2);
      setForm(initialForm);
      pushTerm('// User opens EasyBank — Video KYC starts.', 'sys');
      pushTerm('// Hacker prepares deepfake using stolen selfie buffer.', 'sys');
    }
  }

  function resetAll() {
    setStep(0);
    setForm(initialForm);
    setHasSelfie(false);
    setLeakCount(0);
    setFriction(0);
    setShake(false);
    setFlying([]);
    setDeepfake(false); setDfProg(0);
    setGhost(false);
    setStolenSelfie(false);
    setTerminal(bootLines());
  }

  /* ----- autofill helpers (so user doesn't actually have to type 3x) ----- */
  function autoType() {
    setForm(PRESET);
  }

  return (
    <div className="min-h-screen w-full bg-slate-950 text-white font-sans">
      {/* ============ HEADER ============ */}
      <header className="px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <ShieldAlert className="w-7 h-7 text-fintech-500" />
          <div>
            <h1 className="text-lg sm:text-xl font-bold">The Current Broken Identity System</h1>
            <p className="text-xs text-slate-400">A day in the life of your data across 3 fintech apps</p>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <PIIBadge count={leakCount} />
          <button
            onClick={resetAll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium transition"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </header>

      {/* ============ MAIN GRID ============ */}
      <main className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-6">

        {/* ===== LEFT: PHONE ===== */}
        <section className="flex flex-col items-center justify-start">
          <StepIndicator step={step} />

          <motion.div
            ref={phoneRef}
            animate={shake ? { x: [0, -10, 10, -8, 8, -4, 4, 0] } : {}}
            transition={{ duration: 0.5 }}
            className="relative mt-4 w-[330px] h-[680px] rounded-[44px] bg-slate-900 border-[10px] border-slate-800 shadow-2xl overflow-hidden"
          >
            {/* notch */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-slate-800 rounded-b-2xl z-30" />

            {/* status bar */}
            <div className="absolute top-0 left-0 right-0 h-7 px-5 pt-1.5 flex justify-between text-[10px] text-slate-300 z-20">
              <span>9:41</span>
              <div className="flex items-center gap-1">
                <Wifi className="w-3 h-3" />
                <span>5G</span>
                <span>100%</span>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {step === 0 && (
                <FastLoanScreen
                  key="fastloan"
                  form={form} setForm={setForm}
                  hasSelfie={hasSelfie} setHasSelfie={setHasSelfie}
                  submit={() => submitApp('fastloan')}
                  next={nextStep}
                  submitting={submitting}
                  autoType={autoType}
                />
              )}
              {step === 1 && (
                <CryptoTradeScreen
                  key="crypto"
                  form={form} setForm={setForm}
                  submit={() => submitApp('cryptotrade')}
                  next={nextStep}
                  submitting={submitting}
                  friction={friction}
                  meterCtl={meterCtl}
                  autoType={autoType}
                />
              )}
              {step === 2 && (
                <EasyBankScreen
                  key="easybank"
                  deepfakeRunning={deepfakeRunning}
                  deepfakeProgress={deepfakeProgress}
                  identityGhost={identityGhost}
                />
              )}
            </AnimatePresence>
          </motion.div>

          <p className="mt-3 text-[11px] text-slate-500 text-center max-w-xs">
            Tip: click "Auto-fill" to simulate the user typing — the friction is the point.
          </p>
        </section>

        {/* ===== RIGHT: HACKER TERMINAL ===== */}
        <section
          ref={termRef}
          className="relative rounded-2xl border border-emerald-500/30 bg-matrix-bg overflow-hidden font-mono text-[12.5px] text-matrix-green shadow-[0_0_40px_rgba(0,255,156,0.06)]"
        >
          <div className="absolute inset-0 scanlines pointer-events-none z-10" />

          {/* terminal title bar */}
          <div className="relative z-20 flex items-center justify-between px-4 py-2 border-b border-emerald-500/30 bg-black/60">
            <div className="flex items-center gap-2">
              <Skull className="w-4 h-4 text-matrix-red" />
              <span className="uppercase tracking-widest text-xs text-matrix-red font-bold">Stolen Data Feed</span>
            </div>
            <div className="flex items-center gap-3 text-[10px] text-emerald-300/80">
              <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> live</span>
              <span className="flex items-center gap-1"><Lock className="w-3 h-3" /> tor://darkweb</span>
            </div>
          </div>

          {/* deepfake panel (only on step 2) */}
          {step === 2 && (
            <DeepfakeInjector
              run={runDeepfake}
              running={deepfakeRunning}
              progress={deepfakeProgress}
              hasSelfie={stolenSelfie}
            />
          )}

          {/* console body */}
          <div
            ref={termScroll}
            className="relative z-20 h-[560px] overflow-y-auto px-4 py-3 space-y-1"
          >
            {terminal.map(l => (
              <div key={l.id} className={lineColor(l.kind)}>
                <span className="text-emerald-300/50 mr-2">[{l.ts}]</span>
                {l.text}
              </div>
            ))}
            <div className="text-matrix-green cursor-blink">root@darknet:~$ </div>
          </div>

          {/* identity ghosting toast */}
          <AnimatePresence>
            {identityGhost && (
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="absolute bottom-4 left-4 right-4 z-30 border border-matrix-red bg-black/90 p-4 rounded-xl shadow-xl"
              >
                <div className="flex items-start gap-3">
                  <FileWarning className="w-5 h-5 text-matrix-red shrink-0 mt-0.5" />
                  <div className="text-[12.5px] leading-relaxed">
                    <div className="text-matrix-red font-bold uppercase tracking-wider text-[11px] mb-1">
                      Identity Ghosting Detected
                    </div>
                    <div className="text-emerald-200">
                      A fraudulent credit card was just issued in your name using the data
                      you uploaded to <span className="text-matrix-red">FastLoan</span>.
                    </div>
                    <div className="text-emerald-300/60 text-[11px] mt-1">
                      Issuer: GhostBank • Limit: ₹2,00,000 • Card: **** 4811
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </main>

      {/* ============ FLYING DATA OVERLAY ============ */}
      <FlyingLayer flying={flying} />
    </div>
  );
}

/* -------------------------------------------------------------------------- *
 *                                APP SCREENS
 * -------------------------------------------------------------------------- */

function ScreenShell({ app, children }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -40 }}
      transition={{ duration: 0.35 }}
      className="absolute inset-0 pt-7 flex flex-col"
    >
      <div className={`px-5 pt-5 pb-4 bg-gradient-to-br ${app.accent} text-white`}>
        <div className="flex items-center gap-2">
          <app.icon className="w-5 h-5" />
          <h2 className="text-lg font-bold">{app.name}</h2>
        </div>
        <p className="text-[11px] opacity-80 mt-0.5">{app.tagline}</p>
      </div>
      <div className="flex-1 overflow-y-auto p-4 bg-white text-slate-800">
        {children}
      </div>
    </motion.div>
  );
}

function FastLoanScreen({ form, setForm, hasSelfie, setHasSelfie, submit, next, submitting, autoType }) {
  return (
    <ScreenShell app={APPS[0]}>
      <p className="text-[12px] text-slate-500 mb-3">
        To get your <span className="font-semibold text-fintech-700">₹5,00,000 loan</span>,
        please complete KYC. We promise we won't lose your data. (We will.)
      </p>

      <FormField label="Full Name"
        value={form.name} onChange={v => setForm({ ...form, name: v })}
        placeholder="As per Aadhaar" />
      <FormField label="Aadhaar Number"
        value={form.aadhaar} onChange={v => setForm({ ...form, aadhaar: v })}
        placeholder="XXXX XXXX XXXX" />
      <FormField label="PAN"
        value={form.pan} onChange={v => setForm({ ...form, pan: v })}
        placeholder="ABCDE1234F" />

      <button
        onClick={() => setHasSelfie(true)}
        className={`mt-2 w-full flex items-center justify-center gap-2 py-2 rounded-lg border-2 border-dashed text-sm transition
          ${hasSelfie
            ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
            : 'border-fintech-500 text-fintech-700 hover:bg-fintech-50'}`}
      >
        {hasSelfie ? <Camera className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
        {hasSelfie ? 'Selfie captured ✓' : 'Upload Selfie'}
      </button>

      <div className="mt-3 flex gap-2">
        <button onClick={autoType}
          className="flex-1 text-xs py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700">
          Auto-fill
        </button>
        <button onClick={submit} disabled={submitting}
          className="flex-1 text-sm py-2 rounded-lg bg-fintech-500 hover:bg-fintech-600 text-white font-semibold disabled:opacity-60">
          {submitting ? 'Submitting…' : 'Submit'}
        </button>
      </div>

      <button onClick={next}
        className="mt-3 w-full flex items-center justify-center gap-1 text-[12px] text-slate-500 hover:text-fintech-700">
        Next app <ChevronRight className="w-3 h-3" />
      </button>
    </ScreenShell>
  );
}

function CryptoTradeScreen({ form, setForm, submit, next, submitting, friction, meterCtl, autoType }) {
  return (
    <ScreenShell app={APPS[1]}>
      <div className="mb-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-800 flex gap-2">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <div>
          To trade BTC, please re-enter the same KYC details. Our system "doesn't talk to" FastLoan.
        </div>
      </div>

      <FormField label="Full Name (again)"
        value={form.name} onChange={v => setForm({ ...form, name: v })}
        placeholder="Yes, again." />
      <FormField label="Aadhaar (again)"
        value={form.aadhaar} onChange={v => setForm({ ...form, aadhaar: v })}
        placeholder="Same 12 digits…" />
      <FormField label="PAN (again)"
        value={form.pan} onChange={v => setForm({ ...form, pan: v })}
        placeholder="ABCDE1234F" />

      {/* friction meter */}
      <motion.div animate={meterCtl} className="mt-3">
        <div className="flex justify-between text-[10px] mb-1">
          <span className="font-medium uppercase tracking-wide text-slate-600">Friction Meter</span>
          <span className={friction > 60 ? 'text-rose-600 font-bold' : 'text-slate-500'}>
            {Math.round(friction)}%
          </span>
        </div>
        <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
          <motion.div
            animate={{ width: `${friction}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 14 }}
            className={`h-full rounded-full ${
              friction > 75 ? 'bg-rose-600' :
              friction > 50 ? 'bg-rose-500' :
              friction > 25 ? 'bg-amber-400' : 'bg-emerald-500'
            }`}
          />
        </div>
        {friction > 60 && (
          <p className="mt-1 text-[10.5px] text-rose-600 font-medium">
            User getting frustrated. Likely to copy-paste from previous app, increasing leak surface.
          </p>
        )}
      </motion.div>

      <div className="mt-3 flex gap-2">
        <button onClick={autoType}
          className="flex-1 text-xs py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700">
          Auto-fill (again)
        </button>
        <button onClick={submit} disabled={submitting}
          className="flex-1 text-sm py-2 rounded-lg bg-fintech-500 hover:bg-fintech-600 text-white font-semibold disabled:opacity-60">
          {submitting ? 'Submitting…' : 'Submit'}
        </button>
      </div>

      <button onClick={next}
        className="mt-3 w-full flex items-center justify-center gap-1 text-[12px] text-slate-500 hover:text-fintech-700">
        Next app <ChevronRight className="w-3 h-3" />
      </button>
    </ScreenShell>
  );
}

function EasyBankScreen({ deepfakeRunning, deepfakeProgress, identityGhost }) {
  return (
    <ScreenShell app={APPS[2]}>
      <p className="text-[12px] text-slate-500 mb-3">
        Final step: please look at the camera for Video KYC.
      </p>

      <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-slate-900 border border-slate-800">
        {/* fake camera feed */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900" />
        <div className="absolute inset-4 border-2 border-dashed border-emerald-400/70 rounded-2xl" />
        <div className="absolute top-2 left-2 text-[10px] text-emerald-300 font-mono">● REC</div>

        {/* "user" face */}
        <motion.div
          animate={{ y: [0, -3, 0, 2, 0] }}
          transition={{ duration: 3, repeat: Infinity }}
          className="absolute inset-0 flex items-center justify-center"
        >
          <div className="w-28 h-32 rounded-[40%] bg-gradient-to-b from-amber-200 to-amber-300 shadow-2xl relative">
            <div className="absolute top-12 left-6 w-3 h-1.5 rounded-full bg-slate-800" />
            <div className="absolute top-12 right-6 w-3 h-1.5 rounded-full bg-slate-800" />
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 w-7 h-1.5 rounded-full bg-rose-400" />
          </div>
        </motion.div>

        {deepfakeRunning && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="absolute inset-0 bg-emerald-500/10 mix-blend-screen"
          />
        )}

        {deepfakeRunning && (
          <div className="absolute bottom-2 left-2 right-2 text-[10px] text-emerald-300 font-mono">
            DEEPFAKE OVERLAY: {Math.round(deepfakeProgress)}%
          </div>
        )}

        {identityGhost && !deepfakeRunning && (
          <div className="absolute inset-0 bg-emerald-500/30 flex items-center justify-center">
            <span className="text-emerald-100 font-bold tracking-widest text-sm">VERIFIED ✓</span>
          </div>
        )}
      </div>

      <div className="mt-3 px-3 py-2 rounded-lg bg-slate-100 text-[11px] text-slate-600 flex gap-2">
        <Bug className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
        <span>
          Run the <strong>Deepfake Injector</strong> on the right to see how the stolen
          selfie bypasses Video-KYC in seconds.
        </span>
      </div>
    </ScreenShell>
  );
}

/* -------------------------------------------------------------------------- *
 *                                SUBCOMPONENTS
 * -------------------------------------------------------------------------- */

function FormField({ label, value, onChange, placeholder }) {
  return (
    <label className="block mb-2">
      <span className="block text-[11px] font-medium text-slate-600 mb-1">{label}</span>
      <input
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-fintech-500"
      />
    </label>
  );
}

function PIIBadge({ count }) {
  const danger = count >= 3;
  return (
    <motion.div
      key={count}
      initial={{ scale: 0.8 }} animate={{ scale: 1 }}
      className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-mono
        ${danger ? 'border-rose-500/60 bg-rose-500/10 text-rose-300' : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'}`}
    >
      <Activity className="w-3.5 h-3.5" />
      <span className="font-bold">{count}</span>
      <span className="opacity-80">instances of your private data on external servers</span>
    </motion.div>
  );
}

function StepIndicator({ step }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      {APPS.map((a, i) => (
        <React.Fragment key={a.id}>
          <span className={`px-2.5 py-1 rounded-full border ${
            i === step ? 'bg-fintech-500/20 border-fintech-500 text-fintech-100' :
            i  < step ? 'bg-slate-800 border-slate-700 text-slate-400 line-through' :
                        'border-slate-800 text-slate-500'
          }`}>
            <span className="opacity-70 mr-1">App {i + 1}</span>{a.name}
          </span>
          {i < APPS.length - 1 && <ChevronRight className="w-3 h-3 text-slate-600" />}
        </React.Fragment>
      ))}
    </div>
  );
}

function DeepfakeInjector({ run, running, progress, hasSelfie }) {
  return (
    <div className="relative z-20 mx-3 mt-3 rounded-lg border border-matrix-red/50 bg-rose-950/30 p-3 text-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-matrix-red font-bold uppercase tracking-wider text-[11px]">
          <Bug className="w-3.5 h-3.5" /> Deepfake Injector
        </div>
        <button
          disabled={running || !hasSelfie}
          onClick={run}
          className={`px-2.5 py-1 rounded text-[11px] font-mono transition
            ${running || !hasSelfie
              ? 'bg-rose-900/50 text-rose-300/50 cursor-not-allowed'
              : 'bg-matrix-red text-black hover:opacity-90'}`}
        >
          {running ? 'INJECTING…' : hasSelfie ? 'INJECT SELFIE' : 'NO SELFIE BUFFER'}
        </button>
      </div>

      <div className="mt-2 text-emerald-300/80 text-[11px]">
        target: <span className="text-matrix-green">EasyBank/VideoKYC</span> • src:{' '}
        <span className={hasSelfie ? 'text-matrix-green' : 'text-rose-400'}>
          {hasSelfie ? 'selfie_FastLoan_001.jpg' : '<missing>'}
        </span>
      </div>

      {running && (
        <div className="mt-2">
          <div className="h-1 bg-rose-900/60 rounded">
            <motion.div
              animate={{ width: `${progress}%` }}
              className="h-full bg-matrix-red rounded"
            />
          </div>
          <div className="mt-1 font-mono text-[10px] text-matrix-red">
            morphing facial landmarks… {Math.round(progress)}%
          </div>
        </div>
      )}
    </div>
  );
}

function FlyingLayer({ flying }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-50">
      <AnimatePresence>
        {flying.map(item => (
          <motion.div
            key={item.id}
            initial={{ left: '20%', top: '60%', opacity: 0, scale: 0.8, rotate: -8 }}
            animate={{
              left:  ['20%', '50%', '85%'],
              top:   ['60%', '20%', '40%'],
              opacity: [0, 1, 0.8, 0.3],
              scale: [0.8, 1.05, 0.9],
              rotate: [-8, 6, 0],
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.05, ease: 'easeInOut' }}
            className="absolute"
          >
            <FlyingChip data={item} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

function FlyingChip({ data }) {
  if (data.key === 'selfie') {
    return (
      <div className="px-3 py-2 rounded-lg bg-amber-300 text-amber-950 text-[11px] font-mono shadow-2xl border-2 border-rose-500">
        <Camera className="inline w-3.5 h-3.5 mr-1" />
        selfie.jpg
      </div>
    );
  }
  return (
    <div className="px-3 py-1.5 rounded bg-slate-100 text-rose-700 text-[11px] font-mono shadow-2xl border border-rose-300">
      {data.label}
    </div>
  );
}

/* -------------------------------------------------------------------------- *
 *                                    UTILS
 * -------------------------------------------------------------------------- */

function nowStamp() {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

function bootLines() {
  return [
    { id: crypto.randomUUID(), kind: 'sys',  ts: nowStamp(), text: '// boot: tor-relay up. listening on .onion:6667' },
    { id: crypto.randomUUID(), kind: 'sys',  ts: nowStamp(), text: '// scrapers: fastloan, cryptotrade, easybank — all green.' },
    { id: crypto.randomUUID(), kind: 'sys',  ts: nowStamp(), text: '// waiting for victim PII…' },
  ];
}

function lineColor(kind) {
  switch (kind) {
    case 'leak': return 'text-matrix-red';
    case 'warn': return 'text-amber-300';
    case 'cmd':  return 'text-cyan-300';
    case 'ok':   return 'text-matrix-green font-semibold';
    case 'sys':  return 'text-emerald-400/70 italic';
    default:     return 'text-emerald-300';
  }
}
