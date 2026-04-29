import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck, ShieldAlert, ShieldX, Camera, Cpu, Eye, Hand,
  AlertTriangle, Activity, Lightbulb, RefreshCw, Play, Bug,
  CheckCircle2, XCircle, Radar, Webcam, Lock,
} from 'lucide-react';

/* ======================================================================== *
 *  Deepfake-Resistant Video KYC — single-file React component
 *  ----------------------------------------------------------
 *  Pillars:
 *    1. Active Liveness via Dynamic Light Reflection (random RGB sequence)
 *    2. Hardware Integrity Check (enumerateDevices + virtual-cam heuristics)
 *    3. Random Micro-Challenges (eye-trace dot, finger count, head turn)
 *    4. Attack Simulation (deepfake feed with edge artifacts -> failure)
 *
 *  ML hooks (gaze / hand landmarks) are stubbed — swap the placeholder
 *  functions for real MediaPipe / TensorFlow.js inference in production.
 * ======================================================================== */

const LIGHT_COLORS = [
  { name: 'Red',   hex: '#ef4444', rgb: [239, 68, 68] },
  { name: 'Green', hex: '#22c55e', rgb: [34, 197, 94] },
  { name: 'Blue',  hex: '#3b82f6', rgb: [59, 130, 246] },
  { name: 'White', hex: '#f8fafc', rgb: [248, 250, 252] },
  { name: 'Cyan',  hex: '#22d3ee', rgb: [34, 211, 238] },
  { name: 'Magenta', hex: '#ec4899', rgb: [236, 72, 153] },
];

const CHALLENGES = [
  { id: 'gaze',   name: 'Trace the moving dot with your eyes', icon: Eye,  detector: 'gaze' },
  { id: 'fingers',name: 'Hold up exactly 3 fingers',           icon: Hand, detector: 'hand' },
  { id: 'turn',   name: 'Slowly turn your head LEFT then RIGHT', icon: Radar, detector: 'gaze' },
  { id: 'smile',  name: 'Smile, then keep a neutral face',     icon: Eye,  detector: 'gaze' },
];

export default function DeepfakeResistantKYC() {
  /* ----------------------------- session state ---------------------------- */
  const [phase, setPhase]           = useState('idle');       // idle|hw|light|challenge|done|fail
  const [running, setRunning]       = useState(false);
  const [attackMode, setAttackMode] = useState(false);

  /* hardware */
  const [devices, setDevices]       = useState([]);
  const [hwResult, setHwResult]     = useState(null);

  /* light reflection */
  const [lightSeq, setLightSeq]       = useState([]);
  const [lightStep, setLightStep]     = useState(-1);
  const [flashColor, setFlashColor]   = useState(null);
  const [reflectionScores, setReflScores] = useState([]);

  /* challenge */
  const [challenge, setChallenge]   = useState(null);
  const [challengeOk, setChallOk]   = useState(null);
  const [dotPos, setDotPos]         = useState({ x: 50, y: 50 });

  /* scoring */
  const [trustScore, setTrustScore] = useState(72);
  const [frameConsistency, setFC]   = useState(0.86);
  const [hwAttestation, setHWA]     = useState(0.9);
  const [alerts, setAlerts]         = useState([]);
  const [verdict, setVerdict]       = useState(null);

  /* refs */
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  /* -------------------------- camera + devices ---------------------------- */
  useEffect(() => {
    enumerateDevices().then(setDevices).catch(() => setDevices([]));
  }, []);

  async function startCamera() {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = s;
      if (videoRef.current) videoRef.current.srcObject = s;
    } catch {
      addAlert('warn', 'Camera permission denied. Running in simulated mode.');
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
  }

  useEffect(() => () => stopCamera(), []);

  /* ============================ MAIN PIPELINE ============================ */

  async function runFullCheck() {
    if (running) return;
    resetForRun();
    setRunning(true);
    addAlert('info', 'Starting multi-layer liveness pipeline…');

    if (!attackMode) await startCamera();

    /* 1. Hardware integrity ---------------------------------------------- */
    setPhase('hw');
    const hw = await runHardwareCheck();
    setHwResult(hw);
    setHWA(hw.score);
    bump(hw.score >= 0.7 ? +8 : -22);
    if (!hw.pass) {
      addAlert('bad', `Hardware integrity FAILED: ${hw.reason}`);
      finalize(false);
      return;
    }
    addAlert('ok', `Hardware OK (${hw.deviceLabel})`);

    /* 2. Dynamic light reflection ---------------------------------------- */
    setPhase('light');
    const seq = pickRandomColorSequence(4);
    setLightSeq(seq);
    const reflResults = await playLightSequence(seq);
    setReflScores(reflResults);
    const reflOk  = reflResults.every(r => r.match);
    const reflAvg = avg(reflResults.map(r => r.matchScore));
    setFC(0.6 + reflAvg * 0.4); // frame-consistency proxy
    bump(reflOk ? +18 : -30);
    if (!reflOk) {
      addAlert('bad', 'Synthetic Pattern Detected — light reflection mismatch.');
      finalize(false);
      return;
    }
    addAlert('ok', `Light reflection sequence matched (${(reflAvg * 100).toFixed(0)}%).`);

    /* 3. Random micro-challenge ------------------------------------------ */
    setPhase('challenge');
    const ch = CHALLENGES[Math.floor(Math.random() * CHALLENGES.length)];
    setChallenge(ch);
    const ok = await runChallenge(ch);
    setChallOk(ok);
    bump(ok ? +12 : -25);
    if (!ok) {
      addAlert('bad', `Challenge failed: ${ch.name}.`);
      finalize(false);
      return;
    }
    addAlert('ok', `Challenge passed: ${ch.name}.`);

    /* 4. Done ------------------------------------------------------------- */
    finalize(true);
  }

  function finalize(success) {
    setRunning(false);
    setPhase(success ? 'done' : 'fail');
    setVerdict(success ? 'AUTHENTICATED' : 'BLOCKED');
    stopCamera();
  }

  function resetForRun() {
    setHwResult(null);
    setLightSeq([]); setLightStep(-1); setFlashColor(null); setReflScores([]);
    setChallenge(null); setChallOk(null);
    setAlerts([]); setVerdict(null);
    setTrustScore(72); setFC(0.86); setHWA(0.9);
  }

  function fullReset() {
    stopCamera();
    setRunning(false); setAttackMode(false); setPhase('idle');
    resetForRun();
  }

  /* ------------------------- alerts + scoring ----------------------------- */
  function addAlert(kind, text) {
    setAlerts(a => [...a, { id: crypto.randomUUID(), kind, text, ts: Date.now() }]);
  }
  function bump(delta) {
    setTrustScore(s => Math.max(0, Math.min(100, s + delta)));
  }

  /* ====================================================================== *
   *                       1. HARDWARE INTEGRITY CHECK
   * ====================================================================== */
  async function runHardwareCheck() {
    await wait(700);
    const list = await enumerateDevices();
    setDevices(list);

    const cams = list.filter(d => d.kind === 'videoinput');
    const active = streamRef.current?.getVideoTracks()[0]?.label
                || cams[0]?.label
                || (attackMode ? 'OBS Virtual Camera' : 'Integrated Camera');

    const isVirtual = looksVirtual(active) || attackMode;
    if (isVirtual) {
      return {
        pass: false,
        score: 0.15,
        reason: 'Virtual camera detected (OBS / ManyCam / Snap)',
        deviceLabel: active,
        cams,
      };
    }
    return {
      pass: true,
      score: 0.92,
      reason: 'Genuine hardware device',
      deviceLabel: active,
      cams,
    };
  }

  /* ====================================================================== *
   *               2. DYNAMIC LIGHT REFLECTION (ACTIVE LIVENESS)
   * ====================================================================== */
  async function playLightSequence(seq) {
    const results = [];
    for (let i = 0; i < seq.length; i++) {
      setLightStep(i);
      setFlashColor(seq[i]);
      await wait(800);
      const observed = sampleObservedFaceColor(seq[i], { attack: attackMode });
      const matchScore = colorSimilarity(seq[i].rgb, observed);
      const match = matchScore >= 0.78;
      results.push({ expected: seq[i], observed, matchScore, match });
      addAlert(match ? 'ok' : 'bad',
        `Flash ${seq[i].name}: face reflectance ${match ? 'matched' : 'MISMATCH'} (${(matchScore*100).toFixed(0)}%)`);
      await wait(250);
    }
    setFlashColor(null);
    return results;
  }

  /**
   * Simulates analysing the face region of a video frame for the dominant
   * reflected color while the screen is flashing `expected`. In production:
   *   - take a frame with canvas.drawImage(video,...)
   *   - sample pixels inside the face bbox
   *   - compute mean RGB and compare against expected ± tolerance
   */
  function sampleObservedFaceColor(expected, { attack }) {
    const [r, g, b] = expected.rgb;
    if (attack) {
      // Deepfake stream cannot react to environmental flashes -> stays neutral.
      return [120 + rnd(-10, 10), 120 + rnd(-10, 10), 120 + rnd(-10, 10)];
    }
    const noise = () => rnd(-25, 25);
    return [
      clamp(r * 0.55 + 110 + noise()),
      clamp(g * 0.55 + 110 + noise()),
      clamp(b * 0.55 + 110 + noise()),
    ];
  }

  /* ====================================================================== *
   *                   3. RANDOM MICRO-CHALLENGE ENGINE
   * ====================================================================== */
  async function runChallenge(ch) {
    if (ch.id === 'gaze' || ch.id === 'turn' || ch.id === 'smile') {
      // animate dot for ~3s
      for (let i = 0; i < 12; i++) {
        setDotPos({ x: rnd(15, 85), y: rnd(20, 80) });
        await wait(220);
      }
      const gaze = await detectEyeGaze({ attack: attackMode });
      return gaze.followsDot && gaze.confidence > 0.7;
    }
    if (ch.id === 'fingers') {
      await wait(2000);
      const hand = await detectHandLandmarks({ attack: attackMode });
      return hand.fingers === 3 && hand.confidence > 0.7;
    }
    return false;
  }

  /* ====================================================================== *
   *                        DERIVED UI / RENDER
   * ====================================================================== */
  const ringColor = useMemo(() => {
    if (verdict === 'AUTHENTICATED') return '#22c55e';
    if (verdict === 'BLOCKED')       return '#ef4444';
    if (running)                     return '#22d3ee';
    return '#475569';
  }, [verdict, running]);

  return (
    <div className="min-h-screen w-full bg-hud-bg text-cyan-100 font-sans">
      {/* ============== HEADER ============== */}
      <header className="px-6 py-4 border-b border-cyan-900/40 flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-7 h-7 text-cyan-400" />
          <div>
            <h1 className="text-lg sm:text-xl font-bold tracking-wide">Deepfake-Resistant Video KYC</h1>
            <p className="text-[11px] text-cyan-300/60 uppercase tracking-widest">Multi-Layered Liveness · v2.0</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setAttackMode(v => !v)}
            disabled={running}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono transition border
              ${attackMode
                ? 'bg-rose-500/20 border-rose-500 text-rose-200'
                : 'bg-slate-800/60 border-slate-700 text-cyan-200 hover:border-rose-500/40'}`}
          >
            <Bug className="w-3.5 h-3.5" />
            {attackMode ? 'ATTACK MODE: ON' : 'Simulate Deepfake Attack'}
          </button>
          <button onClick={fullReset}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs bg-slate-800/60 border border-slate-700 hover:border-cyan-500/50">
            <RefreshCw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </header>

      {/* ============== MAIN GRID ============== */}
      <main className="grid grid-cols-1 lg:grid-cols-[1.4fr,1fr] gap-6 p-6">

        {/* ===== CAMERA + HUD ===== */}
        <section className="relative rounded-2xl overflow-hidden border border-cyan-900/50 bg-black aspect-[4/3] shadow-[0_0_60px_rgba(34,211,238,0.08)]">

          {/* Real or simulated camera surface */}
          <div className="absolute inset-0">
            {!attackMode ? (
              <video ref={videoRef} autoPlay playsInline muted
                className="w-full h-full object-cover bg-slate-900" />
            ) : (
              <SimulatedAttackFeed />
            )}
          </div>

          {/* HUD grid + scan line */}
          <div className="absolute inset-0 hud-grid pointer-events-none" />
          {running && <div className="scan-line" />}

          {/* Light reflection flash overlay */}
          <AnimatePresence>
            {flashColor && (
              <motion.div
                key={flashColor.name + lightStep}
                initial={{ opacity: 0 }} animate={{ opacity: 0.65 }} exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="absolute inset-0 mix-blend-screen pointer-events-none"
                style={{ backgroundColor: flashColor.hex }}
              />
            )}
          </AnimatePresence>

          {/* Face frame */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-[55%] aspect-[3/4] border-2 border-cyan-400/80 rounded-[42%] relative">
              {['tl','tr','bl','br'].map(c => <Corner key={c} c={c} />)}
            </div>
          </div>

          {/* Eye-trace dot */}
          {phase === 'challenge' && challenge?.detector === 'gaze' && (
            <motion.div
              animate={{ left: `${dotPos.x}%`, top: `${dotPos.y}%` }}
              transition={{ type: 'spring', stiffness: 90, damping: 14 }}
              className="absolute w-4 h-4 -ml-2 -mt-2 rounded-full bg-cyan-400 shadow-[0_0_24px_#22d3ee]"
            />
          )}

          {/* Bottom HUD: phase + alerts */}
          <div className="absolute bottom-0 left-0 right-0 p-4 flex items-end justify-between gap-3 pointer-events-none">
            <PhasePanel phase={phase} attack={attackMode}
              challenge={challenge} lightSeq={lightSeq} lightStep={lightStep}
              hwResult={hwResult} />
            <VerdictBadge verdict={verdict} running={running} />
          </div>

          {/* Top-left chip */}
          <div className="absolute top-3 left-3 flex items-center gap-2 text-[11px] font-mono text-cyan-300/80">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
            REC · {attackMode ? 'INJECTED FEED' : 'LIVE CAMERA'}
          </div>

          {/* Top-right run button */}
          <div className="absolute top-3 right-3">
            <button
              onClick={runFullCheck}
              disabled={running}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400 text-cyan-100 text-xs font-bold hover:bg-cyan-500/30 disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5" />
              {running ? 'SCANNING…' : 'START LIVENESS'}
            </button>
          </div>
        </section>

        {/* ===== RIGHT PANEL ===== */}
        <aside className="flex flex-col gap-4">
          <TrustGauge score={trustScore} ring={ringColor}
            frameConsistency={frameConsistency} hwAttestation={hwAttestation}
            verdict={verdict} />

          <PipelinePanel phase={phase} hwResult={hwResult} reflectionScores={reflectionScores}
            challenge={challenge} challengeOk={challengeOk} verdict={verdict} attackMode={attackMode} />

          <AlertFeed alerts={alerts} />

          <DeviceList devices={devices} />
        </aside>
      </main>

      {/* fail / pass overlays */}
      <AnimatePresence>
        {verdict === 'BLOCKED' && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            className="fixed inset-0 pointer-events-none z-40 bg-rose-900/10" />
        )}
      </AnimatePresence>
    </div>
  );
}

/* ======================================================================== *
 *                              SUBCOMPONENTS
 * ======================================================================== */

function Corner({ c }) {
  const pos = {
    tl: 'top-0 left-0 border-t-2 border-l-2',
    tr: 'top-0 right-0 border-t-2 border-r-2',
    bl: 'bottom-0 left-0 border-b-2 border-l-2',
    br: 'bottom-0 right-0 border-b-2 border-r-2',
  }[c];
  return <div className={`absolute ${pos} w-6 h-6 border-cyan-300 rounded-md`} />;
}

function SimulatedAttackFeed() {
  return (
    <div className="relative w-full h-full bg-gradient-to-b from-slate-700 via-slate-800 to-slate-900">
      {/* "too smooth" face */}
      <motion.div
        animate={{ y: [0, -1, 0, 1, 0] }}
        transition={{ duration: 4, repeat: Infinity }}
        className="absolute inset-0 flex items-center justify-center"
      >
        <div className="relative w-44 h-56 rounded-[44%] bg-gradient-to-b from-amber-200 to-amber-300 shadow-[0_0_60px_rgba(0,0,0,0.6)]
                        outline outline-1 outline-fuchsia-500/40">
          <div className="absolute inset-0 rounded-[44%] df-artifact" />
          <div className="absolute top-20 left-9 w-4 h-1.5 rounded-full bg-slate-800" />
          <div className="absolute top-20 right-9 w-4 h-1.5 rounded-full bg-slate-800" />
          <div className="absolute bottom-12 left-1/2 -translate-x-1/2 w-9 h-2 rounded-full bg-rose-400" />
          {/* jawline edge artefact */}
          <div className="absolute -inset-1 rounded-[44%] border-2 border-fuchsia-500/40 blur-[1.5px]" />
        </div>
      </motion.div>
      <div className="absolute bottom-2 right-2 text-[10px] font-mono text-rose-300">
        artifacts: jawline · flicker · gan-residue
      </div>
    </div>
  );
}

function PhasePanel({ phase, attack, challenge, lightSeq, lightStep, hwResult }) {
  const item = (icon, label, sub, active) => (
    <div className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] font-mono
      ${active ? 'border-cyan-400 bg-cyan-400/10 text-cyan-100'
               : 'border-slate-700 bg-slate-900/60 text-slate-400'}`}>
      {icon}
      <span className="font-bold uppercase tracking-wider">{label}</span>
      {sub && <span className="opacity-70">· {sub}</span>}
    </div>
  );

  return (
    <div className="flex flex-wrap gap-2 max-w-[70%]">
      {item(<Cpu className="w-3.5 h-3.5"/>,    'HW',     hwResult?.deviceLabel?.slice(0,24), phase==='hw')}
      {item(<Lightbulb className="w-3.5 h-3.5"/>, 'LIGHT',
            lightSeq.length ? `${Math.min(lightStep+1,lightSeq.length)}/${lightSeq.length}` : null, phase==='light')}
      {item(<Activity className="w-3.5 h-3.5"/>,'CHALLENGE', challenge?.id, phase==='challenge')}
    </div>
  );
}

function VerdictBadge({ verdict, running }) {
  if (verdict === 'AUTHENTICATED')
    return badge('bg-emerald-500/20 border-emerald-400 text-emerald-200', <CheckCircle2 className="w-4 h-4"/>, 'AUTHENTICATED');
  if (verdict === 'BLOCKED')
    return badge('bg-rose-500/20 border-rose-500 text-rose-200', <XCircle className="w-4 h-4"/>, 'BLOCKED');
  if (running)
    return badge('bg-cyan-500/15 border-cyan-400 text-cyan-200', <Radar className="w-4 h-4 animate-spin"/>, 'SCANNING');
  return badge('bg-slate-800/60 border-slate-600 text-slate-300', <ShieldAlert className="w-4 h-4"/>, 'STANDBY');
}
function badge(cls, icon, text) {
  return <div className={`pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold tracking-wider ${cls}`}>{icon}{text}</div>;
}

function TrustGauge({ score, ring, frameConsistency, hwAttestation, verdict }) {
  const r = 54;
  const c = 2 * Math.PI * r;
  const dash = (score / 100) * c;

  return (
    <div className="rounded-2xl border border-cyan-900/50 bg-hud-panel p-4">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-cyan-300">Trust Score</h2>
        <span className="text-[10px] font-mono text-cyan-400/70">live</span>
      </div>
      <div className="flex items-center gap-4">
        <svg width="140" height="140" viewBox="0 0 140 140" className="shrink-0">
          <circle cx="70" cy="70" r={r} stroke="#1e293b" strokeWidth="10" fill="none" />
          <motion.circle
            cx="70" cy="70" r={r}
            stroke={ring} strokeWidth="10" strokeLinecap="round" fill="none"
            strokeDasharray={`${dash} ${c}`}
            transform="rotate(-90 70 70)"
            initial={false}
            animate={{ strokeDasharray: `${dash} ${c}` }}
            transition={{ type: 'spring', stiffness: 80, damping: 16 }}
          />
          <text x="70" y="72" textAnchor="middle" fill="#e0f2fe"
            fontSize="28" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            {Math.round(score)}
          </text>
          <text x="70" y="92" textAnchor="middle" fill="#94a3b8" fontSize="10">/ 100</text>
        </svg>
        <div className="flex-1 space-y-2 text-[11px]">
          <Bar label="Frame Consistency" value={frameConsistency} />
          <Bar label="Hardware Attestation" value={hwAttestation} />
          <div className={`mt-1 px-2 py-1 rounded text-[10px] font-mono ${
            verdict === 'AUTHENTICATED' ? 'bg-emerald-500/20 text-emerald-200' :
            verdict === 'BLOCKED'       ? 'bg-rose-500/20 text-rose-200' :
                                          'bg-slate-800 text-slate-300'}`}>
            verdict: {verdict || 'pending'}
          </div>
        </div>
      </div>
    </div>
  );
}

function Bar({ label, value }) {
  const pct = Math.round(value * 100);
  return (
    <div>
      <div className="flex justify-between mb-0.5">
        <span className="text-cyan-300/80">{label}</span>
        <span className="font-mono text-cyan-100">{pct}%</span>
      </div>
      <div className="h-1.5 rounded bg-slate-800 overflow-hidden">
        <motion.div animate={{ width: `${pct}%` }}
          className={`h-full ${pct > 70 ? 'bg-emerald-400' : pct > 40 ? 'bg-amber-400' : 'bg-rose-500'}`} />
      </div>
    </div>
  );
}

function PipelinePanel({ phase, hwResult, reflectionScores, challenge, challengeOk, verdict, attackMode }) {
  return (
    <div className="rounded-2xl border border-cyan-900/50 bg-hud-panel p-4 text-xs">
      <h2 className="text-xs font-bold uppercase tracking-widest text-cyan-300 mb-3">Liveness Pipeline</h2>

      <Step icon={<Cpu className="w-4 h-4" />} title="Hardware Integrity"
        active={phase==='hw'}
        ok={hwResult?.pass}
        detail={hwResult ? hwResult.reason + ' — ' + hwResult.deviceLabel : 'Pending'} />

      <Step icon={<Lightbulb className="w-4 h-4" />} title="Dynamic Light Reflection"
        active={phase==='light'}
        ok={reflectionScores.length ? reflectionScores.every(r=>r.match) : null}
        detail={
          reflectionScores.length
            ? reflectionScores.map(r => `${r.expected.name}:${(r.matchScore*100|0)}%`).join(' · ')
            : 'Awaiting RGB sequence…'
        } />

      <Step icon={<Eye className="w-4 h-4" />} title="Random Micro-Challenge"
        active={phase==='challenge'}
        ok={challengeOk}
        detail={challenge ? challenge.name : 'Will be selected at runtime'} />

      {attackMode && (
        <div className="mt-2 px-2.5 py-2 rounded-lg border border-rose-500/40 bg-rose-500/10 text-[11px] text-rose-200 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>Attack mode: feed has GAN-residue + jawline artefacts and cannot react to environmental light.</span>
        </div>
      )}

      {verdict === 'AUTHENTICATED' && (
        <div className="mt-2 px-2.5 py-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-[11px] text-emerald-200 flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          All layers passed. KYC session marked AUTHENTICATED.
        </div>
      )}
      {verdict === 'BLOCKED' && (
        <div className="mt-2 px-2.5 py-2 rounded-lg border border-rose-500/40 bg-rose-500/10 text-[11px] text-rose-200 flex items-start gap-2">
          <ShieldX className="w-4 h-4 mt-0.5 shrink-0" />
          Synthetic Pattern Detected. Session blocked and flagged for fraud review.
        </div>
      )}
    </div>
  );
}

function Step({ icon, title, active, ok, detail }) {
  const state =
    ok === true  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100' :
    ok === false ? 'border-rose-500/40 bg-rose-500/10 text-rose-100' :
    active       ? 'border-cyan-400/60 bg-cyan-400/10 text-cyan-100' :
                   'border-slate-700 bg-slate-900/60 text-slate-400';
  return (
    <div className={`mb-2 p-2 rounded-lg border ${state}`}>
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 font-bold text-[12px]">
          {icon}{title}
        </span>
        {ok === true  && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
        {ok === false && <XCircle      className="w-4 h-4 text-rose-400" />}
        {ok === null && active && <Radar className="w-4 h-4 text-cyan-300 animate-spin" />}
      </div>
      <div className="text-[11px] mt-0.5 font-mono opacity-80">{detail}</div>
    </div>
  );
}

function AlertFeed({ alerts }) {
  return (
    <div className="rounded-2xl border border-cyan-900/50 bg-hud-panel p-4">
      <h2 className="text-xs font-bold uppercase tracking-widest text-cyan-300 mb-2">Audit Log</h2>
      <div className="h-40 overflow-y-auto pr-1 font-mono text-[11px] space-y-1">
        {alerts.length === 0 && <div className="text-slate-500">No events yet — start the liveness scan.</div>}
        {alerts.map(a => (
          <div key={a.id} className={
            a.kind === 'ok'   ? 'text-emerald-300' :
            a.kind === 'bad'  ? 'text-rose-300'    :
            a.kind === 'warn' ? 'text-amber-300'   : 'text-cyan-200/80'
          }>
            <span className="text-slate-500 mr-2">{stamp(a.ts)}</span>{a.text}
          </div>
        ))}
      </div>
    </div>
  );
}

function DeviceList({ devices }) {
  const cams = devices.filter(d => d.kind === 'videoinput');
  return (
    <div className="rounded-2xl border border-cyan-900/50 bg-hud-panel p-4 text-[11px]">
      <h2 className="text-xs font-bold uppercase tracking-widest text-cyan-300 mb-2 flex items-center gap-2">
        <Webcam className="w-3.5 h-3.5" /> Detected Video Inputs
      </h2>
      {cams.length === 0 && <div className="text-slate-500">No devices enumerated. Grant camera permission.</div>}
      <ul className="space-y-1 font-mono">
        {cams.map((c, i) => {
          const virt = looksVirtual(c.label);
          return (
            <li key={c.deviceId || i}
                className={`flex justify-between px-2 py-1 rounded
                  ${virt ? 'bg-rose-500/10 text-rose-200 border border-rose-500/40'
                          : 'bg-slate-900/60 text-cyan-100 border border-slate-700'}`}>
              <span className="truncate max-w-[70%]">{c.label || `camera-${i}`}</span>
              <span className="opacity-80">{virt ? 'VIRTUAL ✗' : 'physical ✓'}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ======================================================================== *
 *                       PLACEHOLDER ML / UTILITIES
 * ======================================================================== */

/**
 * Replace with real MediaPipe FaceMesh / iris tracking. Should return:
 *   { followsDot: boolean, confidence: number }
 */
async function detectEyeGaze({ attack }) {
  await wait(300);
  if (attack) return { followsDot: false, confidence: 0.4 };
  return { followsDot: true, confidence: 0.88 + Math.random() * 0.08 };
}

/**
 * Replace with MediaPipe Hands. Should return:
 *   { fingers: number, confidence: number }
 */
async function detectHandLandmarks({ attack }) {
  await wait(300);
  if (attack) return { fingers: 5, confidence: 0.55 };
  return { fingers: 3, confidence: 0.91 };
}

async function enumerateDevices() {
  if (!navigator.mediaDevices?.enumerateDevices) {
    return [
      { kind: 'videoinput', label: 'Integrated Webcam (HD)', deviceId: 'real-1' },
      { kind: 'videoinput', label: 'OBS Virtual Camera',     deviceId: 'virt-1' },
    ];
  }
  try {
    const list = await navigator.mediaDevices.enumerateDevices();
    if (!list.some(d => d.kind === 'videoinput' && d.label)) {
      // Labels are blank until the user grants permission once. Keep a hint set.
      return [
        ...list,
        { kind: 'videoinput', label: '(grant camera permission to see device names)', deviceId: 'hint' },
      ];
    }
    return list;
  } catch {
    return [];
  }
}

const VIRTUAL_PATTERNS = [
  /obs/i, /manycam/i, /xsplit/i, /snap camera/i, /splitcam/i,
  /virtual/i, /vmix/i, /nvidia broadcast/i, /e2esoft/i, /epoccam/i, /droidcam/i,
];
function looksVirtual(label = '') {
  return VIRTUAL_PATTERNS.some(re => re.test(label));
}

function pickRandomColorSequence(n) {
  const pool = [...LIGHT_COLORS];
  const out = [];
  for (let i = 0; i < n; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    out.push(pool.splice(idx, 1)[0]);
    if (pool.length === 0) pool.push(...LIGHT_COLORS);
  }
  return out;
}

function colorSimilarity(a, b) {
  const d = Math.sqrt(
    Math.pow(a[0]-b[0],2) + Math.pow(a[1]-b[1],2) + Math.pow(a[2]-b[2],2)
  );
  // 0 distance => 1.0, max distance (~441) => 0
  return Math.max(0, 1 - d / 200);
}

function clamp(v) { return Math.max(0, Math.min(255, Math.round(v))); }
function rnd(min, max) { return Math.random() * (max - min) + min; }
function avg(arr) { return arr.reduce((a, b) => a + b, 0) / Math.max(arr.length, 1); }
function wait(ms) { return new Promise(r => setTimeout(r, ms)); }
function stamp(ts) {
  const d = new Date(ts);
  return d.toTimeString().slice(0, 8);
}
