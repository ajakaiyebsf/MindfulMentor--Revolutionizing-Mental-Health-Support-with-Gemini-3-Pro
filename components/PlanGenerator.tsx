import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { BrainCircuit, Send, Sparkles, BookOpen, Layers } from 'lucide-react';
import { PlanStep, PersonalizedPlan } from '../types';

interface PlanGeneratorProps {
  onBack: () => void;
}

const PlanGenerator: React.FC<PlanGeneratorProps> = ({ onBack }) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<PersonalizedPlan | null>(null);
  const [annotationMode, setAnnotationMode] = useState(false);

  const generatePlan = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setPlan(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview', // High intelligence for reasoning
        contents: input,
        config: {
          systemInstruction: "You are an expert mental health strategist. Create a personalized, actionable plan based on the user's input. Reason deeply about their underlying needs.",
          thinkingConfig: { thinkingBudget: 1024 }, // Enable reasoning/thinking
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING, description: "A compassionate summary of the situation." },
              emotionalState: { type: Type.STRING, description: "Detected emotional state." },
              steps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    duration: { type: Type.STRING },
                    difficulty: { type: Type.STRING, enum: ['Easy', 'Medium', 'Hard'] }
                  }
                }
              }
            }
          }
        }
      });

      const json = JSON.parse(response.text || "{}");
      setPlan(json as PersonalizedPlan);

    } catch (e) {
      console.error(e);
      // Handle error gracefully
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full flex flex-col p-6 animate-in slide-in-from-bottom duration-500 overflow-hidden">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-light text-mind-accent tracking-wide flex items-center gap-2">
          <BrainCircuit className="w-6 h-6" />
          Reasoning Plan
        </h2>
        <button onClick={onBack} className="text-slate-400 hover:text-white transition-colors">Close</button>
      </div>

      {!plan ? (
        <div className="flex-1 flex flex-col justify-center max-w-2xl mx-auto w-full">
           <div className="mb-8 text-center">
             <h3 className="text-xl text-white mb-2">What's weighing on you?</h3>
             <p className="text-slate-400">I'll use deep reasoning to create a step-by-step path forward.</p>
           </div>
           
           <div className="relative">
             <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="I'm feeling overwhelmed by work and I can't sleep..."
                className="w-full bg-mind-card/50 border border-slate-700 rounded-2xl p-4 text-white placeholder-slate-500 focus:outline-none focus:border-mind-accent focus:ring-1 focus:ring-mind-accent h-40 resize-none transition-all"
             />
             <button
                onClick={generatePlan}
                disabled={loading || !input}
                className="absolute bottom-4 right-4 p-2 bg-mind-accent text-white rounded-xl disabled:opacity-50 hover:bg-mind-accent/90 transition-all"
             >
                {loading ? <Sparkles className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
             </button>
           </div>
           
           {loading && (
             <div className="mt-8 text-center text-mind-accent animate-pulse">
               Thinking deeply about your situation...
             </div>
           )}
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto glass-scroll pr-2">
          
          <div className="flex justify-between items-start mb-6">
            <div>
              <h3 className="text-3xl font-bold text-white mb-1">Your Path Forward</h3>
              <p className="text-mind-accent uppercase tracking-wider text-xs font-bold">{plan.emotionalState}</p>
            </div>
            <button 
               onClick={() => setAnnotationMode(!annotationMode)}
               className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-all border ${annotationMode ? 'bg-mind-accent text-white border-mind-accent' : 'bg-transparent text-slate-400 border-slate-600'}`}
            >
               <Layers className="w-4 h-4" />
               Annotation Mode
            </button>
          </div>

          <div className="bg-mind-card/30 border border-slate-700/50 p-6 rounded-2xl mb-8">
            <p className="text-lg text-slate-200 leading-relaxed italic">"{plan.summary}"</p>
          </div>

          <div className="space-y-6">
            {plan.steps?.map((step, idx) => (
              <div key={idx} className="relative group">
                {/* Connector Line */}
                {idx !== plan.steps.length - 1 && (
                  <div className="absolute left-6 top-16 bottom-[-24px] w-0.5 bg-slate-700 group-hover:bg-mind-accent/50 transition-colors"></div>
                )}
                
                <div className="flex gap-4">
                  <div className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg border-2 ${annotationMode ? 'bg-mind-accent border-mind-accent text-white' : 'bg-slate-800 border-slate-700 text-slate-400'} transition-all z-10`}>
                    {idx + 1}
                  </div>
                  <div className="flex-1 bg-mind-card p-5 rounded-xl border border-slate-700/50 hover:border-mind-accent/30 transition-all">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="text-xl font-semibold text-white">{step.title}</h4>
                      <span className={`text-xs px-2 py-1 rounded-md border ${
                        step.difficulty === 'Easy' ? 'border-green-500/30 text-green-400' :
                        step.difficulty === 'Medium' ? 'border-yellow-500/30 text-yellow-400' :
                        'border-red-500/30 text-red-400'
                      }`}>
                        {step.difficulty}
                      </span>
                    </div>
                    <p className="text-slate-400 mb-3">{step.description}</p>
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <BookOpen className="w-4 h-4" />
                      <span>{step.duration}</span>
                    </div>

                    {/* Annotation Mode Extras */}
                    {annotationMode && (
                      <div className="mt-4 pt-4 border-t border-slate-700/50 animate-in fade-in slide-in-from-top-2">
                        <div className="text-xs text-mind-accent font-mono mb-1">AI ANNOTATION</div>
                        <p className="text-sm text-slate-300">
                          <span className="font-semibold text-mind-primary">Why this works:</span> This step directly targets the {plan.emotionalState.toLowerCase()} response by engaging the parasympathetic nervous system through controlled action.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button 
             onClick={() => setPlan(null)}
             className="mt-12 w-full py-4 text-slate-500 hover:text-white transition-colors"
          >
            Start Over
          </button>
        </div>
      )}
    </div>
  );
};

export default PlanGenerator;