const PracticeModel = require("../models/PracticeModel");
const TestHistoryModel = require("../models/TestHistoryModel");
const Validators = require("../utils/Validators");
const HttpError = require("../utils/HttpError");
const cloudinary = require("../configs/cloudinary");
const { openai, AI_MODEL } = require("../utils/openai");
const streamifier = require("streamifier");

const MODULES = ["listening", "reading", "writing", "speaking"];

class PracticeController {
  async random(req, res) {
    const module = req.params.module;
    if (!MODULES.includes(module)) throw new HttpError("Invalid module", 400);
    const match = { module };
    if (req.user?.subscription !== "pro") match.accessLevel = "free";
    const items = await PracticeModel.aggregate([
      { $match: match },
      { $sample: { size: 1 } },
    ]);
    if (!items.length) throw new HttpError("Practice not found", 404);
    const item = items[0];
    if (item.questions) {
      item.questions = item.questions.map((q, i) => ({
        id: i + 1,
        question: q.question,
        options: q.options,
        answer: q.answer,
        timeLimit: q.timeLimit,
        minWords: q.minWords,
      }));
    }
    res.status(200).send(item);
  }

  async list(req, res) {
    const module = req.params.module;
    if (!MODULES.includes(module)) throw new HttpError("Invalid module", 400);
    const query = { module };
    if (req.user?.subscription !== "pro") query.accessLevel = "free";
    const content = await PracticeModel.find(query);
    res.status(200).send(content);
  }

  async create(req, res) {
    const module = req.params.module;
    if (!MODULES.includes(module)) throw new HttpError("Invalid module", 400);
    let value;
    switch (module) {
      case "listening":
        if (req.file) {
          try {
            const result = await new Promise((resolve, reject) => {
              const stream = cloudinary.uploader.upload_stream(
                { resource_type: "video", timeout: 120000 },
                (err, res) => (err ? reject(err) : resolve(res))
              );
              streamifier.createReadStream(req.file.buffer).pipe(stream);
            });
            req.body.audio = result.secure_url;
          } catch (error) {
            console.log(error);
          }
        }
        if (typeof req.body.questions === "string") {
          try {
            req.body.questions = JSON.parse(req.body.questions);
          } catch (e) {
            throw new HttpError("Invalid questions", 400);
          }
        }
        value = await Validators.createListeningPractice.validateAsync(
          req.body
        );
        break;
      case "reading":
        value = await Validators.createReadingPractice.validateAsync(req.body);
        break;
      case "writing":
        if (typeof req.body.questions === "string") {
          try {
            req.body.questions = JSON.parse(req.body.questions);
          } catch (e) {
            throw new HttpError("Invalid questions", 400);
          }
        }
        value = await Validators.createWritingPractice.validateAsync(req.body);
        break;
      case "speaking":
        value = await Validators.createSpeakingPractice.validateAsync(req.body);
        break;
      default:
        throw new HttpError("Invalid module", 400);
    }
    const item = await PracticeModel.create({ module, ...value });
    res.status(201).send(item);
  }

  async update(req, res) {
    const { module, id } = req.params;
    if (!MODULES.includes(module)) throw new HttpError("Invalid module", 400);
    let value;
    switch (module) {
      case "listening":
        if (req.file) {
          const upload = await cloudinary.uploader.upload(
            `data:${req.file.mimetype};base64,${req.file.buffer.toString(
              "base64"
            )}`,
            { resource_type: "video" }
          );
          req.body.audio = upload.secure_url;
        }
        if (typeof req.body.questions === "string") {
          try {
            req.body.questions = JSON.parse(req.body.questions);
          } catch (e) {
            throw new HttpError("Invalid questions", 400);
          }
        }
        value = await Validators.updateListeningPractice.validateAsync(
          req.body
        );
        break;
      case "reading":
        value = await Validators.updateReadingPractice.validateAsync(req.body);
        break;
      case "writing":
        if (typeof req.body.questions === "string") {
          try {
            req.body.questions = JSON.parse(req.body.questions);
          } catch (e) {
            throw new HttpError("Invalid questions", 400);
          }
        }
        value = await Validators.updateWritingPractice.validateAsync(req.body);
        break;
      case "speaking":
        value = await Validators.updateSpeakingPractice.validateAsync(req.body);
        break;
      default:
        throw new HttpError("Invalid module", 400);
    }
    const item = await PracticeModel.findOneAndUpdate(
      { _id: id, module },
      value,
      { new: true }
    );
    if (!item) throw new HttpError("Question not found", 404);
    res.status(200).send(item);
  }

  async delete(req, res) {
    const { module, id } = req.params;
    if (!MODULES.includes(module)) throw new HttpError("Invalid module", 400);
    const item = await PracticeModel.findOneAndDelete({ _id: id, module });
    if (!item) throw new HttpError("Question not found", 404);
    res.status(204).send();
  }

  async submit(req, res) {
    const { module, id } = req.params;
    if (!MODULES.includes(module)) throw new HttpError("Invalid module", 400);
    const { answers = [], duration } =
      await Validators.submitPractice.validateAsync(req.body);
    const practice = await PracticeModel.findOne({ _id: id, module });
    if (!practice && !["speaking", "writing"].includes(module))
      throw new HttpError("Practice not found", 404);

    if (module === "speaking") {
      const transcript = (practice?.questions || []).length
        ? practice.questions
            .map(
              (q, i) =>
                `Question: ${q.question}\nAnswer: ${String(answers[i] || "")}`
            )
            .join("\n\n")
        : answers.map((a) => String(a || "")).join("\n");
      let evaluation = {};
      if (process.env.OPENAI_API_KEY) {
        try {
          const data = await openai.chat.completions.create({
            model: AI_MODEL,
            messages: [
              {
                role: "system",
                content:
                  "You are an IELTS speaking examiner. Evaluate the candidate's answers and return JSON with keys overallBand, fluency, lexicalResource, grammaticalRange, pronunciation, feedback.",
              },
              { role: "user", content: transcript },
            ],
            temperature: 0,
          });
          const content = data.choices?.[0]?.message?.content;
          if (content) {
            try {
              evaluation = JSON.parse(content);
            } catch (e) {
              const evalu = extractJsonFromResponse(content);
              evaluation = evalu || { feedback: content };
            }
          }
        } catch (e) {
          console.error(e);
        }
      }

      const overallBand = Number(
        evaluation.overallBand || evaluation.band || 0
      );
      const history = await TestHistoryModel.create({
        user: req.user.id,
        type: module,
        testTitle: practice?.title || module,
        duration,
        speaking: overallBand,
        overall: overallBand,
        details: { practice: id, answers, evaluation },
      });

      return res.status(200).send({
        score: overallBand,
        ...evaluation,
        historyId: history._id,
      });
    }

    if (module === "writing") {
      let evaluations = [];

      if (process.env.OPENAI_API_KEY) {
        try {
          const qaPairs = (practice?.questions || []).map((q, i) => ({
            question: q.question,
            answer: String(answers[i] || ""),
          }));

          const data = await openai.chat.completions.create({
            model: AI_MODEL,
            messages: [
              {
                role: "system",
                content:
                  "You are an IELTS writing examiner. Evaluate each question and answer pair provided as JSON. Return a JSON array where each item has keys overallBand, taskAchievement, coherenceCohesion, lexicalResource, grammaticalRange, feedback.",
              },
              { role: "user", content: JSON.stringify(qaPairs) },
            ],
            temperature: 0,
          });

          const content = data.choices?.[0]?.message?.content;
          if (content) {
            try {
              evaluations = JSON.parse(content);
              if (!Array.isArray(evaluations)) evaluations = [evaluations];
            } catch (e) {
              const evalu = extractJsonFromResponse(content);
              evaluations = evalu || qaPairs.map(() => ({ feedback: content }));
            }
          }
        } catch (e) {
          console.error(e);
        }
      }

      const overallBand = evaluations.length
        ? evaluations.reduce(
            (sum, ev) => sum + Number(ev.overallBand || ev.band || 0),
            0
          ) / evaluations.length
        : 0;

      const history = await TestHistoryModel.create({
        user: req.user.id,
        type: module,
        testTitle: practice?.title || module,
        duration,
        writing: overallBand,
        overall: overallBand,
        details: { practice: id, answers, evaluation: evaluations },
      });

      return res
        .status(200)
        .send({ overallBand, evaluation: evaluations, historyId: history._id });
    }

    const questions = practice.questions || [];
    const total = questions.length;
    let correct = 0;
    questions.forEach((q, i) => {
      const ans = answers[i];
      if (ans === undefined || ans === null) return;
      if (
        String(ans).trim().toLowerCase() ===
        String(q.answer).trim().toLowerCase()
      ) {
        correct++;
      }
    });

    const score = total ? Math.round((correct / total) * 9 * 10) / 10 : 0;

    const history = await TestHistoryModel.create({
      user: req.user.id,
      type: module,
      testTitle: practice?.title || module,
      duration,
      [module]: score,
      overall: score,
      details: { practice: id, answers, correct, total },
    });

    res.status(200).send({ score, correct, total, historyId: history._id });
  }
}

module.exports = PracticeController;

function extractJsonFromResponse(text) {
  // Remove Markdown code fences like ```json and ```
  const cleaned = text.replace(/```[a-z]*\n?/gi, "").replace(/```/g, "");

  // Match JSON array or object
  const match = cleaned.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
  if (!match) return null; // No JSON found

  try {
    return JSON.parse(match[0]);
  } catch (err) {
    console.error("Invalid JSON:", err);
    return null;
  }
}
