const jwt = require("jsonwebtoken");
const UserModel = require("../models/UserModel");
const HttpError = require("../utils/HttpError");

class AuthMiddleware {
  JWT_SECRET = process.env.JWT_SECRET || "";

  validate = async (req, res, next) => {
    const auth = req.headers["authorization"];
    if (!auth) throw new HttpError("Authorization failed, Please login", 401);

    const token = auth.split(" ")[1];
    if (!token) throw new HttpError("Authorization failed, Please login", 401);

    try {
      const hash = jwt.verify(token, this.JWT_SECRET);

      if (!hash) throw new HttpError("Authorization failed, Please login", 401);

      //check user
      const user = await UserModel.findOne({ _id: hash?.id });
      if (!user) throw new HttpError("User doesn't exist!", 404);
      if (
        user.subscription === "pro" &&
        user.subscriptionExpiresAt &&
        user.subscriptionExpiresAt < new Date()
      ) {
        user.subscription = "free";
        user.subscriptionExpiresAt = null;
        await user.save();
      }

      req.user = {
        id: hash?.id,
        subscription: user.subscription,
        ...user.toObject(),
      };
      next();
    } catch (error) {
      throw new HttpError("Invalid token", 401);
    }
  };

  validateAdmin = async (req, res, next) => {
    const auth = req.headers["adminauthorization"];
    if (!auth) throw new HttpError("Authorization failed, Please login", 401);

    const token = auth.split(" ")[1];
    if (!token) throw new HttpError("Authorization failed, Please login", 401);

    try {
      const hash = jwt.verify(token, this.JWT_SECRET);
      req.admin = { id: "admin-id" + String(hash) };
      next();
    } catch (error) {
      throw new HttpError("Invalid token", 401);
    }
  };
}

module.exports = AuthMiddleware;
