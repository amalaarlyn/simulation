import React, { useState } from 'react';
import { Routes, Route, NavLink, Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ShieldCheck, IdCard, Skull, ScanFace, Home, Github, Menu, X, ArrowRight,
} from 'lucide-react';

import DigiLockerSim         from './modules/DigiLockerSim.jsx';
import BrokenIdentitySim     from './modules/BrokenIdentitySim.jsx';
import DeepfakeResistantKYC  from './modules/DeepfakeResistantKYC.jsx';

const NAV = [
  { to: '/',          label: 'Home',                    icon: Home,        end: true },
  { to: '/digilocker',label: 'DigiLocker Integration',  icon: IdCard },
  { to: '/broken',    label: 'Broken Identity System',  icon: Skull },
  { to: '/kyc',       label: 'Deepfake-Resistant KYC',  icon: ScanFace },
];

export default function App() {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const fullBleed = loc.pathname === '/broken' || loc.pathname === '/kyc';

  return (
    <div className="min-h-screen flex bg-slate-950 text-slate-100">
      {/* Sidebar */}
      <aside className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-slate-900 border-r border-slate-800 transform transition-transform
        ${open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="px-4 py-5 border-b border-slate-800 flex items-center gap-3">
          <div className="w-9 h-9 grid place-items-center rounded-lg bg-fintech-500 text-white">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold leading-tight">TrustID Suite</div>
            <div className="text-[11px] text-slate-400">Identity demos</div>
          </div>
        </div>
        <nav className="p-3 space-y-1">
          {NAV.map(item => (
            <NavLink key={item.to} to={item.to} end={item.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition
                 ${isActive
                    ? 'bg-fintech-500/15 text-fintech-100 border border-fintech-500/40'
                    : 'text-slate-300 hover:bg-slate-800/70 border border-transparent'}`
              }>
              <item.icon className="w-4 h-4" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="absolute bottom-4 left-4 right-4 text-[11px] text-slate-500">
          <a href="https://github.com/amalaarlyn/simulation"
             target="_blank" rel="noreferrer"
             className="flex items-center gap-1.5 hover:text-slate-300">
            <Github className="w-3.5 h-3.5" /> github.com/amalaarlyn/simulation
          </a>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-30 bg-slate-900/90 backdrop-blur border-b border-slate-800 px-4 py-2 flex items-center justify-between">
        <button onClick={() => setOpen(o => !o)} className="p-1.5 rounded-md bg-slate-800">
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
        <span className="font-bold text-sm">TrustID Suite</span>
        <span className="w-7" />
      </header>

      {/* Main content */}
      <main className={`flex-1 lg:ml-0 mt-12 lg:mt-0 ${fullBleed ? '' : 'p-6 lg:p-10'}`}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/digilocker" element={<DigiLockerSim />} />
          <Route path="/broken"     element={<BrokenIdentitySim />} />
          <Route path="/kyc"        element={<DeepfakeResistantKYC />} />
        </Routes>
      </main>
    </div>
  );
}

function Landing() {
  const cards = [
    {
      to: '/digilocker',
      title: 'DigiLocker Integration',
      desc: 'Link a simulated DigiLocker account, autofill KYC details, and fetch document preview cards (Aadhaar + PAN).',
      icon: IdCard,
      tone: 'from-fintech-500 to-fintech-700',
    },
    {
      to: '/broken',
      title: 'Broken Identity System',
      desc: 'A day in the life of a user across 3 fintech apps. Watch PII fly to a hacker terminal, friction climb, and a deepfake bypass Video-KYC.',
      icon: Skull,
      tone: 'from-rose-600 to-rose-900',
    },
    {
      to: '/kyc',
      title: 'Deepfake-Resistant Video KYC',
      desc: 'Multi-layered liveness: hardware integrity, dynamic light reflection, random micro-challenges, and an attack-mode toggle.',
      icon: ScanFace,
      tone: 'from-cyan-500 to-fintech-700',
    },
  ];

  return (
    <div className="max-w-5xl mx-auto">
      <motion.section
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 to-slate-950 p-8 mb-8">
        <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-fintech-300 font-mono">
          <ShieldCheck className="w-4 h-4" /> Identity & Trust Demos
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold mt-3">TrustID Suite</h1>
        <p className="text-slate-400 mt-3 max-w-2xl text-sm sm:text-base">
          Three interactive simulations exploring the present and future of digital identity:
          government-issued document linking, the leaks of today's siloed KYC, and a multi-layered
          liveness system designed to defeat deepfake injection.
        </p>
      </motion.section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {cards.map(c => (
          <Link key={c.to} to={c.to}
            className="group rounded-2xl border border-slate-800 bg-slate-900/40 hover:border-fintech-500/60 transition overflow-hidden flex flex-col">
            <div className={`p-5 bg-gradient-to-br ${c.tone} text-white`}>
              <c.icon className="w-7 h-7" />
              <h2 className="mt-3 font-bold text-lg leading-tight">{c.title}</h2>
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <p className="text-sm text-slate-300 flex-1">{c.desc}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-fintech-300 text-sm font-semibold group-hover:translate-x-0.5 transition">
                Open simulation <ArrowRight className="w-4 h-4" />
              </span>
            </div>
          </Link>
        ))}
      </div>

      <p className="mt-10 text-xs text-slate-500 text-center">
        All data is mock. No real KYC, no real network calls. Use the deepfake attack toggle inside
        the Video-KYC demo to see the multi-layer pipeline detect a synthetic feed.
      </p>
    </div>
  );
}
