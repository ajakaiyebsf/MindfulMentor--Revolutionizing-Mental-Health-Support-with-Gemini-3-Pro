import React, { useState, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Camera, Upload, RefreshCw, CheckCircle } from 'lucide-react';

interface MoodScannerProps {
  onBack: () => void;
}

const MoodScanner: React.FC<MoodScannerProps> = ({ onBack }) => {
  const [image, setImage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setImage(base64String);
        analyzeImage(base64String);
      };
      reader.readAsDataURL(file);
    }
  };

  const analyzeImage = async (base64Image: string) => {
    setLoading(true);
    setAnalysis(null);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      // Clean base64 string
      const data = base64Image.split(',')[1];
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image', // Good balance for image analysis
        contents: {
            parts: [
                { inlineData: { mimeType: 'image/jpeg', data: data } },
                { text: "Analyze the mood of this image. If it's a person, describe their expression and potential emotional state. If it's a scene, describe the atmosphere and 'vibe'. Keep it supportive and insightful." }
            ]
        }
      });
      
      setAnalysis(response.text || "Could not analyze image.");
    } catch (error) {
      console.error(error);
      setAnalysis("Error analyzing image. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setImage(null);
    setAnalysis(null);
  };

  return (
    <div className="h-full flex flex-col p-6 animate-in slide-in-from-right duration-500 overflow-y-auto glass-scroll">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-light text-mind-calm tracking-wide flex items-center gap-2">
          <Camera className="w-6 h-6" />
          Mood Scanner
        </h2>
        <button onClick={onBack} className="text-slate-400 hover:text-white transition-colors">Close</button>
      </div>

      {!image ? (
        <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-slate-700 rounded-2xl bg-slate-900/30 p-10 gap-6">
          <div className="w-20 h-20 bg-mind-calm/10 rounded-full flex items-center justify-center text-mind-calm mb-4">
            <Camera className="w-10 h-10" />
          </div>
          <p className="text-slate-400 text-center max-w-sm">
            Take a selfie or upload a photo of your environment to analyze the emotional vibe.
          </p>
          <div className="flex gap-4">
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="px-6 py-3 bg-mind-calm text-slate-900 rounded-xl font-semibold hover:bg-mind-calm/90 transition-all flex items-center gap-2"
            >
              <Upload className="w-5 h-5" />
              Upload / Capture
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*" 
              capture="user" // Favors camera on mobile
              onChange={handleFileUpload}
            />
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-slate-700/50">
             <img src={image} alt="Uploaded" className="w-full max-h-80 object-cover" />
             <button 
               onClick={reset}
               className="absolute top-4 right-4 bg-black/50 p-2 rounded-full text-white hover:bg-black/70 backdrop-blur-md"
             >
               <RefreshCw className="w-5 h-5" />
             </button>
          </div>

          <div className="bg-mind-card rounded-2xl p-6 shadow-lg border border-slate-700/50">
            <h3 className="text-lg font-medium text-mind-calm mb-4 flex items-center gap-2">
              {loading ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  Analyzing Vibe...
                </>
              ) : (
                <>
                  <CheckCircle className="w-5 h-5" />
                  Analysis Result
                </>
              )}
            </h3>
            
            <div className="prose prose-invert prose-sm max-w-none text-slate-300">
               {loading ? (
                 <div className="space-y-3 animate-pulse">
                   <div className="h-4 bg-slate-700 rounded w-3/4"></div>
                   <div className="h-4 bg-slate-700 rounded w-1/2"></div>
                   <div className="h-4 bg-slate-700 rounded w-full"></div>
                 </div>
               ) : (
                 <p className="leading-relaxed whitespace-pre-wrap">
                   {analysis}
                 </p>
               )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MoodScanner;