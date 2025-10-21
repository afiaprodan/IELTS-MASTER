const { Schema, model } = require("mongoose");

const grammarQuestionSchema = new Schema(
  {
    question: { type: String, required: true },
    options: { type: [String], required: true },
    correct: { type: Number, required: true },
    explanation: { type: String, required: true },
    category: { type: String, required: true },
  },
  {
    timestamps: true,
  }
);

module.exports = model("grammar_questions", grammarQuestionSchema);
