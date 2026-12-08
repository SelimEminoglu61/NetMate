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
      likedBy: [],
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
        {
          $lookup: {
            from: "Comments",
            localField: "_id",
            foreignField: "postId",
            pipeline: [{ $count: "total" }],
            as: "commentStats",
          },
        },
      ])
      .toArray();

    const postsWithPermissions = posts.map((post) => {
      const { likedBy = [], commentStats = [], ...postData } = post;
      const isOwner = post.authorId.toString() === req.user.userId;

      return {
        ...postData,
        canDelete: isOwner,
        canEdit: isOwner,
        likeNumber: likedBy.length,
        liked: likedBy.some((userId) => userId.toString() === req.user.userId),
        commentNumber: commentStats.length > 0 ? commentStats[0].total : 0,
      };
    });

    res.status(200).json({ posts: postsWithPermissions });
  } catch {
    res.status(500).json({ message: "Internal server error" });
  }
});

router.delete("/:postId", authMiddleware, async (req, res) => {
  try {
    const { postId } = req.params;

    if (!ObjectId.isValid(postId)) {
      return res.status(400).json({ message: "Invalid post ID" });
    }
    const db = await connectDb();

    const post = await db
      .collection("Posts")
      .findOne({ _id: new ObjectId(postId) }, { projection: { authorId: 1 } });

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (post.authorId.toString() !== req.user.userId) {
      return res
        .status(403)
        .json({ message: "You are not authorized to delete this post" });
    }

    const result = await db.collection("Posts").deleteOne({
      _id: new ObjectId(postId),
      authorId: new ObjectId(req.user.userId),
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({ message: "Post not found" });
    }

    res.status(200).json({ message: "Post deleted successfully" });
  } catch {
    res.status(500).json({ message: "Gönderi silinemedi" });
  }
});

router.patch("/:postId", authMiddleware, async (req, res) => {
  try {
    const { postId } = req.params;

    if (!ObjectId.isValid(postId)) {
      return res.status(400).json({ message: "Invalid post ID" });
    }

    if (
      req.body === null ||
      typeof req.body !== "object" ||
      Array.isArray(req.body)
    ) {
      return res.status(400).json({ message: "Invalid request body" });
    }

    const updateData = {};

    if (req.body.title !== undefined) {
      if (typeof req.body.title !== "string" || req.body.title.trim() === "") {
        return res
          .status(400)
          .json({ message: "Title must be a non-empty string" });
      }
      if (req.body.title.trim().length > 100) {
        return res
          .status(400)
          .json({ message: "Title must be at most 100 characters long" });
      }
      updateData.title = req.body.title.trim();
    }
    if (req.body.content !== undefined) {
      if (
        typeof req.body.content !== "string" ||
        req.body.content.trim() === ""
      ) {
        return res
          .status(400)
          .json({ message: "Content must be a non-empty string" });
      }
      if (req.body.content.trim().length > 1000) {
        return res
          .status(400)
          .json({ message: "Content must be at most 1000 characters long" });
      }
      updateData.content = req.body.content.trim();
    }

    if (Object.keys(updateData).length === 0) {
      return res
        .status(400)
        .json({ message: "At least one of title or content must be provided" });
    }

    updateData.updatedAt = new Date();

    const db = await connectDb();

    const post = await db
      .collection("Posts")
      .findOne({ _id: new ObjectId(postId) }, { projection: { authorId: 1 } });

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (post.authorId.toString() !== req.user.userId) {
      return res
        .status(403)
        .json({ message: "You are not authorized to update this post" });
    }

    const result = await db
      .collection("Posts")
      .updateOne(
        { _id: new ObjectId(postId), authorId: new ObjectId(req.user.userId) },
        { $set: updateData },
      );

    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "Post not found" });
    }

    res.status(200).json({ message: "Post updated successfully" });
  } catch {
    res.status(500).json({ message: "Gönderi güncellenemedi" });
  }
});

router.put("/:postId/like", authMiddleware, async (req, res) => {
  try {
    const { postId } = req.params;

    if (!ObjectId.isValid(postId)) {
      return res.status(400).json({ message: "Invalid post ID" });
    }

    const db = await connectDb();

    const updatedPost = await db.collection("Posts").findOneAndUpdate(
      { _id: new ObjectId(postId) },
      { $addToSet: { likedBy: new ObjectId(req.user.userId) } },
      {
        returnDocument: "after",
        projection: { likedBy: 1 },
        includeResultMetadata: false,
      },
    );

    if (!updatedPost) {
      return res.status(404).json({ message: "Post not found" });
    }

    return res.status(200).json({
      liked: true,
      likeNumber: (updatedPost.likedBy ?? []).length,
    });
  } catch {
    res.status(500).json({ message: "Gönderi beğenilemedi" });
  }
});

router.delete("/:postId/like", authMiddleware, async (req, res) => {
  try {
    const { postId } = req.params;

    if (!ObjectId.isValid(postId)) {
      return res.status(400).json({ message: "Invalid post ID" });
    }

    const db = await connectDb();

    const updatedPost = await db.collection("Posts").findOneAndUpdate(
      { _id: new ObjectId(postId) },
      { $pull: { likedBy: new ObjectId(req.user.userId) } },
      {
        returnDocument: "after",
        projection: { likedBy: 1 },
        includeResultMetadata: false,
      },
    );

    if (!updatedPost) {
      return res.status(404).json({ message: "Post not found" });
    }

    return res.status(200).json({
      liked: false,
      likeNumber: (updatedPost.likedBy ?? []).length,
    });
  } catch {
    res.status(500).json({ message: "Gönderi beğenisi kaldırılamadı" });
  }
});

router.get("/:postId/likes", authMiddleware, async (req, res) => {
  try {
    const { postId } = req.params;

    if (!ObjectId.isValid(postId)) {
      return res.status(400).json({ message: "Invalid post ID" });
    }

    const db = await connectDb();
    const post = await db
      .collection("Posts")
      .findOne({ _id: new ObjectId(postId) }, { projection: { likedBy: 1 } });

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const likedBy = post.likedBy || [];

    const users = await db
      .collection("Users")
      .find(
        { _id: { $in: likedBy } },
        { projection: { _id: 1, name: 1, surname: 1 } },
      )
      .sort({ _id: 1 })
      .limit(20)
      .toArray();

    return res.status(200).json({ users });
  } catch {
    res.status(500).json({ message: "Gönderi beğenileri alınamadı" });
  }
});

module.exports = router;
