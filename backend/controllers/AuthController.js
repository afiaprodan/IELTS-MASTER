const Validators = require("../utils/Validators");
const UserModel = require("../models/UserModel");
const HttpError = require("../utils/HttpError.js");
const Hash = require("../utils/Hash.js");
const jwt = require("jsonwebtoken");
const sender = require("../utils/Mailer");

class AuthController {
  async login(req, res) {
    const value = await Validators.login.validateAsync(req.body);

    const user = await UserModel.findOne({ email: value.email });
    if (!user) throw new HttpError("User not exist", 401);

    const isMatch = await Hash._matchPassword(value.password, user.password);
    if (!isMatch) throw new HttpError("Invalid credential", 401);

    if (!user.verified) {
      throw new HttpError(
        "Your account isn't verified yet, Please verify",
        403
      );
    }
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);

    res.status(200).send({
      token,
      message: "logged in successfully",
    });
  }

  async signup(req, res) {
    const value = await Validators.signup.validateAsync(req.body);

    const user = await UserModel.findOne({ email: value.email });

    if (user) throw new HttpError("User already exist", 401);

    const hashPassword = await Hash._hashPassword(value.password);

    const newUser = new UserModel({
      ...value,
      auth: "email",
      password: hashPassword,
    });

    const token = jwt.sign({ id: newUser._id }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

    await sender.send({
      template: "verify-email",
      message: { to: newUser.email },
      locals: {
        name: newUser.firstName,
        url: `${process.env.CLIENT_URL}/verify-email/${token}`,
      },
    });

    await newUser.save();

    res.status(200).send({
      message: "Signup successful, please verify your email",
    });
  }

  async verifyEmail(req, res) {
    const { token } = req.params;
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const user = await UserModel.findById(payload.id);
      if (!user) throw new HttpError("Invalid token", 400);
      user.verified = true;
      await user.save();
      res.status(200).send({ message: "Email verified" });
    } catch (err) {
      throw new HttpError("Invalid or expired token", 400);
    }
  }

  async forgotPassword(req, res) {
    const value = await Validators.forgotPassword.validateAsync(req.body);
    const user = await UserModel.findOne({ email: value.email });
    if (user) {
      const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
        expiresIn: "1h",
      });
      await sender.send({
        template: "reset-password",
        message: { to: user.email },
        locals: {
          name: user.firstName,
          url: `${process.env.CLIENT_URL}/reset-password/${token}`,
        },
      });
    }
    res.status(200).send({ message: "Password reset link sent" });
  }

  async resetPassword(req, res) {
    const value = await Validators.resetPassword.validateAsync(req.body);
    try {
      const payload = jwt.verify(value.token, process.env.JWT_SECRET);
      const user = await UserModel.findById(payload.id);
      if (!user) throw new HttpError("Invalid token", 400);
      user.password = await Hash._hashPassword(value.password);
      await user.save();
      res.status(200).send({ message: "Password reset successful" });
    } catch (err) {
      throw new HttpError("Invalid or expired token", 400);
    }
  }

  async loginAdmin(req, res) {
    const value = await Validators.login.validateAsync(req.body);

    if (
      value.email !== process.env.ADMIN_EMAIL ||
      value.password !== process.env.ADMIN_PASSWORD
    )
      throw new HttpError("Invalid credential", 401);

    const token = jwt.sign({ role: "admin" }, process.env.JWT_SECRET);

    res.status(200).send({
      token,
      message: "logged in successfully",
    });
  }
}

module.exports = AuthController;
