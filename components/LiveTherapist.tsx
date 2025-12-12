import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { ConnectionState } from '../types';
import { createPcmBlob, decodeAudioData, base64ToUint8Array } from '../services/audioUtils';
import Visualizer from './Visualizer';
import { Mic, MicOff, X, Activity } from 'lucide-react';

interface LiveTherapistProps {
  onExit: () => void;
}

const LiveTherapist: React.FC<LiveTherapistProps> = ({ onExit }) => {
  const [connectionState, setConnectionState] = useState<ConnectionState>(ConnectionState.DISCONNECTED);
  const [error, setError] = useState<string | null>(null);
  const [transcription, setTranscription] = useState<string>('');
  
  // Audio Contexts
  const inputContextRef = useRef<AudioContext | null>(null);
  const outputContextRef = useRef<AudioContext | null>(null);
  
  // Nodes
  const inputAnalyserRef = useRef<AnalyserNode | null>(null);
  const outputAnalyserRef = useRef<AnalyserNode | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  
  // Playback state
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  
  // Session
  const sessionRef = useRef<any>(null); // To hold the live session object
  const sessionPromiseRef = useRef<Promise<any> | null>(null);

  const cleanup = useCallback(() => {
    // Stop all audio sources
    sourcesRef.current.forEach(source => {
      try { source.stop(); } catch (e) {}
    });
    sourcesRef.current.clear();

    // Disconnect nodes
    scriptProcessorRef.current?.disconnect();
    sourceRef.current?.disconnect();
    
    // Close contexts
    inputContextRef.current?.close();
    outputContextRef.current?.close();
    
    // Reset refs
    inputContextRef.current = null;
    outputContextRef.current = null;
    nextStartTimeRef.current = 0;
    
    // Close session
    if (sessionRef.current) {
      // Assuming close method exists or just dropping reference
      sessionRef.current.close(); 
    }
    
    setConnectionState(ConnectionState.DISCONNECTED);
  }, []);

  useEffect(() => {
    return cleanup;
  }, [cleanup]);

  const startSession = async () => {
    try {
      setConnectionState(ConnectionState.CONNECTING);
      setError(null);

      // Initialize Audio Contexts
      const InputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const OutputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      inputContextRef.current = InputCtx;
      outputContextRef.current = OutputCtx;

      // Analysers for Visualizers
      const inAnalyser = InputCtx.createAnalyser();
      inAnalyser.fftSize = 256;
      inputAnalyserRef.current = inAnalyser;

      const outAnalyser = OutputCtx.createAnalyser();
      outAnalyser.fftSize = 256;
      outputAnalyserRef.current = outAnalyser;

      // Microphone
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const source = InputCtx.createMediaStreamSource(stream);
      sourceRef.current = source;

      // Input Processing (ScriptProcessor as worklet fallback for now)
      const processor = InputCtx.createScriptProcessor(4096, 1, 1);
      scriptProcessorRef.current = processor;

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

      // Connect to Live API
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            console.log('Session Opened');
            setConnectionState(ConnectionState.CONNECTED);
            
            // Start Audio Flow
            source.connect(inAnalyser);
            inAnalyser.connect(processor);
            processor.connect(InputCtx.destination); // Required for script processor to fire

            processor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createPcmBlob(inputData);
              
              if (sessionPromiseRef.current) {
                sessionPromiseRef.current.then(session => {
                  session.sendRealtimeInput({ media: pcmBlob });
                });
              }
            };
          },
          onmessage: async (message: LiveServerMessage) => {
            // Handle Audio Output
            const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio && outputContextRef.current) {
              const ctx = outputContextRef.current;
              
              // Ensure gapless playback
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
              
              const audioBuffer = await decodeAudioData(
                base64ToUint8Array(base64Audio),
                ctx,
                24000,
                1
              );

              const bufferSource = ctx.createBufferSource();
              bufferSource.buffer = audioBuffer;
              bufferSource.connect(outAnalyser);
              outAnalyser.connect(ctx.destination);
              
              bufferSource.addEventListener('ended', () => {
                sourcesRef.current.delete(bufferSource);
              });
              
              bufferSource.start(nextStartTimeRef.current);
              sourcesRef.current.add(bufferSource);
              
              nextStartTimeRef.current += audioBuffer.duration;
            }

            // Handle Interruption
            if (message.serverContent?.interrupted) {
              console.log('Interrupted');
              sourcesRef.current.forEach(s => s.stop());
              sourcesRef.current.clear();
              if (outputContextRef.current) {
                nextStartTimeRef.current = outputContextRef.current.currentTime; // Reset timing
              }
              setTranscription('(Interrupted)');
            }

            // Handle Transcription (Optional Vibe Coding: Analysis of text)
            const modelText = message.serverContent?.modelTurn?.parts?.[0]?.text;
            if (modelText) {
                setTranscription(modelText);
            }
          },
          onclose: () => {
            console.log('Session Closed');
            setConnectionState(ConnectionState.DISCONNECTED);
          },
          onerror: (e) => {
            console.error('Session Error', e);
            setError('Connection error. Please try again.');
            setConnectionState(ConnectionState.ERROR);
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } } // Soothing voice
          },
          systemInstruction: `You are a compassionate, empathetic, and highly skilled mental health therapist. 
          Your goal is to listen, provide validation, and offer gentle guidance. 
          Keep your responses concise but warm. Use a calm, reassuring tone. 
          If the user is silent, gently check in.`,
        }
      });

      sessionPromiseRef.current = sessionPromise;
      sessionRef.current = await sessionPromise;

    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to initialize audio session");
      setConnectionState(ConnectionState.ERROR);
    }
  };

  const handleToggleSession = () => {
    if (connectionState === ConnectionState.CONNECTED || connectionState === ConnectionState.CONNECTING) {
      cleanup();
    } else {
      startSession();
    }
  };

  return (
    <div className="flex flex-col h-full items-center justify-between p-6 animate-in fade-in duration-500">
      
      {/* Header */}
      <div className="w-full flex justify-between items-center mb-8">
        <h2 className="text-2xl font-light text-mind-primary tracking-wide flex items-center gap-2">
          <Activity className="w-6 h-6" />
          Live Therapy
        </h2>
        <button 
          onClick={onExit}
          className="p-2 rounded-full hover:bg-white/10 transition-colors"
        >
          <X className="w-6 h-6 text-slate-400" />
        </button>
      </div>

      {/* Visualizers */}
      <div className="flex-1 w-full max-w-2xl flex flex-col gap-6 justify-center">
        
        <div className="relative">
          <div className="absolute -top-8 left-0 text-sm text-mind-primary font-medium uppercase tracking-wider">
            You
          </div>
          <Visualizer 
            analyser={inputAnalyserRef.current} 
            isActive={connectionState === ConnectionState.CONNECTED}
            color="#38bdf8" 
          />
        </div>

        <div className="relative">
          <div className="absolute -top-8 left-0 text-sm text-mind-accent font-medium uppercase tracking-wider">
            Therapist (AI)
          </div>
          <Visualizer 
            analyser={outputAnalyserRef.current} 
            isActive={connectionState === ConnectionState.CONNECTED}
            color="#818cf8" 
          />
        </div>

        <div className="mt-8 text-center min-h-[60px]">
          {transcription && (
             <p className="text-slate-400 italic text-lg animate-pulse">"{transcription}"</p>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="w-full flex flex-col items-center gap-4 mt-8">
        {error && (
          <div className="text-red-400 bg-red-900/20 px-4 py-2 rounded-lg text-sm mb-4">
            {error}
          </div>
        )}

        <button
          onClick={handleToggleSession}
          className={`
            relative w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 shadow-xl
            ${connectionState === ConnectionState.CONNECTED 
              ? 'bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/50' 
              : 'bg-mind-primary/20 hover:bg-mind-primary/30 text-mind-primary border border-mind-primary/50'
            }
          `}
        >
           {connectionState === ConnectionState.CONNECTING ? (
             <div className="w-8 h-8 border-2 border-current border-t-transparent rounded-full animate-spin" />
           ) : connectionState === ConnectionState.CONNECTED ? (
             <>
                <span className="absolute w-full h-full rounded-full animate-ping bg-red-500/20 opacity-75"></span>
                <MicOff className="w-8 h-8 relative z-10" />
             </>
           ) : (
             <Mic className="w-8 h-8" />
           )}
        </button>
        
        <p className="text-slate-500 text-sm">
          {connectionState === ConnectionState.CONNECTED 
            ? 'Tap to end session' 
            : connectionState === ConnectionState.CONNECTING 
              ? 'Connecting...' 
              : 'Tap to start speaking'}
        </p>
      </div>
    </div>
  );
};

export default LiveTherapist;