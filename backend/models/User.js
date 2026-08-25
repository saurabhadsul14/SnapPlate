const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  firebase_uid: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  image_url: { type: String, default: "" },
  dietary_preferences: { type: [String], default: [] },
  created_at: { type: Date, default: Date.now },
});

module.exports = mongoose.model("User", userSchema);
