require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");
const { trustNewDevice } = require("../services/deviceService");

const run = async () => {
  const emails = process.argv.slice(2);

  if (emails.length === 0) {
    console.error("Usage: node scripts/trustDevice.js <email> [<email> ...]");
    process.exitCode = 1;
    return;
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);

    for (const raw of emails) {
      const user = await User.findOne({ email: raw.toLowerCase().trim() });
      if (!user) {
        console.error(`No user found: ${raw}`);
        continue;
      }
      const token = await trustNewDevice(user._id, "Dev script");
      console.log(`${user.email} ${token}`);
    }
  } catch (error) {
    console.error(`Failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();