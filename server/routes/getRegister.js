const express = require("express");
const router = express.Router();
const connectDb = require("../db.js");
const bcrypt = require("bcrypt");
const saltRounds = 10;

router.post("/getRegister", async (req, res) => {
  try {
    if (
      typeof req.body !== "object" ||
      req.body === null ||
      Array.isArray(req.body)
    ) {
      return res.status(400).json({ message: "Invalid request body" });
    }

    const { name, surname, email, password } = req.body;

    if (
      !name ||
      !surname ||
      !email ||
      !password ||
      typeof name !== "string" ||
      typeof surname !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return res
        .status(400)
        .json({ message: "All fields are required and must be strings" });
    }

    if (
      name.trim() === "" ||
      surname.trim() === "" ||
      email.trim() === "" ||
      password.trim() === ""
    ) {
      return res
        .status(400)
        .json({ message: "All fields are required and cannot be empty" });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Email validation regex
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    // Password validation regex
    if (password.length < 6 || password.length > 20) {
      return res.status(400).json({
        message: "Password must be between 6 and 20 characters",
      });
    }

    if (!/[a-z]/.test(password)) {
      return res.status(400).json({
        message: "Password must contain a lowercase letter",
      });
    }

    if (!/[A-Z]/.test(password)) {
      return res.status(400).json({
        message: "Password must contain an uppercase letter",
      });
    }

    if (!/[^A-Za-z0-9\s]/.test(password)) {
      return res.status(400).json({
        message: "Password must contain a special character",
      });
    }

    const db = await connectDb();
    const newUsers = db.collection("Users");

    const existingUser = await newUsers.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res
        .status(409)
        .json({ message: "An account with this email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, saltRounds);
    await newUsers.insertOne({
      name: name.trim(),
      surname: surname.trim(),
      email: normalizedEmail,
      hashedPassword,
      tokenVersion: 0,
    });

    res.status(200).json({ success: true });
  } catch (err) {
    if (err.code === 11000) {
      return res
        .status(409)
        .json({ message: "An account with this email already exists" });
    }

    console.log("kayıt hatası", err.name, err.message);
    res.status(500).json({ message: "Kayıtta hata var" });
  }
});

module.exports = router;
