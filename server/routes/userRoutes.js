const auth = require("../middleware/auth");
const connectDb = require("../db.js");
const { ObjectId } = require("mongodb");
const express = require("express");
const router = express.Router();

router.get("/me", auth, async (req, res) => {
  try {
    const db = await connectDb();
    const newUsers = db.collection("Users");
    const userId = req.user.userId;

    if (typeof userId !== "string" || !ObjectId.isValid(userId)) {
      return res.status(401).json({ message: "Invalid user ID" });
    }

    const user = await newUsers.findOne(
      { _id: new ObjectId(req.user.userId) },
      { projection: { hashedPassword: 0 } },
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

router.patch("/me", auth, async (req, res) => {
  try {
    const db = await connectDb();
    const newUsers = db.collection("Users");
    const userId = req.user.userId;

    const updateData = {};
    if (req.body.name !== undefined) {
      if (typeof req.body.name !== "string") {
        return res.status(400).json({ message: "Name must be a string" });
      }

      if (req.body.name.trim() === "") {
        return res.status(400).json({ message: "Name cannot be empty" });
      } else {
        updateData.name = req.body.name.trim();
      }
    }
    if (req.body.surname !== undefined) {
      if (typeof req.body.surname !== "string") {
        return res.status(400).json({ message: "Surname must be a string" });
      }
      if (req.body.surname.trim() === "") {
        return res.status(400).json({ message: "Surname cannot be empty" });
      } else {
        updateData.surname = req.body.surname.trim();
      }
    }

    if (req.body.bio !== undefined) {
      if (typeof req.body.bio !== "string") {
        return res.status(400).json({ message: "Bio must be a string" });
      }
      updateData.bio = req.body.bio.trim();
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ message: "No valid fields to update" });
    }

    const result = await newUsers.updateOne(
      { _id: new ObjectId(userId) },
      { $set: updateData },
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ message: "User updated successfully" });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

module.exports = router;
