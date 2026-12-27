import React, { useState, useEffect } from "react";

const StockManager = ({ user }) => {
  const [items, setItems] = useState([]);
  const [name, setName] = useState("");
  const [qtyNumber, setQtyNumber] = useState("");
  const [qtyUnit, setQtyUnit] = useState("units");
  const [expiry, setExpiry] = useState("");

  useEffect(() => {
    fetch(`https://snapplate-backend.onrender.com/api/stock/${user.uid}`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setItems(data);
      })
      .catch((err) => console.error("Error retrieving stock:", err));
  }, [user.uid]);

  const handleAddItem = async (e) => {
    e.preventDefault();

    const cleanName = name.trim();
    const qtyInt = parseInt(qtyNumber);

    if (!cleanName) return alert("Please enter an item name.");
    if (!/^[a-zA-Z\s]{2,40}$/.test(cleanName)) {
      return alert("Item name can only contain letters and spaces.");
    }
    if (!qtyNumber || isNaN(qtyInt) || qtyInt < 1) {
      return alert("Please enter a valid quantity (minimum 1).");
    }
    if (!expiry) return alert("Please select an expiry date.");

    const chosenDate = new Date(expiry);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (chosenDate < today) {
      return alert("You can't add an item that's already expired.");
    }

    const [year, month, day] = expiry.split("-");
    const formattedDateForMongo = `${day}-${month}-${year}`;

    try {
      const res = await fetch(
        "https://snapplate-backend.onrender.com/api/stock/add",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_uid: user.uid,
            name: cleanName,
            quantity: `${qtyInt} ${qtyUnit}`,
            expiry: formattedDateForMongo,
            dateAdded: new Date().toISOString(),
          }),
        },
      );

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Server validation failed.");

      setItems([...items, data]);
      setName("");
      setQtyNumber("");
      setExpiry("");
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteItem = async (id) => {
    if (!window.confirm("Are you sure you want to delete this item?")) {
      return;
    }

    try {
      const res = await fetch(
        `https://snapplate-backend.onrender.com/api/stock/${id}`,
        {
          method: "DELETE",
        },
      );

      if (res.ok) {
        setItems((prev) => prev.filter((item) => item._id !== id));
      } else {
        alert("Failed to delete item.");
      }
    } catch (err) {
      console.error("Delete failed:", err);
      alert("Something went wrong while deleting. Please try again.");
    }
  };

  return (
    <div className="max-w-4xl mx-auto pb-20">
      <h2 className="text-3xl font-bold mb-2">📦 Stock Manager</h2>
      <p className="text-gray-500 mb-8">
        Keep your kitchen perfectly in sync. Track freshness and monitor what's
        on hand at a glance.
      </p>

      <form
        onSubmit={handleAddItem}
        className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-wrap gap-4 mb-8 items-end"
      >
        <div className="flex-1 min-w-[200px]">
          <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">
            Item Name
          </label>
          <input
            type="text"
            placeholder="e.g. Fresh Milk"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full p-3 bg-gray-50 rounded-xl outline-none text-sm border focus:border-orange-300"
            required
          />
        </div>

        <div className="w-24">
          <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">
            Qty
          </label>
          <input
            type="number"
            min="1"
            step="1"
            placeholder="1"
            value={qtyNumber}
            onChange={(e) => setQtyNumber(e.target.value)}
            className="w-full p-3 bg-gray-50 rounded-xl outline-none text-sm border focus:border-orange-300"
            required
          />
        </div>

        <div className="w-28">
          <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">
            Unit
          </label>
          <select
            value={qtyUnit}
            onChange={(e) => setQtyUnit(e.target.value)}
            className="w-full p-3 bg-gray-50 rounded-xl text-sm border border-gray-200"
          >
            <option value="units">units</option>
            <option value="kg">kg</option>
            <option value="g">g</option>
            <option value="mg">mg</option>
            <option value="ltr">ltr</option>
            <option value="ml">ml</option>
          </select>
        </div>

        <div className="w-40">
          <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">
            Expiry
          </label>
          <input
            type="date"
            value={expiry}
            onChange={(e) => setExpiry(e.target.value)}
            className="w-full p-3 bg-gray-50 rounded-xl text-sm border border-gray-200"
            required
          />
        </div>

        <button
          type="submit"
          className="bg-orange-500 hover:bg-orange-600 text-white font-bold h-[46px] px-6 rounded-xl shadow-lg transition active:scale-95"
        >
          Add Item
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.length > 0 ? (
          items.map((item) => (
            <div
              key={item._id}
              className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm flex justify-between items-center"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-orange-50 flex items-center justify-center text-xl">
                  🛒
                </div>
                <div>
                  <h4 className="font-bold text-gray-900">{item.name}</h4>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">
                    QTY: {item.qty} • ADDED:{" "}
                    {item.dateAdded
                      ? new Date(item.dateAdded)
                          .toLocaleDateString("en-GB", {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                          })
                          .replace(/\//g, "-")
                      : "N/A"}
                  </p>
                  <p className="text-[9px] text-orange-500 font-bold uppercase mt-1">
                    EXP: {item.exp}
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleDeleteItem(item._id)}
                className="text-gray-300 hover:text-red-500 text-lg p-2"
              >
                🗑️
              </button>
            </div>
          ))
        ) : (
          <div className="col-span-2 p-12 text-center text-gray-400 text-sm border border-dashed rounded-3xl">
            Your pantry is empty. Log your first grocery item above!
          </div>
        )}
      </div>
    </div>
  );
};

export default StockManager;
