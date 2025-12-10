import React, { useState } from 'react';
import { KeyRound, Check } from 'lucide-react';

interface ApiKeyModalProps {
  onSetApiKey: (key: string) => void;
}

const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ onSetApiKey }) => {
  const [key, setKey] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (key.trim()) {
      onSetApiKey(key.trim());
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-8 max-w-md w-full text-center animate-fade-in">
        <div className="mx-auto mb-6 w-16 h-16 rounded-full bg-indigo-600/20 flex items-center justify-center border-2 border-indigo-500">
          <KeyRound className="w-8 h-8 text-indigo-400" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">Enter Your Gemini API Key</h2>
        <p className="text-slate-400 mb-6">
          To use this application, please provide your Google AI Studio API key. Your key is not stored or sent anywhere else.
        </p>
        <form onSubmit={handleSubmit}>
          <input
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="Enter your API key here..."
            className="w-full bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors mb-4"
            autoFocus
          />
          <button
            type="submit"
            disabled={!key.trim()}
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-lg transition-all disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <Check className="w-5 h-5" />
            Save and Continue
          </button>
        </form>
         <p className="text-xs text-slate-500 mt-4">
          Don't have a key? Get one from {' '}
          <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline">
            Google AI Studio
          </a>.
        </p>
      </div>
      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-fade-in {
          animation: fade-in 0.3s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default ApiKeyModal;
