const express = require("express");
const router = express.Router();
const connectDb = require("../db.js");
const { ObjectId } = require("mongodb");
const authMiddleware = require("../middleware/auth");

router.post("/:postId/comments", authMiddleware, async (req, res) => {
  try {
    const { postId } = req.params;

    if (!ObjectId.isValid(postId)) {
      return res.status(400).json({ message: "Geçersiz postId" });
    }

    if (
      typeof req.body !== "object" ||
      req.body === null ||
      Array.isArray(req.body)
    ) {
      return res.status(400).json({ message: "Yorum için yanlış format" });
    }

    const { content } = req.body;

    if (typeof content !== "string" || content.trim() === "") {
      return res
        .status(400)
        .json({ message: "Yorum metni gereklidir ve boş olamaz" });
    }

    if (content.trim().length > 500) {
      return res
        .status(400)
        .json({ message: "Yorum metni en fazla 500 karakter olabilir" });
    }

    const db = await connectDb();
    const post = await db
      .collection("Posts")
      .findOne({ _id: new ObjectId(postId) });

    if (!post) {
      return res.status(404).json({ message: "Post bulunamadı" });
    }

    const author = await db
      .collection("Users")
      .findOne(
        { _id: new ObjectId(req.user.userId) },
        { projection: { _id: 1, name: 1, surname: 1 } },
      );
    const comment = {
      postId: new ObjectId(postId),
      authorId: new ObjectId(req.user.userId),
      content: content.trim(),
      createdAt: new Date(),
    };

    const result = await db.collection("Comments").insertOne(comment);
    res.status(201).json({
      message: "Yorum başarıyla eklendi",
      comment: {
        ...comment,
        _id: result.insertedId,
        author,
        canDelete: true,
      },
    });
  } catch {
    res.status(500).json({ message: "Yorum eklenirken bir hata oluştu" });
  }
});

router.get("/:postId/comments", authMiddleware, async (req, res) => {
  try {
    const { postId } = req.params;

    if (!ObjectId.isValid(postId)) {
      return res.status(400).json({ message: "Geçersiz postId" });
    }

    const db = await connectDb();
    const post = await db
      .collection("Posts")
      .findOne({ _id: new ObjectId(postId) }, { projection: { _id: 1 } });

    if (!post) {
      return res.status(404).json({ message: "Gönderi bulunamadı." });
    }

    const comments = await db
      .collection("Comments")
      .aggregate([
        {
          $match: {
            postId: new ObjectId(postId),
          },
        },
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

    const commentsWithPermissions = comments.map((comment) => ({
      ...comment,
      canDelete: comment.authorId.toString() === req.user.userId,
    }));

    res.status(200).json({
      comments: commentsWithPermissions,
    });
  } catch {
    res.status(500).json({ message: "Yorumlar alınırken bir hata oluştu" });
  }
});

router.delete(
  "/:postId/comments/:commentId",
  authMiddleware,
  async (req, res) => {
    try {
      const { postId, commentId } = req.params;
      if (!ObjectId.isValid(postId) || !ObjectId.isValid(commentId)) {
        return res
          .status(400)
          .json({ message: "Geçersiz postId veya commentId" });
      }

      const db = await connectDb();
      const comment = await db.collection("Comments").findOne(
        {
          _id: new ObjectId(commentId),
          postId: new ObjectId(postId),
        },
        { projection: { authorId: 1 } },
      );

      if (!comment) {
        return res.status(404).json({ message: "Yorum bulunamadı" });
      }

      if (comment.authorId.toString() !== req.user.userId) {
        return res
          .status(403)
          .json({ message: "Başkasının yorumunu silemezsiniz." });
      }

      const result = await db.collection("Comments").deleteOne({
        _id: new ObjectId(commentId),
        postId: new ObjectId(postId),
        authorId: new ObjectId(req.user.userId),
      });

      if (result.deletedCount === 0) {
        return res.status(404).json({ message: "Silenecek yorum bulunamadı" });
      }

      res.status(200).json({ message: "Yorum silindi." });
    } catch {
      res.status(500).json({ message: "Yorum silinirken bir hata oluştu" });
    }
  },
);

module.exports = router;
