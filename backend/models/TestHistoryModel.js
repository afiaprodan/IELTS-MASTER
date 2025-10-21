const { Schema, model } = require("mongoose");

const testHistorySchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "users", required: true },
    type: { type: String, required: true },
    testTitle: { type: String, required: true },
    // Duration in seconds
    duration: { type: Number },
    listening: { type: Number },
    reading: { type: Number },
    writing: { type: Number },
    speaking: { type: Number },
    grammar: { type: Number },
    overall: { type: Number, required: true },
    details: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

module.exports = model("test_histories", testHistorySchema);
