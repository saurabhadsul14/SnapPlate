import React, { useState, useEffect } from "react";
import RecipeModal from "../components/RecipeModal";

const Bookmarks = ({ user }) => {
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState(null);

  const fetchBookmarks = () => {
    fetch(`https://snapplate-backend.onrender.com/api/bookmarks/${user.uid}`)
      .then((res) => res.json())
      .then((data) => {
        setBookmarks(data);
        setLoading(false);
      })
      .catch((err) => console.error(err));
  };

  useEffect(() => {
    fetchBookmarks();
  }, [user.uid]);

  const removeBookmark = async (id) => {
    if (!window.confirm("Remove this bookmark? This can't be undone.")) {
      return;
    }

    try {
      const res = await fetch(
        `https://snapplate-backend.onrender.com/api/bookmarks/${id}`,
        {
          method: "DELETE",
        },
      );

      if (res.ok) {
        setBookmarks((prev) => prev.filter((item) => item._id !== id));
      } else {
        alert("Couldn't remove this bookmark. Please try again.");
      }
    } catch (err) {
      console.error("Delete failed:", err);
      alert("Something went wrong. Check your connection and try again.");
    }
  };

  if (loading)
    return <div className="text-center py-10">Loading your recipes...</div>;

  return (
    <div className="max-w-5xl mx-auto p-6">
      <h2 className="text-2xl font-black mb-6">🔖 My Recipe Library</h2>

      {bookmarks.length === 0 ? (
        <p className="text-gray-500">
          No bookmarks yet. Start saving recipes you love!
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {bookmarks.map((recipe) => (
            <div
              key={recipe._id}
              className="bg-white dark:bg-slate-900 p-4 rounded-2xl border dark:border-slate-800 shadow-sm cursor-pointer hover:shadow-md transition"
              onClick={() => {
                setSelectedRecipe(recipe);
                setIsModalOpen(true);
              }}
            >
              <div className="w-full h-32 mb-3 rounded-xl overflow-hidden bg-gray-100 flex items-center justify-center text-4xl">
                {(recipe.img || recipe.image_url)?.startsWith("http") ? (
                  <img
                    src={recipe.img || recipe.image_url}
                    alt={recipe.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = `https://source.unsplash.com/600x400/?${encodeURIComponent(
                        recipe.title || recipe.dish_name || "food",
                      )}`;
                    }}
                  />
                ) : (
                  <span>🍛</span>
                )}
              </div>

              <h3 className="font-bold text-sm mb-1 text-gray-900 dark:text-white">
                {recipe.title}
              </h3>
              <p className="text-[10px] text-gray-400 font-bold uppercase mb-4">
                {recipe.time || "30 mins"} • {recipe.difficulty || "Medium"}
              </p>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  removeBookmark(recipe._id);
                }}
                className="w-full bg-red-50 text-red-600 text-[10px] font-black py-2 rounded-lg hover:bg-red-100 transition"
              >
                Remove Bookmark
              </button>
            </div>
          ))}
        </div>
      )}

      <RecipeModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        recipe={selectedRecipe}
        user={user}
      />
    </div>
  );
};

export default Bookmarks;
