const express = require("express");
require("dotenv").config();
const cors = require("cors");
const authMiddleware = require("./middleware/auth");

const app = express();
const PORT = process.env.PORT || 5000;
const registerRoute = require("./routes/getRegister");
const loginRoute = require("./routes/getLogin");
const UserRoutes = require("./routes/userRoutes");
const postRoutes = require("./routes/postPosts");
const commentRoutes = require("./routes/commentRoutes");
const connectDb = require("./db.js");

const { rateLimit } = require("express-rate-limit");

const LoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: {
    success: false,
    message: "Çok fazla deneme yaptınız. Lütfen daha sonra tekrar deneyin.",
  },
});

const RegisterLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Çok fazla deneme yaptınız. Lütfen daha sonra tekrar deneyin.",
  },
});

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  }),
);
app.use(express.json());

app.use("/api/register", RegisterLimiter, registerRoute);
app.use("/api/login", LoginLimiter, loginRoute);
app.use("/api/users", UserRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/posts", commentRoutes);

app.get("/api/test", authMiddleware, (req, res) => {
  res.json({
    message: "Test endpoint çalışıyor!",
    user: req.user,
  });
});

async function startServer() {
  try {
    const db = await connectDb();
    await db.collection("Users").createIndex({ email: 1 }, { unique: true });
    await db.collection("Comments").createIndex({
      postId: 1,
      createdAt: -1,
      _id: -1,
    });

    app.listen(PORT, () => {
      console.log(`Sunucu çalışıyor: http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("sunucu hatası:", error.name, error.message);
    process.exit(1);
  }
}

startServer();
