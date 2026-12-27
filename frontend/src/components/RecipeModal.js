import React, { useState, useEffect } from "react";

const RecipeModal = ({
  isOpen,
  onClose,
  recipe,
  user,
  onBookmark,
  isBookmarked: initialBookmarked = false,
}) => {
  const [servingsConsumed, setServingsConsumed] = useState(1);
  const [syncStatus, setSyncStatus] = useState(null); // null | "syncing" | "done" | "error"
  const [isBookmarked, setIsBookmarked] = useState(initialBookmarked);

  // Keep local bookmark state in sync whenever a new recipe is shown,
  // since the modal can be reused for different recipes without remounting.
  useEffect(() => {
    setIsBookmarked(initialBookmarked);
  }, [recipe, initialBookmarked]);

  if (!isOpen || !recipe) return null;

  const todayStr = new Date().toISOString().split("T")[0];

  const handleSyncToDashboard = async () => {
    if (syncStatus === "syncing" || syncStatus === "done") return;
    setSyncStatus("syncing");
    try {
      const res = await fetch(
        "https://snapplate-backend.onrender.com/api/nutrition/log-intake",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_uid: user.uid,
            date: todayStr,
            food_name: recipe.dish_name || recipe.title,
            status: "Consumed",
            servingsConsumed,
            baseMacros: {
              calories: Number(recipe.nutrition?.calories) || 0,
              protein: Number(recipe.nutrition?.protein) || 0,
              carbs: Number(recipe.nutrition?.carbs) || 0,
              fats: Number(recipe.nutrition?.fats) || 0,
              fiber: Number(recipe.nutrition?.fiber) || 0,
              sugar: Number(recipe.nutrition?.sugar) || 0,
              sodium: Number(recipe.nutrition?.sodium) || 0,
            },
          }),
        },
      );
      if (res.ok) setSyncStatus("done");
      else setSyncStatus("error");
    } catch (err) {
      console.error("Sync failed:", err);
      setSyncStatus("error");
    }
  };

  const handleBookmark = () => {
    if (isBookmarked || !onBookmark) return;
    onBookmark({
      title: recipe.dish_name || recipe.title,
      img: recipe.imageUrl || "🍛",
      source: "generated",
      cat: "General",
      ingredients: recipe.ingredients || [],
      instructions: recipe.instructions || [],
      substitutes: recipe.substitutes || [],
      chefTips: recipe.chefTips || [],
      nutrition: recipe.nutrition || {},
      servings: recipe.servings || recipe.yields || 2,
    });
    setIsBookmarked(true);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-3xl w-full p-8 space-y-6 max-h-[92vh] overflow-y-auto shadow-2xl relative border dark:border-slate-800">
        {/* Close */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 dark:hover:text-white font-black text-base p-1 transition"
        >
          ❌
        </button>

        {/* Header */}
        <div className="border-b dark:border-slate-800 pb-4 flex items-start justify-between gap-4 pr-8">
          <div>
            <span className="text-[10px] bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-black px-3 py-1 rounded-full uppercase tracking-wider">
              Recipe Details
            </span>
            <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-2">
              📋 {recipe.dish_name || recipe.title}
            </h3>
            {recipe.dietary_tag && (
              <div className="flex gap-2 items-center mt-2">
                <span className="text-xs font-bold text-gray-500">
                  Dietary Tag:
                </span>
                <span className="text-[11px] bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 px-2 py-0.5 rounded-md font-extrabold border dark:border-slate-700">
                  {recipe.dietary_tag}
                </span>
              </div>
            )}
          </div>

          {/* Bookmark button — shows "Bookmarked" once saved, otherwise the action button */}
          {onBookmark && (
            <button
              type="button"
              onClick={handleBookmark}
              disabled={isBookmarked}
              className={`shrink-0 font-bold text-xs px-4 py-2 rounded-xl transition flex items-center gap-1.5 ${
                isBookmarked
                  ? "bg-green-100 dark:bg-green-950/40 text-green-700 dark:text-green-400 cursor-default"
                  : "bg-orange-100 dark:bg-orange-950/40 hover:bg-orange-200 dark:hover:bg-orange-900/40 text-orange-700 dark:text-orange-400"
              }`}
            >
              {isBookmarked ? "✅ Bookmarked" : "🔖 Bookmark"}
            </button>
          )}
        </div>

        {/* Ingredients + Steps */}
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-5 space-y-3">
            <h4 className="font-bold text-xs text-gray-400 uppercase tracking-wider">
              Ingredients
            </h4>
            <ul className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1">
              {recipe.ingredients?.map((ing, idx) => (
                <li
                  key={idx}
                  className="text-xs bg-gray-50 dark:bg-slate-950 p-2.5 rounded-xl text-gray-700 dark:text-slate-300 border dark:border-slate-850 font-semibold"
                >
                  📍 {ing}
                </li>
              ))}
            </ul>
          </div>

          <div className="col-span-7 space-y-3">
            <h4 className="font-bold text-xs text-gray-400 uppercase tracking-wider">
              Step-by-Step Instructions
            </h4>
            <div className="space-y-2 max-h-[220px] overflow-y-auto bg-gray-50/40 dark:bg-slate-950/40 p-4 rounded-2xl border dark:border-slate-850 pr-2">
              {recipe.instructions?.map((step, idx) => (
                <div
                  key={idx}
                  className="text-xs text-gray-600 dark:text-slate-300 bg-white dark:bg-slate-900 p-2.5 rounded-xl border dark:border-slate-800/40 flex gap-2.5 items-start"
                >
                  <span className="font-black text-orange-500 bg-orange-50 dark:bg-orange-950/40 px-1.5 py-0.5 rounded-md">
                    {idx + 1}
                  </span>
                  <p className="font-medium leading-relaxed">{step}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Substitutes */}
        {recipe.substitutes?.length > 0 && (
          <div className="p-4 bg-gradient-to-r from-amber-50/40 to-orange-50/40 dark:from-slate-950 dark:to-slate-900 rounded-2xl border border-orange-100/50 dark:border-slate-800 space-y-2">
            <h5 className="text-[10px] font-black uppercase text-slate-500 tracking-wide">
              🔄 Ingredient Substitutes
            </h5>
            <div className="grid grid-cols-2 gap-2 pt-1">
              {recipe.substitutes.map((sub, i) => (
                <div
                  key={i}
                  className="bg-white dark:bg-slate-900 p-2 rounded-xl border dark:border-slate-800 flex justify-between items-center text-xs font-semibold"
                >
                  <span className="font-bold text-gray-400 line-through">
                    {sub.original}
                  </span>
                  <span className="text-gray-400 font-bold mx-1">➔</span>
                  <span className="font-extrabold text-green-600 bg-green-50 dark:bg-green-950/20 dark:text-green-400 px-2 py-0.5 rounded-lg border dark:border-green-900/40">
                    ✅ {sub.alternative}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Chef Tips */}
        {recipe.chefTips?.length > 0 && (
          <div className="p-4 bg-gradient-to-r from-amber-50/40 to-orange-50/40 dark:from-slate-950 dark:to-slate-900 rounded-2xl border border-orange-100/50 dark:border-slate-800 space-y-1.5">
            <h4 className="text-[11px] font-black uppercase text-orange-700 dark:text-orange-400 tracking-wider">
              🧑‍🍳 Chef Tips
            </h4>
            {recipe.chefTips.map((tip, i) => (
              <p
                key={i}
                className="text-xs text-gray-600 dark:text-slate-300 font-medium leading-relaxed pl-1"
              >
                🔹 {tip}
              </p>
            ))}
          </div>
        )}

        {/* Nutrition Footer */}
        <div className="bg-gray-900 dark:bg-slate-950 text-white p-5 rounded-2xl grid grid-cols-4 gap-4 items-center border dark:border-slate-800">
          <div className="text-center border-r border-white/10">
            <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">
              Per Serving
            </p>
            <p className="text-lg font-black text-orange-400 mt-0.5">
              {recipe.nutrition?.calories || 380} kcal
            </p>
            <span className="text-[8px] bg-white/10 text-gray-300 px-1.5 py-0.5 rounded block mt-1 w-max mx-auto font-bold">
              Yields: {recipe.servings || recipe.yields || 2} Servings
            </span>
          </div>
          <div className="text-center border-r border-white/10">
            <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">
              Protein
            </p>
            <p className="text-sm font-bold text-white mt-0.5">
              💪 {recipe.nutrition?.protein || 28}g
            </p>
          </div>
          <div className="text-center border-r border-white/10">
            <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">
              Carbs & Fats
            </p>
            <p className="text-xs font-semibold text-gray-300 mt-0.5">
              🌾 {recipe.nutrition?.carbs || 25}g Carbs
            </p>
            <p className="text-[10px] text-gray-400 font-medium">
              🥑 {recipe.nutrition?.fats || 20}g Fats
            </p>
          </div>
          <div className="text-center">
            <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">
              More Nutrients
            </p>
            <p className="text-[10px] font-medium text-gray-300">
              Fiber: {recipe.nutrition?.fiber || 7}g
            </p>
            <p className="text-[9px] text-gray-500">
              Sugar: {recipe.nutrition?.sugar || 6}g • Na:{" "}
              {recipe.nutrition?.sodium || 400}mg
            </p>
          </div>
        </div>

        {/* Success Toast */}
        {syncStatus === "done" && (
          <div className="flex items-center gap-3 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-900/40 text-green-700 dark:text-green-400 text-xs font-bold px-4 py-3 rounded-2xl">
            ✅ Logged to your nutrition dashboard for today!
          </div>
        )}

        {/* Log to Dashboard Bar */}
        <div className="bg-gray-50 dark:bg-slate-950 p-4 rounded-2xl border dark:border-slate-800 flex flex-col sm:flex-row justify-between gap-4 items-center">
          <div className="flex items-center gap-3">
            <label className="text-[10px] font-black uppercase text-gray-400 tracking-wider">
              Servings Consumed:
            </label>
            <select
              value={servingsConsumed}
              onChange={(e) => setServingsConsumed(Number(e.target.value))}
              className="w-20 p-2 bg-white dark:bg-slate-900 text-gray-900 dark:text-white border dark:border-slate-800 rounded-xl outline-none font-bold text-sm text-center focus:border-orange-400"
            >
              <option value={1}>1</option>
              <option value={2}>2</option>
              <option value={3}>3</option>
              <option value={4}>4</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleSyncToDashboard}
            disabled={syncStatus === "syncing" || syncStatus === "done"}
            className={`w-full sm:w-auto font-extrabold text-xs px-6 py-3 rounded-xl shadow-md transition ${
              syncStatus === "done"
                ? "bg-green-600 text-white cursor-default"
                : syncStatus === "error"
                  ? "bg-red-500 text-white hover:bg-red-600"
                  : "bg-gray-900 dark:bg-slate-800 text-white hover:bg-orange-600 dark:hover:bg-orange-600"
            }`}
          >
            {syncStatus === "syncing"
              ? "⏳ Syncing..."
              : syncStatus === "done"
                ? "✅ Logged"
                : syncStatus === "error"
                  ? "❌ Retry"
                  : "Log to Nutrition Dashboard"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default RecipeModal;
