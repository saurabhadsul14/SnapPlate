const express = require("express");
const admin = require("firebase-admin");
const mongoose = require("mongoose");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { GoogleGenAI } = require("@google/genai");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("❌ MongoDB Connection Error:", err));

// User Profile Schema
const UserSchema = new mongoose.Schema({
  firebase_uid: { type: String, required: true, unique: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true },
  image_url: { type: String, default: "" },
  created_at: { type: Date, default: Date.now },
});
const User = mongoose.model("User", UserSchema);

// Stock Schema
const StockSchema = new mongoose.Schema({
  u_id: {
    type: String,
    required: [true, "User identity link is mandatory"],
    index: true,
  },
  name: {
    type: String,
    required: [true, "Item name cannot be empty"],
    trim: true,
  },
  qty: {
    type: String,
    required: [true, "Quantity cannot be empty"],
    trim: true,
  },
  exp: { type: String, required: [true, "Expiry date is mandatory"] },
  dateAdded: { type: Date, default: Date.now },
});
const Stock = mongoose.model("Stock", StockSchema);

const BookmarkSchema = new mongoose.Schema({
  u_id: {
    type: String,
    required: true,
    index: true,
  },
  source: {
    type: String,
    enum: ["generated", "mealdb", "mealplanner"],
    default: "generated",
  },
  title: {
    type: String,
    required: true,
  },
  img: {
    type: String,
    default: "🍛",
  },
  cat: {
    type: String,
    default: "General",
  },
  ingredients: [String],
  instructions: [String],
  substitutes: [
    {
      original: String,
      alternative: String,
      reason: String,
    },
  ],
  chefTips: [String],
  nutrition: {
    calories: Number,
    protein: Number,
    carbs: Number,
    fats: Number,
    fiber: Number,
    sugar: Number,
    sodium: Number,
  },
  servings: {
    type: Number,
    default: 1,
  },
  saved_at: {
    type: Date,
    default: Date.now,
  },
});
const Bookmark = mongoose.model("Bookmark", BookmarkSchema);

// Expense Schema
const ExpenseSchema = new mongoose.Schema({
  u_id: {
    type: String,
    required: [true, "User identity link is mandatory"],
    index: true,
  },
  item: {
    type: String,
    required: [true, "Expense item description cannot be empty"],
    trim: true,
  },
  amt: { type: Number, required: [true, "Amount is required"] },
  cat: { type: String, required: [true, "Category is required"] },
  dt: { type: Date, default: Date.now },
});
const Expense = mongoose.model("Expense", ExpenseSchema);

// Meal Planner Schema
const MealPlannerSchema = new mongoose.Schema({
  u_id: { type: String, required: true, unique: true, index: true },
  goal: {
    type: String,
    default: "Balanced Nutrition",
    enum: [
      "Balanced Nutrition",
      "Weight Management",
      "High Protein",
      "Plant-Based Veg",
      "Classic Non-Veg",
    ],
  },
  days: [
    {
      d: { type: String, required: true },
      b: [
        {
          title: String,
          img: String,
          cat: String,
          idMeal: String,
          servings: Number,
          calories: Number,
          protein: Number,
          carbs: Number,
          fats: Number,
          fiber: Number,
          sugar: Number,
          sodium: Number,
          userServings: Number,
          ingredientsList: [String],
          instructions: [String],
          cookingTips: [String],
          substitutesMap: mongoose.Schema.Types.Mixed,
        },
      ],
      l: [
        {
          title: String,
          img: String,
          cat: String,
          idMeal: String,
          servings: Number,
          calories: Number,
          protein: Number,
          carbs: Number,
          fats: Number,
          fiber: Number,
          sugar: Number,
          sodium: Number,
          userServings: Number,
          ingredientsList: [String],
          instructions: [String],
          cookingTips: [String],
          substitutesMap: mongoose.Schema.Types.Mixed,
        },
      ],
      d_m: [
        {
          title: String,
          img: String,
          cat: String,
          idMeal: String,
          servings: Number,
          calories: Number,
          protein: Number,
          carbs: Number,
          fats: Number,
          fiber: Number,
          sugar: Number,
          sodium: Number,
          userServings: Number,
          ingredientsList: [String],
          instructions: [String],
          cookingTips: [String],
          substitutesMap: mongoose.Schema.Types.Mixed,
        },
      ],
    },
  ],
});
const MealPlanner = mongoose.model("MealPlanner", MealPlannerSchema);

// Daily Nutrition Schema
const DailyNutritionSchema = new mongoose.Schema({
  u_id: { type: String, required: true, index: true },
  date: { type: String, required: true }, // Saved as 'YYYY-MM-DD' for fast daily queries
  consumption_logs: [
    {
      food_name: { type: String, required: true },
      status: { type: String, enum: ["Eaten", "Skipped"], default: "Eaten" },
      servingsConsumed: { type: Number, default: 1 },
      calories: { type: Number, required: true },
      protein: { type: Number, required: true },
      carbs: { type: Number, required: true },
      fats: { type: Number, required: true },
      fiber: { type: Number, default: 0 },
      sugar: { type: Number, default: 0 },
      sodium: { type: Number, default: 0 },
      logged_at: { type: Date, default: Date.now },
    },
  ],
});
DailyNutritionSchema.index({ u_id: 1, date: 1 }, { unique: true });
const DailyNutrition = mongoose.model("DailyNutrition", DailyNutritionSchema);

const GeneratedRecipeSchema = new mongoose.Schema({
  u_id: { type: String, required: true, index: true },
  input_type: { type: String, enum: ["text", "image"], required: true },
  dish_name: { type: String, required: true },
  ingredients: [String],
  instructions: [String],
  substitutes: [
    {
      original: String,
      alternative: String,
      reason: String,
    },
  ],
  chefTips: [String],
  nutrition: {
    calories: Number,
    protein: Number,
    carbs: Number,
    fats: Number,
  },
  imageUrl: String,
  created_at: { type: Date, default: Date.now },
});
const GeneratedRecipe = mongoose.model(
  "GeneratedRecipe",
  GeneratedRecipeSchema,
);

// File upload setup
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
const uploadDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(
      null,
      file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname),
    );
  },
});
const upload = multer({ storage: storage });

const fileToGenerativePart = (filePath, mimeType) => {
  return {
    inlineData: {
      data: Buffer.from(fs.readFileSync(filePath)).toString("base64"),
      mimeType,
    },
  };
};

// Firebase auth middleware
const serviceAccount = require("./serviceAccountKey.json");
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });

const verifyUser = async (req, res, next) => {
  const token = req.headers.authorization?.split("Bearer ")[1];
  if (!token)
    return res.status(401).json({ error: "Unauthorized access path" });
  try {
    const decodedToken = await admin.auth().verifyIdToken(token);
    req.user = decodedToken;
    next();
  } catch (error) {
    res.status(401).json({ error: "Invalid token verification signatures" });
  }
};

// In-memory cache for dashboard tips
let cachedDashboardTips = [];
let lastTipsUpdateTimestamp = null;

// Routes
app.get("/api/protected", verifyUser, (req, res) => {
  res.json({ message: `Success! Hello ${req.user.email}` });
});

app.get("/api/dashboard/stats/:uid", async (req, res) => {
  try {
    const uid = req.params.uid;

    // Run all queries in parallel
    const [recipesCount, bookmarksCount, stockItems, mealPlannerData] =
      await Promise.all([
        GeneratedRecipe.countDocuments({ u_id: uid }),
        Bookmark.countDocuments({ u_id: uid }),
        Stock.find({ u_id: uid }),
        MealPlanner.findOne({ u_id: uid }),
      ]);

    let calculatedMealPlansCount = 0;
    if (mealPlannerData && Array.isArray(mealPlannerData.days)) {
      mealPlannerData.days.forEach((day) => {
        if (day.b?.length > 0) calculatedMealPlansCount++;
        if (day.l?.length > 0) calculatedMealPlansCount++;
        if (day.d_m?.length > 0) calculatedMealPlansCount++;
      });
    }

    res.json({
      recipesGenerated: recipesCount || 0,
      savedRecipes: bookmarksCount || 0,
      stockInventory: stockItems.length || 0,
      mealPlansCount: calculatedMealPlansCount || 0,
    });
  } catch (err) {
    console.error("Dashboard stats error:", err);
    res.status(500).json({ error: "Failed to load dashboard stats" });
  }
});

app.get("/api/dashboard/rolling-tips", async (req, res) => {
  try {
    const oneHourInMs = 60 * 60 * 1000;
    const currentTimestamp = Date.now();

    // Return cached tips if available and still valid
    if (
      cachedDashboardTips.length > 0 &&
      lastTipsUpdateTimestamp &&
      currentTimestamp - lastTipsUpdateTimestamp < oneHourInMs
    ) {
      return res.json({ tips: cachedDashboardTips });
    }

    const prompt = `
      Act as a professional executive culinary chef.
      Generate a list of exactly 4 short, punchy, actionable, and unique kitchen or cooking tips (max 14 words per tip).
      Focus on fresh food preservation, knife safety, macro meal prep speed, or flavor base extractions.
      Return your output ONLY as a raw valid JSON array of strings.
      Do not include markdown formatting, code blocks, or explanations.

      Example:
      ["Tip 1", "Tip 2", "Tip 3", "Tip 4"]
    `;

    let response;

    try {
      response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });
    } catch (error) {
      console.error("Gemini Error:", error);

      const fallbackTips = [
        "Store tender herbs upright in cold water to extend freshness.",
        "Preheat pans before oiling to reduce sticking during cooking.",
        "Use ingredients nearing expiry before opening fresh stock.",
        "Batch chop vegetables weekly to speed up meal preparation.",
      ];

      cachedDashboardTips = fallbackTips;
      lastTipsUpdateTimestamp = currentTimestamp;

      return res.json({ tips: fallbackTips });
    }

    const cleaned = response.text
      .trim()
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    let freshlyGeneratedTips;

    try {
      freshlyGeneratedTips = JSON.parse(cleaned);
    } catch (parseError) {
      console.error("Failed to parse Gemini response:", parseError);

      freshlyGeneratedTips = [
        "Store tender herbs upright in cold water to extend freshness.",
        "Preheat pans before oiling to reduce sticking during cooking.",
        "Use ingredients nearing expiry before opening fresh stock.",
        "Batch chop vegetables weekly to speed up meal preparation.",
      ];
    }

    if (
      Array.isArray(freshlyGeneratedTips) &&
      freshlyGeneratedTips.length > 0
    ) {
      cachedDashboardTips = freshlyGeneratedTips;
      lastTipsUpdateTimestamp = currentTimestamp;
    }

    return res.json({ tips: cachedDashboardTips });
  } catch (err) {
    console.error("Dashboard tips error:", err);

    const fallbackTips = [
      "Store tender herbs upright in cold water to extend freshness.",
      "Preheat pans before oiling to reduce sticking during cooking.",
      "Use ingredients nearing expiry before opening fresh stock.",
      "Batch chop vegetables weekly to speed up meal preparation.",
    ];

    return res.json({
      tips: cachedDashboardTips.length > 0 ? cachedDashboardTips : fallbackTips,
    });
  }
});

app.post("/api/users/sync", upload.single("profileImage"), async (req, res) => {
  try {
    const { uid, email, name } = req.body;

    if (!uid || !email) {
      return res.status(400).json({ error: "UID and email are required" });
    }

    const updateData = { name, email };

    if (req.body.image_url) {
      updateData.image_url = req.body.image_url;
    }

    if (req.file) {
      updateData.image_url = `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;
    }

    const user = await User.findOneAndUpdate(
      { firebase_uid: uid },
      updateData,
      {
        upsert: true,
        returnDocument: "after",
        setDefaultsOnInsert: true,
      },
    );

    return res.status(200).json(user);
  } catch (error) {
    console.error("User sync error:", error);
    return res.status(500).json({ error: "Failed to sync user records" });
  }
});

// Stock routes
app.get("/api/stock/:uid", async (req, res) => {
  try {
    res.json(await Stock.find({ u_id: req.params.uid }));
  } catch (err) {
    res.status(500).json({ error: "Failed to load stock" });
  }
});
app.post("/api/stock/add", async (req, res) => {
  try {
    const { user_uid, name, quantity, expiry, dateAdded } = req.body;
    const newStockRow = new Stock({
      u_id: user_uid,
      name,
      qty: quantity,
      exp: expiry,
      dateAdded,
    });
    await newStockRow.save();
    res.status(201).json(newStockRow);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.delete("/api/stock/:id", async (req, res) => {
  try {
    await Stock.findByIdAndDelete(req.params.id);
    res.json({ message: "Item removed" });
  } catch (err) {
    res.status(500).json({ error: "Failed to remove item" });
  }
});

app.get("/api/bookmarks/:uid", async (req, res) => {
  try {
    const userBookmarks = await Bookmark.find({ u_id: req.params.uid });
    res.status(200).json(userBookmarks);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch bookmarks" });
  }
});

app.post("/api/bookmarks/add", async (req, res) => {
  try {
    const newSaveRow = new Bookmark({
      u_id: req.body.user_uid,
      source: req.body.source || "generated",
      title: req.body.title,
      img: req.body.img || "🍛",
      cat: req.body.cat || "General",
      ingredients: Array.isArray(req.body.ingredients)
        ? req.body.ingredients
        : [req.body.ingredients].filter(Boolean),
      instructions: Array.isArray(req.body.instructions)
        ? req.body.instructions
        : [req.body.instructions].filter(Boolean),
      substitutes: req.body.substitutes || [],
      chefTips: req.body.chefTips || [],
      nutrition: req.body.nutrition || {
        calories: 0,
        protein: 0,
        carbs: 0,
        fats: 0,
        fiber: 0,
        sugar: 0,
        sodium: 0,
      },
      servings: req.body.servings || 1,
    });

    await newSaveRow.save();

    res.status(201).json({
      success: true,
      message: "Recipe bookmarked successfully",
      bookmark: newSaveRow,
    });
  } catch (err) {
    console.error("Bookmark save error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.delete("/api/bookmarks/:id", async (req, res) => {
  try {
    await Bookmark.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: "Bookmark removed successfully" });
  } catch (err) {
    res.status(500).json({ error: "Failed to remove bookmark" });
  }
});

// Expense routes
app.get("/api/expenses/:uid", async (req, res) => {
  try {
    res.json(await Expense.find({ u_id: req.params.uid }).sort({ dt: -1 }));
  } catch (err) {
    res.status(500).json({ error: "Failed to load expenses" });
  }
});
app.post("/api/expenses/add", async (req, res) => {
  try {
    const { user_uid, item, amount, category, custom_date } = req.body;
    const newLog = new Expense({
      u_id: user_uid,
      item,
      amt: amount,
      cat: category,
      dt: custom_date ? new Date(custom_date) : undefined,
    });
    await newLog.save();
    res.status(201).json(newLog);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.delete("/api/expenses/:id", async (req, res) => {
  try {
    await Expense.findByIdAndDelete(req.params.id);
    res.json({ message: "Expense removed" });
  } catch (err) {
    res.status(500).json({ error: "Failed to remove expense" });
  }
});

// Meal Planner routes
app.get("/api/mealplanner/:uid", async (req, res) => {
  try {
    let plan = await MealPlanner.findOne({ u_id: req.params.uid });
    const defaultDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
      (day) => ({ d: day, b: [], l: [], d_m: [] }),
    );
    if (!plan) {
      plan = new MealPlanner({
        u_id: req.params.uid,
        goal: "Balanced Nutrition",
        days: defaultDays,
      });
      await plan.save();
    }
    res.json(plan);
  } catch (err) {
    res.status(500).json({ error: "Failed to load meal plan" });
  }
});

app.post("/api/mealplanner/goal", async (req, res) => {
  try {
    const { user_uid, goal } = req.body;
    const updated = await MealPlanner.findOneAndUpdate(
      { u_id: user_uid },
      { $set: { goal: goal } },
      { returnDocument: "after" },
    );
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: "Failed to update goal" });
  }
});

app.post("/api/mealplanner/add-recipe", async (req, res) => {
  try {
    const { user_uid, dayName, mealType, recipe } = req.body;
    const dbKey = { breakfast: "b", lunch: "l", dinner: "d_m" }[mealType];

    const finalRecipeToSave = {
      title: recipe.title,
      img: recipe.img,
      cat: recipe.cat,
      idMeal: recipe.idMeal || "",
      servings: recipe.servings || 2,
      calories: recipe.calories || 420,
      protein: recipe.protein || 32,
      carbs: recipe.carbs || 38,
      fats: recipe.fats || 14,
      fiber: recipe.fiber || 6,
      sugar: recipe.sugar || 2,
      sodium: recipe.sodium || 240,
      ingredientsList: recipe.ingredientsList || [],
      instructions: recipe.instructions || [],
      cookingTips: recipe.cookingTips || [],
      substitutesMap: recipe.substitutesMap || {},
    };

    const updatedPlan = await MealPlanner.findOneAndUpdate(
      { u_id: user_uid, "days.d": dayName },
      { $push: { [`days.$.${dbKey}`]: finalRecipeToSave } },
      { returnDocument: "after" },
    );
    res.json(updatedPlan);
  } catch (err) {
    res.status(500).json({ error: "Failed to add recipe to plan" });
  }
});

app.post("/api/mealplanner/remove-recipe", async (req, res) => {
  try {
    const { user_uid, dayName, mealType, recipeId } = req.body;
    const dbKey = { breakfast: "b", lunch: "l", dinner: "d_m" }[mealType];
    const updatedPlan = await MealPlanner.findOneAndUpdate(
      { u_id: user_uid, "days.d": dayName },
      { $pull: { [`days.$.${dbKey}`]: { _id: recipeId } } },
      { returnDocument: "after" },
    );
    res.json(updatedPlan);
  } catch (err) {
    res.status(500).json({ error: "Failed to remove recipe from plan" });
  }
});

app.post("/api/mealplanner/suggest", async (req, res) => {
  try {
    const { goal, mealType } = req.body;
    const prompt = `
      Act as an advanced smart kitchen dietician. The user's active goal profile focus is: "${goal}".
      Generate a list of exactly 5 unique, distinct, healthy recipe suggestions highly appropriate for this slot: "${mealType}".
      Include variety: blending authentic Indian recipes along with wholesome global ideas.
      
      You MUST return your response ONLY as a raw JSON array string. Do not wrap inside markdown format layouts or backticks.
      Strict JSON pattern syntax template:
      [
        {
          "strMeal": "Recipe Title", 
          "strCategory": "Category", 
          "strMealThumb": "🍛", 
          "servings": 2,
          "calories": 420, 
          "protein": 32, 
          "carbs": 38, 
          "fats": 14, 
          "fiber": 6, 
          "sugar": 2, 
          "sodium": 240,
          "ingredientsList": ["Component Item with measure", "Component Item 2"],
          "instructions": ["Step 1 direction text", "Step 2"],
          "cookingTips": ["Tip 1 text specific to this dish", "Tip 2", "Tip 3"],
          "substitutesMap": { "IngredientInRecipe": "HealthyAlternative" }
        }
      ]
    `;
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });
    const cleaned = response.text
      .trim()
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();
    res.json(JSON.parse(cleaned));
  } catch (err) {
    res.status(500).json({ error: "Failed to generate suggestions" });
  }
});

app.post("/api/mealplanner/enrich-db-recipe", async (req, res) => {
  try {
    const { title, ingredients, instructions, cat } = req.body;

    const enrichmentPrompt = `
      Act as an advanced smart kitchen dietician. I have a raw recipe block pulled from an external registry:
      Title: "${title}"
      Category: "${cat}"
      Ingredients Base List: ${JSON.stringify(ingredients)}
      Instructions Context: "${instructions.slice(0, 600)}"

      Return your output ONLY as a clean, single valid raw JSON object string. Do not wrap inside markdown formatting backticks.
      Strict JSON Object Structural Template:
      {
        "servings": 3,
        "calories": 410,
        "protein": 22,
        "carbs": 45,
        "fats": 12,
        "fiber": 5,
        "sugar": 2,
        "sodium": 310,
        "cookingTips": ["Tip 1 text string", "Tip 2 text", "Tip 3"],
        "substitutesMap": { "ExistingIngredientName": "HealthyAlternativeSwap" }
      }
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: enrichmentPrompt,
    });
    const cleaned = response.text
      .trim()
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();
    res.json(JSON.parse(cleaned));
  } catch (err) {
    console.error("Recipe enrichment error:", err);
    res.status(500).json({ error: "Failed to enrich recipe" });
  }
});

app.get("/api/nutrition/daily/:uid/:date", async (req, res) => {
  try {
    let dayLog = await DailyNutrition.findOne({
      u_id: req.params.uid,
      date: req.params.date,
    });
    if (!dayLog) {
      dayLog = new DailyNutrition({
        u_id: req.params.uid,
        date: req.params.date,
        consumption_logs: [],
      });
      await dayLog.save();
    }
    res.json(dayLog);
  } catch (err) {
    res.json({
      u_id: req.params.uid,
      date: req.params.date,
      consumption_logs: [],
    });
  }
});

app.post("/api/nutrition/log-intake", async (req, res) => {
  try {
    const { user_uid, date, food_name, status, servingsConsumed, baseMacros } =
      req.body;
    const factor = status === "Skipped" ? 0 : parseFloat(servingsConsumed || 1);

    const loggedEntry = {
      food_name,
      status,
      servingsConsumed: factor,
      calories: Math.round((baseMacros.calories || 0) * factor),
      protein: Math.round((baseMacros.protein || 0) * factor),
      carbs: Math.round((baseMacros.carbs || 0) * factor),
      fats: Math.round((baseMacros.fats || 0) * factor),
      fiber: Math.round((baseMacros.fiber || 0) * factor),
      sugar: Math.round((baseMacros.sugar || 0) * factor),
      sodium: Math.round((baseMacros.sodium || 0) * factor),
    };

    const updatedLog = await DailyNutrition.findOneAndUpdate(
      { u_id: user_uid, date: date },
      { $push: { consumption_logs: loggedEntry } },
      { returnDocument: "after", upsert: true },
    );
    res.json(updatedLog);
  } catch (err) {
    res.status(500).json({ error: "Failed to log food intake" });
  }
});

app.get("/api/nutrition/insights/:uid/:date", async (req, res) => {
  try {
    const logs = await DailyNutrition.findOne({
      u_id: req.params.uid,
      date: req.params.date,
    });
    const trackingStr =
      logs?.consumption_logs
        ?.map((l) => `${l.food_name} (${l.status}, ${l.calories}kcal)`)
        .join(", ") || "No records.";

    const prompt = `
      Act as a smart medical fitness dietician. Review the user's daily consumption string pattern details: [${trackingStr}].
      Return your output ONLY as a raw JSON array structure pattern without backticks:
      ["Insight sentence 1", "Insight sentence 2", "Insight sentence 3"]
    `;
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });
    const cleaned = response.text
      .trim()
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();
    res.json(JSON.parse(cleaned));
  } catch (err) {
    res.json([
      "Log your meals to get personalised nutrition insights for today.",
    ]);
  }
});

const extractJson = (text) => {
  const cleaned = text
    .trim()
    .replace(/```json/g, "")
    .replace(/```/g, "")
    .trim();

  const match = cleaned.match(/\{[\s\S]*\}/);

  if (!match) {
    throw new Error("No valid JSON object found in AI response");
  }

  return JSON.parse(match[0]);
};

const PEXELS_API_KEY = process.env.PEXELS_API_KEY;

async function getRecipeImageUrl(dishName) {
  if (!dishName || !PEXELS_API_KEY) return "";
  try {
    const res = await fetch(
      `https://api.pexels.com/v1/search?query=${encodeURIComponent(dishName)}&per_page=1`,
      { headers: { Authorization: PEXELS_API_KEY } },
    );
    if (!res.ok) return "";
    const data = await res.json();
    return data.photos?.[0]?.src?.large || "";
  } catch (err) {
    console.error("Pexels image lookup failed:", err);
    return "";
  }
}

const generateWithRetry = async (contents, maxRetries = 3) => {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const result = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents,
      });

      return result;
    } catch (err) {
      const is503 =
        err?.status === 503 ||
        err?.message?.includes("503") ||
        err?.message?.includes("UNAVAILABLE");

      if (!is503 || attempt === maxRetries) {
        throw err;
      }

      console.log(`Gemini unavailable, retrying (${attempt}/${maxRetries})...`);

      await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    }
  }
};

app.post("/api/ai-recipe/generate-by-text", async (req, res) => {
  try {
    const { user_uid, ingredients, customPrompt } = req.body;

    if (!user_uid) {
      return res.status(400).json({ error: "User ID is required" });
    }

    if (
      !ingredients ||
      (Array.isArray(ingredients) && ingredients.length === 0)
    ) {
      return res.status(400).json({ error: "Ingredients are required" });
    }

    const ingredientsText = Array.isArray(ingredients)
      ? ingredients.join(", ")
      : ingredients;

    const prompt = `
You are an expert chef, nutritionist and meal planner.

Create a complete recipe using:

Ingredients:
${ingredientsText}

User Instructions:
${customPrompt || "None"}

IMPORTANT RULES:
- Return ONLY raw JSON.
- No markdown.
- No backticks.
- No explanations.
- No text before or after JSON.
- Provide a food image URL if available.
- If no suitable image URL is available, return an empty string "".
- Never return placeholder text.

Return EXACTLY this structure:

{
  "dish_name": "Recipe Name",
  "ingredients": [
    "Ingredient 1",
    "Ingredient 2"
  ],
  "instructions": [
    "Step 1",
    "Step 2"
  ],
  "substitutes": [
    {
      "original": "Milk",
      "alternative": "Almond Milk",
      "reason": "Lactose-free alternative"
    }
  ],
  "chefTips": [
    "Tip 1",
    "Tip 2",
    "Tip 3"
  ],
  "nutrition": {
    "calories": 450,
    "protein": 25,
    "carbs": 40,
    "fats": 18
  }
}
`;

    const result = await generateWithRetry(prompt);

    const responseText =
      typeof result.text === "string" ? result.text : result.response?.text?.();

    if (!responseText) {
      throw new Error("Gemini returned empty response");
    }

    const recipeData = extractJson(responseText);
    const imageUrl = await getRecipeImageUrl(recipeData.dish_name);
    const newGeneratedRecipe = new GeneratedRecipe({
      u_id: user_uid,
      input_type: "text",
      dish_name: recipeData.dish_name,
      ingredients: recipeData.ingredients || [],
      instructions: recipeData.instructions || [],
      substitutes: recipeData.substitutes || [],
      chefTips: recipeData.chefTips || [],
      nutrition: recipeData.nutrition || {},
      imageUrl:
        recipeData.imageUrl ||
        "https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg",
    });

    await newGeneratedRecipe.save();
    res.status(201).json(newGeneratedRecipe);
  } catch (err) {
    console.error("Recipe generation error:", err);
    res.status(500).json({
      error:
        "Recipe generation is currently busy. Please try again in a few moments.",
      details: err.message,
    });
  }
});

app.post(
  "/api/ai-recipe/generate-by-image",
  upload.single("recipeImage"),
  async (req, res) => {
    let localFilePath = null;

    try {
      const { user_uid, customPrompt } = req.body;

      if (!user_uid) {
        return res.status(400).json({ error: "User ID is required" });
      }

      if (!req.file) {
        return res.status(400).json({ error: "No image uploaded" });
      }

      localFilePath = path.join(__dirname, "uploads", req.file.filename);

      const imageGenerativePart = fileToGenerativePart(
        localFilePath,
        req.file.mimetype,
      );

      const prompt = `
Analyze the uploaded food image.

User Instructions:
${customPrompt || "None"}

Identify the dish and generate a complete recipe.

IMPORTANT RULES:
- Return ONLY raw JSON.
- No markdown.
- No code blocks.
- No explanations.
- No text before or after JSON.
- Provide a food image URL if available.
- If no suitable image URL is available, return an empty string "".
- Never return placeholder text.

Return EXACTLY:

{
  "dish_name": "Dish Name",
  "ingredients": [
    "Ingredient 1",
    "Ingredient 2"
  ],
  "instructions": [
    "Step 1",
    "Step 2"
  ],
  "substitutes": [
    {
      "original": "Milk",
      "alternative": "Almond Milk",
      "reason": "Lactose-free alternative"
    }
  ],
  "chefTips": [
    "Tip 1",
    "Tip 2",
    "Tip 3"
  ],
  "nutrition": {
    "calories": 450,
    "protein": 25,
    "carbs": 40,
    "fats": 18
  }
}
`;

      const result = await generateWithRetry([prompt, imageGenerativePart]);

      const responseText =
        typeof result.text === "string"
          ? result.text
          : result.response?.text?.();

      if (!responseText) {
        throw new Error("Gemini returned empty response");
      }

      const recipeData = extractJson(responseText);
      const imageUrl = await getRecipeImageUrl(recipeData.dish_name);
      const newGeneratedRecipe = new GeneratedRecipe({
        u_id: user_uid,
        input_type: "image",
        dish_name: recipeData.dish_name,
        ingredients: recipeData.ingredients || [],
        instructions: recipeData.instructions || [],
        substitutes: recipeData.substitutes || [],
        chefTips: recipeData.chefTips || [],
        nutrition: recipeData.nutrition || {},
        imageUrl:
          recipeData.imageUrl ||
          "https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg",
      });

      await newGeneratedRecipe.save();
      res.status(201).json(newGeneratedRecipe);
    } catch (err) {
      console.error("Image recipe generation error:", err);
      res.status(500).json({
        error:
          "Recipe generation is currently busy. Please try again in a few moments.",
        details: err.message,
      });
    } finally {
      if (localFilePath && fs.existsSync(localFilePath)) {
        fs.unlinkSync(localFilePath);
      }
    }
  },
);

app.get("/api/external/recipes", async (req, res) => {
  try {
    const { query } = req.query;
    if (!query)
      return res
        .status(400)
        .json({ error: "Search query parameter is missing" });
    const cleanQuery = encodeURIComponent(query.trim());

    const nameResponse = await fetch(
      `https://www.themealdb.com/api/json/v1/1/search.php?s=${cleanQuery}`,
    );
    const nameData = await nameResponse.json();
    const nameMeals = nameData.meals || [];

    const ingResponse = await fetch(
      `https://www.themealdb.com/api/json/v1/1/filter.php?i=${cleanQuery}`,
    );
    const ingData = await ingResponse.json();
    const ingMeals = ingData.meals || [];

    const unifiedMealsMap = new Map();
    nameMeals.forEach((meal) => unifiedMealsMap.set(meal.idMeal, meal));
    ingMeals.forEach((meal) => {
      if (!unifiedMealsMap.has(meal.idMeal)) {
        meal.strCategory = "Assorted";
        unifiedMealsMap.set(meal.idMeal, meal);
      }
    });

    res.json(Array.from(unifiedMealsMap.values()));
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch external recipes" });
  }
});

app.get("/api/ai-recipe/history/:uid", async (req, res) => {
  try {
    const userRecipes = await GeneratedRecipe.find({ u_id: req.params.uid });
    res.json(userRecipes);
  } catch (err) {
    res.status(500).json({ error: "Could not fetch recipe history" });
  }
});

app.delete("/api/ai-recipe/history/:id", async (req, res) => {
  try {
    const deletedRecipe = await GeneratedRecipe.findByIdAndDelete(
      req.params.id,
    );
    if (!deletedRecipe)
      return res.status(404).json({ error: "Recipe not found" });
    res.status(200).json({ message: "Recipe deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete recipe" });
  }
});

app.post("/api/users/update-name", async (req, res) => {
  const { uid, newName } = req.body;
  try {
    await User.findOneAndUpdate({ firebase_uid: uid }, { name: newName });
    res.status(200).json({ message: "Name updated" });
  } catch (err) {
    res.status(500).json({ error: "Failed to update name" });
  }
});

app.delete("/api/users/delete-account/:uid", async (req, res) => {
  const { uid } = req.params;
  try {
    await User.findOneAndDelete({ firebase_uid: uid });
    await Stock.deleteMany({ u_id: uid });
    await Bookmark.deleteMany({ u_id: uid });
    await Expense.deleteMany({ u_id: uid });
    await MealPlanner.findOneAndDelete({ u_id: uid });
    res.status(200).json({ message: "Account deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete account" });
  }
});

app.post("/api/nutrition/estimate", async (req, res) => {
  const { foodText } = req.body;
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `You are a nutrition expert. The user ate: "${foodText}".
Estimate realistic nutrition values for this meal/food.
Respond ONLY with a valid JSON object — no markdown, no extra text — in this exact shape:
{
  "food_name": "<concise meal name>",
  "calories": <number>,
  "protein": <number in grams>,
  "carbs": <number in grams>,
  "fats": <number in grams>,
  "sodium": <number in mg>,
  "servingsConsumed": 1
}`,
    });
    const raw = response.text.replace(/```json|```/g, "").trim();
    res.json(JSON.parse(raw));
  } catch (err) {
    console.error("Nutrition estimate error:", err);
    res.status(500).json({ error: "Estimation failed" });
  }
});

const PORT = process.env.PORT || 5000;
app.use(express.static(path.join(__dirname, "uploads")));
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
