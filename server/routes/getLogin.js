const express = require("express");
const router = express.Router();
const connectDb = require("../db.js");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

router.post("/getLogin", async (req, res) => {
  try {
    if (
      typeof req.body !== "object" ||
      req.body === null ||
      Array.isArray(req.body)
    ) {
      return res.status(400).json({ message: "Invalid request body" });
    }

    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      email.trim() === "" ||
      password.trim() === ""
    ) {
      return res.status(400).json({
        message: "Email and password are required and must be strings",
      });
    }

    const db = await connectDb();
    const newUsers = db.collection("Users");

    const normalizedEmail = email.trim().toLowerCase();

    const account = await newUsers.findOne({ email: normalizedEmail });

    if (!account) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, account.hashedPassword);

    if (!isMatch) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid email or password" });
    }

    const token = jwt.sign(
      { userId: account._id, tokenVersion: account.tokenVersion ?? 0 },
      process.env.JWT_SECRET_KEY,
      { expiresIn: "2h" },
    );

    res.status(200).json({ success: true, token });
  } catch (err) {
    console.error("Giriş hatası:", err.name, err.message);

    res.status(500).json({
      message: "Giriş işlemi sırasında sunucu hatası oluştu.",
    });
  }
});

module.exports = router;
