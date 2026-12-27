import React, { useState, useEffect } from "react";

// Returns YYYY-MM-DD using the user's LOCAL date, not UTC.
// (new Date().toISOString() always uses UTC, which is wrong for users
// ahead of UTC — e.g. in IST, the UTC date is still "yesterday" until
// ~5:30 AM local time, causing today's dashboard to show yesterday's log.)
const getLocalDateStr = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

// ─── Manual Entry Modal ───────────────────────────────────────────────────────
const ManualEntryModal = ({ user, todayStr, onClose, onSaved }) => {
  const [step, setStep] = useState("input"); // "input" | "reviewing" | "saving" | "done"
  const [foodText, setFoodText] = useState("");
  const [estimated, setEstimated] = useState(null); // parsed nutrition from AI
  const [error, setError] = useState("");

  const estimateNutrition = async () => {
    if (!foodText.trim()) return;
    setStep("reviewing");
    setError("");
    try {
      const res = await fetch(
        "https://snapplate-backend.onrender.com/api/nutrition/estimate",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ foodText }),
        },
      );
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setEstimated(data);
    } catch (e) {
      setError(
        "Couldn't estimate nutrition. Try describing the food more clearly.",
      );
      setStep("input");
    }
  };

  const saveEntry = async () => {
    if (!estimated) return;
    setStep("saving");
    try {
      await fetch(
        "https://snapplate-backend.onrender.com/api/nutrition/log-intake",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_uid: user.uid,
            date: todayStr,
            food_name: estimated.food_name,
            status: "Consumed",
            servingsConsumed: 1,
            baseMacros: {
              calories: estimated.calories,
              protein: estimated.protein,
              carbs: estimated.carbs,
              fats: estimated.fats,
              sodium: estimated.sodium,
              fiber: 0,
              sugar: 0,
            },
          }),
        },
      );
      setStep("done");
      setTimeout(() => {
        onSaved();
        onClose();
      }, 1200);
    } catch (e) {
      setError("Failed to save. Check your connection and try again.");
      setStep("reviewing");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm px-4 pb-6 sm:pb-0"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-orange-500 to-amber-400 px-6 py-5 flex justify-between items-center">
          <div>
            <h3 className="font-extrabold text-white text-base">
              🍽️ Log a Meal
            </h3>
            <p className="text-orange-100 text-[11px] mt-0.5">
              Describe what you ate AI will estimate the nutrition
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-white/70 hover:text-white text-xl leading-none font-bold"
          >
            ✕
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          {/* Input step */}
          {(step === "input" || step === "reviewing") && (
            <>
              <div>
                <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block mb-2">
                  What did you eat?
                </label>
                <textarea
                  value={foodText}
                  onChange={(e) => setFoodText(e.target.value)}
                  placeholder="e.g. 2 slices of pepperoni pizza and a can of Coke"
                  rows={3}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 resize-none focus:outline-none focus:ring-2 focus:ring-orange-400 placeholder:text-gray-300"
                  disabled={step === "reviewing"}
                />
              </div>
              {error && (
                <p className="text-xs text-red-500 font-medium">{error}</p>
              )}
              <button
                onClick={estimateNutrition}
                disabled={!foodText.trim() || step === "reviewing"}
                className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-gray-200 disabled:text-gray-400 text-white font-bold text-sm py-3 rounded-xl transition"
              >
                {step === "reviewing"
                  ? "✨ Estimating nutrition..."
                  : "Estimate Nutrition →"}
              </button>
            </>
          )}

          {/* Review step */}
          {step === "reviewing" && estimated && (
            <>
              <div className="bg-orange-50 border border-orange-100 rounded-2xl p-4 space-y-3">
                <p className="text-xs font-black text-gray-700 uppercase tracking-wider">
                  {estimated.food_name}
                </p>

                {/* Calories */}
                <div className="flex items-end gap-1">
                  <span className="text-3xl font-black text-orange-500">
                    {estimated.calories}
                  </span>
                  <span className="text-sm text-gray-500 font-bold mb-1">
                    kcal
                  </span>
                </div>

                {/* Macro grid */}
                <div className="grid grid-cols-4 gap-2 pt-1">
                  {[
                    {
                      label: "Protein",
                      val: `${estimated.protein}g`,
                      color: "text-green-600",
                    },
                    {
                      label: "Carbs",
                      val: `${estimated.carbs}g`,
                      color: "text-blue-600",
                    },
                    {
                      label: "Fats",
                      val: `${estimated.fats}g`,
                      color: "text-yellow-600",
                    },
                    {
                      label: "Sodium",
                      val: `${estimated.sodium}mg`,
                      color: "text-red-500",
                    },
                  ].map(({ label, val, color }) => (
                    <div
                      key={label}
                      className="bg-white border rounded-xl p-2 text-center"
                    >
                      <p className="text-[9px] text-gray-400 font-bold uppercase">
                        {label}
                      </p>
                      <p className={`text-xs font-black ${color}`}>{val}</p>
                    </div>
                  ))}
                </div>

                <p className="text-[10px] text-gray-400 pt-1">
                  ⚠️ AI estimates — actual values may vary. Edit the description
                  above if something looks off.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => {
                    setEstimated(null);
                    setStep("input");
                  }}
                  className="border border-gray-200 text-gray-600 font-bold text-sm py-2.5 rounded-xl hover:bg-gray-50 transition"
                >
                  ← Edit
                </button>
                <button
                  onClick={saveEntry}
                  className="bg-gray-900 text-white font-bold text-sm py-2.5 rounded-xl hover:bg-gray-800 transition"
                >
                  Save to Log ✓
                </button>
              </div>
            </>
          )}

          {/* Saving */}
          {step === "saving" && (
            <div className="py-8 text-center">
              <p className="text-sm font-bold text-gray-500 animate-pulse">
                Saving your entry...
              </p>
            </div>
          )}

          {/* Done */}
          {step === "done" && (
            <div className="py-8 text-center space-y-1">
              <p className="text-3xl">✅</p>
              <p className="text-sm font-bold text-gray-700">
                Logged successfully!
              </p>
              <p className="text-xs text-gray-400">
                Updating your dashboard...
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────
const NutritionAnalyzer = ({ user }) => {
  const [dayLog, setDayLog] = useState(null);
  const [aiInsights, setAiInsights] = useState([]);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [showManualEntry, setShowManualEntry] = useState(false);

  const todayStr = getLocalDateStr();

  useEffect(() => {
    fetchDailyIntake();
  }, [user.uid]);

  const fetchDailyIntake = () => {
    fetch(
      `https://snapplate-backend.onrender.com/api/nutrition/daily/${user.uid}/${todayStr}`,
    )
      .then((res) => res.json())
      .then((data) => {
        if (data) setDayLog(data);
      });
  };

  const triggerAiInsightsScan = async () => {
    setInsightsLoading(true);
    try {
      const res = await fetch(
        `https://snapplate-backend.onrender.com/api/nutrition/insights/${user.uid}/${todayStr}`,
      );
      if (res.ok) setAiInsights(await res.json());
    } catch (err) {
      console.error(err);
    } finally {
      setInsightsLoading(false);
    }
  };

  // Safely sum macros from today's logs
  const totalCals =
    dayLog?.consumption_logs?.reduce((s, i) => s + i.calories, 0) || 0;
  const totalProt =
    dayLog?.consumption_logs?.reduce((s, i) => s + i.protein, 0) || 0;
  const totalCarb =
    dayLog?.consumption_logs?.reduce((s, i) => s + i.carbs, 0) || 0;
  const totalFat =
    dayLog?.consumption_logs?.reduce((s, i) => s + i.fats, 0) || 0;
  const totalSodium =
    dayLog?.consumption_logs?.reduce((s, i) => s + i.sodium, 0) || 0;

  return (
    <div className="max-w-5xl mx-auto pb-24 px-4">
      {showManualEntry && (
        <ManualEntryModal
          user={user}
          todayStr={todayStr}
          onClose={() => setShowManualEntry(false)}
          onSaved={fetchDailyIntake}
        />
      )}

      <div className="flex justify-between items-center mb-1">
        <h2 className="text-3xl font-extrabold">🥗 Food Intake Tracker</h2>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowManualEntry(true)}
            className="flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition shadow-sm"
          >
            <span>＋</span> Log Manually
          </button>
          <span className="text-xs bg-gray-100 text-gray-500 font-bold px-3 py-1 rounded-lg">
            Today: {todayStr}
          </span>
        </div>
      </div>
      <p className="text-gray-500 mb-8">
        Track everything you eat today and get a clear picture of your daily
        nutrition.
      </p>

      <div className="grid grid-cols-12 gap-8 items-start">
        {/* Left Column */}
        <div className="col-span-7 space-y-6">
          <div className="bg-white border rounded-3xl p-6 shadow-xs space-y-4">
            <h3 className="font-bold text-gray-900 text-sm border-b pb-2">
              📊 Today's Macros
            </h3>

            {/* Calories */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-orange-600">🔥 Energy (Calories)</span>
                <span className="text-gray-900">{totalCals} / 2200 kcal</span>
              </div>
              <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-orange-500 h-full rounded-full transition-all"
                  style={{
                    width: `${Math.min((totalCals / 2200) * 100, 100)}%`,
                  }}
                />
              </div>
            </div>

            {/* Protein */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-green-600">💪 Protein</span>
                <span className="text-gray-900">{totalProt} / 75 g</span>
              </div>
              <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-green-500 h-full rounded-full transition-all"
                  style={{ width: `${Math.min((totalProt / 75) * 100, 100)}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-2">
              <div className="bg-gray-50/70 p-3 rounded-xl border text-center">
                <p className="text-[10px] text-gray-400 font-bold uppercase">
                  Carbs
                </p>
                <p className="text-sm font-black text-slate-800">
                  {totalCarb}g
                </p>
              </div>
              <div className="bg-gray-50/70 p-3 rounded-xl border text-center">
                <p className="text-[10px] text-gray-400 font-bold uppercase">
                  Fats
                </p>
                <p className="text-sm font-black text-slate-800">{totalFat}g</p>
              </div>
              <div className="bg-gray-50/70 p-3 rounded-xl border text-center">
                <p className="text-[10px] text-gray-400 font-bold uppercase">
                  Sodium
                </p>
                <p className="text-sm font-black text-red-600">
                  {totalSodium}mg
                </p>
              </div>
            </div>
          </div>

          {/* AI Nutrition Insights */}
          <div className="bg-gradient-to-r from-gray-900 to-slate-800 rounded-3xl p-6 text-white relative overflow-hidden shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="font-bold text-base">
                  ✨ AI Nutrition Insights
                </h3>
                <p className="text-[11px] text-gray-300">
                  Get a personalised breakdown of your intake and tips to
                  improve your nutrition today.
                </p>
              </div>
              <button
                type="button"
                onClick={triggerAiInsightsScan}
                disabled={insightsLoading}
                className="p-2 bg-slate-700 hover:bg-orange-500 rounded-xl transition text-xs"
              >
                {insightsLoading ? "⏳" : "🪄"}
              </button>
            </div>

            {aiInsights.length === 0 ? (
              <button
                type="button"
                onClick={triggerAiInsightsScan}
                disabled={insightsLoading}
                className="w-full bg-white text-gray-900 font-bold text-xs py-2.5 rounded-xl"
              >
                {insightsLoading
                  ? "Analysing your intake..."
                  : "Get AI Insights"}
              </button>
            ) : (
              <div className="space-y-2">
                {aiInsights.map((insight, index) => (
                  <div
                    key={index}
                    className="flex gap-3 bg-white/10 p-3 rounded-xl border border-white/5 items-start text-xs font-medium leading-relaxed"
                  >
                    <span className="text-orange-400">💡</span>
                    <p>{insight}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column */}
        <div className="col-span-5 bg-white border rounded-3xl shadow-xs overflow-hidden min-h-[380px]">
          <h3 className="p-4 border-b font-bold text-xs text-gray-400 uppercase tracking-wider bg-gray-50/50">
            Today's Food Log
          </h3>
          <div className="divide-y max-h-[330px] overflow-y-auto">
            {!dayLog?.consumption_logs ||
            dayLog.consumption_logs.length === 0 ? (
              <p className="text-center text-xs text-gray-400 py-24 px-4">
                Nothing logged yet. Use the Meal Planner or tap "Log Manually"
                to add what you've eaten today.
              </p>
            ) : (
              dayLog.consumption_logs.map((item, idx) => (
                <div
                  key={idx}
                  className="p-4 px-6 flex justify-between items-center hover:bg-gray-50/40 transition"
                >
                  <div>
                    <h4
                      className={`font-bold text-xs ${item.status === "Skipped" ? "line-through text-gray-400" : "text-gray-800"}`}
                    >
                      {item.status === "Skipped"
                        ? "🚫"
                        : item.source === "manual"
                          ? "✏️"
                          : "✅"}{" "}
                      {item.food_name}
                    </h4>
                    <span
                      className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md mt-1 inline-block border ${item.status === "Skipped" ? "bg-red-50 text-red-500" : item.source === "manual" ? "bg-orange-50 text-orange-500 border-orange-100" : "bg-green-50 text-green-600"}`}
                    >
                      {item.status === "Skipped"
                        ? "Skipped"
                        : item.source === "manual"
                          ? "Manually Logged"
                          : `${item.servingsConsumed} Servings`}
                    </span>
                  </div>
                  <p className="text-xs font-black text-slate-700">
                    +{item.calories} kcal
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default NutritionAnalyzer;
