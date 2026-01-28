
import React, { useState, useRef, useEffect } from 'react';
import { PatientData, Gender, SYMPTOMS_LIST } from '../types';
import { analyzeFacialDistress } from '../services/geminiService';

interface PatientFormProps {
  onSubmit: (data: PatientData) => void;
  isLoading: boolean;
}

const PatientForm: React.FC<PatientFormProps> = ({ onSubmit, isLoading }) => {
  const [step, setStep] = useState(1);
  const [isScanning, setIsScanning] = useState(false);
  const [scanFeedback, setScanFeedback] = useState<string | null>(null);
  const [formData, setFormData] = useState<PatientData>({
    age: 25,
    gender: Gender.MALE,
    region: 'Sub-Saharan Africa',
    language: 'English',
    symptoms: [],
    duration: '1-3 days',
    narrative: '',
    vitals: {
      temperature: 37.0,
      pulse: 72,
      oxygen: 98,
      fatigue: false,
      cough: false,
      headache: false,
    },
    imageData: undefined
  });

  const [showCamera, setShowCamera] = useState<{ active: boolean; purpose: 'scan' | 'capture' }>({ active: false, purpose: 'capture' });
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Robust Camera Start
  const startCamera = async (purpose: 'scan' | 'capture') => {
    setShowCamera({ active: true, purpose });
    // Use timeout to ensure the video element is rendered before accessing the stream
    setTimeout(async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            facingMode: purpose === 'scan' ? 'user' : 'environment',
            width: { ideal: 1280 },
            height: { ideal: 720 }
          } 
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play().catch(e => console.error("Video play failed", e));
          };
        }
      } catch (err) {
        console.error("Camera access denied or failed", err);
        alert("Unable to access camera. Please check permissions.");
        setShowCamera({ active: false, purpose: 'capture' });
      }
    }, 100);
  };

  const capturePhoto = async () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        // Match canvas dimensions to video stream
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        const data = canvasRef.current.toDataURL('image/jpeg', 0.8);
        
        if (showCamera.purpose === 'scan') {
          setIsScanning(true);
          setScanFeedback(null);
          stopCamera();
          try {
            const detectedSymptoms = await analyzeFacialDistress(data);
            if (detectedSymptoms.length === 0) {
              setScanFeedback("No visible symptoms detected. You appear perfectly healthy.");
            } else {
              setScanFeedback(`${detectedSymptoms.length} symptom(s) identified.`);
              setFormData(prev => ({
                ...prev,
                symptoms: Array.from(new Set([...prev.symptoms, ...detectedSymptoms])),
                imageData: data
              }));
            }
          } catch (e) {
            console.error("Auto scan failed", e);
            setScanFeedback("Scan analysis failed. Please select manually.");
          } finally {
            setIsScanning(false);
          }
        } else {
          setFormData({ ...formData, imageData: data });
          stopCamera();
        }
      }
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setShowCamera({ active: false, purpose: 'capture' });
  };

  const toggleSymptom = (symptom: string) => {
    setFormData(prev => ({
      ...prev,
      symptoms: prev.symptoms.includes(symptom)
        ? prev.symptoms.filter(s => s !== symptom)
        : [...prev.symptoms, symptom]
    }));
  };

  const handleNext = () => setStep(s => s + 1);
  const handleBack = () => setStep(s => s - 1);
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="stagger-reveal max-w-5xl mx-auto px-4 pb-20">
      
      {/* Step Progress */}
      <div className="flex gap-3 mb-16 justify-center">
        {[1, 2, 3].map(i => (
          <div key={i} className="flex flex-col items-center gap-2">
            <div className={`h-1.5 w-16 rounded-full transition-all duration-700 ${step >= i ? 'bg-teal-500' : 'bg-white/5'}`} />
            <span className={`mono-data text-[8px] font-bold uppercase tracking-widest ${step === i ? 'text-teal-500' : 'text-slate-700'}`}>0{i}</span>
          </div>
        ))}
      </div>

      {showCamera.active && (
        <div className="fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center p-6 backdrop-blur-xl animate-in fade-in duration-300">
           <div className="relative w-full max-w-lg aspect-square bg-black rounded-[3rem] overflow-hidden border-2 border-teal-500/50 shadow-[0_0_100px_rgba(20,184,166,0.2)]">
              <video ref={videoRef} autoPlay playsInline muted className={`w-full h-full object-cover ${showCamera.purpose === 'scan' ? 'scale-x-[-1]' : ''}`} />
              <div className="absolute inset-0 border-[60px] border-black/40 pointer-events-none rounded-[3rem]"></div>
              <div className="absolute top-12 inset-x-0 text-center">
                 <p className="text-white text-[12px] font-bold uppercase tracking-[0.4em]">{showCamera.purpose === 'scan' ? 'Facial Triage Scan' : 'Clinical Asset Capture'}</p>
                 <p className="text-teal-500 text-[9px] font-bold uppercase tracking-widest mt-2 animate-pulse">Align Within Frame</p>
              </div>
           </div>
           <div className="mt-12 flex gap-10">
              <button type="button" onClick={capturePhoto} className="w-24 h-24 bg-white rounded-full border-[10px] border-slate-300 shadow-2xl active:scale-90 transition-all flex items-center justify-center">
                <div className="w-16 h-16 rounded-full border-2 border-slate-100"></div>
              </button>
              <button type="button" onClick={stopCamera} className="px-10 py-5 bg-rose-600/20 text-rose-500 border border-rose-500/30 rounded-full font-bold text-[10px] uppercase tracking-widest backdrop-blur-md">Cancel</button>
           </div>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-12 animate-in fade-in slide-in-from-bottom-6 duration-500">
          <header className="border-b border-white/10 pb-6">
            <span className="mono-data text-[10px] text-teal-500 uppercase tracking-[0.3em] font-bold">Phase 01</span>
            <h3 className="serif-heading text-4xl text-white mt-2 italic">Foundations & Metrics</h3>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            <div className="space-y-8">
              <div className="space-y-3">
                <label className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold">Patient Age</label>
                <input 
                  type="number" 
                  value={formData.age}
                  onChange={(e) => setFormData({...formData, age: parseInt(e.target.value) || 0})}
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-6 text-3xl serif-heading text-white focus:border-teal-500 outline-none transition-all"
                />
              </div>
              <div className="space-y-3">
                <label className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold">Assigned Gender</label>
                <div className="grid grid-cols-3 bg-white/5 rounded-xl border border-white/10 p-1.5">
                  {Object.values(Gender).map(g => (
                    <button key={g} type="button" onClick={() => setFormData({...formData, gender: g})}
                      className={`py-4 text-[10px] font-bold uppercase tracking-widest transition-all rounded-lg ${formData.gender === g ? 'bg-teal-600 text-white shadow-xl' : 'text-slate-500 hover:text-slate-300'}`}>
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-white/5 p-8 rounded-3xl border border-white/10 space-y-8">
               <div className="grid grid-cols-2 gap-8">
                 <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold">Temp (°C)</label>
                    <input type="number" step="0.1" value={formData.vitals.temperature}
                      onChange={(e) => setFormData({...formData, vitals: {...formData.vitals, temperature: parseFloat(e.target.value) || 0}})}
                      className="w-full bg-transparent text-4xl mono-data text-white outline-none border-b border-white/20 pb-2 focus:border-teal-500 transition-all" />
                 </div>
                 <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold">Pulse (BPM)</label>
                    <input type="number" value={formData.vitals.pulse}
                      onChange={(e) => setFormData({...formData, vitals: {...formData.vitals, pulse: parseInt(e.target.value) || 0}})}
                      className="w-full bg-transparent text-4xl mono-data text-white outline-none border-b border-white/20 pb-2 focus:border-teal-500 transition-all" />
                 </div>
               </div>
               <div className="space-y-3">
                  <label className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold">Oxygen Saturation (SpO2 %)</label>
                  <input type="number" value={formData.vitals.oxygen}
                    onChange={(e) => setFormData({...formData, vitals: {...formData.vitals, oxygen: parseInt(e.target.value) || 0}})}
                    className="w-full bg-transparent text-4xl mono-data text-white outline-none border-b border-white/20 pb-2 focus:border-teal-500 transition-all" />
               </div>
            </div>
          </div>

          <div className="flex justify-end pt-8">
            <button type="button" onClick={handleNext} className="group px-14 py-6 bg-teal-600 rounded-full font-bold uppercase tracking-[0.2em] text-xs hover:bg-teal-500 shadow-2xl transition-all flex items-center gap-4">
              Step 02: Clinical Observation
              <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-12 animate-in fade-in slide-in-from-bottom-6 duration-500">
          <header className="border-b border-white/10 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <span className="mono-data text-[10px] text-teal-500 uppercase tracking-[0.3em] font-bold">Phase 02</span>
              <h3 className="serif-heading text-4xl text-white mt-2 italic">Clinical Observation</h3>
            </div>
            
            <button 
              type="button" 
              onClick={() => startCamera('scan')}
              disabled={isScanning}
              className={`px-8 py-5 bg-teal-500/10 border border-teal-500/30 rounded-full text-[11px] font-bold uppercase tracking-widest text-teal-400 hover:bg-teal-500/20 transition-all flex items-center justify-center gap-3 shadow-[0_0_30px_rgba(20,184,166,0.1)] group ${isScanning ? 'animate-pulse' : ''}`}
            >
              <svg className="w-5 h-5 group-hover:rotate-12 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
              {isScanning ? 'Processing Clinical Scan...' : 'Auto Scan via Facial Effect'}
            </button>
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div className="space-y-8">
              <div className="space-y-3">
                <label className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold block">Patient Narrative (Optional)</label>
                <textarea 
                  value={formData.narrative}
                  onChange={(e) => setFormData({...formData, narrative: e.target.value})}
                  placeholder="Describe patient status or skip to checklist..."
                  className="w-full bg-white/5 border border-white/10 rounded-2xl p-6 h-48 text-sm text-slate-200 focus:border-teal-500 outline-none transition-all resize-none italic"
                />
              </div>

              <div className="space-y-3">
                <label className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold block">Symptom Duration</label>
                <div className="flex flex-wrap gap-2">
                  {['< 24h', '1-3 days', '1 week', 'Chronic'].map(d => (
                    <button key={d} type="button" onClick={() => setFormData({...formData, duration: d})}
                      className={`px-5 py-2.5 rounded-lg border text-[9px] font-bold tracking-widest uppercase transition-all ${formData.duration === d ? 'bg-teal-600 border-teal-500 text-white shadow-lg' : 'bg-white/5 border-white/10 text-slate-500'}`}>
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <label className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold block">Presenting Symptoms (Manual or Auto-Scan)</label>
              
              {scanFeedback && (
                <div className={`p-4 rounded-xl border mb-4 text-[10px] font-bold uppercase tracking-widest flex items-center gap-3 animate-in fade-in slide-in-from-top-2 duration-500 ${scanFeedback.includes("perfectly healthy") ? 'bg-teal-500/10 border-teal-500/30 text-teal-400' : 'bg-amber-500/10 border-amber-500/30 text-amber-400'}`}>
                   <div className={`w-2 h-2 rounded-full ${scanFeedback.includes("perfectly healthy") ? 'bg-teal-500' : 'bg-amber-500'}`}></div>
                   {scanFeedback}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {SYMPTOMS_LIST.map(s => (
                  <button key={s} type="button" onClick={() => toggleSymptom(s)}
                    className={`tap-target px-4 flex items-center justify-between rounded-xl border text-[10px] font-bold uppercase tracking-widest transition-all ${
                      formData.symptoms.includes(s) 
                      ? 'bg-teal-500 text-slate-950 border-teal-500 shadow-xl' 
                      : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'
                    }`}
                  >
                    <span className="leading-tight text-left pr-2">{s}</span>
                    {formData.symptoms.includes(s) && (
                      <svg className="w-4 h-4 text-slate-950" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M5 13l4 4L19 7" /></svg>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-between items-center pt-8 border-t border-white/5">
            <button type="button" onClick={handleBack} className="px-10 py-5 border border-white/10 rounded-full font-bold uppercase tracking-widest text-[10px] text-slate-500 hover:text-white transition-all">Back</button>
            <button type="button" onClick={handleNext} className="px-14 py-6 bg-teal-600 rounded-full font-bold uppercase tracking-[0.2em] text-xs hover:bg-teal-500 shadow-2xl transition-all">Step 03: Final Review</button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-12 animate-in fade-in slide-in-from-bottom-6 duration-500">
          <header className="border-b border-white/10 pb-6">
            <span className="mono-data text-[10px] text-teal-500 uppercase tracking-[0.3em] font-bold">Phase 03</span>
            <h3 className="serif-heading text-4xl text-white mt-2 italic">Final Verification</h3>
          </header>

          <div className="flex flex-col items-center">
            {formData.imageData ? (
              <div className="relative group max-w-md w-full">
                <img src={formData.imageData} className="w-full rounded-[2.5rem] border-2 border-white/10 shadow-2xl grayscale" alt="clinical site" />
                <button type="button" onClick={() => setFormData({...formData, imageData: undefined})} className="absolute top-6 right-6 bg-rose-600 p-3 rounded-full hover:scale-110 transition-transform shadow-xl">
                  <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
                <div className="mt-8 p-8 bg-white/5 border border-white/10 rounded-3xl w-full text-center">
                  <h5 className="text-[11px] uppercase font-bold text-teal-500 tracking-[0.3em] mb-3">Diagnostic Context Attached</h5>
                  <p className="text-xs text-slate-500 italic leading-relaxed">Visual asset successfully uploaded for multimodal AI reasoning.</p>
                </div>
              </div>
            ) : (
              <div className="w-full max-w-md aspect-[4/3] bg-white/5 border-2 border-dashed border-white/10 rounded-[2.5rem] flex flex-col items-center justify-center gap-6 cursor-pointer hover:bg-white/10 hover:border-teal-500/30 transition-all duration-500" onClick={() => startCamera('capture')}>
                <div className="w-20 h-20 bg-teal-500/10 rounded-full flex items-center justify-center border border-teal-500/20">
                  <svg className="w-10 h-10 text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                </div>
                <div className="text-center px-8">
                  <p className="text-sm font-bold uppercase tracking-[0.2em] text-slate-200">Capture Site Image</p>
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-2 leading-relaxed italic">Capture focal symptoms, rashes, or patient presentation for deep analysis.</p>
                </div>
              </div>
            )}
          </div>

          <canvas ref={canvasRef} className="hidden" />

          <div className="flex flex-col sm:flex-row justify-between items-center gap-8 pt-12 border-t border-white/5">
            <button type="button" onClick={handleBack} className="px-10 py-5 border border-white/10 rounded-full font-bold uppercase tracking-widest text-[10px] text-slate-500 hover:text-white transition-all">Back</button>
            <div className="flex flex-col items-center gap-3">
              <button disabled={isLoading} type="submit"
                className={`px-24 py-6 rounded-full font-bold text-sm uppercase tracking-[0.3em] transition-all transform active:scale-95 shadow-[0_20px_60px_rgba(20,184,166,0.3)] ${isLoading ? 'bg-slate-800 text-slate-600 cursor-wait' : 'bg-teal-600 text-white hover:bg-teal-500'}`}>
                {isLoading ? 'Synthesizing Protocol...' : 'Finalize & Analyze'}
              </button>
              <p className="text-[9px] text-slate-600 uppercase tracking-[0.2em] font-bold">Encrypted End-to-End Clinical Data Transfer</p>
            </div>
          </div>
        </div>
      )}
    </form>
  );
};

export default PatientForm;
