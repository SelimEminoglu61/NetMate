const jwt = require("jsonwebtoken");
const connectDb = require("../db.js");
const { ObjectId } = require("mongodb");

const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ message: "Token yok" });
  }

  const token = authHeader.split(" ")[1];
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);

    if (
      typeof decoded !== "object" ||
      decoded === null ||
      typeof decoded.userId !== "string" ||
      !ObjectId.isValid(decoded.userId) ||
      !Number.isInteger(decoded.tokenVersion) ||
      decoded.tokenVersion < 0
    ) {
      return res.status(401).json({ message: "Token geçersiz" });
    }
  } catch {
    return res.status(401).json({ message: "Token geçersiz" });
  }

  let user;

  try {
    const db = await connectDb();

    user = await db
      .collection("Users")
      .findOne(
        { _id: new ObjectId(decoded.userId) },
        { projection: { tokenVersion: 1 } },
      );
  } catch {
    return res.status(503).json({
      message: "Kimlik doğrulama hizmetine şu anda ulaşılamıyor.",
    });
  }

  if (!user || decoded.tokenVersion !== (user.tokenVersion ?? 0)) {
    return res.status(401).json({
      message: "Oturum geçersiz. Lütfen tekrar giriş yapın.",
    });
  }

  req.user = decoded;
  return next();
};

module.exports = authMiddleware;
