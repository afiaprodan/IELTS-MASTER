const { Schema, model } = require("mongoose");

const questionSchema = new Schema(
  {
    question: { type: String, required: true },
    answer: { type: String },
    options: { type: [String] },
    timeLimit: { type: Number },
    minWords: { type: Number },
  },
  { _id: false }
);

const practiceSchema = new Schema(
  {
    module: {
      type: String,
      enum: ["listening", "reading", "writing", "speaking"],
      required: true,
    },
    title: { type: String, required: true },
    accessLevel: {
      type: String,
      enum: ["free", "pro"],
      default: "free",
    },
    paragraph: { type: String },
    audio: { type: String },
    timeLimit: { type: Number },
    minWords: { type: Number },
    questions: { type: [questionSchema] },
  },
  {
    timestamps: true,
  }
);

module.exports = model("practice_contents", practiceSchema);
