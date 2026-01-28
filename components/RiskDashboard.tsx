
import React, { useState } from 'react';
import { AssessmentResult, RiskLevel, RegionalStats } from '../types';

interface RiskDashboardProps {
  result: AssessmentResult;
  onReset: () => void;
  capturedImage?: string;
  regionalIntel?: RegionalStats;
  isGeneratingVideo?: boolean;
  progressionVideo?: string | null;
  onAnimate: (prompt: string) => void;
  onRefine: (prompt: string) => void;
}

const RiskDashboard: React.FC<RiskDashboardProps> = ({ 
  result, onReset, capturedImage, regionalIntel, 
  isGeneratingVideo, progressionVideo, onAnimate, onRefine 
}) => {
  const [refinePrompt, setRefinePrompt] = useState('');
  const [animatePrompt, setAnimatePrompt] = useState('');

  const isHealthy = result.recommendation.toLowerCase().includes("perfectly healthy") || (result.riskLevel === RiskLevel.LOW && result.likelyConditions.length === 0);
  const isHigh = result.riskLevel === RiskLevel.HIGH;
  const isMed = result.riskLevel === RiskLevel.MEDIUM;
  
  const statusColor = isHealthy ? '#0d9488' : (isHigh ? '#be123c' : (isMed ? '#d97706' : '#0d9488'));
  const statusBg = isHealthy ? 'bg-teal-950/20' : (isHigh ? 'bg-rose-950/20' : (isMed ? 'bg-amber-950/20' : 'bg-teal-950/20'));

  return (
    <div className="stagger-reveal max-w-6xl mx-auto px-4 pb-24 space-y-12">
      
      {/* Risk Banner */}
      <div className={`rounded-[3rem] p-12 border-l-[16px] flex flex-col lg:flex-row items-start lg:items-center gap-12 ${statusBg} backdrop-blur-md`} style={{ borderColor: statusColor }}>
        <div className="flex-grow space-y-6">
          <div className="flex items-center gap-4">
            <div className={`w-4 h-4 rounded-full animate-pulse shadow-lg ${isHealthy ? 'bg-teal-500' : ''}`} style={{ backgroundColor: isHealthy ? undefined : statusColor }}></div>
            <span className="mono-data text-[12px] uppercase tracking-[0.4em] font-bold text-slate-400">Clinical Triage Complete</span>
          </div>
          
          <h2 className="serif-heading text-7xl text-white font-medium tracking-tighter italic">
            {isHealthy ? "Perfectly Healthy" : result.riskLevel}
          </h2>
          
          <div className="flex flex-col sm:flex-row gap-6 mt-8">
            <div className="bg-white/5 p-8 rounded-[2rem] border border-white/5 flex-grow">
               <h4 className="text-[10px] uppercase tracking-widest text-teal-400 font-bold mb-3">Clinical Verdict</h4>
               <p className="text-xl text-slate-100 leading-relaxed font-light italic">
                 {isHealthy ? "Your vitals and visual scan indicate optimal health. No immediate clinical concerns were identified." : result.recommendation}
               </p>
            </div>
            
            {(isHigh || isMed) && !isHealthy && (
              <a 
                href="https://meet.google.com/new" 
                target="_blank" 
                rel="noopener noreferrer"
                className="px-10 py-8 bg-rose-600/20 border border-rose-500/30 rounded-[2rem] flex flex-col items-center justify-center gap-3 hover:bg-rose-600/30 transition-all group"
              >
                <svg className="w-10 h-10 text-rose-500 group-hover:scale-110 transition-transform" fill="currentColor" viewBox="0 0 24 24"><path d="M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11l-4 4z"/></svg>
                <span className="text-[10px] font-bold uppercase tracking-widest text-rose-500">Live Doctor Meeting</span>
              </a>
            )}
          </div>
        </div>
        
        <div className="flex flex-col items-center bg-black/50 p-10 rounded-[2.5rem] border border-white/10 w-full lg:w-auto shadow-2xl">
          <div className="w-40 h-40 rounded-full border-4 flex flex-col items-center justify-center gap-1" style={{ borderColor: `${statusColor}33` }}>
             <span className="mono-data text-5xl font-bold" style={{ color: statusColor }}>{isHealthy ? 100 : Math.round(result.confidenceScore * 100)}%</span>
             <span className="text-[10px] uppercase tracking-tighter text-slate-500 font-bold">Health Score</span>
          </div>
          <span className="mt-6 text-[11px] text-slate-400 font-bold uppercase tracking-[0.3em]">AI Verified</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-8">
          {capturedImage && (
            <div className="bg-white/5 border border-white/10 p-8 rounded-[2.5rem] space-y-6">
              <h4 className="serif-heading text-2xl text-white italic">Clinical Observation Assets</h4>
              <div className="rounded-2xl overflow-hidden border border-white/10">
                <img src={capturedImage} className="w-full grayscale" alt="Site capture" />
              </div>
              
              <div className="space-y-4 pt-4">
                <div className="flex gap-2">
                  <input value={refinePrompt} onChange={e => setRefinePrompt(e.target.value)} placeholder="Refine image (e.g. improve lighting)..." className="flex-grow bg-white/5 border border-white/10 rounded-full px-5 py-3 text-xs text-white outline-none" />
                  <button onClick={() => onRefine(refinePrompt)} className="px-6 bg-teal-600 rounded-full text-[10px] font-bold uppercase tracking-widest text-white">Refine</button>
                </div>
                <div className="flex gap-2">
                  <input value={animatePrompt} onChange={e => setAnimatePrompt(e.target.value)} placeholder="Animate progression..." className="flex-grow bg-white/5 border border-white/10 rounded-full px-5 py-3 text-xs text-white outline-none" />
                  <button onClick={() => onAnimate(animatePrompt)} className="px-6 bg-amber-600 rounded-full text-[10px] font-bold uppercase tracking-widest text-white">{isGeneratingVideo ? '...' : 'Animate'}</button>
                </div>
                {progressionVideo && <video src={progressionVideo} controls className="w-full rounded-2xl mt-4 border border-white/10" />}
              </div>
            </div>
          )}

          {regionalIntel && (
            <div className="bg-slate-900/40 border border-slate-800 p-10 rounded-[2.5rem]">
              <h4 className="serif-heading text-2xl text-white italic mb-6">Regional Grounding</h4>
              <div className="space-y-4">
                {regionalIntel.prevalentConditions.map(c => (
                  <div key={c} className="flex items-center gap-3 text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em] bg-white/5 p-3 rounded-lg border border-white/5">{c}</div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-8">
          <div className="bg-white/5 border border-white/10 p-10 rounded-[2.5rem] shadow-2xl">
            <h4 className="serif-heading text-3xl text-white mb-8 italic">Pattern Synthesis</h4>
            <div className="p-6 bg-teal-500/5 border-l-4 border-teal-500 rounded-r-2xl mb-10 text-slate-300 text-sm leading-relaxed italic">
              {isHealthy ? "All indicators are within normal epidemiological ranges for this region." : result.regionalContextNote}
            </div>
            
            {!isHealthy && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <h5 className="text-[11px] uppercase tracking-[0.3em] text-slate-500 font-bold">Likely Indicators</h5>
                  <div className="space-y-2">
                    {result.likelyConditions.length > 0 ? (
                      result.likelyConditions.map(c => (
                        <div key={c} className="p-4 bg-white/5 rounded-xl text-xs font-bold uppercase tracking-widest text-slate-200">{c}</div>
                      ))
                    ) : (
                      <div className="p-4 bg-teal-500/5 rounded-xl text-xs font-bold uppercase tracking-widest text-teal-400">None Identified</div>
                    )}
                  </div>
                </div>
                <div className="space-y-4">
                  <h5 className="text-[11px] uppercase tracking-[0.3em] text-slate-500 font-bold">Contributing Markers</h5>
                  <div className="space-y-2">
                    {result.contributingFactors.map(f => (
                      <div key={f} className="flex items-center gap-3 text-[10px] text-slate-400 uppercase tracking-widest">
                        <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: statusColor }}></div>
                        {f}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
            
            {isHealthy && (
              <div className="flex flex-col items-center justify-center p-12 bg-teal-500/5 rounded-3xl border border-teal-500/10">
                <svg className="w-16 h-16 text-teal-500 mb-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <p className="text-[11px] uppercase tracking-[0.4em] font-bold text-teal-400">Optimal Clinical Profile</p>
                <p className="text-xs text-slate-500 mt-4 text-center leading-relaxed">System analysis confirms no active symptoms or physiological markers of concern.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="pt-16 flex flex-col items-center border-t border-white/5">
        <button onClick={onReset} className="px-20 py-6 rounded-full border border-slate-700 text-slate-400 hover:text-white transition-all font-bold uppercase tracking-[0.4em] text-[11px]">Reset Protocol</button>
      </div>
    </div>
  );
};

export default RiskDashboard;
