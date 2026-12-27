import React, { useState, useEffect } from "react";

const ExpenseTracker = ({ user }) => {
  const getTodayString = () => {
    const today = new Date();
    const offset = today.getTimezoneOffset();
    const localDate = new Date(today.getTime() - offset * 60 * 1000);
    return localDate.toISOString().split("T")[0];
  };

  const [expenses, setExpenses] = useState([]);
  const [item, setItem] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food & Groceries");
  const [expenseDate, setExpenseDate] = useState(getTodayString());
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterDate, setFilterDate] = useState("");

  const categoriesList = [
    "Food & Groceries",
    "Transport & Fuel",
    "Housing & Bills",
    "Entertainment & Lifestyle",
    "Medical & Health",
    "Miscellaneous",
  ];

  useEffect(() => {
    fetch(`https://snapplate-backend.onrender.com/api/expenses/${user.uid}`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setExpenses(data);
      })
      .catch((err) => console.error("Error loading expenses:", err));
  }, [user.uid]);

  const handleAddExpense = async (e) => {
    e.preventDefault();

    const cleanItem = item.trim();
    const parsedAmount = parseFloat(amount);

    if (!cleanItem) return alert("Please provide an expense description.");

    const lettersOnlyRegex = /^[a-zA-Z\s]{2,50}$/;
    if (!lettersOnlyRegex.test(cleanItem)) {
      return alert(
        "Expense name must contain only letters and spaces (2–50 characters). No numbers or symbols allowed.",
      );
    }

    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return alert("Amount must be a valid positive number.");
    }

    if (!expenseDate) {
      return alert("Please select a date for this expense.");
    }

    try {
      const res = await fetch(
        "https://snapplate-backend.onrender.com/api/expenses/add",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_uid: user.uid,
            item: cleanItem,
            amount: parsedAmount,
            category,
            custom_date: expenseDate,
          }),
        },
      );

      const data = await res.json();
      if (!res.ok)
        throw new Error(
          data.error || "Failed to add expense. Please try again.",
        );

      setExpenses([data, ...expenses]);
      setItem("");
      setAmount("");
      setCategory("Food & Groceries");
      setExpenseDate(getTodayString());
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteExpense = async (id) => {
    if (!window.confirm("Remove this expense? This can't be undone.")) {
      return;
    }
    try {
      await fetch(`https://snapplate-backend.onrender.com/api/expenses/${id}`, {
        method: "DELETE",
      });
      setExpenses(expenses.filter((exp) => exp._id !== id));
    } catch (err) {
      alert("Couldn't delete this expense. Please try again.");
    }
  };

  const displayedExpenses = expenses.filter((exp) => {
    const matchesCategory =
      filterCategory === "All" || exp.cat === filterCategory;

    let matchesDate = true;
    if (filterDate) {
      const dbDateString = new Date(exp.dt).toISOString().split("T")[0];
      matchesDate = dbDateString === filterDate;
    }

    return matchesCategory && matchesDate;
  });

  const totalSpent = displayedExpenses.reduce(
    (sum, exp) => sum + (exp.amt || 0),
    0,
  );

  return (
    <div className="max-w-4xl mx-auto pb-20">
      <div className="flex justify-between items-start mb-2">
        <div>
          <h2 className="text-3xl font-bold">💰 Expense Tracker</h2>
          <p className="text-gray-500 mt-1">
            Log your daily expenses and keep your spending in check.
          </p>
        </div>

        <div className="bg-orange-50 px-5 py-3 rounded-2xl border border-orange-100 text-right min-w-[180px]">
          <p className="text-[10px] text-orange-600 font-bold uppercase tracking-wider">
            {filterDate
              ? `Spend on ${new Date(filterDate).toLocaleDateString("en-IN")}`
              : filterCategory === "All"
                ? "Total Spend"
                : `${filterCategory} Spend`}
          </p>
          <p className="text-2xl font-black text-orange-700">
            ₹{totalSpent.toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleAddExpense}
        className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 grid grid-cols-12 gap-4 mt-8 mb-8 items-end"
      >
        <div className="col-span-4">
          <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">
            Expense Name
          </label>
          <input
            type="text"
            placeholder="e.g. Monthly Rent, Petrol, Groceries"
            value={item}
            onChange={(e) => setItem(e.target.value)}
            className="w-full p-3 bg-gray-50 rounded-xl outline-none text-sm border border-transparent focus:border-orange-300 transition"
            required
          />
        </div>
        <div className="col-span-2">
          <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">
            Amount (₹)
          </label>
          <input
            type="number"
            min="1"
            placeholder="Amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full p-3 bg-gray-50 rounded-xl outline-none text-sm border border-transparent focus:border-orange-300 transition"
            required
          />
        </div>
        <div className="col-span-3">
          <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">
            Category
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full p-3 bg-gray-50 rounded-xl outline-none text-sm border border-gray-200 focus:border-orange-300 transition text-gray-600 font-medium"
          >
            {categoriesList.map((cat, idx) => (
              <option key={idx} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="col-span-2">
          <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">
            Log Date
          </label>
          <input
            type="date"
            value={expenseDate}
            onChange={(e) => setExpenseDate(e.target.value)}
            className="w-full p-2.5 bg-gray-50 rounded-xl outline-none text-xs border border-gray-200 focus:border-orange-300 text-gray-600 font-bold"
            required
          />
        </div>

        <div className="col-span-1">
          <button
            type="submit"
            className="bg-orange-500 hover:bg-orange-600 text-white font-bold h-[46px] w-full rounded-xl shadow-lg transition active:scale-95 flex items-center justify-center text-sm"
          >
            ➕
          </button>
        </div>
      </form>

      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 mb-6 space-y-4">
        <div className="flex items-center justify-between border-b border-gray-50 pb-3">
          <span className="text-xs font-bold text-gray-400 uppercase tracking-wide px-2">
            Category:
          </span>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setFilterCategory("All")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${filterCategory === "All" ? "bg-orange-500 text-white shadow-sm" : "bg-gray-50 text-gray-500 hover:bg-gray-100"}`}
            >
              All
            </button>
            {categoriesList.map((cat, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setFilterCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${filterCategory === cat ? "bg-orange-500 text-white shadow-sm" : "bg-gray-50 text-gray-500 hover:bg-gray-100"}`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="text-xs font-bold text-gray-400 uppercase tracking-wide px-2">
            Filter By Date:
          </span>
          <div className="flex items-center gap-3">
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="p-2 bg-gray-50 rounded-xl outline-none text-xs border border-gray-200 focus:border-orange-300 text-gray-600 font-bold"
            />
            {filterDate && (
              <button
                type="button"
                onClick={() => setFilterDate("")}
                className="text-xs font-bold text-red-500 hover:underline"
              >
                Clear ❌
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <h3 className="p-6 font-bold text-base border-b border-gray-50 tracking-tight text-gray-400 uppercase">
          {filterCategory === "All" ? "Recent Expenses" : `${filterCategory}`}
        </h3>
        <div className="divide-y divide-gray-50">
          {displayedExpenses.length > 0 ? (
            displayedExpenses.map((exp) => (
              <div
                key={exp._id}
                className="p-4 flex justify-between items-center hover:bg-gray-50 transition group px-6"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center text-lg">
                    📄
                  </div>
                  <div>
                    <p className="font-bold text-sm text-gray-900">
                      {exp.item}
                    </p>
                    <p className="text-[10px] font-bold uppercase text-gray-400 tracking-wide">
                      {exp.cat} •{" "}
                      {exp.dt
                        ? new Date(exp.dt).toLocaleDateString("en-IN")
                        : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <p className="font-black text-gray-900 text-base">
                    ₹{exp.amt}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleDeleteExpense(exp._id)}
                    className="text-gray-300 hover:text-red-500 transition text-sm p-1 opacity-0 group-hover:opacity-100 focus:opacity-100"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="p-12 text-center text-gray-400 text-sm">
              No expenses found for the selected filters.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ExpenseTracker;
