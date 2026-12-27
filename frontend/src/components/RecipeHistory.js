import React, { useEffect, useState } from "react";
import RecipeModal from "../components/RecipeModal";

const RecipeHistory = ({ user, onBookmark }) => {
  const [recipes, setRecipes] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState(null);

  useEffect(() => {
    if (!user?.uid) return;

    fetch(
      `https://snapplate-backend.onrender.com/api/ai-recipe/history/${user.uid}`,
    )
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setRecipes(data);
        }
      })
      .catch((err) => console.error("Failed to load history:", err));
  }, [user?.uid]);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this recipe? This can't be undone.")) {
      return;
    }

    try {
      const res = await fetch(
        `https://snapplate-backend.onrender.com/api/ai-recipe/history/${id}`,
        {
          method: "DELETE",
        },
      );

      if (res.ok) {
        setRecipes((prev) => prev.filter((r) => r._id !== id));

        if (selectedRecipe?._id === id) {
          setIsModalOpen(false);
          setSelectedRecipe(null);
        }
      } else {
        alert("Couldn't delete this recipe. Please try again.");
      }
    } catch (err) {
      console.error("Delete failed:", err);
      alert("Something went wrong. Check your connection and try again.");
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6">
      <h2 className="text-2xl font-black mb-6">📜 Recipe History</h2>

      {recipes.length === 0 ? (
        <div className="text-center py-20 bg-gray-50 rounded-3xl border border-dashed border-gray-200">
          <p className="text-gray-400 text-sm">
            No recipes yet. Head over to the AI Generator to create your first
            dish!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {recipes.map((recipe) => (
            <div
              key={recipe._id}
              className="relative bg-white dark:bg-slate-900 rounded-2xl border dark:border-slate-800 shadow-sm cursor-pointer hover:shadow-lg transition overflow-hidden"
              onClick={() => {
                setSelectedRecipe(recipe);
                setIsModalOpen(true);
              }}
            >
              {/* Delete Icon */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(recipe._id);
                }}
                className="absolute top-3 right-3 z-10 bg-white/90 dark:bg-slate-800 rounded-full p-2 shadow hover:bg-red-50 hover:text-red-600 transition"
                title="Delete Recipe"
              >
                🗑️
              </button>

              {/* Image */}
              <div className="w-full h-52 bg-gray-100 flex items-center justify-center">
                {recipe.imageUrl ? (
                  <img
                    src={recipe.imageUrl}
                    alt={recipe.dish_name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-6xl">🍛</span>
                )}
              </div>

              {/* Recipe Name */}
              <div className="p-4">
                <h3 className="font-bold text-center text-gray-900 dark:text-white line-clamp-2">
                  {recipe.dish_name}
                </h3>
              </div>
            </div>
          ))}
        </div>
      )}

      <RecipeModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        recipe={selectedRecipe}
        user={user}
        onBookmark={onBookmark}
      />
    </div>
  );
};

export default RecipeHistory;
