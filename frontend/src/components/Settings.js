import React, { useState, useEffect } from "react";
import { auth } from "../firebase";
import { sendPasswordResetEmail, deleteUser, signOut } from "firebase/auth";

const Settings = ({ user, onProfileUpdate }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);

  const [expiryAlerts, setExpiryAlerts] = useState(() => {
    const saved = localStorage.getItem("pref_expiry_alerts");
    return saved !== null ? JSON.parse(saved) : true;
  });
  const [mealReminders, setMealReminders] = useState(() => {
    const saved = localStorage.getItem("pref_meal_reminders");
    return saved !== null ? JSON.parse(saved) : true;
  });

  const [startPage, setStartPage] = useState(() => {
    return localStorage.getItem("pref_start_page") || "Dashboard Metrics";
  });

  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== "undefined") {
      return (
        localStorage.getItem("theme") === "dark" ||
        (!localStorage.getItem("theme") &&
          window.matchMedia("(prefers-color-scheme: dark)").matches)
      );
    }
    return false;
  });

  useEffect(() => {
    if (user) {
      setName(user.displayName || "");
      setImageUrl(user.photoURL || "");
    }
  }, [user]);

  useEffect(() => {
    const root = window.document.documentElement;
    if (isDarkMode) {
      root.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [isDarkMode]);

  const handleToggleExpiry = () => {
    const nextValue = !expiryAlerts;
    setExpiryAlerts(nextValue);
    localStorage.setItem("pref_expiry_alerts", JSON.stringify(nextValue));
  };

  const handleToggleMeal = () => {
    const nextValue = !mealReminders;
    setMealReminders(nextValue);
    localStorage.setItem("pref_meal_reminders", JSON.stringify(nextValue));
  };

  const handleStartPageChange = (val) => {
    setStartPage(val);
    localStorage.setItem("pref_start_page", val);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setImageUrl(URL.createObjectURL(file));
    }
  };

  const handleCancel = () => {
    setName(user?.displayName || "");
    setImageUrl(user?.photoURL || "");
    setSelectedFile(null);
    setIsEditing(false);
  };

  const handleSave = async () => {
    const nameRegex = /^[a-zA-Z\s]+$/;
    const trimmedName = name.trim();

    if (!trimmedName) {
      alert("Name cannot be empty!");
      return;
    }

    if (trimmedName.length < 3) {
      alert("Name must be at least 3 characters long.");
      return;
    }

    if (!nameRegex.test(trimmedName)) {
      alert("Name should only contain letters and spaces.");
      return;
    }
    const imageToSave = selectedFile ? selectedFile : imageUrl;
    await fetch(
      "https://snapplate-backend.onrender.com/api/users/update-name",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uid: user.uid, newName: trimmedName }),
      },
    );
    await onProfileUpdate(trimmedName, imageToSave);
    setSelectedFile(null);
    setIsEditing(false);
  };

  const handleChangePassword = async () => {
    if (!window.confirm("Are you sure you want to change the password?")) {
      return;
    }
    try {
      await sendPasswordResetEmail(auth, user.email);
      alert("Password reset email sent! Check your inbox.");
    } catch (err) {
      alert("Failed to send reset email.");
    }
  };

  const handleDeleteAccount = async () => {
    if (
      window.confirm(
        "CRITICAL: Do you really want to delete your account? This action is IRREVERSIBLE and will wipe all your data.",
      )
    ) {
      try {
        await fetch(
          `https://snapplate-backend.onrender.com/api/users/delete-account/${user.uid}`,
          { method: "DELETE" },
        );
        await deleteUser(auth.currentUser);
        alert("Account deleted successfully.");
      } catch (err) {
        alert("Delete failed. Please log in again to confirm identity.");
      }
    }
  };

  const handleLogout = () => {
    if (window.confirm("Are you sure you want to log out?")) {
      signOut(auth);
    }
  };

  if (!user)
    return (
      <div className="p-8 text-center text-gray-500 dark:text-slate-400 bg-gray-50 dark:bg-slate-950 min-h-screen">
        Loading settings...
      </div>
    );

  return (
    <div className="max-w-4xl mx-auto pb-20 px-4 transition-colors duration-200">
      <h2 className="text-3xl font-bold mb-8 text-gray-900 dark:text-white">
        Settings
      </h2>

      <div className="space-y-6">
        {/* --- PROFILE SETTINGS --- */}
        <section className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800/80 relative">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold flex items-center gap-2 text-gray-900 dark:text-white">
              👤 Profile Settings
            </h3>
            {!isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className="px-4 py-1.5 border border-orange-500 text-orange-500 text-xs font-bold rounded-lg hover:bg-orange-50 dark:hover:bg-slate-850 transition"
              >
                Edit Profile
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-start sm:flex-row gap-6">
            <div className="flex flex-col items-center gap-3">
              <div className="relative group">
                <img
                  src={
                    imageUrl ||
                    `https://ui-avatars.com/api/?name=${name || "User"}&background=FFEDD5&color=EA580C`
                  }
                  className="w-24 h-24 rounded-full border-4 border-orange-50 dark:border-slate-800 object-cover transition"
                  alt="Profile"
                />
              </div>

              {isEditing && (
                <div className="w-full min-w-[200px]">
                  <label className="block text-[10px] text-gray-400 dark:text-slate-500 font-bold uppercase tracking-wider mb-1">
                    Upload New Image
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="w-full text-xs text-gray-500 dark:text-slate-400 file:mr-2 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-bold file:bg-orange-50 file:text-orange-700 dark:file:bg-slate-800 dark:file:text-orange-400 hover:file:bg-orange-100 cursor-pointer"
                  />
                </div>
              )}
            </div>

            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-gray-400 dark:text-slate-500 font-bold uppercase">
                  Full Name
                </label>
                {isEditing ? (
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full mt-1 p-2 bg-gray-50 dark:bg-slate-950 text-gray-900 dark:text-white border border-gray-200 dark:border-slate-800 rounded-lg outline-none focus:ring-2 focus:ring-orange-200 dark:focus:ring-slate-700 transition"
                  />
                ) : (
                  <p className="w-full mt-1 p-2 text-gray-800 dark:text-slate-200 font-medium bg-transparent">
                    {name || "Not set"}
                  </p>
                )}
              </div>
              <div>
                <label className="text-xs text-gray-400 dark:text-slate-500 font-bold uppercase">
                  Email Address
                </label>
                <input
                  type="email"
                  defaultValue={user.email}
                  disabled
                  className="w-full mt-1 p-2 bg-gray-100 dark:bg-slate-800 text-gray-400 dark:text-slate-500 border border-transparent dark:border-slate-800/40 rounded-lg outline-none cursor-not-allowed"
                />
              </div>
            </div>
          </div>

          {isEditing && (
            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-50 dark:border-slate-800">
              <button
                onClick={handleCancel}
                className="px-4 py-2 bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 rounded-xl font-bold text-xs hover:bg-gray-200 dark:hover:bg-slate-700 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-2 bg-orange-500 text-white rounded-xl font-bold text-xs hover:bg-orange-600 transition shadow-sm shadow-orange-200 dark:shadow-none"
              >
                Save Changes
              </button>
            </div>
          )}
        </section>

        {/* --- SYSTEM PREFERENCES ROW --- */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Notifications Panel */}
          <section className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800/80">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
              🔔 Notifications
            </h3>
            <div className="space-y-4">
              <ToggleRow
                label="Kitchen Stock Expiry Alerts"
                active={expiryAlerts}
                onToggle={handleToggleExpiry}
              />
              <ToggleRow
                label="Meal Plan Reminders"
                active={mealReminders}
                onToggle={handleToggleMeal}
              />
            </div>
          </section>

          {/* View Customizations Panel */}
          <section className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800/80">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
              📱 View Customizations
            </h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-700 dark:text-slate-200">
                  Default Startup View
                </span>
                <select
                  value={startPage}
                  onChange={(e) => handleStartPageChange(e.target.value)}
                  className="text-xs bg-gray-50 dark:bg-slate-950 text-gray-800 dark:text-slate-200 p-2 rounded-lg outline-none border border-gray-200 dark:border-slate-800 font-bold cursor-pointer"
                >
                  <option>Dashboard Metrics</option>
                  <option>Smart Menu Planner</option>
                  <option>Kitchen Stock Ledger</option>
                  <option>Expense Monitor</option>
                </select>
              </div>

              <div className="flex justify-between items-center pt-1">
                <span className="text-sm font-medium text-gray-700 dark:text-slate-200">
                  App Interface Theme
                </span>
                <button
                  type="button"
                  onClick={() => setIsDarkMode(!isDarkMode)}
                  className="px-3 py-1.5 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-750 rounded-lg text-xs font-black transition flex items-center gap-1.5 text-gray-800 dark:text-slate-200 border border-gray-200 dark:border-slate-700 shadow-2xs"
                >
                  {isDarkMode ? "🌙 Obsidian Dark" : "☀️ Classic Light"}
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* --- PRIVACY & SECURITY --- */}
        <section className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-red-50 dark:border-red-950/20">
          <h3 className="text-lg font-bold mb-4 text-red-600 dark:text-red-400 flex items-center gap-2">
            🛡️ Privacy & Account Controls
          </h3>
          <div className="flex flex-wrap gap-3 items-center mt-6 pt-6 border-t border-gray-100 dark:border-slate-800">
            {/* Secondary Action: Change Password */}
            <button
              onClick={handleChangePassword}
              className="px-5 py-2.5 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 rounded-xl font-bold text-xs hover:bg-gray-200 dark:hover:bg-slate-700 transition-all active:scale-95"
            >
              🔑 Change Password
            </button>

            {/* Secondary Action: Logout */}
            <button
              onClick={handleLogout}
              className="px-5 py-2.5 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 rounded-xl font-bold text-xs hover:bg-gray-200 dark:hover:bg-slate-700 transition-all active:scale-95"
            >
              🚪 Logout Account
            </button>

            {/* Danger Action: Delete (Pushed to the right on desktop) */}
            <button
              onClick={handleDeleteAccount}
              className="px-5 py-2.5 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 rounded-xl font-bold text-xs hover:bg-red-100 dark:hover:bg-red-950/40 transition-all active:scale-95 sm:ml-auto"
            >
              🚫 Delete Account Permanently
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};

const ToggleRow = ({ label, active, onToggle }) => (
  <div className="flex justify-between items-center gap-4 select-none">
    <span className="text-sm font-medium text-gray-700 dark:text-slate-200">
      {label}
    </span>
    <div
      onClick={onToggle}
      className={`w-10 h-5 flex items-center rounded-full p-1 cursor-pointer transition-colors duration-200 shrink-0 ${active ? "bg-orange-500" : "bg-gray-300 dark:bg-slate-700"}`}
    >
      <div
        className={`bg-white w-3 h-3 rounded-full shadow-md transform transition-transform duration-200 ${active ? "translate-x-5" : ""}`}
      ></div>
    </div>
  </div>
);

export default Settings;
