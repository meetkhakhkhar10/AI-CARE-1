
import React, { useState } from 'react';
import { PatientCase, RiskLevel } from '../types';
import ConsultationRoom from './ConsultationRoom';

interface DoctorPortalProps {
  cases: PatientCase[];
  onLogout: () => void;
}

const DoctorPortal: React.FC<DoctorPortalProps> = ({ cases, onLogout }) => {
  const [selectedCase, setSelectedCase] = useState<PatientCase | null>(null);
  const [inCall, setInCall] = useState(false);

  const getRiskColor = (level?: RiskLevel) => {
    switch (level) {
      case RiskLevel.HIGH: return 'text-rose-500 border-rose-500/20 bg-rose-500/5';
      case RiskLevel.MEDIUM: return 'text-amber-500 border-amber-500/20 bg-amber-500/5';
      default: return 'text-teal-500 border-teal-500/20 bg-teal-500/5';
    }
  };

  if (inCall && selectedCase) {
    return <ConsultationRoom patientCase={selectedCase} onEndCall={() => setInCall(false)} />;
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-12 animate-in fade-in duration-700">
      <header className="flex justify-between items-end mb-16 border-b border-white/5 pb-8">
        <div>
          <span className="mono-data text-[10px] text-teal-500 uppercase tracking-[0.4em] font-bold">Authenticated Session</span>
          <h2 className="serif-heading text-5xl text-white mt-2 italic">Clinical Command</h2>
        </div>
        <button onClick={onLogout} className="px-6 py-2 border border-white/10 rounded-full text-[10px] font-bold uppercase tracking-widest text-slate-500 hover:text-white transition-all">Terminate Session</button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left: Patient Queue */}
        <div className="lg:col-span-4 space-y-4">
          <h3 className="text-[11px] uppercase tracking-[0.3em] text-slate-500 font-bold mb-6">Inbound Triage Queue</h3>
          {cases.length === 0 ? (
            <div className="p-12 border border-dashed border-white/10 rounded-3xl text-center">
              <p className="text-[10px] text-slate-600 uppercase font-bold tracking-widest italic">No active cases</p>
            </div>
          ) : (
            cases.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime()).map(c => (
              <button 
                key={c.id} 
                onClick={() => setSelectedCase(c)}
                className={`w-full text-left p-6 rounded-2xl border transition-all ${selectedCase?.id === c.id ? 'bg-white/10 border-teal-500/50 shadow-xl scale-[1.02]' : 'bg-white/5 border-white/5 hover:border-white/20'}`}
              >
                <div className="flex justify-between items-start mb-4">
                  <span className="mono-data text-[10px] text-slate-500 font-bold">{c.timestamp.toLocaleTimeString()}</span>
                  <span className={`px-3 py-1 rounded-full text-[8px] font-bold uppercase tracking-widest border ${getRiskColor(c.assessment?.riskLevel)}`}>
                    {c.assessment?.riskLevel || 'Pending'}
                  </span>
                </div>
                <h4 className="serif-heading text-lg text-white italic">Patient: {c.data.age}y {c.data.gender}</h4>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-2">{c.data.symptoms.slice(0, 2).join(', ')}...</p>
              </button>
            ))
          )}
        </div>

        {/* Right: Case Detail */}
        <div className="lg:col-span-8">
          {selectedCase ? (
            <div className="bg-white/5 border border-white/10 rounded-[2.5rem] p-10 space-y-10 animate-in slide-in-from-right-4 duration-500">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="serif-heading text-4xl text-white italic mb-2">Detailed Case Analysis</h3>
                  <p className="mono-data text-[10px] text-slate-500 uppercase tracking-widest">Case ID: {selectedCase.id.slice(0,8)}</p>
                </div>
                <button 
                  onClick={() => setInCall(true)}
                  className="px-10 py-5 bg-teal-600 rounded-full font-bold text-[10px] uppercase tracking-[0.2em] text-white hover:bg-teal-500 shadow-2xl transition-all flex items-center gap-3"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11l-4 4z"/></svg>
                  Initiate Secure Live Consult
                </button>
              </div>

              <div className="grid grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div className="bg-black/40 p-6 rounded-2xl border border-white/5">
                    <h5 className="text-[9px] uppercase tracking-widest text-teal-500 font-bold mb-4">Clinical Presentation</h5>
                    <div className="flex flex-wrap gap-2 mb-4">
                      {selectedCase.data.symptoms.map(s => (
                        <span key={s} className="px-3 py-1 bg-teal-500/10 text-teal-400 text-[9px] font-bold rounded-lg border border-teal-500/20">{s}</span>
                      ))}
                    </div>
                    <p className="text-xs text-slate-300 italic leading-relaxed">
                      "{selectedCase.data.narrative || "No narrative provided."}"
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-4">
                    <div className="p-4 bg-white/5 rounded-xl border border-white/5 text-center">
                      <span className="block text-[8px] text-slate-500 uppercase font-bold mb-1">Temp</span>
                      <span className="mono-data text-lg text-white">{selectedCase.data.vitals.temperature}°</span>
                    </div>
                    <div className="p-4 bg-white/5 rounded-xl border border-white/5 text-center">
                      <span className="block text-[8px] text-slate-500 uppercase font-bold mb-1">SpO2</span>
                      <span className="mono-data text-lg text-white">{selectedCase.data.vitals.oxygen}%</span>
                    </div>
                    <div className="p-4 bg-white/5 rounded-xl border border-white/5 text-center">
                      <span className="block text-[8px] text-slate-500 uppercase font-bold mb-1">Pulse</span>
                      <span className="mono-data text-lg text-white">{selectedCase.data.vitals.pulse}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  {selectedCase.data.imageData && (
                    <div className="rounded-2xl overflow-hidden border border-white/10 bg-black">
                       <img src={selectedCase.data.imageData} className="w-full grayscale hover:grayscale-0 transition-all duration-700" alt="Clinical Capture" />
                    </div>
                  )}
                  <div className="p-6 bg-teal-500/5 border border-teal-500/20 rounded-2xl">
                    <h5 className="text-[9px] uppercase tracking-widest text-teal-500 font-bold mb-2">AI Diagnostic Support</h5>
                    <p className="text-xs text-slate-200 leading-relaxed italic">{selectedCase.assessment?.recommendation}</p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center p-20 border border-dashed border-white/10 rounded-[2.5rem] opacity-30">
               <svg className="w-16 h-16 text-slate-600 mb-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
               <p className="text-[11px] uppercase tracking-[0.4em] font-bold">Select case for deep review</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DoctorPortal;
