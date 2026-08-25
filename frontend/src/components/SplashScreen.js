import React from "react";

const SplashScreen = () => {
  return (
    <div className="fixed inset-0 bg-white flex flex-col items-center justify-center z-50">
      <img
        src="/logo.png"
        alt="SnapPlate Logo"
        className="w-28 h-28 object-contain mb-4"
      />

      <h1 className="text-3xl font-bold text-orange-500">SnapPlate</h1>

      <p className="text-gray-500 text-sm mt-1">AI Recipe Studio</p>

      <div className="mt-6">
        <div className="w-8 h-8 border-4 border-orange-200 border-t-orange-500 rounded-full animate-spin"></div>
      </div>
    </div>
  );
};

export default SplashScreen;
