import React, { useState, useEffect, useRef } from "react";
import { auth } from "./firebase";
import { onAuthStateChanged, signOut, updateProfile } from "firebase/auth";
import Login from "./components/Login";
import Settings from "./components/Settings";
import StockManager from "./components/StockManager";
import RecipeAI from "./components/RecipeGenerator";
import ExpenseTracker from "./components/ExpenseTracker";
import MealPlanner from "./components/MealPlanner";
import Bookmarks from "./components/Bookmarks";
import NutritionAnalyzer from "./components/NutritionAnalyzer";
import RecipeHistory from "./components/RecipeHistory";
import SplashScreen from "./components/SplashScreen";

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const [activePage, setActivePage] = useState(() => {
    const pagePref = localStorage.getItem("pref_start_page");
    if (pagePref === "Smart Menu Planner") return "meal";
    if (pagePref === "Kitchen Stock Ledger") return "stock";
    if (pagePref === "Expense Monitor") return "expense";
    return "dashboard";
  });

  const [showNamePrompt, setShowNamePrompt] = useState(false);
  const [newName, setNewName] = useState("");
  const [stockItems, setStockItems] = useState([]);

  const [dailyCals, setDailyCals] = useState(0);
  const [dailyProtein, setDailyProtein] = useState(0);
  const [dailyCarbs, setDailyCarbs] = useState(0);

  // Dashboard summary stats (recipes generated, saved, stock, meal plans)
  const [generatedCount, setGeneratedCount] = useState(0);
  const [savedCount, setSavedCount] = useState(0);
  const [stockCount, setStockCount] = useState(0);
  const [mealPlanCount, setMealPlanCount] = useState(0);

  // Alerts states
  const [allowExpiryAlerts, setAllowExpiryAlerts] = useState(true);
  const [allowMealReminders, setAllowMealReminders] = useState(true);
  const [allowNutritionReminders, setAllowNutritionReminders] = useState(false);
  const [notifications, setNotifications] = useState([]);

  // Popovers & Search Suggesion states
  const [showProfilePopover, setShowProfilePopover] = useState(false);
  const [showBellPopover, setShowBellPopover] = useState(false);
  const [globalSearchKeyword, setGlobalSearchKeyword] = useState("");
  const [liveSuggestions, setLiveSuggestions] = useState([]);
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [intakeStatus, setIntakeStatus] = useState("Eaten");
  const [servingsCount, setServingsCount] = useState(1);

  const [todayMealPlan, setTodayMealPlan] = useState(null);

  const [rollingTipsList, setRollingTipsList] = useState([
    "Store tender herbs vertically in glass cups containing cold water to double life indicators.",
  ]);
  const [activeTipIndex, setActiveTipIndex] = useState(0);

  const popoverRef = useRef(null);
  const bellRef = useRef(null);
  const searchContainerRef = useRef(null);
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  useEffect(() => {
    const handleOutsideClickInterceptor = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setShowProfilePopover(false);
      }
      if (bellRef.current && !bellRef.current.contains(e.target)) {
        setShowBellPopover(false);
      }
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target)
      ) {
        setLiveSuggestions([]);
      }
    };
    document.addEventListener("mousedown", handleOutsideClickInterceptor);
    return () =>
      document.removeEventListener("mousedown", handleOutsideClickInterceptor);
  }, []);

  useEffect(() => {
    if (!allowMealReminders || rollingTipsList.length <= 1) return;
    const sliderInterval = setInterval(() => {
      setActiveTipIndex(
        (prevIndex) => (prevIndex + 1) % rollingTipsList.length,
      );
    }, 4500);
    return () => clearInterval(sliderInterval);
  }, [rollingTipsList, allowMealReminders]);

  useEffect(() => {
    if (!globalSearchKeyword.trim()) {
      setLiveSuggestions([]);
      return;
    }
    const debounceTimer = setTimeout(() => {
      fetch(
        `https://snapplate-backend.onrender.com/api/external/recipes?query=${encodeURIComponent(globalSearchKeyword)}`,
      )
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) setLiveSuggestions(data.slice(0, 5));
        })
        .catch((err) => console.error("Auto-suggest lookup failed:", err));
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [globalSearchKeyword]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 1500);

    return () => clearTimeout(timer);
  }, []);

  const handleOpenRecipeDetails = async (mealItem) => {
    setLiveSuggestions([]);
    setGlobalSearchKeyword("");

    if (
      !mealItem.idMeal &&
      (mealItem.ingredients?.length || mealItem.ingredientsList?.length)
    ) {
      setSelectedRecipe({
        title: mealItem.title,
        cat: mealItem.cat || "General",
        ingredientsList: mealItem.ingredients || mealItem.ingredientsList || [],
        instructions: Array.isArray(mealItem.instructions)
          ? mealItem.instructions
          : [mealItem.instructions || "Cook thoroughly."],
        servings: mealItem.servings || 2,
        calories: mealItem.nutrition?.calories || mealItem.calories || 0,
        protein: mealItem.nutrition?.protein || mealItem.protein || 0,
        carbs: mealItem.nutrition?.carbs || mealItem.carbs || 0,
        fats: mealItem.nutrition?.fats || mealItem.fats || 0,
        fiber: mealItem.nutrition?.fiber || mealItem.fiber || 0,
        sugar: mealItem.nutrition?.sugar || mealItem.sugar || 0,
        sodium: mealItem.nutrition?.sodium || mealItem.sodium || 0,
        cookingTips: mealItem.chefTips || mealItem.cookingTips || [],
        substitutesMap: mealItem.substitutes || mealItem.substitutesMap || {},
      });
      setServingsCount(1);
      setIntakeStatus("Eaten");
      setModalLoading(false);
      return;
    }

    setModalLoading(true);

    setSelectedRecipe({
      title: mealItem.strMeal || mealItem.title,
      idMeal: mealItem.idMeal || "",
      cat: mealItem.strCategory || mealItem.cat || "General",
    });
    setServingsCount(1);
    setIntakeStatus("Eaten");

    try {
      const res = await fetch(
        `https://www.themealdb.com/api/json/v1/1/lookup.php?i=${mealItem.idMeal}`,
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
          title: meal.strMeal,
          cat: meal.strCategory || "General",
          img: meal.strMealThumb || "",
          ingredients: ingredientsArray,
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
          chefTips: enrichedPayload.cookingTips || [],
          substitutes: Array.isArray(enrichedPayload.substitutesMap)
            ? enrichedPayload.substitutesMap
            : Object.entries(enrichedPayload.substitutesMap || {}).map(
                ([original, alternative]) => ({
                  original,
                  alternative,
                }),
              ),
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setModalLoading(false);
    }
  };

  const handleMarkAsEatenSubmit = async () => {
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
        alert(`Intake logged successfully!`);
        setSelectedRecipe(null);
        window.location.reload();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const normalizeRecipe = (recipe) => ({
    title: recipe.title || recipe.dish_name || recipe.strMeal,
    img: recipe.img || recipe.imageUrl || recipe.strMealThumb || "🍛",
    ingredients: recipe.ingredients || recipe.ingredientsList || [],
    instructions: Array.isArray(recipe.instructions)
      ? recipe.instructions
      : [recipe.instructions || ""],
    substitutes: recipe.substitutes || [],
    chefTips: recipe.chefTips || recipe.cookingTips || [],
    nutrition:
      recipe.nutrition && Object.keys(recipe.nutrition).length > 0
        ? recipe.nutrition
        : {
            calories: recipe.calories || 0,
            protein: recipe.protein || 0,
            carbs: recipe.carbs || 0,
            fats: recipe.fats || 0,
            fiber: recipe.fiber || 0,
            sugar: recipe.sugar || 0,
            sodium: recipe.sodium || 0,
          },
    servings: recipe.servings || 1,
    source: recipe.source || "generated",
    cat: recipe.cat || recipe.category || recipe.strCategory || "General",
  });

  // Single source of truth for bookmarking a recipe — also used by BookmarkButton
  const handleBookmarkRecipe = async (recipe) => {
    const normalized = normalizeRecipe(recipe);

    try {
      const response = await fetch(
        "https://snapplate-backend.onrender.com/api/bookmarks/add",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            user_uid: user.uid,
            ...normalized,
          }),
        },
      );

      if (response.ok) {
        alert("Recipe saved to Bookmarks!");
      } else {
        const error = await response.json();
        console.error("Bookmark API Error:", error);
        alert("Couldn't save this recipe. Please try again.");
      }
    } catch (err) {
      console.error("Bookmark failed:", err);
    }
  };

  // Builds the notifications list from expiring stock + today's missing meals
  const buildNotifications = (
    urgentStockItems,
    mealPlanDays,
    allowExpiry,
    allowMealRem,
  ) => {
    const notifs = [];

    // --- 1. Expiry alerts ---
    if (allowExpiry) {
      urgentStockItems.forEach((item) => {
        const exp = deriveExpiry(item.exp);
        if (!exp) return;
        const isExpired = exp.text.includes("EXPIRED");
        const isToday = exp.text.includes("TODAY");
        notifs.push({
          id: `expiry-${item._id}`,
          type: "expiry",
          title: isExpired
            ? `❌ ${item.name} has expired`
            : isToday
              ? `⚠️ ${item.name} expires today`
              : `🟠 ${item.name} expiring soon`,
          message: isExpired
            ? "Remove this item from your stock immediately."
            : isToday
              ? "Use it today before it's too late!"
              : `${exp.text} — plan a meal around it.`,
          read: false,
          onClick: null, // will be set when rendering
        });
      });
    }

    // --- 2. Meal plan gap alerts ---
    if (allowMealRem && Array.isArray(mealPlanDays)) {
      const DAYS_ORDER = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const todayName = DAYS_ORDER[new Date().getDay()];
      const todayData = mealPlanDays.find((d) => d.d === todayName);

      const slots = [
        { key: "b", label: "Breakfast", emoji: "🍳" },
        { key: "l", label: "Lunch", emoji: "🥗" },
        { key: "d_m", label: "Dinner", emoji: "🍲" },
      ];

      slots.forEach(({ key, label, emoji }) => {
        const hasMeals =
          todayData &&
          Array.isArray(todayData[key]) &&
          todayData[key].length > 0;
        if (!hasMeals) {
          notifs.push({
            id: `meal-${key}`,
            type: "meal",
            title: `${emoji} No ${label} planned today`,
            message: `You haven't added any ${label.toLowerCase()} for today. Tap to open the Meal Planner.`,
            read: false,
            onClick: null,
          });
        }
      });
    }

    return notifs;
  };

  const syncUserWithMongo = async (
    firebaseUser,
    customName = null,
    imageFileOrUrl = null,
  ) => {
    try {
      const formData = new FormData();
      formData.append("uid", firebaseUser.uid);
      formData.append("email", firebaseUser.email);
      formData.append("name", customName || firebaseUser.displayName || "User");

      if (imageFileOrUrl instanceof File) {
        formData.append("profileImage", imageFileOrUrl);
      } else {
        formData.append(
          "image_url",
          imageFileOrUrl || firebaseUser.photoURL || "",
        );
      }

      const response = await fetch(
        "https://snapplate-backend.onrender.com/api/users/sync",
        {
          method: "POST",
          body: formData,
        },
      );
      const data = await response.json();
      return data.image_url;
    } catch (err) {
      return null;
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);

      if (currentUser) {
        syncUserWithMongo(currentUser);

        const expSaved = localStorage.getItem("pref_expiry_alerts");
        const mealSaved = localStorage.getItem("pref_meal_reminders");
        const nutrSaved = localStorage.getItem("pref_nutrition_reminders");

        const parsedExpiryAllowed =
          expSaved !== null ? JSON.parse(expSaved) : true;
        setAllowExpiryAlerts(parsedExpiryAllowed);
        setAllowMealReminders(
          mealSaved !== null ? JSON.parse(mealSaved) : true,
        );
        setAllowNutritionReminders(
          nutrSaved !== null ? JSON.parse(nutrSaved) : false,
        );

        // Fetch Stats
        fetch(
          `https://snapplate-backend.onrender.com/api/dashboard/stats/${currentUser.uid}`,
        )
          .then((res) => res.json())
          .then((data) => {
            setGeneratedCount(data.recipesGenerated);
            setSavedCount(data.savedRecipes);
            setStockCount(data.stockInventory);
            setMealPlanCount(data.mealPlansCount);
          })
          .catch((err) => console.error("Stats fetch error:", err));

        fetch(
          `https://snapplate-backend.onrender.com/api/stock/${currentUser.uid}`,
        )
          .then((res) => res.json())
          .then((data) => {
            if (Array.isArray(data)) {
              const today = new Date();
              today.setHours(0, 0, 0, 0);

              // Sort oldest expiry first
              const sorted = [...data].sort((a, b) => {
                if (!a.exp) return 1;
                if (!b.exp) return -1;

                const [ay, am, ad] = a.exp.split("-").map(Number);
                const [by, bm, bd] = b.exp.split("-").map(Number);

                return new Date(ay, am - 1, ad) - new Date(by, bm - 1, bd);
              });

              // Only show expired or next 7 days
              const urgentItems = sorted.filter((item) => {
                if (
                  !item.exp ||
                  typeof item.exp !== "string" ||
                  !item.exp.includes("-")
                ) {
                  return false;
                }

                const [y, m, d] = item.exp.split("-").map(Number);

                const expDate = new Date(y, m - 1, d);
                expDate.setHours(0, 0, 0, 0);

                const diff = Math.round(
                  (expDate.getTime() - today.getTime()) / 86400000,
                );

                return diff <= 7;
              });

              setStockItems(urgentItems);
              setStockCount(data.length);

              // Fetch today's meal plan so we can build combined notifications
              fetch(
                `https://snapplate-backend.onrender.com/api/mealplanner/${currentUser.uid}`,
              )
                .then((r) => r.json())
                .then((mpData) => {
                  const days = mpData?.days || [];
                  setTodayMealPlan(days);
                  const expSaved2 = localStorage.getItem("pref_expiry_alerts");
                  const mealSaved2 = localStorage.getItem(
                    "pref_meal_reminders",
                  );
                  const expAllowed =
                    expSaved2 !== null ? JSON.parse(expSaved2) : true;
                  const mealAllowed =
                    mealSaved2 !== null ? JSON.parse(mealSaved2) : true;
                  setNotifications(
                    buildNotifications(
                      urgentItems,
                      days,
                      expAllowed,
                      mealAllowed,
                    ),
                  );
                })
                .catch(() => {
                  // If meal plan fails, still show expiry notifications
                  const expSaved2 = localStorage.getItem("pref_expiry_alerts");
                  const expAllowed =
                    expSaved2 !== null ? JSON.parse(expSaved2) : true;
                  setNotifications(
                    buildNotifications(urgentItems, [], expAllowed, false),
                  );
                });
            }
          })
          .catch((err) => console.error("Error loading stock:", err));

        fetch(
          "https://snapplate-backend.onrender.com/api/dashboard/rolling-tips",
        )
          .then((res) => res.json())
          .then((data) => {
            if (data && Array.isArray(data.tips)) setRollingTipsList(data.tips);
          })
          .catch((err) => console.error(err));

        fetch(
          `https://snapplate-backend.onrender.com/api/nutrition/daily/${currentUser.uid}/${todayStr}`,
        )
          .then((res) => res.json())
          .then((data) => {
            if (data && data.consumption_logs) {
              const cals = data.consumption_logs.reduce(
                (s, i) => s + i.calories,
                0,
              );
              const prot = data.consumption_logs.reduce(
                (s, i) => s + i.protein,
                0,
              );
              const carb = data.consumption_logs.reduce(
                (s, i) => s + i.carbs,
                0,
              );
              setDailyCals(cals);
              setDailyProtein(prot);
              setDailyCarbs(carb);
            }
          })
          .catch((err) => console.error("Error loading widget metrics:", err));

        if (!currentUser.displayName) {
          setShowNamePrompt(true);
        }
      }
    });
    return () => unsubscribe();
  }, [activePage]);

  const handleUpdateName = async () => {
    if (!newName.trim()) return;
    try {
      await updateProfile(auth.currentUser, { displayName: newName });
      await syncUserWithMongo(auth.currentUser, newName);
      setShowNamePrompt(false);
      window.location.reload();
    } catch (err) {
      alert("Couldn't update your name. Please try again.");
    }
  };

  const handleProfileUpdate = async (updatedName, imageFileOrUrl) => {
    try {
      const isFile = imageFileOrUrl instanceof File;
      const localImageUrl = await syncUserWithMongo(
        auth.currentUser,
        updatedName,
        isFile ? imageFileOrUrl : null,
      );
      const finalImageUrl =
        localImageUrl ||
        (!isFile ? imageFileOrUrl : auth.currentUser.photoURL) ||
        "";

      await updateProfile(auth.currentUser, {
        displayName: updatedName,
        photoURL: finalImageUrl,
      });
      setUser({
        ...auth.currentUser,
        displayName: updatedName,
        photoURL: finalImageUrl,
      });
      alert("Profile updated successfully!");
    } catch (err) {
      alert("Failed to save profile. Please try again.");
    }
  };

  const deriveExpiry = (exp) => {
    if (!exp || typeof exp !== "string" || !exp.includes("-")) {
      return { text: "Invalid Date", style: "text-gray-400 font-bold" };
    }

    // Parse dd-mm-yyyy: exp is "15-06-2026", so [d, m, y]
    const [d, m, y] = exp.split("-").map(Number);

    // Date constructor takes (year, monthIndex, day)
    const target = new Date(y, m - 1, d);
    target.setHours(0, 0, 0, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const diff = Math.round((target.getTime() - today.getTime()) / 86400000);

    if (diff < 0)
      return {
        text: "🔴 EXPIRED!",
        style: "text-red-600 font-black animate-pulse",
      };
    if (diff === 0)
      return { text: "⚠️ EXPIRES TODAY!", style: "text-red-500 font-black" };
    if (diff <= 3)
      return {
        text: `🟠 ${diff} day${diff === 1 ? "" : "s"} left`,
        style: "text-orange-500 font-black",
      };
    if (diff <= 7)
      return {
        text: `🟡 ${diff} days left`,
        style: "text-yellow-500 font-bold",
      };

    return null; // Correctly hides items expiring after 7 days
  };

  if (loading) {
    return <SplashScreen />;
  }

  if (!user) return <Login setUser={setUser} />;

  return (
    <div className="flex min-h-screen bg-[#F8F9FB] dark:bg-slate-950 font-sans text-gray-800 dark:text-slate-100 transition-colors duration-200">
      {/* Sidebar navigation */}
      <aside className="w-64 bg-white dark:bg-slate-900 border-r border-gray-100 dark:border-slate-800/80 flex flex-col p-6 sticky top-0 h-screen transition-colors duration-200">
        <div
          className="flex items-center gap-2 mb-10 cursor-pointer"
          onClick={() => setActivePage("dashboard")}
        >
          <div className="bg-orange-100 dark:bg-orange-950/40 p-2 rounded-lg">
            <img
              src="/logo.png"
              alt="SnapPlate"
              className="w-10 h-10 object-contain"
            />
          </div>
          <div>
            <h1 className="text-xl font-bold text-orange-600 leading-tight">
              SnapPlate
            </h1>
            <p className="text-[10px] text-gray-400 dark:text-slate-500 uppercase tracking-widest font-black">
              AI Recipe Assistant
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto">
          <NavItem
            icon="🏠"
            label="Dashboard"
            active={activePage === "dashboard"}
            onClick={() => setActivePage("dashboard")}
          />
          <NavItem
            icon="📝"
            label="Generate Recipe"
            active={activePage === "generate"}
            onClick={() => setActivePage("generate")}
          />
          <NavItem
            icon="📅"
            label="Meal Planner"
            active={activePage === "meal"}
            onClick={() => setActivePage("meal")}
          />
          <NavItem
            icon="📦"
            label="Stock Manager"
            active={activePage === "stock"}
            onClick={() => setActivePage("stock")}
          />
          <NavItem
            icon="💰"
            label="Expense Tracker"
            active={activePage === "expense"}
            onClick={() => setActivePage("expense")}
          />
          <NavItem
            icon="🔖"
            label="Bookmarks"
            active={activePage === "bookmarks"}
            onClick={() => setActivePage("bookmarks")}
          />
          <NavItem
            icon="📊"
            label="Nutrition Analyzer"
            active={activePage === "nutrition"}
            onClick={() => setActivePage("nutrition")}
          />
          <NavItem
            icon="⚙️"
            label="Settings"
            active={activePage === "settings"}
            onClick={() => setActivePage("settings")}
          />
        </nav>

        <div className="mt-auto bg-orange-50 dark:bg-slate-950 p-4 rounded-2xl text-center group border border-transparent dark:border-slate-800/60">
          <span className="text-3xl block transition group-hover:scale-110">
            ✨
          </span>
          <p className="text-sm font-bold mt-2 text-gray-900 dark:text-slate-200">
            Good food, good mood!
          </p>
          <button
            onClick={() => signOut(auth)}
            className="text-xs text-orange-600 dark:text-orange-400 font-bold hover:underline mt-2"
          >
            Log Out
          </button>
        </div>
      </aside>

      {/* Main content area */}
      <main className="flex-1 p-8 overflow-y-auto">
        {/* Top header: search + notifications + profile */}
        <header className="flex justify-between items-center mb-8 gap-4">
          <div ref={searchContainerRef} className="relative w-96 max-w-full">
            <input
              type="text"
              placeholder="Search for ingredients or dishes..."
              value={globalSearchKeyword}
              onChange={(e) => setGlobalSearchKeyword(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 text-gray-900 dark:text-white border-none shadow-sm dark:shadow-none focus:ring-2 focus:ring-orange-200 dark:focus:ring-slate-700 outline-none transition-all text-xs font-bold"
            />
            <span className="absolute left-3 top-3.5 text-gray-400 text-xs">
              🔍
            </span>

            {liveSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-12 bg-white dark:bg-slate-950 border border-gray-100 dark:border-slate-800 rounded-xl shadow-2xl z-50 p-2 space-y-1 max-h-[260px] overflow-y-auto animate-scaleIn">
                {liveSuggestions.map((meal) => (
                  <div
                    key={meal.idMeal}
                    onClick={() => handleOpenRecipeDetails(meal)}
                    className="flex items-center gap-3 p-2 hover:bg-orange-50/60 dark:hover:bg-slate-900 rounded-lg cursor-pointer transition border border-transparent hover:border-orange-100/30 dark:hover:border-slate-800"
                  >
                    <img
                      src={meal.strMealThumb}
                      alt=""
                      className="w-8 h-8 rounded-md object-cover border dark:border-slate-800"
                    />
                    <div className="overflow-hidden">
                      <p className="text-xs font-black text-gray-800 dark:text-slate-200 truncate">
                        {meal.strMeal}
                      </p>
                      <p className="text-[9px] font-bold text-gray-400 uppercase mt-0.5">
                        {meal.strCategory}
                      </p>
                    </div>
                    <BookmarkButton
                      recipe={meal}
                      onBookmark={handleBookmarkRecipe}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-4 shrink-0 relative">
            <div ref={bellRef} className="relative">
              <button
                onClick={() => {
                  setShowBellPopover(!showBellPopover);
                }}
                className="relative p-2.5 bg-white dark:bg-slate-900 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition active:scale-95 shadow-sm dark:shadow-none border border-transparent dark:border-slate-800"
              >
                <span className="text-xl">🔔</span>
                {notifications.filter((n) => !n.read).length > 0 && (
                  <span className="absolute top-1 right-1 bg-red-500 text-white text-[8px] px-1 rounded-full border-2 border-white dark:border-slate-900 animate-pulse">
                    {notifications.filter((n) => !n.read).length}
                  </span>
                )}
              </button>

              {showBellPopover && (
                <div className="absolute right-0 top-14 w-80 bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-4 shadow-xl z-50 space-y-2.5">
                  <div className="flex justify-between items-center border-b dark:border-slate-800 pb-2">
                    <h4 className="text-xs font-black text-gray-900 dark:text-white">
                      🔔 Kitchen Notifications
                    </h4>
                    <div className="flex items-center gap-2">
                      {notifications.some((n) => !n.read) && (
                        <button
                          onClick={() =>
                            setNotifications((prev) =>
                              prev.map((n) => ({ ...n, read: true })),
                            )
                          }
                          className="text-[9px] font-black text-orange-500 hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                      <span className="text-[9px] bg-orange-50 text-orange-600 dark:bg-orange-950/40 dark:text-orange-400 font-extrabold px-2 py-0.5 rounded-full">
                        {notifications.filter((n) => !n.read).length} new
                      </span>
                    </div>
                  </div>
                  <div className="space-y-1.5 max-h-[280px] overflow-y-auto pr-0.5">
                    {notifications.length === 0 ? (
                      <div className="text-center py-6">
                        <p className="text-2xl mb-1">✅</p>
                        <p className="text-[11px] font-bold text-gray-500 dark:text-slate-400">
                          All good! No alerts right now.
                        </p>
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => {
                            setNotifications((prev) =>
                              prev.map((item) =>
                                item.id === n.id
                                  ? { ...item, read: true }
                                  : item,
                              ),
                            );
                            setShowBellPopover(false);
                            if (n.type === "meal") setActivePage("meal");
                            if (n.type === "expiry") setActivePage("stock");
                          }}
                          className={`p-2.5 rounded-xl cursor-pointer transition border hover:bg-gray-50 dark:hover:bg-slate-800 ${
                            n.read
                              ? "border-transparent opacity-60"
                              : n.type === "expiry"
                                ? "border-red-100 dark:border-red-900/30 bg-red-50/40 dark:bg-red-950/10"
                                : "border-orange-100 dark:border-orange-900/30 bg-orange-50/40 dark:bg-orange-950/10"
                          }`}
                        >
                          <div className="flex items-start gap-2">
                            {!n.read && (
                              <span
                                className={`mt-0.5 w-1.5 h-1.5 rounded-full shrink-0 ${n.type === "expiry" ? "bg-red-500" : "bg-orange-500"}`}
                              />
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-black text-gray-800 dark:text-slate-200 leading-snug">
                                {n.title}
                              </p>
                              <p className="text-[10px] text-gray-400 dark:text-slate-500 mt-0.5 font-medium leading-normal">
                                {n.message}
                              </p>
                              <p className="text-[9px] font-bold mt-1 text-gray-300 dark:text-slate-600 uppercase tracking-wide">
                                {n.type === "expiry"
                                  ? "Tap to view stock →"
                                  : "Tap to open planner →"}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div ref={popoverRef} className="relative">
              <div
                onClick={() => setShowProfilePopover(!showProfilePopover)}
                className="flex items-center gap-2 bg-white dark:bg-slate-900 px-3 py-1.5 rounded-full shadow-sm dark:shadow-none hover:shadow-md cursor-pointer transition border border-transparent dark:border-slate-800 select-none"
              >
                <img
                  src={
                    user.photoURL ||
                    `https://ui-avatars.com/api/?name=${user.displayName || user.email}&background=FFEDD5&color=EA580C`
                  }
                  className="w-7 h-7 rounded-full object-cover border dark:border-slate-700"
                  alt="profile"
                />
                <span className="text-sm font-bold text-gray-800 dark:text-slate-200 hidden sm:inline">
                  {user.displayName || "User"}
                </span>
              </div>

              {showProfilePopover && (
                <div className="absolute right-0 top-14 w-64 bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-4 shadow-xl z-50">
                  <div className="flex items-center gap-3 border-b dark:border-slate-800 pb-3 mb-3">
                    <img
                      src={
                        user.photoURL ||
                        `https://ui-avatars.com/api/?name=${user.displayName || user.email}&background=FFEDD5&color=EA580C`
                      }
                      className="w-10 h-10 rounded-full object-cover border dark:border-slate-700"
                      alt="popover profile"
                    />
                    <div className="overflow-hidden">
                      <h4 className="text-xs font-black text-gray-900 dark:text-white truncate">
                        {user.displayName || "User"}
                      </h4>
                      <p className="text-[10px] font-medium text-gray-400 truncate mt-0.5">
                        {user.email}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <button
                      onClick={() => {
                        setActivePage("settings");
                        setShowProfilePopover(false);
                      }}
                      className="w-full text-left font-bold text-xs px-3 py-2 text-gray-600 dark:text-gray-300 hover:bg-orange-50 dark:hover:bg-slate-800 hover:text-orange-600 rounded-xl transition"
                    >
                      ⚙️ Account Settings
                    </button>
                    <button
                      onClick={() => signOut(auth)}
                      className="w-full text-left font-black text-xs px-3 py-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition mt-1"
                    >
                      🚫 Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {activePage === "dashboard" && (
          <>
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-2">
              <div>
                <h2 className="text-2xl font-black text-gray-900 dark:text-white">
                  👋 Welcome back, {user.displayName?.split(" ")[0] || "there"}!
                </h2>
                <p className="text-gray-500 dark:text-slate-400 text-sm mt-0.5">
                  Here's what's happening in your kitchen today.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <StatCard
                icon="🍳"
                color="bg-orange-500"
                label="Recipes Generated"
                value={generatedCount}
                sub="Recipes"
                onClick={() => setActivePage("recipe-history")}
              />
              <StatCard
                icon="📗"
                color="bg-green-500"
                label="Saved Recipes"
                value={savedCount}
                sub="Bookmarks"
                onClick={() => setActivePage("bookmarks")}
              />
              <StatCard
                icon="🧊"
                color="bg-blue-500"
                label="Stock Inventory"
                value={stockCount}
                sub="Items total"
                onClick={() => setActivePage("stock")}
              />
              <StatCard
                icon="📅"
                color="bg-purple-500"
                label="Meal Plans Mapped"
                value={mealPlanCount}
                sub="Weekly slots"
                onClick={() => setActivePage("meal")}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              <ActionCard title="⚠️ Expiry Alerts">
                <div className="mt-1 h-40 overflow-y-auto pr-2">
                  <div className="space-y-3">
                    {!allowExpiryAlerts ? (
                      <div className="text-center py-8 bg-gray-50/50 dark:bg-slate-950 rounded-2xl border border-dashed border-gray-200 dark:border-slate-800">
                        <p className="text-xs text-gray-400 dark:text-slate-500 font-medium px-2">
                          Expiry alerts are turned off. Enable them in Settings.
                        </p>
                      </div>
                    ) : stockItems.length === 0 ? (
                      <div className="text-center py-8 text-xs text-gray-400">
                        Inventory is empty.
                      </div>
                    ) : (
                      (() => {
                        const alerts = stockItems
                          .map((item) => ({
                            item,
                            status: deriveExpiry(item.exp),
                          }))
                          .filter((data) => data.status !== null);

                        return alerts.length > 0 ? (
                          alerts.map(({ item, status }) => (
                            <AlertItem
                              key={item._id}
                              img="📦"
                              name={item.name}
                              status={status.text}
                              color={status.style}
                            />
                          ))
                        ) : (
                          <div className="text-center py-8 bg-gray-50/50 dark:bg-slate-900/30 rounded-2xl border border-dashed dark:border-slate-800">
                            <p className="text-xs text-green-600 dark:text-green-400 font-bold">
                              ✨ All Clear!
                            </p>
                            <p className="text-[10px] text-gray-400 dark:text-slate-500 mt-1">
                              No kitchen items are currently approaching
                              deadlines.
                            </p>
                          </div>
                        );
                      })()
                    )}
                  </div>
                </div>
              </ActionCard>
              {/* Nutrition progress widget */}
              <ActionCard
                title="📊 Today's Nutrition Progress"
                btnText="Details"
                onClick={() => setActivePage("nutrition")}
              >
                <div className="relative inline-flex items-center justify-center mb-4 w-full mt-1">
                  <div className="w-32 h-32 rounded-full border-[10px] border-orange-50 dark:border-slate-950 border-t-orange-500 flex flex-col justify-center items-center transition-all">
                    <span className="text-2xl font-black text-gray-900 dark:text-white leading-none">
                      {dailyCals}
                    </span>
                    <span className="text-[9px] text-gray-400 dark:text-slate-500 uppercase tracking-widest font-bold mt-1">
                      {allowNutritionReminders
                        ? "🔥 Monitoring Active"
                        : "kcal logged"}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 text-left gap-4 text-xs font-bold px-2">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-green-500"></span>
                    <span className="text-gray-600 dark:text-slate-300">
                      Protein: {dailyProtein}g
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                    <span className="text-gray-600 dark:text-slate-300">
                      Carbs: {dailyCarbs}g
                    </span>
                  </div>
                </div>
              </ActionCard>

              {/* Cooking tips carousel */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-gray-100 dark:border-slate-800/60 text-left shadow-sm dark:shadow-none group relative overflow-hidden text-slate-800 dark:text-slate-100 select-none h-full">
                <span className="absolute top-4 right-4 bg-orange-100 dark:bg-orange-950 text-orange-600 dark:text-orange-400 text-[9px] uppercase font-black px-2.5 py-0.5 rounded-full animate-pulse">
                  {allowMealReminders ? `Tip ${activeTipIndex + 1}/4` : "Muted"}
                </span>
                <h3 className="font-extrabold text-sm flex items-center gap-2 text-gray-900 dark:text-white">
                  💡 Culinary Assistant Tip
                </h3>

                <div className="bg-orange-50/60 dark:bg-slate-950 rounded-2xl p-4 text-center group-hover:bg-orange-100 dark:group-hover:bg-slate-800/60 transition mt-4 border border-transparent dark:border-slate-800/40 min-h-[120px] flex flex-col justify-center items-center">
                  <div className="text-3xl mb-1.5 animate-bounce">🌿</div>
                  <p className="italic text-gray-600 dark:text-slate-300 text-xs leading-relaxed font-semibold transition-all duration-300 ease-in-out px-1">
                    {allowMealReminders
                      ? `"${rollingTipsList[activeTipIndex]}"`
                      : '"Tips are turned off. Enable them in Settings."'}
                  </p>
                </div>

                {allowMealReminders && (
                  <div className="flex justify-center gap-1.5 mt-3">
                    {rollingTipsList.map((_, dotIdx) => (
                      <span
                        key={dotIdx}
                        className={`h-1.5 rounded-full transition-all duration-300 ${activeTipIndex === dotIdx ? "w-4 bg-orange-500" : "w-1.5 bg-gray-200 dark:bg-slate-800"}`}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* Recipe details modal */}
        {selectedRecipe && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fadeIn">
            <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-3xl w-full p-8 space-y-6 max-h-[92vh] overflow-y-auto shadow-2xl relative border dark:border-slate-800 animate-scaleIn">
              <button
                type="button"
                onClick={() => setSelectedRecipe(null)}
                className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 dark:hover:text-white font-black text-sm"
              >
                ❌ Close
              </button>
              <div className="border-b dark:border-slate-800 pb-4">
                <span className="text-[10px] bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-black px-3 py-1 rounded-full uppercase tracking-wider">
                  Search Recipe View
                </span>
                <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-2">
                  {" "}
                  🍛 {selectedRecipe.title}
                </h3>
                <span className="text-[11px] mt-2 inline-block bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 px-2 py-0.5 rounded-md font-extrabold border dark:border-slate-700">
                  {selectedRecipe.cat}
                </span>
              </div>

              {modalLoading ? (
                <p className="text-center py-16 text-xs text-gray-400 font-bold animate-pulse">
                  ⏳ Loading recipe details...
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-12 gap-6">
                    <div className="col-span-5 space-y-2">
                      <h4 className="font-bold text-xs text-gray-400 uppercase tracking-wider">
                        Required Components
                      </h4>
                      <ul className="space-y-1 max-h-[200px] overflow-y-auto pr-1">
                        {selectedRecipe.ingredientsList?.map((ing, idx) => (
                          <li
                            key={idx}
                            className="text-xs bg-gray-50 dark:bg-slate-950 p-2 rounded-xl text-gray-700 dark:text-slate-300 border dark:border-slate-850 font-semibold"
                          >
                            📍 {ing}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="col-span-7 space-y-2">
                      <h4 className="font-bold text-xs text-gray-400 uppercase tracking-wider">
                        Preparation Directions
                      </h4>
                      <div className="space-y-1.5 max-h-[200px] overflow-y-auto bg-gray-50/40 dark:bg-slate-950/40 p-3 rounded-2xl border dark:border-slate-850 pr-2">
                        {selectedRecipe.instructions?.map((step, idx) => (
                          <p
                            key={idx}
                            className="text-xs text-gray-600 dark:text-slate-300 bg-white dark:bg-slate-900 p-2 rounded-xl border dark:border-slate-800/40 font-medium leading-relaxed"
                          >
                            {idx + 1}. {step}
                          </p>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="bg-gray-900 text-white p-4 rounded-2xl grid grid-cols-4 gap-2 text-center border dark:border-slate-800">
                    <div>
                      <p className="text-[9px] text-gray-400 uppercase">
                        Calories
                      </p>
                      <p className="text-base font-black text-orange-400">
                        {selectedRecipe.calories || 0} kcal
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] text-gray-400 uppercase">
                        Protein
                      </p>
                      <p className="text-sm font-bold">
                        💪 {selectedRecipe.protein || 0}g
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] text-gray-400 uppercase">
                        Carbs
                      </p>
                      <p className="text-sm font-bold">
                        🌾 {selectedRecipe.carbs || 0}g
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] text-gray-400 uppercase">Fats</p>
                      <p className="text-sm font-bold">
                        🥑 {selectedRecipe.fats || 0}g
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
                          className={`px-4 py-2 rounded-lg text-xs font-black transition-all ${intakeStatus === status ? "bg-green-600 text-white" : "text-gray-500"}`}
                        >
                          {status === "Eaten" ? "✅ Mark Eaten" : "🚫 Skipped"}
                        </button>
                      ))}
                    </div>
                    {intakeStatus === "Eaten" && (
                      <input
                        type="number"
                        min="1"
                        value={servingsCount}
                        onChange={(e) =>
                          setServingsCount(parseInt(e.target.value) || 1)
                        }
                        className="w-16 p-2 bg-white dark:bg-slate-900 text-center border rounded-xl text-xs font-bold"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => handleBookmarkRecipe(selectedRecipe)}
                      className="bg-orange-100 dark:bg-orange-950 text-orange-600 font-extrabold text-xs px-6 py-3 rounded-xl hover:bg-orange-200 transition"
                    >
                      🔖 Bookmark
                    </button>
                    <button
                      type="button"
                      onClick={handleMarkAsEatenSubmit}
                      className="bg-gray-900 dark:bg-slate-800 text-white font-extrabold text-xs px-6 py-3 rounded-xl hover:bg-orange-600 transition"
                    >
                      Confirm & Log Intakes
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {activePage === "settings" && (
          <Settings user={user} onProfileUpdate={handleProfileUpdate} />
        )}
        {activePage === "stock" && <StockManager user={user} />}
        {activePage === "generate" && (
          <RecipeAI user={user} onBookmark={handleBookmarkRecipe} />
        )}
        {activePage === "expense" && <ExpenseTracker user={user} />}
        {activePage === "meal" && (
          <MealPlanner user={user} onBookmark={handleBookmarkRecipe} />
        )}
        {activePage === "bookmarks" && (
          <Bookmarks user={user} onOpen={handleOpenRecipeDetails} />
        )}
        {activePage === "nutrition" && <NutritionAnalyzer user={user} />}
        {activePage === "recipe-history" && (
          <RecipeHistory
            user={user}
            key={user?.uid}
            onBookmark={handleBookmarkRecipe}
          />
        )}
      </main>
    </div>
  );
}

const NavItem = ({ icon, label, active, onClick }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-150 transform active:scale-98 text-left ${active ? "bg-orange-500 text-white font-extrabold shadow-md shadow-orange-500/10" : "text-gray-400 dark:text-slate-500 hover:bg-gray-50 dark:hover:bg-slate-850 hover:text-gray-700 dark:hover:text-slate-200"}`}
  >
    <span className="text-base">{icon}</span>
    <span className="text-xs font-bold tracking-wide">{label}</span>
  </button>
);

const StatCard = ({ icon, color, label, value, sub, onClick }) => (
  <button
    onClick={onClick}
    className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-100 dark:border-slate-800/60 text-left hover:shadow-lg hover:-translate-y-0.5 transition-all active:scale-98 group w-full"
  >
    <div
      className={`${color} w-10 h-10 rounded-xl flex items-center justify-center text-white text-xl mb-4 group-hover:rotate-6 transition`}
    >
      {icon}
    </div>
    <p className="text-[11px] text-gray-400 dark:text-slate-500 font-bold uppercase tracking-wider">
      {label}
    </p>
    <div className="flex items-baseline gap-2 mt-0.5">
      <span className="text-2xl font-black text-slate-800 dark:text-white">
        {value}
      </span>
      <span className="text-[10px] text-green-500 font-extrabold">{sub}</span>
    </div>
  </button>
);

const ActionCard = ({ title, btnText, children, onClick }) => (
  <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-gray-100 dark:border-slate-800/80 shadow-sm dark:shadow-none w-full flex flex-col min-h-0 h-full">
    {/* Header (shrink-0 keeps it from getting squashed) */}
    <div className="flex justify-between items-center mb-3 shrink-0">
      <h3 className="font-extrabold text-sm text-gray-900 dark:text-white">
        {title}
      </h3>
      {btnText && (
        <button
          onClick={onClick}
          className="text-orange-500 text-[10px] font-black uppercase tracking-wider hover:underline"
        >
          {btnText}
        </button>
      )}
    </div>
    <div className="flex-1 min-h-0">{children}</div>
  </div>
);

const AlertItem = ({ img, name, status, color }) => (
  <div className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-850 transition group text-left">
    <div className="flex items-center gap-3">
      <div className="w-8 h-8 rounded-lg bg-gray-50 dark:bg-slate-950 border border-transparent dark:border-slate-800 flex items-center justify-center text-lg group-hover:scale-105 transition shadow-sm">
        {img}
      </div>
      <div>
        <p className="text-xs font-extrabold text-gray-800 dark:text-slate-200 leading-none">
          {name}
        </p>
        <p className={`text-[9px] font-bold mt-1 uppercase ${color}`}>
          {status}
        </p>
      </div>
    </div>
  </div>
);

// Bookmark shortcut shown next to search results — delegates to the shared
// handleBookmarkRecipe logic in App so there's a single bookmarking path.
const BookmarkButton = ({ recipe, onBookmark }) => {
  const handleClick = (e) => {
    e.stopPropagation();
    onBookmark(recipe);
  };

  return (
    <button
      onClick={handleClick}
      className="p-2 hover:bg-orange-100 rounded-full transition"
    >
      🔖
    </button>
  );
};

export default App;
