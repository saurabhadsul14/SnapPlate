import React, { useState, useEffect, useRef } from "react";

// Helper: get current week number (ISO)
const getWeekNumber = (date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 4 - (d.getDay() || 7));
  const yearStart = new Date(d.getFullYear(), 0, 1);
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
};

const getTodayAbbr = () => {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return days[new Date().getDay()];
};

const DAY_ORDER = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const getDayIndex = (abbr) => DAY_ORDER.indexOf(abbr);

const getDayStatus = (dayAbbr, todayIndex) => {
  const idx = getDayIndex(dayAbbr);
  if (idx < todayIndex) return "past";
  if (idx === todayIndex) return "today";
  return "future";
};

// ─── TODAY VIEW (hoisted outside MealPlanner so it isn't redefined every render) ──
const TodayView = ({
  todayData,
  todaySlot,
  setTodaySlot,
  todaySlotRecipes,
  todayAbbr,
  handleOpenRecipeDetails,
  removeRecipeFromSlot,
  slotMap,
}) => {
  const slots = [
    { key: "breakfast", label: "Breakfast", icon: "🍳" },
    { key: "lunch", label: "Lunch", icon: "🥗" },
    { key: "dinner", label: "Dinner", icon: "🍲" },
  ];

  return (
    <div className="space-y-5">
      {/* Date header banner */}
      <div className="bg-gradient-to-r from-orange-500 to-amber-500 rounded-3xl p-5 text-white shadow-lg">
        <div className="flex justify-between items-start">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest opacity-80">
              Today's Meal Plan
            </span>
            <h3 className="text-2xl font-black mt-0.5">
              {new Date().toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </h3>
            <p className="text-xs opacity-75 mt-1 font-medium">
              Click any recipe to view full details or log intake
            </p>
          </div>
          <div className="bg-white/20 rounded-2xl px-4 py-2 text-center">
            <p className="text-[10px] font-black uppercase opacity-80">
              Meals Planned
            </p>
            <p className="text-2xl font-black">
              {(todayData.b?.length || 0) +
                (todayData.l?.length || 0) +
                (todayData.d_m?.length || 0)}
            </p>
          </div>
        </div>
      </div>

      {/* Meal slot tabs */}
      <div className="flex gap-2">
        {slots.map(({ key, label, icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTodaySlot(key)}
            className={`flex-1 flex flex-col items-center gap-1 py-3 rounded-2xl border font-bold text-xs transition-all ${
              todaySlot === key
                ? "bg-orange-500 text-white border-orange-500 shadow-md"
                : "bg-white dark:bg-slate-900 text-gray-500 dark:text-slate-400 border-gray-100 dark:border-slate-800 hover:border-orange-200"
            }`}
          >
            <span className="text-lg">{icon}</span>
            {label}
            <span
              className={`text-[9px] font-black ${todaySlot === key ? "opacity-80" : "text-gray-400 dark:text-slate-600"}`}
            >
              {todayData[slotMap[key]]?.length || 0} saved
            </span>
          </button>
        ))}
      </div>

      {/* Recipes for the selected slot */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border dark:border-slate-800 shadow-xs min-h-[260px]">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-gray-900 dark:text-white text-sm">
            {slots.find((s) => s.key === todaySlot)?.icon}{" "}
            {todaySlot.charAt(0).toUpperCase() + todaySlot.slice(1)}
          </h3>
          <span className="bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-black text-[9px] uppercase px-2 py-0.5 rounded-full">
            {todaySlotRecipes.length} Saved
          </span>
        </div>

        {todaySlotRecipes.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 gap-2">
            <span className="text-4xl opacity-20">🍽️</span>
            <p className="text-xs text-gray-400 font-medium text-center">
              No meals planned for this slot yet.
              <br />
              <span className="text-orange-400 font-bold">
                Switch to Full Week view to add meals →
              </span>
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {todaySlotRecipes.map((recipe) => (
              <div
                key={recipe._id}
                className="flex gap-3 p-2.5 bg-gray-50 dark:bg-slate-950 rounded-xl border dark:border-slate-800 items-center justify-between hover:border-orange-300 dark:hover:border-orange-900 transition"
              >
                <div
                  className="flex items-center gap-3 flex-1 cursor-pointer"
                  onClick={() => handleOpenRecipeDetails(recipe)}
                >
                  {recipe.img?.startsWith("http") ? (
                    <img
                      src={recipe.img}
                      alt={recipe.title}
                      className="w-10 h-10 rounded-lg object-cover border dark:border-slate-800 shadow-sm flex-shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-white dark:bg-slate-900 flex items-center justify-center border dark:border-slate-800 text-xl flex-shrink-0">
                      {recipe.img || "🍛"}
                    </div>
                  )}
                  <div>
                    <h4 className="font-bold text-xs text-gray-900 dark:text-white line-clamp-1 max-w-[200px]">
                      {recipe.title}
                    </h4>
                    <span className="text-[9px] text-gray-400 dark:text-slate-500 font-bold">
                      {recipe.cat}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeRecipeFromSlot(recipe._id, todayAbbr, todaySlot);
                  }}
                  className="text-gray-300 hover:text-red-500 text-base p-1 transition"
                  title="Remove recipe"
                >
                  🗑️
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// ─── WEEKLY PLANNER VIEW (hoisted outside MealPlanner) ────────────────────────
const WeeklyView = ({
  goalsList,
  currentGoal,
  handleGoalChange,
  activeDay,
  setActiveDay,
  setAiSuggestions,
  todayIndex,
  isReadOnly,
  activeSlot,
  setActiveSlot,
  currentSlotRecipes,
  handleOpenRecipeDetails,
  removeRecipeFromSlot,
  aiSuggestions,
  aiLoading,
  handleAiSuggestFetch,
  addRecipeToSlot,
  searchContainerRef,
  searchQuery,
  setSearchQuery,
  isSearching,
  searchResults,
  onBookmark,
  weeklyPlan,
}) => (
  <div className="space-y-6">
    {/* Goal Strategy block */}
    <div className="bg-gradient-to-r from-orange-50 to-amber-50 dark:from-slate-900 dark:to-slate-850 p-4 rounded-3xl border border-orange-100 dark:border-slate-800">
      <span className="text-[10px] font-black uppercase text-orange-600 dark:text-orange-400 tracking-wider block mb-2 px-1">
        Dietary Focus:
      </span>
      <div className="flex flex-wrap gap-2">
        {goalsList.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => handleGoalChange(g)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              currentGoal === g
                ? "bg-orange-600 text-white"
                : "bg-white dark:bg-slate-800 text-gray-600 dark:text-slate-300 border border-gray-100 dark:border-slate-700"
            }`}
          >
            {g}
          </button>
        ))}
      </div>
    </div>

    {/* Day selector */}
    <div className="flex gap-1.5 bg-white p-1.5 rounded-2xl border dark:border-slate-800 justify-between">
      {DAY_ORDER.map((day) => {
        const status = getDayStatus(day, todayIndex);
        return (
          <button
            key={day}
            type="button"
            onClick={() => {
              setActiveDay(day);
              setAiSuggestions([]);
            }}
            className={`flex-1 py-2.5 rounded-xl font-bold text-xs transition-all relative ${
              activeDay === day
                ? "bg-orange-500 text-white shadow-md"
                : status === "past"
                  ? "text-gray-400 dark:text-slate-600 hover:bg-gray-50 dark:hover:bg-slate-800"
                  : "text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800"
            }`}
          >
            {day}
            {status === "today" && activeDay !== day && (
              <span className="absolute -top-1 right-1 w-1.5 h-1.5 bg-orange-400 rounded-full" />
            )}
            {status === "past" && (
              <span className="block text-[7px] font-bold opacity-50 mt-0.5">
                past
              </span>
            )}
          </button>
        );
      })}
    </div>

    {/* Read-only banner */}
    {isReadOnly && (
      <div className="flex items-center gap-2 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-2xl px-4 py-3">
        <span className="text-base">🔒</span>
        <div>
          <p className="text-xs font-black text-amber-700 dark:text-amber-400">
            Read-Only — Past Day
          </p>
          <p className="text-[10px] text-amber-600 dark:text-amber-500 font-medium">
            {activeDay}'s meals are locked for reference. You can view details
            but cannot add or remove recipes.
          </p>
        </div>
      </div>
    )}

    {/* Meal type tabs */}
    <div className="flex gap-6 border-b dark:border-slate-800 mb-6 max-w-md px-1">
      {[
        ["breakfast", "🍳 Breakfast"],
        ["lunch", "🥗 Lunch"],
        ["dinner", "🍲 Dinner"],
      ].map(([key, label]) => (
        <button
          key={key}
          type="button"
          onClick={() => {
            setActiveSlot(key);
            setAiSuggestions([]);
          }}
          className={`pb-2 font-bold text-xs relative ${
            activeSlot === key
              ? "text-orange-600 dark:text-orange-400 font-extrabold"
              : "text-gray-400 dark:text-slate-500"
          }`}
        >
          {label}
          {activeSlot === key && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange-500 rounded-full" />
          )}
        </button>
      ))}
    </div>

    <div className="grid grid-cols-12 gap-6 items-start">
      {/* Left: Scheduled list */}
      <div className="col-span-5 bg-white dark:bg-slate-900 rounded-2xl p-5 border dark:border-slate-800 shadow-xs min-h-[360px] max-h-[360px] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-gray-900 dark:text-white text-sm">
            {activeDay} — {activeSlot.toUpperCase()}
          </h3>
          <span className="bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-black text-[9px] uppercase px-2 py-0.5 rounded-full">
            {currentSlotRecipes.length} Saved
          </span>
        </div>

        {currentSlotRecipes.length === 0 ? (
          <p className="text-center text-xs text-gray-400 pt-20">
            {isReadOnly
              ? "No meals were planned for this slot."
              : "Slot completely open."}
          </p>
        ) : (
          <div className="space-y-2">
            {currentSlotRecipes.map((recipe) => (
              <div
                key={recipe._id}
                className="flex gap-3 p-2.5 bg-gray-50 dark:bg-slate-950 rounded-xl border dark:border-slate-800 items-center justify-between hover:border-orange-300 dark:hover:border-orange-900 transition cursor-pointer"
              >
                <div
                  className="flex items-center gap-2 flex-1"
                  onClick={() => handleOpenRecipeDetails(recipe)}
                >
                  {recipe.img?.startsWith("http") ? (
                    <img
                      src={recipe.img}
                      alt={recipe.title}
                      className="w-9 h-9 rounded-lg object-cover border dark:border-slate-800 shadow-sm flex-shrink-0"
                    />
                  ) : (
                    <div className="text-lg w-9 h-9 rounded-lg bg-white dark:bg-slate-900 flex items-center justify-center border dark:border-slate-800 shadow-2xs flex-shrink-0">
                      {recipe.img || "🍛"}
                    </div>
                  )}
                  <div>
                    <h4 className="font-bold text-xs text-gray-900 dark:text-white line-clamp-1 max-w-[120px]">
                      {recipe.title}
                    </h4>
                    <span className="text-[9px] text-gray-400 dark:text-slate-500 font-bold">
                      {recipe.cat}
                    </span>
                  </div>
                </div>

                {!isReadOnly ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeRecipeFromSlot(recipe._id);
                    }}
                    className="text-gray-300 hover:text-red-500 text-base p-1 transition"
                  >
                    🗑️
                  </button>
                ) : (
                  <span className="text-[9px] text-gray-400 dark:text-slate-600 font-bold px-2">
                    🔒
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Right: AI suggestions + search */}
      <div className="col-span-7 space-y-4">
        {isReadOnly ? (
          <div className="bg-gray-50 dark:bg-slate-900 rounded-2xl p-8 border dark:border-slate-800 flex flex-col items-center justify-center gap-3 min-h-[200px]">
            <span className="text-3xl">🔒</span>
            <p className="text-sm font-black text-gray-500 dark:text-slate-400">
              Past Day — Read-Only
            </p>
            <p className="text-xs text-gray-400 dark:text-slate-500 text-center font-medium max-w-xs">
              You can view and open recipe details for reference, but adding or
              removing meals is disabled for past days.
            </p>
          </div>
        ) : (
          <>
            {/* AI Suggestions */}
            <div className="bg-gradient-to-br from-gray-900 to-slate-800 rounded-2xl p-5 text-white shadow-md">
              <div className="flex justify-between items-center mb-3">
                <div>
                  <h3 className="font-bold text-sm">✨ AI Suggestions</h3>
                  <p className="text-[10px] text-gray-300">
                    Generate a custom set of recipes tailored to your nutrition
                    focus profile.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAiSuggestFetch}
                  disabled={aiLoading}
                  className="p-2 bg-slate-700/60 rounded-xl hover:bg-orange-500 transition text-xs"
                  title="Refresh/Regenerate Suggestions"
                >
                  🔄
                </button>
              </div>
              {aiSuggestions.length === 0 ? (
                <button
                  type="button"
                  onClick={handleAiSuggestFetch}
                  disabled={aiLoading}
                  className="w-full bg-white text-gray-900 font-bold text-xs py-2 rounded-xl transition shadow-sm"
                >
                  {aiLoading ? "⏳ Generating..." : "Generate 5 AI Suggestions"}
                </button>
              ) : (
                <div className="max-h-[140px] overflow-y-auto space-y-2 border border-dashed border-slate-700 p-2 rounded-xl bg-black/10">
                  {aiSuggestions.map((item, index) => (
                    <div
                      key={index}
                      className="flex justify-between items-center bg-slate-800/80 p-2 rounded-xl border border-slate-700"
                    >
                      <div className="flex items-center gap-2">
                        <span>✨</span>
                        <div>
                          <h4 className="font-bold text-xs text-white line-clamp-1 max-w-[200px]">
                            {item.strMeal || item.title}
                          </h4>
                          <p className="text-[9px] text-gray-400 font-bold">
                            {item.strCategory || item.cat}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => addRecipeToSlot(item)}
                        className="bg-orange-500 hover:bg-orange-600 text-white font-bold text-[9px] px-3 py-1 rounded-md transition"
                      >
                        + Add to Plan
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Live Search */}
            <div
              ref={searchContainerRef}
              className="bg-white dark:bg-slate-900 rounded-2xl p-5 border dark:border-slate-800 shadow-xs relative"
            >
              <h3 className="font-bold text-gray-900 dark:text-white text-xs mb-3">
                🔍 Search Recipes
              </h3>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search for ingredients or dishes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-gray-50 p-2.5 pl-9 dark:bg-slate-950 rounded-xl text-xs border dark:border-slate-800 outline-none focus:border-orange-300 dark:focus:border-orange-900 transition text-gray-900 dark:text-white font-semibold"
                />
                <span className="absolute left-3 top-3.5 text-gray-400 text-xs">
                  🔍
                </span>
                {isSearching && (
                  <span className="absolute right-3 top-3.5 text-[9px] text-orange-500 font-bold animate-pulse">
                    Searching...
                  </span>
                )}
              </div>

              {searchResults.length > 0 && (
                <div className="absolute left-5 right-5 top-24 bg-white dark:bg-slate-950 border border-gray-100 dark:border-slate-800 rounded-xl shadow-2xl z-50 p-2 space-y-1 max-h-[220px] overflow-y-auto animate-scaleIn">
                  {searchResults.map((meal) => (
                    <div
                      key={meal.idMeal}
                      className="flex items-center justify-between p-1.5 hover:bg-orange-50/50 dark:hover:bg-slate-900 rounded-lg cursor-pointer transition border border-transparent hover:border-orange-100/30 dark:hover:border-slate-800"
                      onClick={() => handleOpenRecipeDetails(meal)}
                    >
                      <div className="flex items-center gap-3 overflow-hidden">
                        <img
                          src={meal.strMealThumb}
                          alt=""
                          className="w-8 h-8 rounded-md object-cover border dark:border-slate-800"
                        />
                        <div className="overflow-hidden">
                          <h4 className="font-extrabold text-xs text-gray-800 dark:text-white truncate">
                            {meal.strMeal}
                          </h4>
                          <p className="text-[9px] font-bold text-gray-400 uppercase mt-0.5">
                            {meal.strCategory || "Assorted"}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onBookmark({
                            title: meal.strMeal,
                            img: meal.strMealThumb,
                          });
                        }}
                        className="text-lg hover:scale-110 transition"
                      >
                        🔖
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          addRecipeToSlot(meal);
                        }}
                        className="bg-orange-50 text-orange-600 dark:bg-orange-950/40 dark:text-orange-400 font-black text-[10px] px-3 py-1.5 rounded-md hover:bg-orange-600 hover:text-white transition"
                      >
                        + Add to Slot
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>

    {/* Weekly Summary */}
    <div className="mt-6 bg-white dark:bg-slate-900 rounded-2xl p-5 border dark:border-slate-800 shadow-xs">
      <h3 className="text-xs font-bold uppercase text-gray-400 mb-3 px-1">
        Weekly Summary
      </h3>
      <div className="grid grid-cols-7 gap-2 text-center">
        {weeklyPlan.map((dayItem) => {
          const status = getDayStatus(dayItem.d, todayIndex);
          const bLen = dayItem.b?.length || 0;
          const lLen = dayItem.l?.length || 0;
          const dLen = dayItem.d_m?.length || 0;
          return (
            <div
              key={dayItem.d}
              className={`p-2.5 rounded-xl border text-xs font-medium ${
                dayItem.d === activeDay
                  ? "bg-orange-50/60 border-orange-200 dark:bg-orange-950/20 dark:border-orange-900 shadow-3xs"
                  : status === "past"
                    ? "bg-gray-50/30 dark:bg-slate-950/30 border-transparent opacity-60"
                    : "bg-gray-50/50 dark:bg-slate-950/50 border-transparent"
              }`}
            >
              <p className="font-black text-gray-800 dark:text-white mb-1">
                {dayItem.d}
                {status === "past" && (
                  <span className="block text-[7px] text-gray-400 font-bold">
                    🔒
                  </span>
                )}
                {status === "today" && (
                  <span className="block text-[7px] text-orange-500 font-black">
                    TODAY
                  </span>
                )}
              </p>
              <div className="space-y-0.5 text-[9px] font-bold">
                <p
                  className={
                    bLen > 0
                      ? "text-orange-600 dark:text-orange-400"
                      : "text-gray-300 dark:text-slate-700"
                  }
                >
                  🍳 {bLen || "—"}
                </p>
                <p
                  className={
                    lLen > 0
                      ? "text-green-600 dark:text-green-400"
                      : "text-gray-300 dark:text-slate-700"
                  }
                >
                  🥗 {lLen || "—"}
                </p>
                <p
                  className={
                    dLen > 0
                      ? "text-purple-600 dark:text-purple-400"
                      : "text-gray-300 dark:text-slate-700"
                  }
                >
                  🍲 {dLen || "—"}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  </div>
);

// ─── SHARED RECIPE MODAL (hoisted outside MealPlanner) ────────────────────────
const RecipeModal = ({
  selectedRecipe,
  setSelectedRecipe,
  onBookmark,
  modalLoading,
  intakeStatus,
  setIntakeStatus,
  servingsCount,
  setServingsCount,
  handleMarkAsEatenSubmit,
}) => (
  <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
    <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-3xl w-full p-8 space-y-6 max-h-[92vh] overflow-y-auto shadow-2xl relative border dark:border-slate-800">
      <button
        type="button"
        onClick={() => onBookmark(selectedRecipe)}
        className="bg-orange-100 dark:bg-orange-950 text-orange-600 text-xs font-black px-4 py-2 rounded-xl"
      >
        🔖 Save to Bookmarks
      </button>
      <button
        type="button"
        onClick={() => setSelectedRecipe(null)}
        className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 dark:hover:text-white font-black text-base p-1 transition"
      >
        ❌
      </button>

      <div className="border-b dark:border-slate-800 pb-4">
        <span className="text-[10px] bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-black px-3 py-1 rounded-full uppercase tracking-wider">
          Recipe Details & Preparation
        </span>
        <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-2">
          📋 {selectedRecipe.title}
        </h3>
        <div className="flex gap-2 items-center mt-2">
          <span className="text-xs font-bold text-gray-500">Dietary Tag:</span>
          <span className="text-[11px] bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 px-2 py-0.5 rounded-md font-extrabold border dark:border-slate-700">
            {selectedRecipe.cat}
          </span>
        </div>
      </div>

      {modalLoading ? (
        <p className="text-center py-16 text-xs text-gray-400 font-bold animate-pulse">
          ⏳ Loading recipe details...
        </p>
      ) : (
        <>
          <div className="grid grid-cols-12 gap-6">
            <div className="col-span-5 space-y-3">
              <h4 className="font-bold text-xs text-gray-400 uppercase tracking-wider">
                Required Ingredients
              </h4>
              <ul className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1">
                {selectedRecipe.ingredientsList?.map((ing, idx) => (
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
                Preparation Steps
              </h4>
              <div className="space-y-2 max-h-[220px] overflow-y-auto bg-gray-50/40 dark:bg-slate-950/40 p-4 rounded-2xl border dark:border-slate-850 pr-2">
                {selectedRecipe.instructions?.map((step, idx) => (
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

          <div className="p-4 bg-gradient-to-r from-amber-50/40 to-orange-50/40 dark:from-slate-950 dark:to-slate-900 rounded-2xl border border-orange-100/50 dark:border-slate-800 space-y-1.5">
            <h4 className="text-[11px] font-black uppercase text-orange-700 dark:text-orange-400 tracking-wider">
              🧑‍🍳 Chef Tips:
            </h4>
            {selectedRecipe.cookingTips?.map((tip, i) => (
              <p
                key={i}
                className="text-xs text-gray-600 dark:text-slate-300 font-medium leading-relaxed pl-1"
              >
                🔹 {tip}
              </p>
            ))}
            <div className="pt-3 mt-1 border-t border-orange-200/40 dark:border-slate-800 space-y-2">
              <h5 className="text-[10px] font-black uppercase text-slate-500 tracking-wide">
                🔄 Ingredient Substitutes
              </h5>
              {Object.keys(selectedRecipe.substitutesMap || {}).length > 0 ? (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {Object.entries(selectedRecipe.substitutesMap).map(
                    ([original, alternative]) => (
                      <div
                        key={original}
                        className="bg-white dark:bg-slate-900 p-2 rounded-xl border dark:border-slate-800 flex justify-between items-center text-xs font-semibold"
                      >
                        <span className="font-bold text-gray-400 line-through">
                          {original}
                        </span>
                        <span className="text-gray-400 font-bold mx-1">➔</span>
                        <span className="font-extrabold text-green-600 bg-green-50 dark:bg-green-950/20 dark:text-green-400 px-2 py-0.5 rounded-lg border dark:border-green-900/40">
                          ✅ {alternative}
                        </span>
                      </div>
                    ),
                  )}
                </div>
              ) : (
                <p className="text-[11px] text-gray-400 italic pl-1">
                  All required items are fundamental. No standard swaps
                  necessary.
                </p>
              )}
            </div>
          </div>

          <div className="bg-gray-900 dark:bg-slate-950 text-white p-5 rounded-2xl grid grid-cols-4 gap-4 items-center border dark:border-slate-800">
            <div className="text-center border-r border-white/10">
              <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">
                Per Serving Target
              </p>
              <p className="text-lg font-black text-orange-400 mt-0.5">
                {selectedRecipe.calories || 0} kcal
              </p>
              <span className="text-[8px] bg-white/10 text-gray-300 px-1.5 py-0.5 rounded block mt-1 w-max mx-auto font-bold">
                Yields: {selectedRecipe.servings || 2} Servings
              </span>
            </div>
            <div className="text-center border-r border-white/10">
              <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">
                Protein Profile
              </p>
              <p className="text-sm font-bold text-white mt-0.5">
                💪 {selectedRecipe.protein || 0}g
              </p>
            </div>
            <div className="text-center border-r border-white/10">
              <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">
                Carbs & Fats
              </p>
              <p className="text-xs font-semibold text-gray-300 mt-0.5">
                🌾 {selectedRecipe.carbs || 0}g Carbs
              </p>
              <p className="text-[10px] text-gray-400 font-medium">
                🥑 {selectedRecipe.fats || 0}g Fats
              </p>
            </div>
            <div className="text-center">
              <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">
                Extended Properties
              </p>
              <p className="text-[10px] font-medium text-gray-300">
                Fiber: {selectedRecipe.fiber || 0}g
              </p>
              <p className="text-[9px] text-gray-500">
                Sugar: {selectedRecipe.sugar || 0}g • Na:{" "}
                {selectedRecipe.sodium || 0}mg
              </p>
            </div>
          </div>

          <div className="bg-gray-50 dark:bg-slate-950 p-4 rounded-2xl border dark:border-slate-800 flex flex-col sm:flex-row justify-between gap-4 items-center">
            <div className="flex gap-1.5 bg-white dark:bg-slate-900 p-1 rounded-xl border dark:border-slate-800">
              {["Eaten", "Skipped"].map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setIntakeStatus(status)}
                  className={`px-4 py-2 rounded-lg text-xs font-black transition-all ${
                    intakeStatus === status
                      ? status === "Eaten"
                        ? "bg-green-600 text-white shadow-sm"
                        : "bg-red-500 text-white shadow-sm"
                      : "text-gray-500 hover:bg-gray-50 dark:hover:bg-slate-800"
                  }`}
                >
                  {status === "Eaten" ? "✅ Mark Eaten" : "🚫 Skipped Meal"}
                </button>
              ))}
            </div>

            {intakeStatus === "Eaten" && (
              <div className="flex items-center gap-3">
                <label className="text-[10px] font-black uppercase text-gray-400 tracking-wider">
                  Servings Consumed:
                </label>
                <input
                  type="number"
                  min="0.25"
                  step="0.25"
                  value={servingsCount}
                  onChange={(e) =>
                    setServingsCount(parseFloat(e.target.value) || 1)
                  }
                  className="w-20 p-2 bg-white dark:bg-slate-900 text-gray-900 dark:text-white border dark:border-slate-800 rounded-xl outline-none font-bold text-sm text-center focus:border-orange-400"
                />
              </div>
            )}

            <button
              type="button"
              onClick={handleMarkAsEatenSubmit}
              className="w-full sm:w-auto bg-gray-900 dark:bg-slate-800 text-white font-extrabold text-xs px-6 py-3 rounded-xl shadow-md hover:bg-orange-600 dark:hover:bg-orange-600 transition"
            >
              Confirm & Log Intake
            </button>
          </div>
        </>
      )}
    </div>
  </div>
);

// ─── MAIN COMPONENT ─────────────────────────────────────────────────────────
const MealPlanner = ({ user, onBookmark }) => {
  const [weeklyPlan, setWeeklyPlan] = useState([]);
  // FIX: default to TODAY's day abbreviation instead of hardcoded "Mon".
  // Previously this made isReadOnly true on first load (Mon < today),
  // which hid the entire AI-suggestions/search panel and blocked add/remove.
  const [activeDay, setActiveDay] = useState(getTodayAbbr());
  const [activeSlot, setActiveSlot] = useState("breakfast");
  const [currentGoal, setCurrentGoal] = useState("Balanced Nutrition");

  const [currentView, setCurrentView] = useState("today");
  const [todaySlot, setTodaySlot] = useState("breakfast");

  const [aiSuggestions, setAiSuggestions] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [servingsCount, setServingsCount] = useState(1);
  const [modalLoading, setModalLoading] = useState(false);
  const [intakeStatus, setIntakeStatus] = useState("Eaten");

  const searchContainerRef = useRef(null);

  const todayAbbr = getTodayAbbr();
  const todayIndex = getDayIndex(todayAbbr);
  const activeDayIndex = getDayIndex(activeDay);
  const isReadOnly = activeDayIndex < todayIndex;

  const goalsList = [
    "Balanced Nutrition",
    "Weight Management",
    "High Protein",
    "Plant-Based Veg",
    "Classic Non-Veg",
  ];
  const slotMap = { breakfast: "b", lunch: "l", dinner: "d_m" };

  // --- AUTO WEEKLY RESET ---
  useEffect(() => {
    const currentWeek = getWeekNumber(new Date());
    const storedWeek = parseInt(
      localStorage.getItem("meal_planner_week") || "0",
      10,
    );
    if (storedWeek && storedWeek !== currentWeek) {
      fetch("https://snapplate-backend.onrender.com/api/mealplanner/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_uid: user.uid }),
      })
        .then((res) => {
          if (res.ok) {
            setWeeklyPlan([]);
            fetchPlannerData();
          }
        })
        .catch((err) => console.error("Weekly reset failed:", err));
    }
    localStorage.setItem("meal_planner_week", currentWeek);
  }, []);

  // --- PASSTHROUGH SEARCH FROM GLOBAL NAV BAR ---
  useEffect(() => {
    const globalQueryString = localStorage.getItem("global_passthrough_query");
    if (globalQueryString) {
      setSearchQuery(globalQueryString);
      localStorage.removeItem("global_passthrough_query");
      setIsSearching(true);
      fetch(
        `https://snapplate-backend.onrender.com/api/external/recipes?query=${encodeURIComponent(globalQueryString)}`,
      )
        .then((res) => res.json())
        .then((data) => {
          setSearchResults(data || []);
        })
        .catch((err) =>
          console.error("Global pass-through search pipeline error:", err),
        )
        .finally(() => setIsSearching(false));
    }
  }, []);

  // --- DEBOUNCED LIVE SEARCH ---
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const delayDebounceFn = setTimeout(() => {
      setIsSearching(true);
      fetch(
        `https://snapplate-backend.onrender.com/api/external/recipes?query=${encodeURIComponent(searchQuery)}`,
      )
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) setSearchResults(data.slice(0, 8));
        })
        .catch((err) => console.error("Live lookup failed:", err))
        .finally(() => setIsSearching(false));
    }, 300);
    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  // --- CLICK OUTSIDE TO CLOSE SEARCH DROPDOWN ---
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target)
      ) {
        setSearchResults([]);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    fetchPlannerData();
  }, [user.uid]);

  const fetchPlannerData = () => {
    fetch(`https://snapplate-backend.onrender.com/api/mealplanner/${user.uid}`)
      .then((res) => res.json())
      .then((data) => {
        if (data && Array.isArray(data.days)) {
          setWeeklyPlan(data.days);
          setCurrentGoal(data.goal || "Balanced Nutrition");
        }
      })
      .catch((err) => console.error("Failed to fetch planner data:", err));
  };

  const handleGoalChange = async (targetGoal) => {
    setCurrentGoal(targetGoal);
    try {
      const res = await fetch(
        "https://snapplate-backend.onrender.com/api/mealplanner/goal",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ user_uid: user.uid, goal: targetGoal }),
        },
      );
      if (res.ok) fetchPlannerData();
    } catch (err) {
      console.error("Goal change failed:", err);
    }
  };

  const handleAiSuggestFetch = async () => {
    setAiLoading(true);
    setAiSuggestions([]);
    try {
      const res = await fetch(
        "https://snapplate-backend.onrender.com/api/mealplanner/suggest",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ goal: currentGoal, mealType: activeSlot }),
        },
      );
      if (res.ok) setAiSuggestions(await res.json());
    } catch (err) {
      console.error(err);
    } finally {
      setAiLoading(false);
    }
  };

  const addRecipeToSlot = async (recipeObj) => {
    if (isReadOnly) return;
    const normalizedRecipe = {
      title: recipeObj.strMeal || recipeObj.title,
      img: recipeObj.strMealThumb || recipeObj.img || "🍛",
      cat: recipeObj.strCategory || recipeObj.cat || "General",
      idMeal: recipeObj.idMeal || "",
      servings: recipeObj.servings || 2,
      calories: recipeObj.calories || 420,
      protein: recipeObj.protein || 32,
      carbs: recipeObj.carbs || 38,
      fats: recipeObj.fats || 14,
      fiber: recipeObj.fiber || 6,
      sugar: recipeObj.sugar || 2,
      sodium: recipeObj.sodium || 240,
      ingredientsList: recipeObj.ingredientsList || [],
      instructions: recipeObj.instructions || [],
      cookingTips: recipeObj.cookingTips || ["Serve warm and enjoy fresh!"],
      substitutesMap: recipeObj.substitutesMap || {},
    };

    try {
      const res = await fetch(
        "https://snapplate-backend.onrender.com/api/mealplanner/add-recipe",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_uid: user.uid,
            dayName: activeDay,
            mealType: activeSlot,
            recipe: normalizedRecipe,
          }),
        },
      );

      if (res.ok) {
        const data = await res.json();
        setWeeklyPlan(data?.days || []);
        if (aiSuggestions && Array.isArray(aiSuggestions)) {
          setAiSuggestions(
            aiSuggestions.filter(
              (item) =>
                (item?.strMeal || item?.title) !==
                (recipeObj?.strMeal || recipeObj?.title),
            ),
          );
        } else {
          setAiSuggestions([]);
        }
        setSearchResults([]);
        setSearchQuery("");
      }
    } catch (err) {
      console.error("Add recipe failed:", err);
    }
  };

  const removeRecipeFromSlot = async (recipeId, dayOverride, slotOverride) => {
    if (!window.confirm("Are you sure you want to remove this Recipe?")) return;
    const dayName = dayOverride || activeDay;
    const mealType = slotOverride || activeSlot;
    try {
      const res = await fetch(
        "https://snapplate-backend.onrender.com/api/mealplanner/remove-recipe",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_uid: user.uid,
            dayName,
            mealType,
            recipeId,
          }),
        },
      );
      if (res.ok) {
        const data = await res.json();
        setWeeklyPlan(data.days || []);
      }
    } catch (err) {
      console.error("Remove recipe failed:", err);
    }
  };

  const handleOpenRecipeDetails = async (recipe) => {
    setSelectedRecipe(recipe);
    setServingsCount(1);
    setIntakeStatus("Eaten");
    setModalLoading(true);

    if (recipe.idMeal) {
      try {
        const res = await fetch(
          `https://www.themealdb.com/api/json/v1/1/lookup.php?i=${recipe.idMeal}`,
        );
        const data = await res.json();
        if (data.meals?.[0]) {
          const meal = data.meals[0];
          const ingredientsArray = [];
          for (let i = 1; i <= 20; i++) {
            if (
              meal[`strIngredient${i}`] &&
              meal[`strIngredient${i}`].trim() !== ""
            ) {
              ingredientsArray.push(
                `${meal[`strMeasure${i}`]} ${meal[`strIngredient${i}`]}`,
              );
            }
          }
          const enrichRes = await fetch(
            "https://snapplate-backend.onrender.com/api/mealplanner/enrich-db-recipe",
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                title: meal.strMeal,
                cat: meal.strCategory || "General",
                ingredients: ingredientsArray,
                instructions: meal.strInstructions || "",
              }),
            },
          );
          const enrichedPayload = await enrichRes.json();
          setSelectedRecipe({
            ...recipe,
            ingredientsList: ingredientsArray,
            instructions: meal.strInstructions
              ?.split(". ")
              .filter((s) => s.trim()) || ["Cook thoroughly."],
            servings: enrichedPayload.servings || 2,
            calories: enrichedPayload.calories || 400,
            protein: enrichedPayload.protein || 25,
            carbs: enrichedPayload.carbs || 45,
            fats: enrichedPayload.fats || 12,
            fiber: enrichedPayload.fiber || 5,
            sugar: enrichedPayload.sugar || 2,
            sodium: enrichedPayload.sodium || 300,
            cookingTips: enrichedPayload.cookingTips || [
              "Cook smoothly and enjoy hot.",
            ],
            substitutesMap: enrichedPayload.substitutesMap || {},
          });
        }
      } catch (err) {
        console.error(err);
      } finally {
        setModalLoading(false);
      }
    } else {
      setSelectedRecipe({
        ...recipe,
        ingredientsList: recipe.ingredientsList || recipe.ingredients || [],
        instructions: recipe.instructions || [],
        cookingTips: recipe.cookingTips || [],
        substitutesMap: recipe.substitutesMap || {},
        servings: recipe.servings || 2,
      });
      setModalLoading(false);
    }
  };

  const handleMarkAsEatenSubmit = async () => {
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    try {
      const res = await fetch(
        "https://snapplate-backend.onrender.com/api/nutrition/log-intake",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_uid: user.uid,
            date: todayStr,
            food_name: selectedRecipe.title,
            status: intakeStatus,
            servingsConsumed: servingsCount,
            baseMacros: {
              calories: selectedRecipe.calories || 420,
              protein: selectedRecipe.protein || 32,
              carbs: selectedRecipe.carbs || 38,
              fats: selectedRecipe.fats || 14,
              fiber: selectedRecipe.fiber || 6,
              sugar: selectedRecipe.sugar || 2,
              sodium: selectedRecipe.sodium || 240,
            },
          }),
        },
      );
      if (res.ok) {
        alert("Intake logged successfully!");
        setSelectedRecipe(null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Derived data for weekly view
  const currentDayData = weeklyPlan.find((d) => d.d === activeDay) || {};
  const currentSlotRecipes = currentDayData[slotMap[activeSlot]] || [];

  // Derived data for today view
  const todayData = weeklyPlan.find((d) => d.d === todayAbbr) || {};
  const todaySlotRecipes = todayData[slotMap[todaySlot]] || [];

  return (
    <div className="max-w-5xl mx-auto pb-24 px-4 text-gray-800 dark:text-slate-100">
      {/* Page header + view toggle */}
      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="text-3xl font-extrabold mb-1 text-gray-900 dark:text-white">
            📅 Smart Menu Planner
          </h2>
          <p className="text-gray-500 dark:text-slate-400 text-sm">
            Coordinate meals using smart data banks. Click a card to read full
            cooking steps and log intake macros.
          </p>
        </div>

        <div className="flex gap-1.5 bg-gray-100 dark:bg-slate-800 p-1 rounded-2xl shrink-0 ml-4">
          <button
            type="button"
            onClick={() => setCurrentView("today")}
            className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${
              currentView === "today"
                ? "bg-white dark:bg-slate-700 text-orange-600 dark:text-orange-400 shadow-sm"
                : "text-gray-500 dark:text-slate-400"
            }`}
          >
            📍 Today
          </button>
          <button
            type="button"
            onClick={() => setCurrentView("week")}
            className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${
              currentView === "week"
                ? "bg-white dark:bg-slate-700 text-orange-600 dark:text-orange-400 shadow-sm"
                : "text-gray-500 dark:text-slate-400"
            }`}
          >
            🗓️ Full Week
          </button>
        </div>
      </div>

      {currentView === "today" ? (
        <TodayView
          todayData={todayData}
          todaySlot={todaySlot}
          setTodaySlot={setTodaySlot}
          todaySlotRecipes={todaySlotRecipes}
          todayAbbr={todayAbbr}
          handleOpenRecipeDetails={handleOpenRecipeDetails}
          removeRecipeFromSlot={removeRecipeFromSlot}
          slotMap={slotMap}
        />
      ) : (
        <WeeklyView
          goalsList={goalsList}
          currentGoal={currentGoal}
          handleGoalChange={handleGoalChange}
          activeDay={activeDay}
          setActiveDay={setActiveDay}
          setAiSuggestions={setAiSuggestions}
          todayIndex={todayIndex}
          isReadOnly={isReadOnly}
          activeSlot={activeSlot}
          setActiveSlot={setActiveSlot}
          currentSlotRecipes={currentSlotRecipes}
          handleOpenRecipeDetails={handleOpenRecipeDetails}
          removeRecipeFromSlot={removeRecipeFromSlot}
          aiSuggestions={aiSuggestions}
          aiLoading={aiLoading}
          handleAiSuggestFetch={handleAiSuggestFetch}
          addRecipeToSlot={addRecipeToSlot}
          searchContainerRef={searchContainerRef}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          isSearching={isSearching}
          searchResults={searchResults}
          onBookmark={onBookmark}
          weeklyPlan={weeklyPlan}
        />
      )}

      {selectedRecipe && (
        <RecipeModal
          selectedRecipe={selectedRecipe}
          setSelectedRecipe={setSelectedRecipe}
          onBookmark={onBookmark}
          modalLoading={modalLoading}
          intakeStatus={intakeStatus}
          setIntakeStatus={setIntakeStatus}
          servingsCount={servingsCount}
          setServingsCount={setServingsCount}
          handleMarkAsEatenSubmit={handleMarkAsEatenSubmit}
        />
      )}
    </div>
  );
};

export default MealPlanner;
