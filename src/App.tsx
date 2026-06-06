import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Scale,
  Sparkles,
  Plus,
  Trash2,
  Brain,
  Compass,
  Zap,
  Heart,
  Briefcase,
  Car,
  TrendingUp,
  Home,
  CheckCircle2,
  AlertTriangle,
  Flame,
  Shield,
  Clock,
  ChevronRight,
  Copy,
  Check,
  RotateCcw,
  BookOpen,
  ArrowRight,
  Info
} from "lucide-react";
import { DecisionInput, DecisionAnalysis, SavedDecision, Scorecard } from "./types";
import { DECISION_PRESETS } from "./presets";

export default function App() {
  // Input form states
  const [topic, setTopic] = useState("");
  const [context, setContext] = useState("");
  const [options, setOptions] = useState<{ id: string; name: string; description: string }[]>([
    { id: "opt-1", name: "", description: "" },
    { id: "opt-2", name: "", description: "" }
  ]);
  const [framework, setFramework] = useState<DecisionInput["framework"]>("comprehensive");
  const [vibe, setVibe] = useState<DecisionInput["vibe"]>("analyst");

  // App running states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<DecisionAnalysis | null>(null);
  const [activeTab, setActiveTab] = useState<'battleground' | 'swot' | 'matrix' | 'tradeoffs' | 'reflection'>('battleground');
  const [savedDecisions, setSavedDecisions] = useState<SavedDecision[]>([]);
  const [currentSavedId, setCurrentSavedId] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [copied, setCopied] = useState(false);

  // Read saved decisions from localStorage on home mount
  useEffect(() => {
    try {
      const val = localStorage.getItem("tiebreaker_saved");
      if (val) {
        setSavedDecisions(JSON.parse(val));
      }
    } catch (e) {
      console.error("Failed to read localStorage history:", e);
    }
  }, []);

  // Save changes to localStorage helper
  const updateSavedDecisions = (newSaved: SavedDecision[]) => {
    setSavedDecisions(newSaved);
    try {
      localStorage.setItem("tiebreaker_saved", JSON.stringify(newSaved));
    } catch (e) {
      console.error("Failed to write localStorage history:", e);
    }
  };

  // Preset loader
  const handleLoadPreset = (presetId: string) => {
    const preset = DECISION_PRESETS.find(p => p.id === presetId);
    if (!preset) return;

    setTopic(preset.topic);
    setContext(preset.context);
    setOptions(preset.options.map((opt, i) => ({
      id: `opt-${i + 1}`,
      name: opt.name,
      description: opt.description
    })));
    setFramework(preset.framework);
    setVibe(preset.vibe);
  };

  // Manage Dynamic Options
  const handleAddOption = () => {
    const nextNum = options.length + 1;
    setOptions([...options, { id: `opt-${nextNum}-${Date.now()}`, name: "", description: "" }]);
  };

  const handleRemoveOption = (id: string) => {
    if (options.length <= 1) return;
    setOptions(options.filter(opt => opt.id !== id));
  };

  const handleUpdateOption = (id: string, field: "name" | "description", value: string) => {
    setOptions(options.map(opt => opt.id === id ? { ...opt, [field]: value } : opt));
  };

  // Reset core Form
  const handleResetForm = () => {
    setTopic("");
    setContext("");
    setOptions([
      { id: "opt-1", name: "", description: "" },
      { id: "opt-2", name: "", description: "" }
    ]);
    setFramework("comprehensive");
    setVibe("analyst");
    setResults(null);
    setCurrentSavedId(null);
    setError(null);
  };

  // Handle call to Express Backend and process GenAI
  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validate inputs
    const cleanOptions = options.map(opt => ({
      ...opt,
      name: opt.name.trim(),
      description: opt.description?.trim()
    })).filter(opt => opt.name.length > 0);

    if (!topic.trim()) {
      setError("Please outline what decision you need to make.");
      return;
    }

    if (cleanOptions.length < 2) {
      setError("You must provide at least 2 distinct options to tiebreak.");
      return;
    }

    setLoading(true);

    try {
      const payload: DecisionInput = {
        topic: topic.trim(),
        context: context.trim(),
        options: cleanOptions,
        framework,
        vibe
      };

      const response = await fetch("/api/decision", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Server failed to process analysis parameters.");
      }

      const freshAnalysis: DecisionAnalysis = await response.json();
      setResults(freshAnalysis);

      // Auto-set the best visible tab
      if (framework === "swot" && freshAnalysis.swot) {
        setActiveTab("swot");
      } else if (framework === "comparison" && freshAnalysis.comparisonMatrix) {
        setActiveTab("matrix");
      } else {
        setActiveTab("battleground");
      }

      // Save into LocalStorage History
      const newSavedId = `saved-${Date.now()}`;
      const newSavedItem: SavedDecision = {
        id: newSavedId,
        timestamp: new Date().toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        }),
        input: payload,
        analysis: freshAnalysis
      };

      const nextSavedList = [newSavedItem, ...savedDecisions];
      updateSavedDecisions(nextSavedList);
      setCurrentSavedId(newSavedId);

    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Something went wrong. Please check your network and API key setup.");
    } finally {
      setLoading(false);
    }
  };

  // Load past analysis from history list
  const handleLoadSaved = (saved: SavedDecision) => {
    setTopic(saved.input.topic);
    setContext(saved.input.context || "");
    setOptions(saved.input.options);
    setFramework(saved.input.framework);
    setVibe(saved.input.vibe);
    setResults(saved.analysis);
    setCurrentSavedId(saved.id);
    setShowHistory(false);
    setError(null);

    // Default target tab
    if (saved.input.framework === "swot" && saved.analysis.swot) {
      setActiveTab("swot");
    } else if (saved.input.framework === "comparison" && saved.analysis.comparisonMatrix) {
      setActiveTab("matrix");
    } else {
      setActiveTab("battleground");
    }
  };

  // Delete evaluation from history
  const handleDeleteSaved = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = savedDecisions.filter(d => d.id !== id);
    updateSavedDecisions(updated);
    if (currentSavedId === id) {
      setCurrentSavedId(null);
    }
  };

  // Copy analysis summary to Clipboard
  const handleCopyReport = () => {
    if (!results) return;

    let text = `THE TIEBREAKER REPORT\n`;
    text += `=====================================\n`;
    text += `Topic: ${topic}\n`;
    if (context) text += `Context: ${context}\n`;
    text += `Counselor Persona: ${vibe.toUpperCase()}\n`;
    text += `=====================================\n\n`;

    text += `RECOMMENDATION:\n`;
    text += `- Recommended Choice: ${results.recommendation.recommendedOptionName}\n`;
    text += `- Confidence Index: ${results.recommendation.confidence}%\n`;
    text += `- Primary Core Driver: ${results.recommendation.primaryDriver}\n`;
    text += `- Rationale: ${results.recommendation.summaryReasoning}\n\n`;

    text += `INDIVIDUAL OPTIONS EVALUATION:\n`;
    results.optionsAnalysis.forEach(opt => {
      text += `\n* Option: ${opt.optionName}\n`;
      text += `  PROS:\n`;
      opt.pros.forEach(p => text += `  - ${p}\n`);
      text += `  CONS:\n`;
      opt.cons.forEach(c => text += `  - ${c}\n`);
    });

    if (results.tradeOffs) {
      text += `\nKEY TRADE-OFFS:\n`;
      results.tradeOffs.forEach((t, i) => {
        text += `${i + 1}. If you choose "${t.ifYouChoose}":\n`;
        text += `   - You Gain: ${t.thenYouGain}\n`;
        text += `   - But Sacrifice: ${t.butYouSacrifice}\n`;
      });
    }

    if (results.reflectiveQuestions) {
      text += `\nREFLECTIVE BIO-QUESTIONS:\n`;
      results.reflectiveQuestions.forEach(q => text += `- ${q}\n`);
    }

    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(e => {
      console.error("Clipboard copy failure", e);
    });
  };

  // Highlight Score Meters color based on dynamic value
  const getScoreColor = (val: number) => {
    if (val >= 8) return "bg-emerald-500";
    if (val >= 5) return "bg-sky-500";
    if (val >= 3) return "bg-amber-500";
    return "bg-rose-500";
  };

  const getScoreTextColor = (val: number) => {
    if (val >= 8) return "text-emerald-700 font-semibold";
    if (val >= 5) return "text-sky-700 font-semibold";
    if (val >= 3) return "text-amber-700 font-semibold";
    return "text-rose-700 font-semibold";
  };

  // Helper component to resolve dynamic preset icon styles safely
  const PresetIcon = ({ name }: { name: string }) => {
    switch (name) {
      case "Briefcase": return <Briefcase className="w-4 h-4 text-slate-500" />;
      case "Car": return <Car className="w-4 h-4 text-slate-500" />;
      case "TrendingUp": return <TrendingUp className="w-4 h-4 text-slate-500" />;
      case "Home": return <Home className="w-4 h-4 text-slate-500" />;
      default: return <Scale className="w-4 h-4 text-slate-500" />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-indigo-100 selection:text-indigo-900 pb-16">
      
      {/* Dynamic Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-100 shadow-xs px-4 sm:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-indigo-100">
            <Scale className="w-5 h-5" id="logo-icon" />
          </div>
          <div>
            <h1 className="font-sans font-bold text-lg tracking-tight text-slate-900">The Tiebreaker</h1>
            <p className="font-mono text-[10px] text-slate-400 uppercase tracking-widest leading-none mt-0.5">Dual-Criteria Decision AI Engine</p>
          </div>
        </div>

        {/* Saved Decisions History Actions bar */}
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors rounded-lg font-medium"
            id="history-toggle-btn"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Saved Cases ({savedDecisions.length})</span>
          </button>
          
          {results && (
            <button
              onClick={handleResetForm}
              className="px-3 py-1.5 text-xs text-indigo-600 bg-indigo-50 hover:bg-indigo-100 transition-colors rounded-lg font-semibold flex items-center space-x-1"
              id="new-decision-btn"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Decision</span>
            </button>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8">
        
        {/* Sliding History Shelf */}
        <AnimatePresence>
          {showHistory && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-white border border-slate-200 rounded-2xl p-5 mb-8 shadow-lg"
              id="history-container"
            >
              <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-4 animate-fade-in">
                <h3 className="text-sm font-semibold text-slate-800 flex items-center space-x-1.5">
                  <Clock className="w-4 h-4 text-indigo-500" />
                  <span>Your Historical Tiebreakers</span>
                </h3>
                <span className="text-[10px] text-slate-400 font-mono">STORES UP TO 30 DECISIONS GLOBALLY</span>
              </div>

              {savedDecisions.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs">
                  No evaluations found in your storage. Try creating and evaluating one below!
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {savedDecisions.map((saved) => (
                    <div
                      key={saved.id}
                      onClick={() => handleLoadSaved(saved)}
                      className={`group relative text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                        currentSavedId === saved.id
                          ? "border-indigo-500 bg-indigo-50/50"
                          : "border-slate-100 bg-slate-50 hover:bg-slate-100/80"
                      }`}
                    >
                      <button
                        onClick={(e) => handleDeleteSaved(saved.id, e)}
                        className="absolute top-2.5 right-2.5 p-1 text-slate-300 hover:text-rose-500 rounded-md transition-colors opacity-0 group-hover:opacity-100"
                        title="Delete record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <p className="font-semibold text-xs text-slate-800 line-clamp-1 pr-6">{saved.input.topic}</p>
                      <div className="flex items-center space-x-2 mt-1.5 text-[10px] text-slate-500 font-mono">
                        <span className="capitalize">{saved.input.vibe} Vibe</span>
                        <span>•</span>
                        <span className="text-indigo-600 bg-indigo-100/50 px-1 py-0.2 rounded font-semibold capitalize">
                          {saved.input.framework.replace("_", " ")}
                        </span>
                        <span>•</span>
                        <span>{saved.timestamp}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Active Left: Parameter Form (Always compact but functional) */}
          <div className={`space-y-6 ${results ? 'lg:col-span-5' : 'lg:col-span-12 max-w-4xl mx-auto w-full'}`}>
            
            {/* Quick Presets Panel / Banner */}
            {!results && (
              <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs">
                <div className="flex items-center space-x-2 mb-3">
                  <Sparkles className="w-4 h-4 text-indigo-500" />
                  <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">Need inspiration? Try a preset case</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {DECISION_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleLoadPreset(p.id)}
                      className="flex items-center space-x-3 text-left p-3 rounded-xl border border-slate-100 hover:border-indigo-200 bg-slate-50/50 hover:bg-indigo-50/10 transition-all text-xs text-slate-700"
                    >
                      <PresetIcon name={p.iconName} />
                      <span className="font-semibold line-clamp-1">{p.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input Config Card */}
            <form onSubmit={handleAnalyze} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-sm font-bold text-slate-800 flex items-center space-x-2">
                  <Brain className="w-4 h-4 text-indigo-600" />
                  <span>{results ? "Adjust Parameters & Recalculate" : "Set Your Decision Parameters"}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">Provide details and choices, then select your analytical framework.</p>
              </div>

              {/* Error Callout */}
              {error && (
                <div className="bg-rose-50 border border-rose-100 text-rose-800 p-3.5 rounded-xl text-xs flex items-start space-x-2.5">
                  <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Topic */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide">
                  What decision are you facing? <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Should I buy a hybrid or fully electric car? Or join that startup?"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-all"
                  id="decision-topic-input"
                />
              </div>

              {/* Context */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide">
                  Additional Details & Goals (Optional)
                </label>
                <textarea
                  placeholder="Describe your commute cycles, financial constraints, work life expectations, key deadlines or personal trade-offs you want to account for..."
                  value={context}
                  onChange={(e) => setContext(e.target.value)}
                  rows={3}
                  className="w-full text-xs px-3.5 py-2 rounded-xl border border-slate-200 outline-none bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-all resize-none"
                  id="decision-context-input"
                />
              </div>

              {/* Dynamic Options List */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide">
                    Options to Compare (Min 2)
                  </label>
                  <button
                    type="button"
                    onClick={handleAddOption}
                    className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 transition-colors flex items-center space-x-1"
                    id="add-option-btn"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add option</span>
                  </button>
                </div>

                <div className="space-y-2.5 max-h-[240px] overflow-y-auto pr-1">
                  {options.map((option, idx) => (
                    <div key={option.id} className="p-3 bg-slate-50 hover:bg-slate-100/50 rounded-xl border border-slate-100 space-y-2 relative">
                      {options.length > 2 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveOption(option.id)}
                          className="absolute top-2 right-2 p-1 text-slate-400 hover:text-rose-500 rounded-md transition-all"
                          title="Remove option"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      
                      <div className="space-y-1">
                        <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">Choice {idx + 1} Name</span>
                        <input
                          type="text"
                          required
                          placeholder={`Item title or action (e.g., Option ${String.fromCharCode(65 + idx)})`}
                          value={option.name}
                          onChange={(e) => handleUpdateOption(option.id, "name", e.target.value)}
                          className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 outline-none bg-white focus:ring-2 focus:ring-indigo-100 transition-all font-medium"
                        />
                      </div>

                      <div className="space-y-1">
                        <span className="text-[10px] font-mono text-slate-400 uppercase">Brief description or caveats (Optional)</span>
                        <input
                          type="text"
                          placeholder="What attributes characterize this choice?"
                          value={option.description}
                          onChange={(e) => handleUpdateOption(option.id, "description", e.target.value)}
                          className="w-full text-[11px] px-2.5 py-1 rounded-lg border border-slate-200 outline-none bg-white focus:ring-2 focus:ring-indigo-100 transition-all"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Dynamic Counselor Vibe */}
              <div className="space-y-1.5 pt-1">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide">
                  Choose Counselor Personality Vibe
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setVibe("analyst")}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      vibe === "analyst"
                        ? "border-indigo-600 bg-indigo-50/50 text-indigo-900 ring-2 ring-indigo-100"
                        : "border-slate-100 bg-slate-50 hover:bg-slate-100 text-slate-700"
                    }`}
                  >
                    <div className="flex items-center space-x-1.5 mb-1">
                      <Brain className="w-3.5 h-3.5 text-indigo-600" />
                      <span className="text-[11px] font-bold">Objective Analyst</span>
                    </div>
                    <span className="text-[9px] text-slate-500 block leading-tight">Strict data, balance, logical and calculated ratings.</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setVibe("devils_advocate")}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      vibe === "devils_advocate"
                        ? "border-amber-600 bg-amber-50/50 text-amber-900 ring-2 ring-amber-100"
                        : "border-slate-100 bg-slate-50 hover:bg-slate-100 text-slate-700"
                    }`}
                  >
                    <div className="flex items-center space-x-1.5 mb-1">
                      <Flame className="w-3.5 h-3.5 text-amber-600" />
                      <span className="text-[11px] font-bold">Devil's Advocate</span>
                    </div>
                    <span className="text-[9px] text-slate-500 block leading-tight">Pokes holes, warns of bias, details failure costs.</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setVibe("maverick")}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      vibe === "maverick"
                        ? "border-rose-600 bg-rose-50/50 text-rose-900 ring-2 ring-rose-100"
                        : "border-slate-100 bg-slate-50 hover:bg-slate-100 text-slate-700"
                    }`}
                  >
                    <div className="flex items-center space-x-1.5 mb-1">
                      <Zap className="w-3.5 h-3.5 text-rose-600" />
                      <span className="text-[11px] font-bold">The Maverick</span>
                    </div>
                    <span className="text-[9px] text-slate-500 block leading-tight">Focuses on big growth, aggressive risks, huge reward upside.</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setVibe("empathetic")}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      vibe === "empathetic"
                        ? "border-emerald-600 bg-emerald-50/50 text-emerald-900 ring-2 ring-emerald-100"
                        : "border-slate-100 bg-slate-50 hover:bg-slate-100 text-slate-700"
                    }`}
                  >
                    <div className="flex items-center space-x-1.5 mb-1">
                      <Heart className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-[11px] font-bold">Empathetic Guide</span>
                    </div>
                    <span className="text-[9px] text-slate-500 block leading-tight">Mindfulness, stress levels, heart-led paths & values.</span>
                  </button>
                </div>
              </div>

              {/* Analysis Mode / Framework */}
              <div className="space-y-1.5 pt-1">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide">
                  Analysis Framework Mode
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFramework("comprehensive")}
                    className={`p-2 rounded-xl text-center border text-[11px] font-semibold transition-all ${
                      framework === "comprehensive"
                        ? "border-indigo-600 bg-slate-900 text-white"
                        : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    Comprehensive Matrix
                  </button>
                  <button
                    type="button"
                    onClick={() => setFramework("pros_cons")}
                    className={`p-2 rounded-xl text-center border text-[11px] font-semibold transition-all ${
                      framework === "pros_cons"
                        ? "border-indigo-600 bg-slate-900 text-white"
                        : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    Pros & Cons List
                  </button>
                  <button
                    type="button"
                    onClick={() => setFramework("swot")}
                    className={`p-2 rounded-xl text-center border text-[11px] font-semibold transition-all ${
                      framework === "swot"
                        ? "border-indigo-600 bg-slate-900 text-white"
                        : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    SWOT Analysis Focus
                  </button>
                  <button
                    type="button"
                    onClick={() => setFramework("comparison")}
                    className={`p-2 rounded-xl text-center border text-[11px] font-semibold transition-all ${
                      framework === "comparison"
                        ? "border-indigo-600 bg-slate-900 text-white"
                        : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    Comparison Grid Table
                  </button>
                </div>
              </div>

              {/* Action submits */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full relative py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-md active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed uppercase"
                  id="submit-evaluate-btn"
                >
                  {loading ? (
                    <div className="flex items-center justify-center space-x-2">
                      <div className="w-4 h-4 border-2 border-white/50 border-t-white rounded-full animate-spin" />
                      <span>Counselor Analysing...</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center space-x-1">
                      <Sparkles className="w-4 h-4 text-indigo-200" />
                      <span>Let AI Tiebreak!</span>
                    </div>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* RIGHT VIEW: Evaluation Dashboard */}
          <div className={`lg:col-span-7 ${!results && "hidden lg:block lg:col-span-7"}`}>
            
            <AnimatePresence mode="wait">
              {!results && !loading ? (
                // Onboarding Initial Card
                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="bg-white border-2 border-dashed border-slate-200 rounded-3xl p-10 text-center flex flex-col items-center justify-center min-h-[480px] space-y-4"
                >
                  <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center">
                    <Brain className="w-7 h-7" />
                  </div>
                  <h3 className="text-base font-bold text-slate-800">Ready to break the tie?</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                    Simply state what choice you are evaluating, detail some dynamic options, and watch our custom tactical agents formulate a decision report.
                  </p>
                  <div className="pt-2">
                    <span className="text-[10px] text-slate-400 font-mono tracking-widest uppercase">Select a preset or type a topic to start</span>
                  </div>
                </motion.div>
              ) : loading ? (
                // Loading screen with premium feeling text
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="bg-white border border-slate-200 rounded-3xl p-10 text-center flex flex-col items-center justify-center min-h-[480px] space-y-6"
                >
                  <div className="relative">
                    <div className="w-16 h-16 border-4 border-slate-100 border-t-indigo-600 rounded-full animate-spin absolute inset-0 duration-1000" />
                    <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center">
                      <Scale className="w-6 h-6 text-indigo-600 animate-pulse" />
                    </div>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Analyzing Your Dilemma...</h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto text-center leading-relaxed">
                      Our custom counselor is mapping trade-offs, computing decision confidence metrics, and formulating reflectives.
                    </p>
                  </div>
                  <div className="bg-slate-50 px-4 py-2 rounded-xl text-[10px] text-slate-400 font-mono tracking-wide uppercase">
                    Configured Vibe: <span className="text-slate-700">{vibe}</span>
                  </div>
                </motion.div>
              ) : results ? (
                // Results Output Area
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-6"
                  id="results-panel"
                >
                  
                  {/* Top Summary Banner */}
                  <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-4 border-b border-slate-100">
                      <div>
                        <span className="text-[9px] bg-indigo-50 text-indigo-700 font-bold tracking-widest uppercase px-2 py-0.5 rounded-full">
                          AI Tiebreaker Report
                        </span>
                        <h2 className="text-base font-bold text-slate-800 mt-1.5 line-clamp-2">{results.analysisTitle}</h2>
                      </div>
                      
                      <div className="flex items-center space-x-2 mt-3 md:mt-0">
                        <button
                          onClick={handleCopyReport}
                          className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors flex items-center space-x-1 text-xs"
                          title="Copy text summary"
                          id="copy-report-btn"
                        >
                          {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                          <span className="text-xs">{copied ? "Copied" : "Copy"}</span>
                        </button>
                      </div>
                    </div>

                    {/* Recommendation Overview Block */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-5 items-center">
                      
                      {/* confidence Gauge element scale */}
                      <div className="md:col-span-4 flex flex-col items-center justify-center text-center py-2 border-r border-slate-100">
                        <div className="relative flex items-center justify-center w-28 h-28">
                          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                            {/* Background circle */}
                            <circle cx="50" cy="50" r="42" stroke="#f1f5f9" strokeWidth="8" fill="transparent" />
                            {/* Animated circle progress indicator */}
                            <circle
                              cx="50"
                              cy="50"
                              r="42"
                              stroke={results.recommendation.confidence >= 75 ? "#4f46e5" : results.recommendation.confidence >= 55 ? "#0284c7" : "#d97706"}
                              strokeWidth="8"
                              fill="transparent"
                              strokeDasharray="264"
                              strokeDashoffset={264 - (2.64 * results.recommendation.confidence)}
                              strokeLinecap="round"
                            />
                          </svg>
                          <div className="absolute flex flex-col items-center justify-center">
                            <span className="text-2xl font-black text-slate-800 leading-none">{results.recommendation.confidence}%</span>
                            <span className="text-[8px] font-bold text-slate-400 tracking-wider uppercase mt-1">CONFIDENCE</span>
                          </div>
                        </div>
                      </div>

                      {/* Summary details */}
                      <div className="md:col-span-8 space-y-2">
                        <div className="text-left">
                          <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest block">The Recommended Choice</span>
                          <h3 className="text-base font-black text-indigo-600 mt-0.5 flex items-center">
                            <CheckCircle2 className="w-4 h-4 mr-1 text-emerald-600 shrink-0" />
                            <span>{results.recommendation.recommendedOptionName}</span>
                          </h3>
                        </div>

                        <div className="text-xs text-slate-600 leading-relaxed bg-slate-50/80 p-3.5 rounded-xl border border-slate-100">
                          <p className="font-medium text-slate-800 italic mb-2">"{results.recommendation.summaryReasoning}"</p>
                          <div className="flex items-center space-x-1">
                            <span className="text-[9px] font-bold text-slate-400 uppercase">Primary Decider Driver:</span>
                            <span className="text-[10px] bg-slate-200 text-slate-800 px-2 py-0.5 rounded font-bold capitalize">
                              {results.recommendation.primaryDriver}
                            </span>
                          </div>
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* Tabs Controls */}
                  <div className="flex border-b border-slate-200 space-x-1 overflow-x-auto scroller-hidden">
                    <button
                      onClick={() => setActiveTab('battleground')}
                      className={`py-2 px-3.5 text-xs font-semibold rounded-t-xl transition-all whitespace-nowrap ${
                        activeTab === 'battleground'
                          ? "bg-white border-t border-x border-slate-200 text-indigo-600 font-bold"
                          : "text-slate-500 hover:text-slate-800 hover:bg-slate-100/50"
                      }`}
                    >
                      💡 Battleground Pros/Cons
                    </button>
                    {results.swot && (
                      <button
                        onClick={() => setActiveTab('swot')}
                        className={`py-2 px-3.5 text-xs font-semibold rounded-t-xl transition-all whitespace-nowrap ${
                          activeTab === 'swot'
                            ? "bg-white border-t border-x border-slate-200 text-indigo-600 font-bold"
                            : "text-slate-500 hover:text-slate-800 hover:bg-slate-100/50"
                        }`}
                      >
                        ⚡ SWOT Grid
                      </button>
                    )}
                    {results.comparisonMatrix && results.comparisonMatrix.length > 0 && (
                      <button
                        onClick={() => setActiveTab('matrix')}
                        className={`py-2 px-3.5 text-xs font-semibold rounded-t-xl transition-all whitespace-nowrap ${
                          activeTab === 'matrix'
                            ? "bg-white border-t border-x border-slate-200 text-indigo-600 font-bold"
                            : "text-slate-500 hover:text-slate-800 hover:bg-slate-100/50"
                        }`}
                      >
                        📊 Metrics Matrix
                      </button>
                    )}
                    <button
                      onClick={() => setActiveTab('tradeoffs')}
                      className={`py-2 px-3.5 text-xs font-semibold rounded-t-xl transition-all whitespace-nowrap ${
                        activeTab === 'tradeoffs'
                          ? "bg-white border-t border-x border-slate-200 text-indigo-600 font-bold"
                          : "text-slate-500 hover:text-slate-800 hover:bg-slate-100/50"
                      }`}
                    >
                      ⚖️ Trade-offs
                    </button>
                    <button
                      onClick={() => setActiveTab('reflection')}
                      className={`py-2 px-3.5 text-xs font-semibold rounded-t-xl transition-all whitespace-nowrap ${
                        activeTab === 'reflection'
                          ? "bg-white border-t border-x border-slate-200 text-indigo-600 font-bold"
                          : "text-slate-500 hover:text-slate-800 hover:bg-slate-100/50"
                      }`}
                    >
                      📖 Reflection Ask
                    </button>
                  </div>

                  {/* Tabs Workspace content panels */}
                  <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs leading-normal">
                    <AnimatePresence mode="wait">
                      
                      {/* TAB 1: BATTLEGROUND PROS & CONS */}
                      {activeTab === 'battleground' && (
                        <motion.div
                          key="battleground"
                          initial={{ opacity: 0, y: 5 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -5 }}
                          className="space-y-6"
                        >
                          <div className="space-y-8">
                            {results.optionsAnalysis.map((opt) => (
                              <div key={opt.optionId || opt.optionName} className="border-b border-dashed border-slate-100 pb-6 last:border-b-0 last:pb-0">
                                <div className="flex items-center space-x-2 mb-3">
                                  <div className="w-1.5 h-6 bg-slate-900 rounded-full" />
                                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-800">{opt.optionName}</h4>
                                </div>

                                {/* Scorecard Meters */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                                  {opt.scorecard.map((item) => (
                                    <div key={item.factor} className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-left">
                                      <div className="flex justify-between items-center text-[11px] mb-1">
                                        <span className="font-semibold text-slate-600">{item.factor}</span>
                                        <span className={getScoreTextColor(item.value)}>{item.value}/10</span>
                                      </div>
                                      <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                                        <div className={`h-full rounded-full ${getScoreColor(item.value)}`} style={{ width: `${item.value * 10}%` }} />
                                      </div>
                                    </div>
                                  ))}
                                </div>

                                {/* Symmetric Pros and Cons Lists */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div className="bg-emerald-50/40 border border-emerald-100 p-4 rounded-xl text-left">
                                    <h5 className="text-[10px] font-bold text-emerald-800 uppercase tracking-wide mb-2.5 flex items-center">
                                      <Check className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                                      <span>Pros / Upsides</span>
                                    </h5>
                                    <ul className="space-y-1.5">
                                      {opt.pros.map((p, idx) => (
                                        <li key={idx} className="text-xs text-slate-700 flex items-start space-x-1.5 leading-relaxed">
                                          <span className="text-emerald-500 font-bold shrink-0">•</span>
                                          <span>{p}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>

                                  <div className="bg-rose-50/40 border border-rose-100 p-4 rounded-xl text-left">
                                    <h5 className="text-[10px] font-bold text-rose-800 uppercase tracking-wide mb-2.5 flex items-center">
                                      <Flame className="w-3.5 h-3.5 mr-1 text-rose-600" />
                                      <span>Cons / Downsides</span>
                                    </h5>
                                    <ul className="space-y-1.5">
                                      {opt.cons.map((c, idx) => (
                                        <li key={idx} className="text-xs text-slate-700 flex items-start space-x-1.5 leading-relaxed">
                                          <span className="text-rose-400 font-bold shrink-0">•</span>
                                          <span>{c}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}

                      {/* TAB 2: SWOT MATRIX */}
                      {activeTab === 'swot' && results.swot && (
                        <motion.div
                          key="swot"
                          initial={{ opacity: 0, y: 5 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -5 }}
                          className="space-y-4"
                        >
                          <div className="text-center pb-2">
                            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Unified Decision SWOT Context</h4>
                            <p className="text-[11px] text-slate-400">Strengths and Weaknesses reside internally, whereas Opportunities and Threats are external constraints.</p>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Strengths */}
                            <div className="bg-emerald-50/50 border border-emerald-100 p-4 rounded-2xl text-left">
                              <div className="flex items-center space-x-2 border-b border-emerald-100 pb-2 mb-3">
                                <Sparkles className="w-4 h-4 text-emerald-600" />
                                <h5 className="font-bold text-xs text-emerald-800 uppercase">S - Strengths</h5>
                              </div>
                              <ul className="space-y-1.5">
                                {results.swot.strengths.map((item, idx) => (
                                  <li key={idx} className="text-xs text-slate-700 leading-relaxed flex items-start space-x-1.5">
                                    <span className="text-emerald-500 font-bold shrink-0">•</span>
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            {/* Weaknesses */}
                            <div className="bg-amber-50/50 border border-amber-100 p-4 rounded-2xl text-left">
                              <div className="flex items-center space-x-2 border-b border-amber-100 pb-2 mb-3">
                                <Shield className="w-4 h-4 text-amber-600" />
                                <h5 className="font-bold text-xs text-amber-800 uppercase">W - Weaknesses</h5>
                              </div>
                              <ul className="space-y-1.5">
                                {results.swot.weaknesses.map((item, idx) => (
                                  <li key={idx} className="text-xs text-slate-700 leading-relaxed flex items-start space-x-1.5">
                                    <span className="text-amber-500 font-bold shrink-0">•</span>
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            {/* Opportunities */}
                            <div className="bg-blue-50/50 border border-blue-100 p-4 rounded-2xl text-left">
                              <div className="flex items-center space-x-2 border-b border-blue-100 pb-2 mb-3">
                                <TrendingUp className="w-4 h-4 text-blue-600" />
                                <h5 className="font-bold text-xs text-blue-800 uppercase">O - Opportunities</h5>
                              </div>
                              <ul className="space-y-1.5">
                                {results.swot.opportunities.map((item, idx) => (
                                  <li key={idx} className="text-xs text-slate-700 leading-relaxed flex items-start space-x-1.5">
                                    <span className="text-blue-500 font-bold shrink-0">•</span>
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            {/* Threats */}
                            <div className="bg-rose-50/50 border border-rose-100 p-4 rounded-2xl text-left">
                              <div className="flex items-center space-x-2 border-b border-rose-100 pb-2 mb-3">
                                <AlertTriangle className="w-4 h-4 text-rose-600" />
                                <h5 className="font-bold text-xs text-rose-800 uppercase">T - Threats</h5>
                              </div>
                              <ul className="space-y-1.5">
                                {results.swot.threats.map((item, idx) => (
                                  <li key={idx} className="text-xs text-slate-700 leading-relaxed flex items-start space-x-1.5">
                                    <span className="text-rose-500 font-bold shrink-0">•</span>
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        </motion.div>
                      )}

                      {/* TAB 3: COMPARISON MATRIX TABLE */}
                      {activeTab === 'matrix' && results.comparisonMatrix && (
                        <motion.div
                          key="matrix"
                          initial={{ opacity: 0, y: 5 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -5 }}
                          className="overflow-x-auto"
                        >
                          <table className="w-full text-left text-xs text-slate-600 border-collapse">
                            <thead>
                              <tr className="bg-slate-50 border-b border-slate-200">
                                <th className="p-3 font-semibold text-slate-800 w-1/3">Evaluation Criterion</th>
                                {results.optionsAnalysis.map((opt) => (
                                  <th key={opt.optionId || opt.optionName} className="p-3 font-bold text-slate-800 md:text-center text-left">
                                    {opt.optionName}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {results.comparisonMatrix.map((row, index) => (
                                <tr key={index} className="border-b border-slate-100 hover:bg-slate-50/55 transition-colors">
                                  <td className="p-3 font-semibold text-slate-800 align-top">{row.criterion}</td>
                                  {results.optionsAnalysis.map((opt) => {
                                    // Map based on option ID or Option name checks
                                    const ratingTxt = row.ratings[opt.optionId] || row.ratings[opt.optionName] || "N/A";
                                    return (
                                      <td key={opt.optionId || opt.optionName} className="p-3 align-top leading-relaxed text-[11px] md:text-center text-left">
                                        <div className="md:max-w-xs md:mx-auto bg-slate-50 rounded-lg p-2 md:bg-transparent md:p-0">
                                          {ratingTxt}
                                        </div>
                                      </td>
                                    );
                                  })}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </motion.div>
                      )}

                      {/* TAB 4: TRADE OFFS */}
                      {activeTab === 'tradeoffs' && (
                        <motion.div
                          key="tradeoffs"
                          initial={{ opacity: 0, y: 5 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -5 }}
                          className="space-y-4 text-left"
                        >
                          <div className="border-b border-slate-100 pb-2 mb-3">
                            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">The Trade-Off Trade Ledger</h4>
                            <p className="text-[11px] text-slate-400">A clear representation of what you obtain versus what you relinquish for each option.</p>
                          </div>

                          <div className="space-y-3">
                            {results.tradeOffs.map((t, idx) => (
                              <div key={idx} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 transition-all hover:bg-slate-100/50">
                                <div className="flex items-center space-x-1 text-xs font-bold text-indigo-700 mb-2">
                                  <ArrowRight className="w-3.5 h-3.5" />
                                  <span>If you choose: <span className="underline underline-offset-2">{t.ifYouChoose}</span></span>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs text-slate-700">
                                  <div className="bg-emerald-50 border border-emerald-100/60 rounded-xl p-3">
                                    <span className="block text-[10px] uppercase tracking-wide font-black text-emerald-800 mb-1">✓ Then You Gain</span>
                                    <span>{t.thenYouGain}</span>
                                  </div>
                                  <div className="bg-rose-50 border border-rose-100/60 rounded-xl p-3">
                                    <span className="block text-[10px] uppercase tracking-wide font-black text-rose-800 mb-1">✗ But You Sacrifice</span>
                                    <span>{t.butYouSacrifice}</span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}

                      {/* TAB 5: REFLECTION */}
                      {activeTab === 'reflection' && (
                        <motion.div
                          key="reflection"
                          initial={{ opacity: 0, y: 5 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -5 }}
                          className="space-y-4 text-left"
                        >
                          <div className="border-b border-slate-100 pb-2 flex items-center mb-1">
                            <BookOpen className="w-4 h-4 text-indigo-500 mr-1.5" />
                            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Reflective Strategy Questions</h4>
                          </div>

                          <p className="text-xs text-slate-500">
                            Ask yourself these pointed queries. The Tiebreaker highlights these to prompt complete alignment on emotional, professional, or financial levels.
                          </p>

                          <div className="grid grid-cols-1 gap-2.5">
                            {results.reflectiveQuestions.map((q, idx) => (
                              <div key={idx} className="bg-indigo-50/50 border border-indigo-100/40 p-4 rounded-2xl flex items-start space-x-3">
                                <span className="flex items-center justify-center w-5 h-5 bg-indigo-100 text-indigo-700 text-[10px] font-bold rounded-lg shrink-0 mt-0.5">
                                  0{idx + 1}
                                </span>
                                <p className="text-xs font-semibold text-slate-800 pt-0.5 leading-relaxed">
                                  {q}
                                </p>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}

                    </AnimatePresence>
                  </div>

                  {/* Disclaimer banner */}
                  <div className="bg-slate-100 border border-slate-200 rounded-2xl p-4 flex items-start space-x-2.5 text-left text-slate-500">
                    <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <p className="text-[10px] leading-relaxed">
                      <strong>The Tiebreaker Disclaimer:</strong> This decision analysis dashboard serves purely as a structured analytical tool utilizing Gemini. Decisions are ultimately personal choices dependent on individual context. Use statistics and reflection metrics thoughtfully.
                    </p>
                  </div>

                </motion.div>
              ) : null}
            </AnimatePresence>

          </div>

        </div>

      </main>
      
    </div>
  );
}
