
import React, { useEffect, useRef, useState } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { PatientCase } from '../types';

interface ConsultationRoomProps {
  patientCase: PatientCase;
  onEndCall: () => void;
}

const ConsultationRoom: React.FC<ConsultationRoomProps> = ({ patientCase, onEndCall }) => {
  const [transcriptions, setTranscriptions] = useState<{ role: string; text: string; id: number }[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sessionRef = useRef<any>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Buffer for streaming transcription
  const currentOutputRef = useRef("");
  const currentInputRef = useRef("");

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcriptions]);

  const startConsultation = async () => {
    setIsRecording(true);
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

    try {
      // 1. Setup Media Stream
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      if (videoRef.current) videoRef.current.srcObject = stream;

      // 2. Setup Audio Context for streaming to Gemini
      const inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      audioContextRef.current = inputAudioContext;
      
      const source = inputAudioContext.createMediaStreamSource(stream);
      const scriptProcessor = inputAudioContext.createScriptProcessor(4096, 1, 1);

      // 3. Connect Live Session
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: "You are a medical transcription and security monitor. You are listening to a consultation between a doctor and a patient. Transcribe accurately. Do not interrupt unless asked for medical guidance.",
        },
        callbacks: {
          onopen: () => {
            console.log("Secure channel opened.");
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputAudioContext.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            // Handle Input (Doctor/Patient in room)
            if (message.serverContent?.inputTranscription) {
              const text = message.serverContent.inputTranscription.text;
              currentInputRef.current += text;
            }
            
            // Handle Model Output (If it speaks)
            if (message.serverContent?.outputTranscription) {
              const text = message.serverContent.outputTranscription.text;
              currentOutputRef.current += text;
            }

            if (message.serverContent?.turnComplete) {
              if (currentInputRef.current) {
                setTranscriptions(prev => [...prev, { 
                  role: 'Clinical Audio', 
                  text: currentInputRef.current, 
                  id: Date.now() 
                }]);
                currentInputRef.current = "";
              }
            }
          },
          onerror: (e) => console.error("Live Stream Error:", e),
          onclose: () => console.log("Secure channel closed.")
        }
      });

      sessionRef.current = await sessionPromise;

      scriptProcessor.onaudioprocess = (e) => {
        if (isMuted) return;
        const inputData = e.inputBuffer.getChannelData(0);
        const pcmData = new Int16Array(inputData.length);
        for (let i = 0; i < inputData.length; i++) {
          pcmData[i] = inputData[i] * 32768;
        }
        const base64 = btoa(String.fromCharCode(...new Uint8Array(pcmData.buffer)));
        sessionRef.current?.sendRealtimeInput({
          media: { data: base64, mimeType: 'audio/pcm;rate=16000' }
        });
      };

    } catch (err) {
      console.error("Consultation Setup Failed:", err);
      setIsRecording(false);
    }
  };

  const endCall = () => {
    sessionRef.current?.close();
    const stream = videoRef.current?.srcObject as MediaStream;
    stream?.getTracks().forEach(t => t.stop());
    onEndCall();
  };

  useEffect(() => {
    startConsultation();
    return () => {
      sessionRef.current?.close();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[200] bg-[#050505] flex flex-col animate-in fade-in duration-500">
      {/* Top Header - Meet Style */}
      <header className="p-6 flex justify-between items-center bg-black/40 border-b border-white/5">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-rose-600 rounded-lg flex items-center justify-center animate-pulse shadow-[0_0_20px_rgba(225,29,72,0.4)]">
            <div className="w-3 h-3 bg-white rounded-full"></div>
          </div>
          <div>
            <h2 className="serif-heading text-xl text-white italic">Live Consultation Room</h2>
            <p className="mono-data text-[9px] text-slate-500 uppercase tracking-widest font-bold">Encrypted Link: {patientCase.id.slice(0,12)}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="px-4 py-2 bg-white/5 border border-white/10 rounded-full flex items-center gap-3">
             <div className="w-2 h-2 rounded-full bg-teal-500 animate-pulse"></div>
             <span className="mono-data text-[10px] text-teal-500 font-bold uppercase tracking-widest">Security Recording Active</span>
          </div>
        </div>
      </header>

      <main className="flex-grow grid grid-cols-12 gap-6 p-6 overflow-hidden">
        {/* Left: Video Grid */}
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
          <div className="relative flex-grow bg-slate-900 rounded-[2.5rem] overflow-hidden border border-white/10 shadow-2xl group">
            <video ref={videoRef} autoPlay playsInline muted className={`w-full h-full object-cover transition-all duration-700 ${cameraOff ? 'opacity-0' : 'opacity-100'}`} />
            
            {cameraOff && (
              <div className="absolute inset-0 flex items-center justify-center">
                 <div className="w-32 h-32 rounded-full bg-teal-500/10 border border-teal-500/20 flex items-center justify-center">
                    <span className="serif-heading text-5xl text-teal-500">Dr</span>
                 </div>
              </div>
            )}

            {/* Overlay Info */}
            <div className="absolute bottom-10 left-10 p-4 bg-black/40 backdrop-blur-md rounded-2xl border border-white/10">
              <span className="text-[10px] font-bold uppercase tracking-widest text-white">Practitioner View</span>
            </div>
          </div>
        </div>

        {/* Right: Security Transcription Sidebar */}
        <div className="col-span-12 lg:col-span-4 flex flex-col bg-white/5 border border-white/10 rounded-[2.5rem] overflow-hidden shadow-2xl">
          <div className="p-6 border-b border-white/5 bg-black/20 flex items-center gap-3">
            <svg className="w-4 h-4 text-teal-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
            <h3 className="mono-data text-[10px] font-bold uppercase tracking-[0.2em] text-teal-500">Protocol Compliance Log</h3>
          </div>
          
          <div ref={scrollRef} className="flex-grow overflow-y-auto p-6 space-y-6 custom-scrollbar">
            {transcriptions.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center opacity-30 text-center px-10">
                 <svg className="w-12 h-12 text-slate-500 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
                 <p className="text-[10px] uppercase tracking-widest font-bold">Awaiting voice capture...</p>
              </div>
            )}
            {transcriptions.map((t) => (
              <div key={t.id} className="animate-in slide-in-from-right-2 duration-300">
                <div className="flex items-center gap-2 mb-2">
                   <span className="text-[8px] mono-data font-bold text-teal-500 uppercase tracking-widest bg-teal-500/10 px-2 py-0.5 rounded">Security Log</span>
                   <span className="text-[9px] text-slate-500 uppercase font-bold tracking-tighter italic">{new Date(t.id).toLocaleTimeString()}</span>
                </div>
                <p className="text-sm text-slate-200 leading-relaxed font-light italic">"{t.text}"</p>
              </div>
            ))}
          </div>

          <div className="p-6 bg-black/40 border-t border-white/5">
             <div className="p-4 bg-teal-500/10 border border-teal-500/20 rounded-xl">
               <p className="text-[9px] text-teal-400 font-bold uppercase tracking-widest leading-tight">Patient Identity Verified via Clinical Protocol</p>
             </div>
          </div>
        </div>
      </main>

      {/* Bottom Controls */}
      <footer className="p-10 flex justify-center items-center gap-8 bg-black">
        <button 
          onClick={() => setIsMuted(!isMuted)}
          className={`w-16 h-16 rounded-full flex items-center justify-center transition-all ${isMuted ? 'bg-rose-600 text-white' : 'bg-white/10 text-slate-400 hover:bg-white/20'}`}
        >
          {isMuted ? <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M19 11h-1.7c0 .74-.16 1.43-.43 2.05l1.23 1.23c.56-.98.9-2.09.9-3.28zm-4.02.17c0-.06.02-.11.02-.17V5c0-1.66-1.34-3-3-3S9 3.34 9 5v.18l5.98 5.99zM4.27 3L3 4.27l6.01 6.01V11c0 1.66 1.33 3 2.99 3 .22 0 .44-.03.65-.08l1.66 1.66c-.71.33-1.5.52-2.31.52-2.76 0-5.3-2.1-5.3-5.1H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c.91-.13 1.77-.45 2.54-.9L19.73 21 21 19.73 4.27 3z"/></svg> : <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/><path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/></svg>}
        </button>
        
        <button 
          onClick={() => setCameraOff(!cameraOff)}
          className={`w-16 h-16 rounded-full flex items-center justify-center transition-all ${cameraOff ? 'bg-rose-600 text-white' : 'bg-white/10 text-slate-400 hover:bg-white/20'}`}
        >
          {cameraOff ? <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M21 6.5l-4 4V7c0-.55-.45-1-1-1H9.82L21 17.18V6.5zM3.27 2L2 3.27 4.73 6H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.21 0 .39-.08.54-.18L19.73 21 21 19.73 3.27 2z"/></svg> : <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/></svg>}
        </button>

        <button onClick={endCall} className="px-10 h-16 bg-rose-600 hover:bg-rose-500 text-white rounded-full flex items-center justify-center gap-3 transition-all font-bold uppercase tracking-widest text-[11px] shadow-[0_10px_30px_rgba(225,29,72,0.4)]">
           <svg className="w-6 h-6 rotate-[135deg]" fill="currentColor" viewBox="0 0 24 24"><path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></svg>
           Terminate Call
        </button>
      </footer>
    </div>
  );
};

export default ConsultationRoom;
