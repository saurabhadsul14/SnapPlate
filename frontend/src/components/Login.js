import React, { useState } from "react";
import { auth, googleProvider } from "../firebase";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from "firebase/auth";

const Login = ({ setUser }) => {
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isSignup) {
      const trimmedName = name.trim();
      if (!trimmedName) {
        alert("Please enter your name.");
        return;
      }
      if (!/^[A-Za-z\s]+$/.test(trimmedName)) {
        alert("Name can only contain letters and spaces.");
        return;
      }
    }

    try {
      if (isSignup) {
        const userCred = await createUserWithEmailAndPassword(
          auth,
          email,
          password,
        );

        // Save name in Firebase Auth profile
        await updateProfile(userCred.user, {
          displayName: name.trim(),
        });

        await saveUserToDB(userCred.user.uid, name.trim(), email);

        setUser({
          ...userCred.user,
          displayName: name.trim(),
        });
      } else {
        const userCred = await signInWithEmailAndPassword(
          auth,
          email,
          password,
        );

        setUser(userCred.user);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await saveUserToDB(
        result.user.uid,
        result.user.displayName,
        result.user.email,
      );
      setUser(result.user);
    } catch (error) {
      alert(error.message);
    }
  };

  const saveUserToDB = async (uid, name, email) => {
    await fetch("https://snapplate-backend.onrender.com/api/users/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ uid, name, email }),
    });
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8 bg-white p-8 rounded-xl shadow-lg border border-gray-100">
        <div className="text-center">
          <img
            src="/logo.png"
            alt="SnapPlate Logo"
            className="w-24 h-24 mx-auto mb-3 object-contain"
          />

          <h2 className="text-3xl font-bold tracking-tight text-gray-900">
            {isSignup ? "Create your account" : "Sign in to SnapPlate"}
          </h2>
        </div>

        <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
          {isSignup && (
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 placeholder-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
                placeholder="Enter your name"
              />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Email address
            </label>
            <input
              type="email"
              required
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 placeholder-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
              placeholder="Enter your email address"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Password
            </label>
            <input
              type="password"
              required
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 placeholder-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
              placeholder="Enter password"
            />
          </div>

          <button
            type="submit"
            className="group relative flex w-full justify-center rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            {isSignup ? "Sign Up" : "Sign In"}
          </button>
        </form>

        <div className="relative flex py-2 items-center">
          <div className="flex-grow border-t border-gray-300"></div>
          <span className="flex-shrink mx-4 text-gray-400 text-sm">
            Or continue with
          </span>
          <div className="flex-grow border-t border-gray-300"></div>
        </div>

        <button
          onClick={handleGoogleSignIn}
          className="flex w-full justify-center items-center gap-2 rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50"
        >
          <img
            className="h-5 w-5"
            src="https://www.svgrepo.com/show/475656/google-color.svg"
            alt="Google logo"
          />
          Google
        </button>

        <p className="mt-4 text-center text-sm text-gray-600">
          {isSignup ? "Already have an account? " : "New to SnapPlate? "}
          <span
            onClick={() => setIsSignup(!isSignup)}
            className="font-medium text-indigo-600 hover:text-indigo-500 cursor-pointer underline"
          >
            {isSignup ? "Sign In" : "Create an account"}
          </span>
        </p>
      </div>
    </div>
  );
};

export default Login;
