require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");

const makeAdmin = async () => {
  const email = process.argv[2];

  if (!email) {
    console.error("Usage: node scripts/makeAdmin.js <email>");
    process.exitCode = 1;
    return;
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);

    const user = await User.findOneAndUpdate(
      { email: email.toLowerCase().trim() },
      { role: "admin" },
      { new: true }
    );

    if (!user) {
      console.error("No user found with that email. Register the account first.");
      process.exitCode = 1;
    } else {
      console.log(`${user.email} is now an admin`);
    }
  } catch (error) {
    console.error(`Failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

makeAdmin();