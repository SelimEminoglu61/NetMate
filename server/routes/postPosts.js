const express = require("express");
const router = express.Router();
const connectDb = require("../db.js");
const { ObjectId } = require("mongodb");
const authMiddleware = require("../middleware/auth");

router.post("/", authMiddleware, async (req, res) => {
  try {
    if (
      typeof req.body !== "object" ||
      req.body === null ||
      Array.isArray(req.body)
    ) {
      return res.status(400).json({ message: "Invalid request body" });
    }

    const { title, content } = req.body;

    if (
      typeof title !== "string" ||
      typeof content !== "string" ||
      title.trim() === "" ||
      content.trim() === ""
    ) {
      return res.status(400).json({
        message: "Title and content are required and must be strings",
      });
    }

    if (title.trim().length > 100) {
      return res.status(400).json({
        message: "Title must be at most 100 characters long",
      });
    }

    if (content.trim().length > 1000) {
      return res.status(400).json({
        message: "Content must be at most 1000 characters long",
      });
    }

    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();

    const post = {
      authorId: new ObjectId(req.user.userId),
      title: trimmedTitle,
      content: trimmedContent,
      createdAt: new Date(),
    };

    const db = await connectDb();
    const result = await db.collection("Posts").insertOne(post);
    res.status(201).json({
      message: "Post created successfully",
      post: { ...post, _id: result.insertedId },
    });
  } catch {
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/", authMiddleware, async (req, res) => {
  try {
    const db = await connectDb();
    const posts = await db
      .collection("Posts")
      .aggregate([
        { $sort: { createdAt: -1, _id: -1 } },
        { $limit: 20 },
        {
          $lookup: {
            from: "Users",
            localField: "authorId",
            foreignField: "_id",
            pipeline: [{ $project: { _id: 1, name: 1, surname: 1 } }],
            as: "author",
          },
        },
        {
          $unwind: {
            path: "$author",
            preserveNullAndEmptyArrays: true,
          },
        },
      ])
      .toArray();
    res.status(200).json({ posts });
  } catch {
    res.status(500).json({ message: "Internal server error" });
  }
});

module.exports = router;
