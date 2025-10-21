const crypto = require("crypto");
const bcrypt = require("bcrypt");

class Hash {
  static randomString = (length = 32) => {
    return crypto.randomBytes(length).toString("hex");
  };
  static async _hashPassword(password) {
    return bcrypt.hash(password, 10);
  }
  static async _matchPassword(password, hash) {
    return bcrypt.compare(password, hash);
  }
}

module.exports = Hash;
