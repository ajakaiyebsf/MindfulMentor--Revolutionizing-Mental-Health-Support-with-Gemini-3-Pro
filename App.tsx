import React, { useState } from 'react';
import { AppMode } from './types';
import LiveTherapist from './components/LiveTherapist';
import MoodScanner from './components/MoodScanner';
import PlanGenerator from './components/PlanGenerator';
import { Mic, Camera, BrainCircuit, Activity } from 'lucide-react';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.HOME);

  const renderContent = () => {
    switch (mode) {
      case AppMode.THERAPY:
        return <LiveTherapist onExit={() => setMode(AppMode.HOME)} />;
      case AppMode.MOOD:
        return <MoodScanner onBack={() => setMode(AppMode.HOME)} />;
      case AppMode.PLAN:
        return <PlanGenerator onBack={() => setMode(AppMode.HOME)} />;
      default:
        return (
          <div className="h-full flex flex-col items-center justify-center p-6 animate-in fade-in duration-500">
            <div className="text-center mb-12">
              <div className="inline-flex p-4 rounded-full bg-gradient-to-tr from-mind-primary to-mind-accent mb-6 shadow-2xl shadow-mind-primary/20">
                <Activity className="w-12 h-12 text-white" />
              </div>
              <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400 mb-2">
                MindFlow
              </h1>
              <p className="text-slate-400 max-w-xs mx-auto">
                Your AI-powered sanctuary for mental clarity and emotional balance.
              </p>
            </div>

            <div className="grid gap-4 w-full max-w-md">
              <button
                onClick={() => setMode(AppMode.THERAPY)}
                className="group relative overflow-hidden p-6 rounded-2xl bg-mind-card border border-slate-700/50 hover:border-mind-primary/50 transition-all shadow-lg hover:shadow-mind-primary/10"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-mind-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="flex items-center gap-4 relative z-10">
                  <div className="p-3 rounded-full bg-mind-primary/20 text-mind-primary">
                    <Mic className="w-6 h-6" />
                  </div>
                  <div className="text-left">
                    <h3 className="text-lg font-semibold text-white">Voice Therapy</h3>
                    <p className="text-sm text-slate-400">Talk it out with an empathetic AI.</p>
                  </div>
                </div>
              </button>

              <button
                onClick={() => setMode(AppMode.MOOD)}
                className="group relative overflow-hidden p-6 rounded-2xl bg-mind-card border border-slate-700/50 hover:border-mind-calm/50 transition-all shadow-lg hover:shadow-mind-calm/10"
              >
                 <div className="absolute inset-0 bg-gradient-to-r from-mind-calm/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="flex items-center gap-4 relative z-10">
                  <div className="p-3 rounded-full bg-mind-calm/20 text-mind-calm">
                    <Camera className="w-6 h-6" />
                  </div>
                  <div className="text-left">
                    <h3 className="text-lg font-semibold text-white">Mood Scanner</h3>
                    <p className="text-sm text-slate-400">Analyze your environment & vibe.</p>
                  </div>
                </div>
              </button>

              <button
                onClick={() => setMode(AppMode.PLAN)}
                className="group relative overflow-hidden p-6 rounded-2xl bg-mind-card border border-slate-700/50 hover:border-mind-accent/50 transition-all shadow-lg hover:shadow-mind-accent/10"
              >
                 <div className="absolute inset-0 bg-gradient-to-r from-mind-accent/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="flex items-center gap-4 relative z-10">
                  <div className="p-3 rounded-full bg-mind-accent/20 text-mind-accent">
                    <BrainCircuit className="w-6 h-6" />
                  </div>
                  <div className="text-left">
                    <h3 className="text-lg font-semibold text-white">Reasoning Plan</h3>
                    <p className="text-sm text-slate-400">Deep strategies for personal growth.</p>
                  </div>
                </div>
              </button>
            </div>

            <footer className="absolute bottom-6 text-xs text-slate-600">
              Powered by Gemini 2.5 Flash & 3.0 Pro
            </footer>
          </div>
        );
    }
  };

  return (
    <div className="bg-mind-bg min-h-screen text-white relative overflow-hidden">
       {/* Ambient Background Gradient */}
       <div className="absolute top-[-20%] left-[-20%] w-[140%] h-[140%] bg-gradient-to-br from-mind-primary/5 via-mind-bg to-mind-accent/5 pointer-events-none" />
       
       <main className="relative z-10 h-screen w-full max-w-lg mx-auto md:border-x md:border-slate-800 bg-mind-bg/50 backdrop-blur-sm">
         {renderContent()}
       </main>
    </div>
  );
};

export default App;