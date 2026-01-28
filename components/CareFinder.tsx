
import React, { useState } from 'react';
import { findNearbyProviders } from '../services/geminiService';

const CareFinder = () => {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<{ text?: string; chunks?: any[]; type?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleLocate = () => {
    setLoading(true);
    setError(null);
    setResults(null);
    
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser");
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const data = await findNearbyProviders(latitude, longitude);
          setResults(data);
        } catch (err: any) {
          console.error(err);
          setError(err.message || "Unable to retrieve provider network data.");
        } finally {
          setLoading(false);
        }
      },
      (geoError) => {
        console.error(geoError);
        setError("Location access denied. Please enable permissions to find care.");
        setLoading(false);
      },
      { timeout: 10000 }
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-12 animate-in fade-in zoom-in-95 duration-700">
      <header className="mb-12 text-center">
        <span className="mono-data text-[10px] text-teal-500 uppercase tracking-[0.4em] font-bold">Geospatial Care Network</span>
        <h2 className="serif-heading text-5xl text-white mt-2 italic">Locate Available Physicians</h2>
      </header>

      {!results && !loading && (
         <div className="flex flex-col items-center justify-center py-20 bg-white/5 border border-white/10 rounded-[3rem] text-center space-y-8">
            <div className="w-32 h-32 bg-teal-500/10 rounded-full flex items-center justify-center animate-pulse border border-teal-500/20">
              <svg className="w-12 h-12 text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            </div>
            <div>
              <p className="text-xl text-white font-light italic">Ready to scan your local grid.</p>
              <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-2">Requires Secure Location Access</p>
            </div>
            <button onClick={handleLocate} className="px-12 py-5 bg-teal-600 rounded-full font-bold uppercase tracking-[0.2em] text-xs text-white hover:bg-teal-500 shadow-[0_0_40px_rgba(20,184,166,0.3)] transition-all">
              Initiate Provider Scan
            </button>
            {error && <p className="text-rose-500 text-xs uppercase tracking-widest font-bold mt-4 animate-bounce">{error}</p>}
         </div>
      )}

      {loading && (
        <div className="flex flex-col items-center justify-center py-32 space-y-6">
           <div className="flex gap-2">
             <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce"></div>
             <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce delay-100"></div>
             <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce delay-200"></div>
           </div>
           <p className="mono-data text-[10px] text-teal-500 uppercase tracking-widest font-bold">Triangulating Medical Facilities...</p>
        </div>
      )}

      {results && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="bg-white/5 border border-white/10 rounded-[2.5rem] p-10 h-fit">
            <h3 className="serif-heading text-3xl text-white mb-6 italic">Network Summary</h3>
            <div className="prose prose-invert prose-sm text-slate-300 leading-relaxed font-light">
               {results.text?.split('\n').map((line, i) => <p key={i} className="mb-2">{line}</p>)}
            </div>
          </div>

          <div className="space-y-4">
             <h3 className="text-[10px] uppercase tracking-[0.3em] text-slate-500 font-bold mb-4 ml-2">Detected Signals ({results.chunks?.length || 0})</h3>
             
             {results.chunks?.length === 0 && (
                <div className="p-6 bg-rose-500/10 border border-rose-500/20 rounded-3xl text-center">
                   <p className="text-[10px] text-rose-400 uppercase tracking-widest font-bold">No verified locations found in this sector.</p>
                </div>
             )}

             {results.chunks?.map((chunk, idx) => {
                const isMap = results.type === 'maps' && chunk.maps;
                const isWeb = results.type === 'web' && chunk.web;
                
                if (!isMap && !isWeb) return null;
                
                const uri = isMap ? chunk.maps.uri : chunk.web.uri;
                const title = isMap ? chunk.maps.title : chunk.web.title;
                const subType = isMap ? 'Verified Medical Facility' : 'Web Resource';

                return (
                  <a 
                    key={idx}
                    href={uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block group bg-slate-900 border border-white/10 rounded-3xl p-6 hover:bg-slate-800 hover:border-teal-500/50 transition-all duration-500 relative overflow-hidden"
                  >
                     <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                       <svg className="w-24 h-24 text-teal-500" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>
                     </div>
                     <div className="relative z-10">
                       <h4 className="serif-heading text-xl text-white group-hover:text-teal-400 transition-colors italic mb-1">{title}</h4>
                       <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-4">{subType}</p>
                       <div className="inline-flex items-center gap-2 px-4 py-2 bg-teal-500/10 rounded-full border border-teal-500/20 text-[9px] font-bold text-teal-400 uppercase tracking-wider group-hover:bg-teal-500 group-hover:text-white transition-colors">
                          <span>{isMap ? 'Navigate' : 'Visit Source'}</span>
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                       </div>
                     </div>
                  </a>
                );
             })}
          </div>
        </div>
      )}
      
      {results && (
        <div className="mt-12 text-center">
           <button onClick={() => setResults(null)} className="text-[10px] text-slate-500 uppercase tracking-widest hover:text-white transition-colors">Clear Map Data</button>
        </div>
      )}
    </div>
  );
};

export default CareFinder;
