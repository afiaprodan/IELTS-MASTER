const { Schema, model } = require("mongoose");

const userSchema = new Schema(
  {
    firstName: {
      type: String,
      required: true,
    },
    lastName: {
      type: String,
    },
    email: {
      type: String,
      required: true,
    },

    password: {
      type: String,
      required: true,
    },

    status: {
      type: String,
      default: "active",
    },
    verified: {
      type: Boolean,
      default: false,
    },

    phone: {
      type: String,
    },
    dateOfBirth: { type: String },
    targetBand: { type: String },
    examDate: { type: String },
    studyGoals: { type: String },
    avatar: { type: String },
    subscription: {
      type: String,
      enum: ["free", "pro"],
      default: "free",
    },
    subscriptionExpiresAt: { type: Date },
    todos: [
      {
        text: { type: String, required: true },
        completed: { type: Boolean, default: false },
        priority: {
          type: String,
          enum: ["low", "medium", "high"],
          default: "medium",
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

userSchema.virtual("testHistories", {
  ref: "test_histories",
  localField: "_id",
  foreignField: "user",
});

userSchema.set("toObject", { virtuals: true });
userSchema.set("toJSON", { virtuals: true });

module.exports = model("users", userSchema);
