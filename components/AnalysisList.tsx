
import React from 'react';
import { PageAnalysis, Character } from '../types';
import { Loader2, AlertCircle, FileImage, Languages, Download, MessageSquareQuote, RefreshCw, FileText, User, Users, Pencil, ChevronDown, ChevronRight } from 'lucide-react';
import { downloadCSV, downloadTextFile } from '../utils';

interface AnalysisListProps {
  pages: PageAnalysis[];
  onRetry: (id: string) => void;
  onCharacterRename: (originalName: string, newName: string) => void;
}

const AnalysisList: React.FC<AnalysisListProps> = ({ pages, onRetry, onCharacterRename }) => {
  const hasData = pages.some(p => p.status === 'done');

  const getExportFilename = () => {
    if (pages.length === 0) return 'manga_raw_analysis';
    const first = pages[0].fileName.replace(/\.[^/.]+$/, ""); 
    const last = pages[pages.length - 1].fileName.replace(/\.[^/.]+$/, "");
    if (pages.length === 1) return `${first}_Raw`;
    return `${first} - ${last}_Raw`;
  };

  const resolveCharacterName = (draftName: string, characters?: Character[]) => {
      if (!characters || !draftName) return draftName;
      const char = characters.find(c => c.name.toLowerCase() === draftName.toLowerCase());
      return char?.customName || char?.name || draftName;
  };

  const handleExportRaw = () => {
    const exportData: Array<{ header: string; content: string }> = [];

    pages.forEach(page => {
      if (page.status !== 'done') return;

      if (page.pageCommentary) {
        exportData.push({
          header: `${page.fileName} - PAGE SUMMARY`,
          content: `[Page Commentary]: ${page.pageCommentary}`
        });
      }

      page.panels.forEach(panel => {
        const parts = [];
        const speakerName = resolveCharacterName(panel.speaker, page.detectedCharacters);

        if (panel.visualDescription) parts.push(`[Visual]: ${panel.visualDescription}`);
        if (speakerName) parts.push(`[Speaker]: ${speakerName}`);
        if (panel.extractedText) parts.push(`[Original]: ${panel.extractedText}`);
        if (panel.translatedText) parts.push(`[Vietnamese]: ${panel.translatedText}`);

        exportData.push({
          header: `${page.fileName} - Panel ${panel.panelIndex}`,
          content: parts.join('\n')
        });
      });
    });

    if (exportData.length > 0) {
      downloadCSV(exportData, `${getExportFilename()}.csv`);
    } else {
      alert("No completed analysis data to export.");
    }
  };

  const handleExportTxt = () => {
    const lines = pages
      .filter(p => p.status === 'done')
      .map(page => {
        const parts = [];
        if (page.pageCommentary) {
            parts.push(`[Summary]: ${page.pageCommentary.replace(/[\r\n]+/g, ' ')}`);
        }
        page.panels.forEach(panel => {
            const pInfo = [];
            const speakerName = resolveCharacterName(panel.speaker, page.detectedCharacters);
            
            if (speakerName) pInfo.push(`[Speaker: ${speakerName}]`);
            if (panel.visualDescription) pInfo.push(`[Visual]: ${panel.visualDescription.replace(/[\r\n]+/g, ' ')}`);
            if (panel.extractedText) pInfo.push(`[Original]: ${panel.extractedText.replace(/[\r\n]+/g, ' ')}`);
            if (panel.translatedText) pInfo.push(`[Trans]: ${panel.translatedText.replace(/[\r\n]+/g, ' ')}`);
            parts.push(`[Panel ${panel.panelIndex}]: ${pInfo.join(' ')}`);
        });
        return `${page.fileName}; ${parts.join(' | ')}`;
      });

    if (lines.length > 0) {
      downloadTextFile(lines.join('\n'), `${getExportFilename()}.txt`);
    } else {
        alert("No completed analysis data to export.");
    }
  };

  if (pages.length === 0) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-white flex items-center gap-2">
          <FileImage className="w-5 h-5 text-indigo-400" />
          Detected Panels & Draft Info
        </h2>
        {hasData && (
          <div className="flex gap-2">
            <button
                onClick={handleExportRaw}
                className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-slate-200 text-sm font-medium px-3 py-1.5 rounded-lg transition-colors border border-slate-600"
                title="Export Visuals & Text to Excel"
            >
                <Download className="w-4 h-4" />
                Excel
            </button>
            <button
                onClick={handleExportTxt}
                className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-slate-200 text-sm font-medium px-3 py-1.5 rounded-lg transition-colors border border-slate-600"
                title="Export Visuals & Text to TXT"
            >
                <FileText className="w-4 h-4" />
                TXT
            </button>
          </div>
        )}
      </div>
      
      <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-2">
        {pages.map((page) => (
          <div 
            key={page.id} 
            className={`
              bg-slate-800 rounded-xl overflow-hidden border flex flex-col shadow-lg transition-colors
              ${page.status === 'error' ? 'border-red-800/50' : 'border-slate-700'}
            `}
          >
            {/* Header */}
            <div className="p-4 bg-slate-900/50 border-b border-slate-700 flex items-center justify-between">
              <span className="font-medium text-slate-200 truncate max-w-[200px]" title={page.fileName}>
                {page.fileName}
              </span>
              <div className="flex items-center gap-2">
                {page.status === 'done' && <span className="text-xs px-2 py-1 bg-green-500/20 text-green-400 rounded-full font-medium">Completed</span>}
                {page.status === 'analyzing' && <span className="text-xs px-2 py-1 bg-indigo-500/20 text-indigo-400 rounded-full font-medium animate-pulse">Analyzing...</span>}
                {page.status === 'pending' && <span className="text-xs px-2 py-1 bg-slate-500/20 text-slate-400 rounded-full font-medium">Pending</span>}
                {page.status === 'error' && <span className="text-xs px-2 py-1 bg-red-500/20 text-red-400 rounded-full font-medium">Error</span>}
                
                {(page.status === 'done' || page.status === 'error') && (
                  <button
                    onClick={() => onRetry(page.id)}
                    className="p-1.5 hover:bg-slate-700 bg-slate-800 border border-slate-600 rounded-md text-slate-400 hover:text-indigo-400 transition-all ml-1"
                    title="Re-analyze this page"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Content Body */}
            <div className="p-4 flex-1 flex flex-col gap-4">
               {/* Image Thumbnail */}
              <div className="relative h-48 w-full bg-slate-900 rounded-lg overflow-hidden shrink-0 group">
                  <img 
                      src={`data:image/jpeg;base64,${page.imageBase64}`} 
                      alt={page.fileName} 
                      className={`w-full h-full object-contain ${page.status === 'error' ? 'opacity-50 grayscale' : ''}`}
                  />
                  {page.status === 'analyzing' && (
                      <div className="absolute inset-0 bg-black/60 flex items-center justify-center backdrop-blur-sm">
                          <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
                      </div>
                  )}
                  {page.status === 'error' && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center backdrop-blur-sm flex-col gap-2">
                          <span className="text-red-400 font-bold text-sm bg-black/50 px-2 py-1 rounded">
                             {page.retryCount >= 3 ? "Max Retries Reached" : "Analysis Failed"}
                          </span>
                          <button 
                            onClick={() => onRetry(page.id)}
                            className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded-full flex items-center gap-2 font-medium shadow-lg transition-all hover:scale-105"
                          >
                            <RefreshCw className="w-4 h-4" />
                            Retry Manually
                          </button>
                      </div>
                  )}
              </div>

              {/* Detected Characters (Updated Editable) */}
              {page.detectedCharacters && page.detectedCharacters.length > 0 && (
                 <div className="bg-slate-900/50 border border-slate-700 rounded-lg p-2 flex items-start gap-2">
                    <Users className="w-4 h-4 text-indigo-400 mt-1 shrink-0" />
                    <div className="flex flex-col gap-1 w-full">
                        <span className="font-bold text-slate-400 text-xs uppercase">Draft Characters (Edit to Rename):</span>
                        <div className="flex flex-wrap gap-2">
                            {page.detectedCharacters.map((char, idx) => (
                                <div key={idx} className="relative group">
                                    <input 
                                        type="text"
                                        defaultValue={char.customName || char.name}
                                        placeholder={char.name}
                                        title={`Original: ${char.name}\n${char.description}\nGender: ${char.gender || 'Unknown'}`}
                                        className={`
                                          text-[10px] bg-slate-800 text-indigo-200 border px-1.5 py-0.5 rounded w-24 focus:w-32 focus:bg-slate-700 focus:ring-0 transition-all outline-none
                                          ${char.gender === 'Female' ? 'border-pink-900/50' : char.gender === 'Male' ? 'border-blue-900/50' : 'border-slate-600'}
                                        `}
                                        onBlur={(e) => {
                                            const val = e.target.value.trim();
                                            if (val && val !== char.customName) {
                                                onCharacterRename(char.name, val);
                                            }
                                        }}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.currentTarget.blur();
                                            }
                                        }}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                 </div>
              )}

              {/* Page Commentary (Collapsed by default) */}
              {page.pageCommentary && (
                  <details className="group bg-amber-900/10 border border-amber-800/30 rounded-lg overflow-hidden">
                      <summary className="flex items-center gap-2 p-3 cursor-pointer hover:bg-amber-900/20 transition-colors select-none list-none">
                          <MessageSquareQuote className="w-4 h-4 text-amber-500" />
                          <span className="text-xs font-bold text-amber-500 uppercase tracking-wide flex-1">Page Commentary</span>
                          <ChevronDown className="w-4 h-4 text-amber-500 group-open:rotate-180 transition-transform" />
                      </summary>
                      <div className="px-3 pb-3 pt-0">
                         <p className="text-slate-300 text-sm italic leading-relaxed border-t border-amber-800/30 pt-2 mt-1">
                             "{page.pageCommentary}"
                         </p>
                      </div>
                  </details>
              )}

              {/* Panel Data */}
              <div className="flex-1 min-h-[150px] overflow-y-auto pr-2 space-y-3 custom-scrollbar">
                {page.status === 'done' && page.panels.length > 0 ? (
                  page.panels.map((panel, idx) => (
                    <div key={idx} className="bg-slate-700/50 rounded-lg p-3 text-sm border border-slate-600">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-indigo-300">Panel {panel.panelIndex}</span>
                        {panel.speaker && (
                             <span className="flex items-center gap-1 text-[10px] bg-slate-800 px-2 py-0.5 rounded-full text-indigo-200 border border-slate-600">
                                <User className="w-3 h-3" />
                                {/* Show resolved name */}
                                {resolveCharacterName(panel.speaker, page.detectedCharacters)}
                             </span>
                        )}
                      </div>
                      <div className="space-y-2">
                        {/* Extracted Text */}
                        {panel.extractedText && (
                           <div className="bg-slate-900/50 p-2 rounded border-l-2 border-slate-500">
                             <p className="text-[10px] text-slate-500 uppercase font-bold mb-0.5">Original Text</p>
                             <p className="text-slate-300 italic">"{panel.extractedText}"</p>
                           </div>
                        )}
                        
                        {/* Translated Text */}
                         {panel.translatedText && (
                           <div className="bg-indigo-900/20 p-2 rounded border-l-2 border-indigo-400">
                             <p className="text-[10px] text-indigo-400 uppercase font-bold mb-0.5 flex items-center gap-1">
                               <Languages className="w-3 h-3" /> Vietnamese Translation
                             </p>
                             <p className="text-slate-200">"{panel.translatedText}"</p>
                           </div>
                        )}

                        {/* Visual Description (Collapsed by default) */}
                        <details className="group mt-2">
                            <summary className="flex items-center gap-1 text-[10px] uppercase font-bold text-slate-500 cursor-pointer hover:text-slate-400 select-none list-none">
                                <ChevronRight className="w-3 h-3 group-open:rotate-90 transition-transform" />
                                <span>Visual Description (Show/Hide)</span>
                            </summary>
                            <p className="text-slate-400 text-xs leading-relaxed mt-1 pl-4 border-l border-slate-600 ml-1.5">
                              {panel.visualDescription}
                            </p>
                        </details>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-slate-500 text-sm gap-2">
                    {page.status === 'pending' && <span>Waiting to start...</span>}
                    {page.status === 'analyzing' && <span>Gemini is looking at your manga...</span>}
                    {page.status === 'error' && (
                        <>
                            <AlertCircle className="w-6 h-6 text-red-400" />
                            <span className="text-red-400">Analysis Failed.</span>
                        </>
                    )}
                    {page.status === 'done' && <span>No panels detected.</span>}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AnalysisList;