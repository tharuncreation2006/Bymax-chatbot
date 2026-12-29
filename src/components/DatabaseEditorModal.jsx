import React, { useState, useEffect } from "react";
import { Database, Plus, Trash2, X, CheckCircle2, Search, Download } from "lucide-react";
import { getPredefinedRules, addPredefinedRule, deletePredefinedRule, generateRulesSQL } from "../utils/customDatabase";
import {
  fetchRulesFromBackend,
  addRuleOnBackend,
  deleteRuleOnBackend,
  fetchRulesSqlExportFromBackend,
} from "../utils/apiClient";

export default function DatabaseEditorModal({ onClose, onRulesUpdated }) {
  const [rules, setRules] = useState(getPredefinedRules());
  const [keyword, setKeyword] = useState("");
  const [response, setResponse] = useState("");
  const [emotionId, setEmotionId] = useState("neutral");
  const [searchQuery, setSearchQuery] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    fetchRulesFromBackend()
      .then((data) => {
        if (Array.isArray(data?.rules)) {
          setRules(data.rules);
        }
      })
      .catch(() => {});
  }, []);

  const handleAddRule = async (e) => {
    e.preventDefault();
    if (!keyword.trim() || !response.trim()) return;

    let updated;
    try {
      const data = await addRuleOnBackend(keyword, response, emotionId);
      updated = data.rules;
    } catch {
      updated = addPredefinedRule(keyword, response, emotionId);
    }

    setRules(updated);
    setKeyword("");
    setResponse("");
    setSuccessMsg("Predefined rule added to SQL database!");

    if (onRulesUpdated) onRulesUpdated();

    setTimeout(() => {
      setSuccessMsg("");
    }, 2000);
  };

  const handleDeleteRule = async (id) => {
    let updated;
    try {
      const data = await deleteRuleOnBackend(id);
      updated = data.rules;
    } catch {
      updated = deletePredefinedRule(id);
    }
    setRules(updated);
    if (onRulesUpdated) onRulesUpdated();
  };

  const handleExportSQL = async () => {
    let sqlContent;
    try {
      sqlContent = await fetchRulesSqlExportFromBackend();
    } catch {
      sqlContent = generateRulesSQL();
    }
    const blob = new Blob([sqlContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "baymax_database_export.sql";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredRules = rules.filter(r => 
    r.keyword.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.response.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl p-6 sm:p-8 border-2 border-slate-200 shadow-2xl max-h-[90vh] flex flex-col">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 pr-10">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-2xl bg-red-50 text-red-600 border border-red-200">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900">
                Predefined SQL Database Rules
              </h3>
              <p className="text-xs text-slate-500 font-semibold">
                Map input triggers to predefined outputs & export as `.sql` file
              </p>
            </div>
          </div>

          <button
            onClick={handleExportSQL}
            className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-colors"
            title="Download SQL File"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export .SQL</span>
          </button>
        </div>

        {/* Add New Rule Form */}
        <form onSubmit={handleAddRule} className="mt-4 p-4 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-red-800 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-red-600" /> Add Custom Trigger Mappings
            </span>
            {successMsg && (
              <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> {successMsg}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Trigger Keyword
              </label>
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="e.g. headache, exam, lonely"
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-red-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Predefined Baymax Reply
              </label>
              <input
                type="text"
                value={response}
                onChange={(e) => setResponse(e.target.value)}
                placeholder="e.g. Drink 250ml of water and rest your eyes in a dim room."
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs font-medium text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-red-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <select
              value={emotionId}
              onChange={(e) => setEmotionId(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-800"
            >
              <option value="joy">Emotion: Joy / Happy ☀️</option>
              <option value="sadness">Emotion: Sadness 🌧️</option>
              <option value="anxiety">Emotion: Anxiety 🌤️</option>
              <option value="anger">Emotion: Frustration 🔥</option>
              <option value="stress">Emotion: Stress ⚡</option>
              <option value="fatigue">Emotion: Fatigue 🌙</option>
              <option value="neutral">Emotion: Calm / Neutral 🌱</option>
            </select>

            <button
              type="submit"
              disabled={!keyword.trim() || !response.trim()}
              className="px-4 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold text-xs shadow-md transition-all flex items-center gap-1"
            >
              <Plus className="w-4 h-4" /> Save to SQL Database
            </button>
          </div>
        </form>

        {/* Database Search Bar */}
        <div className="mt-4 flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 border border-slate-200">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search predefined triggers & responses..."
            className="flex-1 bg-transparent text-xs text-slate-900 placeholder-slate-400 focus:outline-none"
          />
        </div>

        {/* Rules List */}
        <div className="flex-1 overflow-y-auto mt-3 space-y-2.5 pr-1">
          {filteredRules.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-xs font-medium">
              No matching predefined rules in SQL database.
            </div>
          ) : (
            filteredRules.map((rule) => (
              <div
                key={rule.id}
                className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 shadow-xs flex items-start justify-between gap-3 group hover:border-red-300 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-lg bg-red-100 text-red-800 font-extrabold text-[11px] uppercase tracking-wider">
                      Trigger: "{rule.keyword}"
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 uppercase">
                      [{rule.emotionId || "neutral"}]
                    </span>
                  </div>
                  <p className="text-xs text-slate-800 font-medium leading-relaxed">
                    "{rule.response}"
                  </p>
                </div>

                <button
                  onClick={() => handleDeleteRule(rule.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors flex-shrink-0"
                  title="Delete Predefined Rule"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

      </div>
    </div>
  );
}
