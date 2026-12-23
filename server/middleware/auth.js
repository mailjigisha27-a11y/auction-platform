const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Checks that the user is logged in
exports.protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Not logged in. Token missing." });
    }

    const token = header.split(" ")[1].trim();
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id).select("-password");
    if (!user) {
      return res.status(401).json({ message: "User no longer exists" });
    }

    req.user = user;
    next();
  } catch (err) {
    console.log("Auth error:", err.message);
    res.status(401).json({ message: "Invalid or expired token: " + err.message });
  }
};

// Checks that the user has one of the allowed roles
exports.authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: "You are not allowed to do this" });
  }
  next();
};