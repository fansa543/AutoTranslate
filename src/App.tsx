import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { 
  Type, 
  Wand2, 
  Copy, 
  Check, 
  Trash2, 
  CaseSensitive, 
  CaseUpper, 
  CaseLower,
  AlignLeft,
  Sparkles,
  BrainCircuit,
  Loader2,
  Laugh,
  BookOpen,
  Plus,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";

export default function App() {
  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');
  const [copied, setCopied] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiEngine, setAiEngine] = useState<'gemini' | 'gpt'>('gemini');
  const [glossary, setGlossary] = useState<{ term: string; translation: string }[]>(() => {
    const saved = localStorage.getItem('textcraft_glossary');
    return saved ? JSON.parse(saved) : [];
  });
  const [newTerm, setNewTerm] = useState({ term: '', translation: '' });
  const [showGlossary, setShowGlossary] = useState(false);

  useEffect(() => {
    localStorage.setItem('textcraft_glossary', JSON.stringify(glossary));
  }, [glossary]);

  const stats = useMemo(() => {
    const words = inputText.trim() ? inputText.trim().split(/\s+/).length : 0;
    const chars = inputText.length;
    const lines = inputText.split('\n').filter(l => l.trim()).length;
    return { words, chars, lines };
  }, [inputText]);

  const handleToLower = useCallback(() => {
    setOutputText(inputText.toLowerCase());
  }, [inputText]);

  const handleToUpper = useCallback(() => {
    setOutputText(inputText.toUpperCase());
  }, [inputText]);

  const handleToTitleCase = useCallback(() => {
    const titleCase = inputText
      .toLowerCase()
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
    setOutputText(titleCase);
  }, [inputText]);

  const handleFixText = useCallback(() => {
    const lines = inputText.split('\n');
    const result: string[] = [];
    let current = "";
    const bulletPrefixes = ["-", "//", "*", "**", "]"];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      const isBullet = bulletPrefixes.some(prefix => line.startsWith(prefix));

      if (isBullet) {
        if (current !== "") {
          result.push(current.trim());
        }
        current = line;
      } else {
        current += " " + line;
      }
    }

    if (current !== "") {
      result.push(current.trim());
    }

    setOutputText(result.join('\n'));
  }, [inputText]);

  const handleCleanSpaces = useCallback(() => {
    setOutputText(inputText.replace(/\s+/g, ' ').trim());
  }, [inputText]);

  const handleAiProcess = useCallback(async (task: string) => {
    if (!inputText || isAiLoading) return;
    setIsAiLoading(true);
    
    let glossaryMod = '';
    if (glossary.length > 0) {
      glossaryMod = "\n\nCRITICAL: You must use the following glossary for consistency:\n" + 
        glossary.map(g => `- "${g.term}" must be translated as "${g.translation}"`).join('\n');
    }

    const systemInstruction = "You are a professional text editor. Perform the requested task on the provided text. Return ONLY the processed text without any explanations, conversational filler, or markdown formatting unless requested." + glossaryMod;
    
    try {
      if (aiEngine === 'gemini') {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const response = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: `Task: ${task}\n\nText to process:\n${inputText}`,
          config: {
            systemInstruction,
          }
        });
        setOutputText(response.text || '');
      } else {
        const response = await fetch('/api/openai/process', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: `Task: ${task}\n\nText to process:\n${inputText}`,
            systemInstruction,
          }),
        });
        
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Failed to process with GPT');
        setOutputText(data.text || '');
      }
    } catch (error: any) {
      console.error("AI Error:", error);
      setOutputText(`Error: ${error.message || "Failed to process text with AI. Please check your connection."}`);
    } finally {
      setIsAiLoading(false);
    }
  }, [inputText, isAiLoading, aiEngine, glossary]);

  const addGlossaryTerm = () => {
    if (newTerm.term.trim() && newTerm.translation.trim()) {
      setGlossary([...glossary, { ...newTerm }]);
      setNewTerm({ term: '', translation: '' });
    }
  };

  const removeGlossaryTerm = (index: number) => {
    setGlossary(glossary.filter((_, i) => i !== index));
  };

  const handleCopy = useCallback(() => {
    if (!outputText) return;
    navigator.clipboard.writeText(outputText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [outputText]);

  const handleClear = useCallback(() => {
    setInputText('');
    setOutputText('');
  }, []);

  return (
    <div className="min-h-screen p-4 md:p-8 lg:p-12 max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <div className="p-2 bg-zinc-900 rounded-lg">
              <Type className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">TextCraft Helper</h1>
          </div>
          <p className="text-zinc-500 text-sm max-w-md">
            A precise utility for refining, formatting, and transforming your text content with AI assistance.
          </p>
        </div>
        
        <div className="flex gap-6 text-xs font-mono uppercase tracking-wider text-zinc-400">
          <div className="flex flex-col">
            <span>Words</span>
            <span className="text-zinc-900 font-medium">{stats.words}</span>
          </div>
          <div className="flex flex-col">
            <span>Characters</span>
            <span className="text-zinc-900 font-medium">{stats.chars}</span>
          </div>
          <div className="flex flex-col">
            <span>Lines</span>
            <span className="text-zinc-900 font-medium">{stats.lines}</span>
          </div>
        </div>
      </header>

      <main className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Input Section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-widest text-zinc-500 flex items-center gap-2">
              <AlignLeft className="w-4 h-4" />
              Input Source
            </h2>
            <button 
              onClick={handleClear}
              className="text-zinc-400 hover:text-red-500 transition-colors p-1"
              title="Clear all"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
          
          <div className="relative">
            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Paste your text here..."
              className="w-full h-[400px] p-6 glass-card focus:ring-2 focus:ring-zinc-900/5 focus:outline-none resize-none font-mono text-sm leading-relaxed"
              id="inputText"
            />
            <div className="absolute bottom-4 right-4 px-2 py-1 bg-zinc-100/50 backdrop-blur-sm rounded text-[10px] font-mono text-zinc-500 border border-zinc-200 pointer-events-none">
              {stats.chars} chars
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <button onClick={handleToLower} className="btn-secondary flex items-center gap-2">
                <CaseLower className="w-4 h-4" />
                lower case
              </button>
              <button onClick={handleToUpper} className="btn-secondary flex items-center gap-2">
                <CaseUpper className="w-4 h-4" />
                UPPER CASE
              </button>
              <button onClick={handleToTitleCase} className="btn-secondary flex items-center gap-2">
                <CaseSensitive className="w-4 h-4" />
                Title Case
              </button>
              <button onClick={handleCleanSpaces} className="btn-secondary flex items-center gap-2">
                <Wand2 className="w-4 h-4" />
                Clean Spaces
              </button>
              <button onClick={handleFixText} className="btn-secondary flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                Fix Bullet Flow
              </button>
            </div>

            <div className="p-4 bg-zinc-900 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-white text-xs font-semibold uppercase tracking-widest opacity-80">
                  <BrainCircuit className="w-4 h-4" />
                  AI Smart Actions
                </div>
                <div className="flex bg-white/10 p-1 rounded-lg">
                  <button 
                    onClick={() => setAiEngine('gemini')}
                    className={`px-2 py-1 text-[10px] rounded-md transition-all ${aiEngine === 'gemini' ? 'bg-white text-zinc-900 font-bold' : 'text-white/60 hover:text-white'}`}
                  >
                    Gemini
                  </button>
                  <button 
                    onClick={() => setAiEngine('gpt')}
                    className={`px-2 py-1 text-[10px] rounded-md transition-all ${aiEngine === 'gpt' ? 'bg-white text-zinc-900 font-bold' : 'text-white/60 hover:text-white'}`}
                  >
                    GPT
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button 
                  onClick={() => setShowGlossary(!showGlossary)}
                  className={`px-3 py-1.5 rounded-lg text-xs transition-colors flex items-center gap-2 ${showGlossary ? 'bg-white text-zinc-900 font-bold' : 'bg-white/10 text-white hover:bg-white/20'}`}
                >
                  <BookOpen className="w-3 h-3" />
                  Glossary {glossary.length > 0 && `(${glossary.length})`}
                </button>
                <div className="w-full h-px bg-white/5 my-1" />
                <button 
                  onClick={() => handleAiProcess("Fix grammar, spelling, and punctuation.")} 
                  disabled={isAiLoading || !inputText}
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs transition-colors flex items-center gap-2 disabled:opacity-50"
                >
                  {isAiLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                  Fix Grammar
                </button>
                <button 
                  onClick={() => handleAiProcess("Summarize this text into a concise paragraph.")} 
                  disabled={isAiLoading || !inputText}
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs transition-colors flex items-center gap-2 disabled:opacity-50"
                >
                  {isAiLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <AlignLeft className="w-3 h-3" />}
                  Summarize
                </button>
                <button 
                  onClick={() => handleAiProcess("Rewrite this text to be more professional and formal.")} 
                  disabled={isAiLoading || !inputText}
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs transition-colors flex items-center gap-2 disabled:opacity-50"
                >
                  {isAiLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                  Professional Tone
                </button>
                <button 
                  onClick={() => handleAiProcess("Translate this text to Indonesian (Bahasa Indonesia) following KBBI (Kamus Besar Bahasa Indonesia) standards. Keep English names and places in English. Use a natural, conversational tone as if a person is speaking.")} 
                  disabled={isAiLoading || !inputText}
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs transition-colors flex items-center gap-2 disabled:opacity-50"
                >
                  {isAiLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                  Translate to ID
                </button>
                <button 
                  onClick={() => handleAiProcess("Translate this text to English. Use a natural, professional, and conversational tone as appropriate for the context.")} 
                  disabled={isAiLoading || !inputText}
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs transition-colors flex items-center gap-2 disabled:opacity-50"
                >
                  {isAiLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                  Translate to EN
                </button>
                <button 
                  onClick={() => handleAiProcess("Translate this text from Korean to Indonesian (Bahasa Indonesia) following KBBI (Kamus Besar Bahasa Indonesia) standards. Use a natural, conversational tone as if a person is speaking.")} 
                  disabled={isAiLoading || !inputText}
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs transition-colors flex items-center gap-2 disabled:opacity-50"
                >
                  {isAiLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                  KR to ID
                </button>
                <button 
                  onClick={() => handleAiProcess("Rewrite this text in Indonesian (Bahasa Indonesia) with a comedic, funny, and slightly 'cringe' style. Use current Indonesian slang (bahasa gaul), make it natural (tidak kaku), and ensure the humor fits the context. Make it 'cringe' in a funny way but still understandable.")} 
                  disabled={isAiLoading || !inputText}
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs transition-colors flex items-center gap-2 disabled:opacity-50 border border-yellow-500/30"
                >
                  {isAiLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Laugh className="w-3 h-3" />}
                  Comedy & Cringe
                </button>
              </div>
            </div>

            <AnimatePresence>
              {showGlossary && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="p-4 glass-card space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Translation Glossary</h3>
                      <button onClick={() => setShowGlossary(false)} className="text-zinc-400 hover:text-zinc-600">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        placeholder="Source term..." 
                        className="flex-1 px-3 py-2 text-xs border border-zinc-200 rounded-lg outline-none focus:ring-1 focus:ring-zinc-900"
                        value={newTerm.term}
                        onChange={(e) => setNewTerm({ ...newTerm, term: e.target.value })}
                        onKeyDown={(e) => e.key === 'Enter' && addGlossaryTerm()}
                      />
                      <input 
                        type="text" 
                        placeholder="Translation..." 
                        className="flex-1 px-3 py-2 text-xs border border-zinc-200 rounded-lg outline-none focus:ring-1 focus:ring-zinc-900"
                        value={newTerm.translation}
                        onChange={(e) => setNewTerm({ ...newTerm, translation: e.target.value })}
                        onKeyDown={(e) => e.key === 'Enter' && addGlossaryTerm()}
                      />
                      <button 
                        onClick={addGlossaryTerm}
                        className="p-2 bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-2 max-h-[200px] overflow-auto pr-2">
                      {glossary.length === 0 && (
                        <p className="text-[10px] text-zinc-400 italic text-center py-4">No terms added yet. Add terms to ensure translation consistency.</p>
                      )}
                      {glossary.map((item, index) => (
                        <div key={index} className="flex items-center justify-between p-2 bg-zinc-50 rounded-lg border border-zinc-100 group">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-medium text-zinc-900">{item.term}</span>
                            <span className="text-zinc-300">→</span>
                            <span className="text-zinc-600">{item.translation}</span>
                          </div>
                          <button 
                            onClick={() => removeGlossaryTerm(index)}
                            className="text-zinc-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* Output Section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-widest text-zinc-500 flex items-center gap-2">
              <Check className="w-4 h-4" />
              Processed Result
            </h2>
            <button 
              onClick={handleCopy}
              disabled={!outputText}
              className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium transition-all ${
                copied 
                ? 'bg-emerald-100 text-emerald-700' 
                : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
              }`}
            >
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              {copied ? 'Copied!' : 'Copy Result'}
            </button>
          </div>

          <div className="relative h-[400px] glass-card overflow-hidden flex flex-col">
            <div className="flex-1 overflow-auto p-6 font-mono text-sm leading-relaxed whitespace-pre-wrap text-zinc-800">
              {isAiLoading ? (
                <div className="flex flex-col items-center justify-center h-full space-y-4 text-zinc-400">
                  <Loader2 className="w-8 h-8 animate-spin" />
                  <p className="text-xs animate-pulse">AI is crafting your text...</p>
                </div>
              ) : (
                outputText || (
                  <span className="text-zinc-300 italic">Result will appear here...</span>
                )
              )}
            </div>
            
            <AnimatePresence>
              {outputText && !isAiLoading && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute bottom-4 right-4"
                >
                  <div className="px-3 py-1 bg-zinc-900 text-white text-[10px] rounded-full uppercase tracking-tighter font-bold">
                    Ready
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          
          <div className="p-4 bg-zinc-100 rounded-xl border border-zinc-200/50">
            <p className="text-[11px] text-zinc-500 leading-relaxed">
              <span className="font-semibold text-zinc-700">Pro Tip:</span> Use "Fix Bullet Flow" to merge broken lines that belong to the same bullet point. Supports prefixes: <code className="bg-zinc-200 px-1 rounded">-</code>, <code className="bg-zinc-200 px-1 rounded">//</code>, <code className="bg-zinc-200 px-1 rounded">*</code>, <code className="bg-zinc-200 px-1 rounded">**</code>, <code className="bg-zinc-200 px-1 rounded">]</code>.
            </p>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="pt-8 border-t border-zinc-200 flex flex-col md:flex-row justify-between items-center gap-4 text-zinc-400 text-xs">
        <p>© 2026 TextCraft Utility. All rights reserved.</p>
        <div className="flex gap-4">
          <a href="#" className="hover:text-zinc-600 transition-colors">Privacy</a>
          <a href="#" className="hover:text-zinc-600 transition-colors">Terms</a>
          <a href="#" className="hover:text-zinc-600 transition-colors">Support</a>
        </div>
      </footer>
    </div>
  );
}
