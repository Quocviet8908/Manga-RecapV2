import React, { useMemo, useState, useEffect } from 'react';
import { PageAnalysis } from '../types';
import { Download, FileText, Wand2, RefreshCw, AlertTriangle, Users, PencilLine } from 'lucide-react';
import { downloadCSV, downloadTextFile } from '../utils';

interface ScriptResultProps {
  pages: PageAnalysis[];
  onGenerate: () => void;
  onRetryScript: (pageId: string) => void;
  onCharacterRename: (originalName: string, newName: string) => void;
  isGenerating: boolean;
  canGenerate: boolean;
}

const ScriptResult: React.FC<ScriptResultProps> = ({ 
  pages, 
  onGenerate, 
  onRetryScript,
  onCharacterRename,
  isGenerating, 
  canGenerate 
}) => {

  // Aggregate characters for the Character Map Table
  const uniqueCharacters = useMemo(() => {
    const charsMap = new Map<string, { name: string, description: string, customName?: string, pages: Set<string> }>();
    
    pages.forEach(page => {
        if (page.detectedCharacters) {
            page.detectedCharacters.forEach(char => {
                const key = char.name.toLowerCase();
                if (!charsMap.has(key)) {
                    charsMap.set(key, { 
                        name: char.name, 
                        description: char.description, 
                        customName: char.customName,
                        pages: new Set([page.fileName]) 
                    });
                } else {
                    const existing = charsMap.get(key);
                    if (existing) {
                         existing.pages.add(page.fileName);
                         // If customName exists in any instance, make sure we reflect it
                         if (char.customName && !existing.customName) {
                             existing.customName = char.customName;
                         }
                    }
                }
            });
        }
    });

    return Array.from(charsMap.values());
  }, [pages]);
  
  const getExportFilename = () => {
    if (pages.length === 0) return 'manga_recap_final_script';
    const first = pages[0].fileName.replace(/\.[^/.]+$/, ""); 
    const last = pages[pages.length - 1].fileName.replace(/\.[^/.]+$/, "");
    if (pages.length === 1) return `${first}_Script`;
    return `${first} - ${last}_Script`;
  };

  const handleExport = () => {
    const exportData: Array<{ header: string; content: string }> = [];

    pages.forEach(page => {
      if (page.status === 'done' && page.scriptStatus === 'done' && page.script) {
        exportData.push({
          header: `${page.fileName}`,
          content: page.script
        });
      }
    });

    if (exportData.length === 0) {
        alert("No scripts generated yet.");
        return;
    }

    downloadCSV(exportData, `${getExportFilename()}.csv`);
  };

  const handleExportTxt = () => {
      const lines = pages
        .filter(p => p.status === 'done' && p.scriptStatus === 'done' && p.script)
        .map(page => {
            const flatScript = (page.script || '').replace(/[\r\n]+/g, ' ');
            return `${page.fileName}; ${flatScript}`;
        });

      if (lines.length > 0) {
          downloadTextFile(lines.join('\n'), `${getExportFilename()}.txt`);
      } else {
          alert("No scripts generated yet.");
      }
  };

  const hasScripts = pages.some(p => p.scriptStatus === 'done');

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl shadow-xl flex flex-col h-full sticky top-24 max-h-[calc(100vh-8rem)]">
      {/* Fixed Header Section */}
      <div className="flex flex-col border-b border-slate-700 bg-slate-900/50 z-10 shrink-0">
        <div className="p-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-400" />
            Final Script
          </h2>
          {hasScripts && (
            <div className="flex gap-2">
                <button
                onClick={handleExport}
                className="flex items-center gap-2 bg-green-600 hover:bg-green-500 text-white text-sm font-medium px-3 py-1.5 rounded-lg transition-colors"
                >
                <Download className="w-4 h-4" />
                Excel
                </button>
                <button
                onClick={handleExportTxt}
                className="flex items-center gap-2 bg-green-600 hover:bg-green-500 text-white text-sm font-medium px-3 py-1.5 rounded-lg transition-colors"
                >
                <FileText className="w-4 h-4" />
                TXT
                </button>
            </div>
          )}
        </div>

        {/* Action Bar */}
        <div className="px-4 pb-4">
          <button
            onClick={onGenerate}
            disabled={!canGenerate || isGenerating}
            className={`
              w-full py-3 px-4 rounded-lg font-semibold flex items-center justify-center gap-2
              transition-all duration-300 shadow-lg border border-transparent
              ${!canGenerate || isGenerating
                ? 'bg-slate-700 text-slate-400 cursor-not-allowed border-slate-600'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white hover:scale-[1.01] border-indigo-500 hover:border-indigo-400'}
            `}
          >
            {isGenerating ? (
              <>
                <Wand2 className="w-5 h-5 animate-spin" />
                Writing Story...
              </>
            ) : (
              <>
                <Wand2 className="w-5 h-5" />
                {hasScripts ? 'Re-Generate All Scripts' : 'Generate Script'}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-6 bg-slate-800 space-y-6">
        
        {/* Character Map Section */}
        {uniqueCharacters.length > 0 && (
            <div className="bg-slate-900/40 rounded-lg p-4 border border-slate-700">
                <div className="flex items-center gap-2 mb-3 border-b border-slate-700 pb-2">
                    <Users className="w-4 h-4 text-indigo-400" />
                    <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wide">Character Map</h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-slate-400">
                        <thead className="text-slate-500 uppercase font-bold border-b border-slate-700">
                            <tr>
                                <th className="pb-2 pr-2">Draft Name</th>
                                <th className="pb-2 pr-2 w-1/3">Official Name (Rename)</th>
                                <th className="pb-2">Traits</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-700/50">
                            {uniqueCharacters.map((char, idx) => (
                                <tr key={idx} className="hover:bg-slate-800/50 group">
                                    <td className="py-2 pr-2 font-medium text-slate-400">{char.name}</td>
                                    <td className="py-2 pr-2">
                                        <div className="relative">
                                            <input 
                                                type="text" 
                                                defaultValue={char.customName || ''}
                                                placeholder={char.name}
                                                onBlur={(e) => {
                                                    const val = e.target.value.trim();
                                                    if (val !== char.customName) {
                                                        onCharacterRename(char.name, val);
                                                    }
                                                }}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                        e.currentTarget.blur();
                                                    }
                                                }}
                                                className="w-full bg-slate-800 border border-slate-600 rounded px-2 py-1 text-indigo-300 focus:outline-none focus:border-indigo-500 transition-colors placeholder:text-slate-600"
                                            />
                                            <PencilLine className="w-3 h-3 text-slate-500 absolute right-2 top-1.5 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity" />
                                        </div>
                                    </td>
                                    <td className="py-2 text-slate-500 truncate max-w-[150px]" title={char.description}>{char.description}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        )}

        {/* Script Content */}
        {!canGenerate && !hasScripts ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4 opacity-60 min-h-[200px]">
            <div className="p-4 bg-slate-700/30 rounded-full text-slate-500">
                <FileText className="w-12 h-12" />
            </div>
            <div className="max-w-xs">
                <p className="text-slate-400 text-sm">
                  Upload and analyze manga pages first.
                </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
             {pages.map((page) => {
                 if (page.status !== 'done') return null;

                 return (
                    <div key={page.id} className="flex flex-col gap-2 p-4 rounded-lg bg-slate-700/30 border border-slate-700/50 hover:border-indigo-500/30 transition-colors">
                        <div className="flex items-center justify-between mb-2">
                             <span className="text-xs font-mono text-slate-500 truncate max-w-[200px]" title={page.fileName}>
                                {page.fileName}
                             </span>
                             {page.scriptStatus === 'generating' && <span className="text-xs text-indigo-400 animate-pulse">Generating...</span>}
                             {page.scriptStatus === 'error' && (
                                <button 
                                    onClick={() => onRetryScript(page.id)}
                                    className="flex items-center gap-1 text-xs bg-red-500/20 text-red-400 px-2 py-1 rounded hover:bg-red-500/30 transition-colors"
                                >
                                    <RefreshCw className="w-3 h-3" /> Retry
                                </button>
                             )}
                        </div>
                        
                        <div className="min-h-[60px]">
                            {page.scriptStatus === 'done' && page.script ? (
                                <p className="text-slate-200 leading-relaxed text-sm whitespace-pre-line">
                                    {page.script}
                                </p>
                            ) : page.scriptStatus === 'error' ? (
                                <div className="flex items-center gap-2 text-red-400/80 text-sm italic">
                                    <AlertTriangle className="w-4 h-4" />
                                    Failed to generate script.
                                </div>
                            ) : page.scriptStatus === 'generating' ? (
                                <div className="space-y-2 animate-pulse">
                                    <div className="h-4 bg-slate-600/50 rounded w-3/4"></div>
                                    <div className="h-4 bg-slate-600/50 rounded w-full"></div>
                                    <div className="h-4 bg-slate-600/50 rounded w-5/6"></div>
                                </div>
                            ) : (
                                <p className="text-slate-500 text-sm italic">Waiting to generate...</p>
                            )}
                        </div>
                    </div>
                 )
             })}
          </div>
        )}
      </div>
    </div>
  );
};

export default ScriptResult;