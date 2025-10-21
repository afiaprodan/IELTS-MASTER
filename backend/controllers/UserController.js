const UserModel = require("../models/UserModel");
const Validators = require("../utils/Validators");
const HttpError = require("../utils/HttpError");
const Hash = require("../utils/Hash");
const cloudinary = require("../configs/cloudinary");

class UserController {
  async getUser(req, res) {
    const id = req.user?.id;
    if (!id) throw new HttpError("Required id not found");
    const user = await UserModel.findOne({ _id: id });
    if (!user) throw new HttpError("User not found");
    res.status(200).send(user);
  }

  async updateUser(req, res) {
    const id = req.user?.id;
    if (!id) throw new HttpError("Required id not found");

    const value = await Validators.updateUser.validateAsync(req.body);
    const user = await UserModel.findOne({ _id: id });
    if (!user) throw new HttpError("User not found");
    await UserModel.findOneAndUpdate({ _id: id }, value);

    res.status(200).send({ message: "User updated" });
  }

  async updatePassword(req, res) {
    const id = req.user?.id;
    if (!id) throw new HttpError("Required id not found");
    const { currentPassword, newPassword } =
      await Validators.updatePassword.validateAsync(req.body);
    const user = await UserModel.findOne({ _id: id });
    if (!user) throw new HttpError("User not found");

    const isMatch = await Hash._matchPassword(currentPassword, user.password);
    if (!isMatch) throw new HttpError("Password not match");
    const hashPassword = await Hash._hashPassword(newPassword);
    await UserModel.findOneAndUpdate({ _id: id }, { password: hashPassword });

    res.status(200).send({ message: "Password updated" });
  }

  async updateAvatar(req, res) {
    const id = req.user?.id;
    if (!id) throw new HttpError("Required id not found");
    if (!req.file) throw new HttpError("Image file is required", 400);

    const upload = await cloudinary.uploader.upload(
      `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`,
      { folder: "avatars" }
    );

    await UserModel.findOneAndUpdate(
      { _id: id },
      { avatar: upload.secure_url }
    );

    res.status(200).send({ avatar: upload.secure_url });
  }
}

module.exports = UserController;
