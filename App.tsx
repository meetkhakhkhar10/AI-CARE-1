
import React, { useState, useEffect } from 'react';
import PatientForm from './components/PatientForm';
import RiskDashboard from './components/RiskDashboard';
import DoctorPortal from './components/DoctorPortal';
import CareFinder from './components/CareFinder';
import { PatientData, AssessmentResult, RegionalStats, ChatMessage, PatientCase } from './types';
import { performRiskAssessment, chatWithAssistant, editMedicalImage, generateProgressionVideo } from './services/geminiService';
import { fetchRegionalIntelligence } from './services/dataService';

const App: React.FC = () => {
  const [view, setView] = useState<'landing' | 'form' | 'result' | 'doctorLogin' | 'doctorDashboard' | 'careMap'>('landing');
  const [loading, setLoading] = useState(false);
  
  // Clinical States
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [regionalIntel, setRegionalIntel] = useState<RegionalStats | null>(null);
  const [currentPatient, setCurrentPatient] = useState<PatientData | null>(null);
  const [cases, setCases] = useState<PatientCase[]>([]);

  // Auth & UI States
  const [loginData, setLoginData] = useState({ user: '', pass: '' });
  const [chatOpen, setChatOpen] = useState(false);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatting, setIsChatting] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [progressionVideo, setProgressionVideo] = useState<string | null>(null);

  const handleAssessment = async (data: PatientData) => {
    setLoading(true);
    setCurrentPatient(data);
    try {
      const intel = await fetchRegionalIntelligence(data.region);
      setRegionalIntel(intel);
      const analysis = await performRiskAssessment(data, intel, isThinking);
      
      const newCase: PatientCase = {
        id: Math.random().toString(36).substr(2, 9),
        timestamp: new Date(),
        data: data,
        assessment: analysis,
        status: 'pending'
      };
      
      setCases(prev => [newCase, ...prev]);
      setResult(analysis);
      setView('result');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      alert("Analysis interrupted. Please check connectivity.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    // Trim whitespace to handle copy-paste issues
    if (loginData.user.trim() === '1233' && loginData.pass.trim() === 'mmm') {
      setView('doctorDashboard');
    } else {
      alert("Access Denied.\n\nPrototype Credentials:\nClinical ID: 1233\nPasskey: mmm");
    }
  };

  const handleChat = async () => {
    if (!chatInput.trim()) return;
    const userMsg = chatInput;
    setChatInput('');
    setChatHistory(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsChatting(true);
    try {
      const history = chatHistory.map(m => ({ role: m.role, parts: [{ text: m.text }] }));
      const response = await chatWithAssistant(history, userMsg);
      setChatHistory(prev => [...prev, { role: 'model', text: response || '' }]);
    } finally {
      setIsChatting(false);
    }
  };

  const handleAnimate = async (prompt: string) => {
    if (!currentPatient?.imageData) return;
    setIsGeneratingVideo(true);
    try {
      const videoUrl = await generateProgressionVideo(currentPatient.imageData, prompt);
      setProgressionVideo(videoUrl);
    } finally {
      setIsGeneratingVideo(false);
    }
  };

  const handleRefineImage = async (prompt: string) => {
    if (!currentPatient?.imageData) return;
    setLoading(true);
    const refined = await editMedicalImage(currentPatient.imageData, prompt);
    if (refined) setCurrentPatient({ ...currentPatient, imageData: refined });
    setLoading(false);
  };

  const reset = () => {
    setResult(null);
    setCurrentPatient(null);
    setRegionalIntel(null);
    setView('landing');
    setProgressionVideo(null);
  };

  return (
    <div className="min-h-screen selection:bg-teal-500/30 pb-24">
      {/* GLOBAL HEADER */}
      <nav className="p-8 lg:p-12 max-w-7xl mx-auto flex items-center justify-between stagger-reveal">
        <div className="flex items-center gap-6 cursor-pointer" onClick={() => setView('landing')}>
          <div className="w-14 h-14 border-2 border-teal-500 flex items-center justify-center rounded-sm">
            <span className="serif-heading text-3xl font-bold text-teal-500">A</span>
          </div>
          <div>
            <h1 className="serif-heading text-3xl tracking-tighter text-white leading-none">AI-Care</h1>
            <p className="mono-data text-[10px] text-slate-500 uppercase tracking-[0.4em] font-bold mt-1">Diagnostic Protocol</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <button onClick={() => setView('careMap')} className={`px-5 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all border ${view === 'careMap' ? 'bg-teal-600 border-teal-500 text-white' : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'}`}>
             Find Care
          </button>
          
          {view === 'landing' && (
             <button onClick={() => setView('doctorLogin')} className="px-6 py-2 border border-white/10 rounded-full text-[10px] font-bold uppercase tracking-widest text-slate-500 hover:text-white transition-all">Doctor Portal</button>
          )}
          <div className={`flex items-center gap-2 px-4 py-2 rounded-full border cursor-pointer ${isThinking ? 'bg-amber-500/10 border-amber-500/40' : 'bg-white/5 border-white/10'}`} onClick={() => setIsThinking(!isThinking)}>
            <div className={`w-1.5 h-1.5 rounded-full ${isThinking ? 'bg-amber-400 animate-pulse' : 'bg-slate-600'}`}></div>
            <span className="mono-data text-[9px] text-slate-400 uppercase tracking-widest font-bold hidden sm:inline">Deep Thinking</span>
          </div>
          <button onClick={() => setChatOpen(!chatOpen)} className="p-3 bg-teal-600 rounded-full text-white shadow-lg hover:bg-teal-500 transition-all">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
          </button>
        </div>
      </nav>

      <main className="py-8">
        {view === 'landing' && (
          <div className="max-w-4xl mx-auto px-6 py-20 text-center animate-in fade-in zoom-in-95 duration-1000">
            <h2 className="serif-heading text-6xl md:text-8xl text-white mb-10 leading-[1.05] italic">
              Empowering the <br/><span className="text-teal-500">last mile</span> of care.
            </h2>
            <div className="flex justify-center gap-6">
              <button onClick={() => setView('form')} className="px-16 py-6 bg-teal-600 rounded-full font-bold uppercase tracking-[0.2em] text-sm text-white hover:bg-teal-500 shadow-2xl transition-all">Start Patient Intake</button>
            </div>
          </div>
        )}

        {view === 'form' && <PatientForm onSubmit={handleAssessment} isLoading={loading} />}
        
        {view === 'result' && result && (
          <RiskDashboard 
            result={result} 
            onReset={reset} 
            capturedImage={currentPatient?.imageData} 
            regionalIntel={regionalIntel || undefined}
            isGeneratingVideo={isGeneratingVideo}
            progressionVideo={progressionVideo}
            onAnimate={handleAnimate}
            onRefine={handleRefineImage}
          />
        )}

        {view === 'careMap' && <CareFinder />}

        {view === 'doctorLogin' && (
          <div className="max-w-md mx-auto mt-20 p-12 bg-white/5 border border-white/10 rounded-[2.5rem] stagger-reveal">
            <header className="text-center mb-10">
              <span className="mono-data text-[10px] text-teal-500 font-bold uppercase tracking-widest">Secure Access Required</span>
              <h3 className="serif-heading text-3xl text-white mt-2 italic">Practitioner Login</h3>
            </header>
            <form onSubmit={handleLogin} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] text-slate-500 font-bold uppercase">Clinical ID</label>
                <input type="text" value={loginData.user} onChange={e => setLoginData({...loginData, user: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-white outline-none focus:border-teal-500" placeholder="1233" />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] text-slate-500 font-bold uppercase">Passkey</label>
                <input type="password" value={loginData.pass} onChange={e => setLoginData({...loginData, pass: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-white outline-none focus:border-teal-500" placeholder="mmm" />
              </div>
              <button type="submit" className="w-full py-5 bg-teal-600 rounded-xl font-bold uppercase tracking-widest text-xs text-white">Enter Command Center</button>
            </form>
          </div>
        )}

        {view === 'doctorDashboard' && <DoctorPortal cases={cases} onLogout={() => setView('landing')} />}
      </main>

      {/* CHAT MODAL */}
      {chatOpen && (
        <div className="fixed bottom-24 right-8 w-96 max-h-[600px] bg-slate-900 border border-white/10 rounded-3xl shadow-2xl flex flex-col overflow-hidden z-50 animate-in slide-in-from-bottom-4">
          <div className="p-6 bg-teal-600 flex justify-between items-center">
            <span className="mono-data text-[11px] font-bold text-white uppercase tracking-widest">Clinical Assistant</span>
            <button onClick={() => setChatOpen(false)} className="text-white/60 hover:text-white">✕</button>
          </div>
          <div className="flex-grow overflow-y-auto p-6 space-y-4">
            {chatHistory.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] p-4 rounded-2xl text-[11px] leading-relaxed ${m.role === 'user' ? 'bg-teal-600 text-white' : 'bg-white/5 text-slate-300'}`}>
                  {m.text}
                </div>
              </div>
            ))}
            {isChatting && <div className="text-[10px] text-teal-500 animate-pulse mono-data italic">Synthesizing...</div>}
          </div>
          <div className="p-4 bg-black/40">
             <input type="text" value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleChat()} className="w-full bg-white/5 border border-white/10 rounded-full py-3 px-5 text-xs text-white outline-none" placeholder="Ask about symptoms..." />
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
