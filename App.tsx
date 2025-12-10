
import React, { useState, useCallback, useMemo } from 'react';
import Header from './components/Header';
import ImageUploader from './components/ImageUploader';
import AnalysisList from './components/AnalysisList';
import ScriptResult from './components/ScriptResult';
import ApiKeyModal from './components/ApiKeyModal';
import { PageAnalysis, PanelData, ModelId, Character } from './types';
import { fileToBase64 } from './utils';
import { analyzeMangaPage, generateRecapScript } from './services/geminiService';

const App: React.FC = () => {
  const [pages, setPages] = useState<PageAnalysis[]>([]);
  
  // Generating state is now tracked globally for UI lock
  const [isGlobalGenerating, setIsGlobalGenerating] = useState(false);
  
  const [analysisModel, setAnalysisModel] = useState<ModelId>('gemini-2.5-flash');
  const [scriptModel, setScriptModel] = useState<ModelId>('gemini-3-pro-preview');

  // API Key State
  const [apiKey, setApiKey] = useState<string | null>(null);

  // Progress Calculations
  const analysisProgress = useMemo(() => {
    return {
        done: pages.filter(p => p.status === 'done').length,
        total: pages.length
    };
  }, [pages]);

  const scriptProgress = useMemo(() => {
    return {
        done: pages.filter(p => p.scriptStatus === 'done').length,
        total: pages.length
    };
  }, [pages]);

  // Helper to update specific page state
  const updatePageStatus = (
    id: string, 
    status: PageAnalysis['status'], 
    panels: PanelData[] = [], 
    pageCommentary: string = '',
    detectedCharacters: Character[] = []
  ) => {
    setPages((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status, panels, pageCommentary, detectedCharacters } : p))
    );
  };
  
  const incrementRetryCount = (id: string) => {
      setPages(prev => prev.map(p => p.id === id ? { ...p, retryCount: (p.retryCount || 0) + 1 } : p));
  };

  const updatePageScript = (id: string, script: string, scriptStatus: PageAnalysis['scriptStatus']) => {
    setPages((prev) =>
      prev.map((p) => (p.id === id ? { ...p, script, scriptStatus } : p))
    );
  };

  // Update a character's customName across ALL pages where they appear
  const handleCharacterRename = (originalName: string, newName: string) => {
    setPages(prevPages => prevPages.map(page => {
        if (!page.detectedCharacters || page.detectedCharacters.length === 0) return page;
        
        const hasChar = page.detectedCharacters.some(c => c.name.toLowerCase() === originalName.toLowerCase());
        
        if (hasChar) {
            const updatedChars = page.detectedCharacters.map(char => {
                if (char.name.toLowerCase() === originalName.toLowerCase()) {
                    return { ...char, customName: newName };
                }
                return char;
            });
            return { ...page, detectedCharacters: updatedChars };
        }
        return page;
    }));
  };

  // Main processing loop for Analysis
  const processQueue = async (queue: PageAnalysis[], model: ModelId, key: string) => {
    for (const pageItem of queue) {
        if (pageItem.status === 'done' || pageItem.status === 'analyzing') continue;

        updatePageStatus(pageItem.id, 'analyzing');
        
        try {
            await new Promise(resolve => setTimeout(resolve, 6000));
            const result = await analyzeMangaPage(pageItem.imageBase64, model, key);
            updatePageStatus(pageItem.id, 'done', result.panels, result.pageCommentary, result.detectedCharacters);
        } catch (error) {
            console.error(`Failed to analyze page ${pageItem.fileName}`, error);
            
            const currentRetryCount = pageItem.retryCount || 0;
            
            if (currentRetryCount < 3) {
                console.log(`Retrying ${pageItem.fileName} (Attempt ${currentRetryCount + 1}/3)...`);
                
                incrementRetryCount(pageItem.id);
                updatePageStatus(pageItem.id, 'pending'); 
                await new Promise(resolve => setTimeout(resolve, 3000));
                
                const updatedPage = { ...pageItem, retryCount: currentRetryCount + 1 };
                await processQueue([updatedPage], model, key); 
            } else {
                updatePageStatus(pageItem.id, 'error');
            }
        }
    }
  };

  const handleUpload = useCallback(async (files: FileList) => {
    const fileArray = Array.from(files);
    
    const newPagePromises = fileArray.map(async (file, index): Promise<PageAnalysis | null> => {
        try {
            const base64 = await fileToBase64(file);
            return {
                id: `${Date.now()}-${index}-${Math.random().toString(36).substr(2, 9)}`,
                fileName: file.name,
                imageBase64: base64,
                panels: [],
                status: 'pending',
                scriptStatus: 'idle',
                retryCount: 0
            };
        } catch (err) {
            console.error("Skipping file due to read error", file.name);
            return null;
        }
    });

    const results = await Promise.all(newPagePromises);
    const newPages = results.filter((p): p is PageAnalysis => p !== null);

    setPages((prev) => [...prev, ...newPages]);
    
    setTimeout(() => {
        if (apiKey) {
            processQueue(newPages, analysisModel, apiKey);
        }
    }, 100);
  }, [analysisModel, apiKey]);

  const handleRetry = (id: string) => {
    setPages((prev) =>
        prev.map((p) => (p.id === id ? { 
            ...p, 
            status: 'pending', 
            panels: [], 
            pageCommentary: '',
            detectedCharacters: [],
            script: undefined,
            scriptStatus: 'idle',
            retryCount: 0 
        } : p))
    );

    setTimeout(() => {
        setPages((currentPages) => {
            const pageToRetry = currentPages.find(p => p.id === id);
            if (pageToRetry && apiKey) {
                processQueue([pageToRetry], analysisModel, apiKey);
            }
            return currentPages;
        });
    }, 100);
  };

  const handleGenerateScript = async () => {
    const eligiblePages = pages.filter(p => p.status === 'done');
    if (eligiblePages.length === 0 || !apiKey) return;

    setIsGlobalGenerating(true);
    setPages(prev => prev.map(p => eligiblePages.find(ep => ep.id === p.id) ? { ...p, scriptStatus: 'generating' } : p));

    try {
      const results = await generateRecapScript(eligiblePages, scriptModel, apiKey);
      
      setPages(prev => prev.map(p => {
        const res = results.find(r => r.pageId === p.id);
        if (res) {
            return { ...p, script: res.script, scriptStatus: 'done' };
        } else if (eligiblePages.find(ep => ep.id === p.id)) {
            return { ...p, scriptStatus: 'error' };
        }
        return p;
      }));
    } catch (error) {
      console.error("Script generation failed", error);
      setPages(prev => prev.map(p => p.scriptStatus === 'generating' ? { ...p, scriptStatus: 'error' } : p));
      alert("Failed to generate script. Please try again.");
    } finally {
      setIsGlobalGenerating(false);
    }
  };

  const handleRetryScript = async (pageId: string) => {
    const page = pages.find(p => p.id === pageId);
    if (!page || page.status !== 'done' || !apiKey) return;

    updatePageScript(pageId, '', 'generating');

    try {
        const results = await generateRecapScript([page], scriptModel, apiKey);
        if (results.length > 0) {
            updatePageScript(pageId, results[0].script, 'done');
        } else {
            updatePageScript(pageId, '', 'error');
        }
    } catch (e) {
        console.error("Retry script failed", e);
        updatePageScript(pageId, '', 'error');
    }
  };

  const handleSetApiKey = (key: string) => {
    if (key.trim()) {
      setApiKey(key.trim());
    }
  };

  const handleChangeApiKey = () => {
    setApiKey(null);
  };

  const hasCompletedPages = pages.some(p => p.status === 'done');
  const isAnalyzing = pages.some(p => p.status === 'analyzing');

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-indigo-500/30">
      {!apiKey ? (
        <ApiKeyModal onSetApiKey={handleSetApiKey} />
      ) : (
        <>
          <Header 
            analysisModel={analysisModel}
            onAnalysisModelChange={setAnalysisModel}
            scriptModel={scriptModel}
            onScriptModelChange={setScriptModel}
            disabled={isGlobalGenerating || isAnalyzing}
            analysisProgress={analysisProgress}
            scriptProgress={scriptProgress}
            onChangeApiKey={handleChangeApiKey}
          />
          
          <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <section className="mb-12">
               <ImageUploader onUpload={handleUpload} disabled={isGlobalGenerating || isAnalyzing} />
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 space-y-8">
                <AnalysisList 
                    pages={pages} 
                    onRetry={handleRetry} 
                    onCharacterRename={handleCharacterRename} 
                />
              </div>
              <div className="lg:col-span-5 relative">
                <ScriptResult 
                  pages={pages}
                  onGenerate={handleGenerateScript}
                  onRetryScript={handleRetryScript}
                  onCharacterRename={handleCharacterRename}
                  isGenerating={isGlobalGenerating}
                  canGenerate={hasCompletedPages}
                />
              </div>
            </div>
          </main>
        </>
      )}
    </div>
  );
};

export default App;
