import React from 'react';
import { BookOpen, ScanEye, ScrollText, KeyRound } from 'lucide-react';
import { ModelId } from '../types';

interface HeaderProps {
  analysisModel: ModelId;
  onAnalysisModelChange: (model: ModelId) => void;
  scriptModel: ModelId;
  onScriptModelChange: (model: ModelId) => void;
  disabled?: boolean;
  
  // Progress Stats
  analysisProgress: { done: number; total: number };
  scriptProgress: { done: number; total: number };

  // API Key handler
  onChangeApiKey: () => void;
}

const Header: React.FC<HeaderProps> = ({ 
  analysisModel, 
  onAnalysisModelChange, 
  scriptModel, 
  onScriptModelChange, 
  disabled,
  analysisProgress,
  scriptProgress,
  onChangeApiKey
}) => {
  return (
    <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-50 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-auto md:h-20 py-3 md:py-0 flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Logo & Title */}
        <div className="flex items-center space-x-3 w-full md:w-auto justify-between md:justify-start">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-lg shadow-lg shadow-indigo-500/20">
                <BookOpen className="w-6 h-6 text-white" />
            </div>
            <div>
                <h1 className="text-xl font-bold text-white tracking-tight leading-none">
                Manga Recap <span className="text-indigo-400">AI</span>
                </h1>
                <p className="text-[10px] text-slate-400 font-medium tracking-wide uppercase mt-0.5">Automated Storytelling</p>
            </div>
          </div>
          
          {/* Mobile Stats (Visible only on small screens) */}
          <div className="flex md:hidden gap-2 text-[10px] font-mono">
             <div className="bg-slate-800 px-2 py-1 rounded text-indigo-300 border border-slate-700">
               IMG: {analysisProgress.done}/{analysisProgress.total}
             </div>
             <div className="bg-slate-800 px-2 py-1 rounded text-emerald-300 border border-slate-700">
               TXT: {scriptProgress.done}/{scriptProgress.total}
             </div>
          </div>
        </div>
        
        {/* Controls & Status - Desktop */}
        <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
            
          {/* Analysis Status & Selector */}
          <div className="flex flex-col gap-1 w-full sm:w-auto">
             <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wider text-slate-400 px-1">
                <span className="flex items-center gap-1"><ScanEye className="w-3 h-3" /> Analysis</span>
                <span className={analysisProgress.done === analysisProgress.total && analysisProgress.total > 0 ? "text-green-400" : "text-indigo-400"}>
                    {analysisProgress.done} / {analysisProgress.total} Done
                </span>
             </div>
             <div className="flex items-center bg-slate-800 p-1 rounded-lg border border-slate-700">
                <select
                value={analysisModel}
                onChange={(e) => onAnalysisModelChange(e.target.value as ModelId)}
                disabled={disabled}
                className={`
                    bg-transparent border-0 text-indigo-100 text-xs font-medium rounded focus:ring-0 w-full sm:w-40 py-1.5 pl-2
                    ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:text-white'}
                `}
                >
                <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
                <option value="gemini-3-pro-preview">Gemini 2.5 Pro</option>
                </select>
             </div>
          </div>

          {/* Divider */}
          <div className="hidden sm:block w-px h-8 bg-slate-700 mx-2"></div>

          {/* Script Status & Selector */}
          <div className="flex flex-col gap-1 w-full sm:w-auto">
             <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wider text-slate-400 px-1">
                <span className="flex items-center gap-1"><ScrollText className="w-3 h-3" /> Scripting</span>
                <span className={scriptProgress.done === scriptProgress.total && scriptProgress.total > 0 ? "text-green-400" : "text-emerald-400"}>
                    {scriptProgress.done} / {scriptProgress.total} Done
                </span>
             </div>
             <div className="flex items-center bg-slate-800 p-1 rounded-lg border border-slate-700">
                <select
                value={scriptModel}
                onChange={(e) => onScriptModelChange(e.target.value as ModelId)}
                disabled={disabled}
                className={`
                    bg-transparent border-0 text-emerald-100 text-xs font-medium rounded focus:ring-0 w-full sm:w-40 py-1.5 pl-2
                    ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:text-white'}
                `}
                >
                <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
                <option value="gemini-3-pro-preview">Gemini 2.5 Pro</option>
                </select>
             </div>
          </div>
          
          {/* API Key Button */}
          <button
              onClick={onChangeApiKey}
              disabled={disabled}
              className="p-2.5 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 text-slate-400 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed ml-2"
              title="Change API Key"
          >
              <KeyRound className="w-5 h-5" />
          </button>

        </div>
      </div>
    </header>
  );
};

export default Header;
