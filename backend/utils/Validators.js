const Joi = require("joi");
Joi.password = require("joi-password-complexity");

const practiceQuestion = Joi.object({
  question: Joi.string().required().label("Question"),
  answer: Joi.string().label("Answer").optional(),
  options: Joi.array().items(Joi.string()).optional(),
  timeLimit: Joi.number().label("Time Limit").optional(),
  minWords: Joi.number().label("Min Words").optional(),
});

const writingQuestion = Joi.object({
  question: Joi.string().required().label("Question"),
  timeLimit: Joi.number().required().label("Time Limit"),
  minWords: Joi.number().required().label("Min Words"),
});

class Validators {
  static login = Joi.object({
    email: Joi.string().email().required().label("Email").trim().lowercase(),
    password: Joi.password().required().label("Password"),
  });

  static signup = Joi.object({
    firstName: Joi.string().required().label("First Name"),
    lastName: Joi.string().required().label("Last Name"),
    email: Joi.string().email().required().label("Email"),
    password: Joi.password().required().label("Password"),
  });

  static forgotPassword = Joi.object({
    email: Joi.string().email().required().label("Email"),
  });

  static resetPassword = Joi.object({
    token: Joi.string().required().label("Token"),
    password: Joi.password().required().label("Password"),
  });

  static updateUser = Joi.object({
    firstName: Joi.string().required().label("First Name"),
    lastName: Joi.string().required().label("Last Name"),
    email: Joi.string().email().required().label("Email"),
    phone: Joi.string()
      .pattern(/^[0-9]{10,15}$/)
      .label("Phone")
      .optional()
      .allow(""),
    dateOfBirth: Joi.date()
      .less("now")
      .label("Date of Birth")
      .optional()
      .allow(""),
    targetBand: Joi.string()
      .valid("6.0", "6.5", "7.0", "7.5", "8.0", "8.5", "9.0")
      .label("Target Band")
      .optional()
      .allow(""),
    examDate: Joi.date().greater("now").label("Exam Date").optional().allow(""),
    studyGoals: Joi.string().max(500).label("Study Goals").optional().allow(""),
  });

  static updatePassword = Joi.object({
    currentPassword: Joi.password().required().label("Password"),
    newPassword: Joi.password().required().label("Password"),
  });

  static createTodo = Joi.object({
    text: Joi.string().required().label("Task"),
    priority: Joi.string().valid("low", "medium", "high").optional(),
    completed: Joi.boolean().optional(),
  });

  static updateTodo = Joi.object({
    text: Joi.string().label("Task").optional(),
    completed: Joi.boolean().optional(),
    priority: Joi.string().valid("low", "medium", "high").optional(),
  });

  static createPractice = Joi.object({
    question: Joi.string().required().label("Question"),
    answer: Joi.string().required().label("Answer"),
    options: Joi.array().items(Joi.string()).optional(),
  });

  static updatePractice = Joi.object({
    question: Joi.string().label("Question"),
    answer: Joi.string().label("Answer"),
    options: Joi.array().items(Joi.string()),
  });

  static createListeningPractice = Joi.object({
    title: Joi.string().required().label("Title"),
    audio: Joi.string().required().label("Audio"),
    timeLimit: Joi.number().label("Time Limit"),
    accessLevel: Joi.string().valid("free", "pro").default("free"),
    questions: Joi.array().items(practiceQuestion).min(1).required(),
  });

  static updateListeningPractice = Joi.object({
    title: Joi.string().label("Title"),
    audio: Joi.string().label("Audio"),
    timeLimit: Joi.number().label("Time Limit"),
    accessLevel: Joi.string().valid("free", "pro"),
    questions: Joi.array().items(practiceQuestion),
  });

  static createReadingPractice = Joi.object({
    title: Joi.string().required().label("Title"),
    paragraph: Joi.string().required().label("Paragraph"),
    timeLimit: Joi.number().label("Time Limit"),
    accessLevel: Joi.string().valid("free", "pro").default("free"),
    questions: Joi.array().items(practiceQuestion).min(1).required(),
  });

  static updateReadingPractice = Joi.object({
    title: Joi.string().label("Title"),
    paragraph: Joi.string().label("Paragraph"),
    timeLimit: Joi.number().label("Time Limit"),
    accessLevel: Joi.string().valid("free", "pro"),
    questions: Joi.array().items(practiceQuestion),
  });

  static createWritingPractice = Joi.object({
    title: Joi.string().required().label("Title"),
    accessLevel: Joi.string().valid("free", "pro").default("free"),
    questions: Joi.array().items(writingQuestion).min(1).required(),
  });

  static updateWritingPractice = Joi.object({
    title: Joi.string().label("Title"),
    accessLevel: Joi.string().valid("free", "pro"),
    questions: Joi.array().items(
      Joi.object({
        question: Joi.string().required().label("Question"),
        timeLimit: Joi.number().label("Time Limit"),
        minWords: Joi.number().label("Min Words"),
      })
    ),
  });

  static createSpeakingPractice = Joi.object({
    title: Joi.string().required().label("Title"),
    questions: Joi.array()
      .items(
        Joi.object({ question: Joi.string().required().label("Question") })
      )
      .min(1)
      .required(),
    timeLimit: Joi.number().label("Time Limit"),
    accessLevel: Joi.string().valid("free", "pro").default("free"),
  });

  static updateSpeakingPractice = Joi.object({
    title: Joi.string().label("Title"),
    questions: Joi.array().items(
      Joi.object({ question: Joi.string().required().label("Question") })
    ),
    timeLimit: Joi.number().label("Time Limit"),
    accessLevel: Joi.string().valid("free", "pro"),
  });

  static createGrammarQuestion = Joi.object({
    question: Joi.string().required().label("Question"),
    options: Joi.array()
      .items(Joi.string().required())
      .min(2)
      .required()
      .label("Options"),
    correct: Joi.number().integer().min(0).required().label("Correct"),
    explanation: Joi.string().required().label("Explanation"),
    category: Joi.string().required().label("Category"),
  });

  static updateGrammarQuestion = Joi.object({
    question: Joi.string().label("Question"),
    options: Joi.array().items(Joi.string().required()).min(2).label("Options"),
    correct: Joi.number().integer().min(0).label("Correct"),
    explanation: Joi.string().label("Explanation"),
    category: Joi.string().label("Category"),
  });

  static submitPractice = Joi.object({
    answers: Joi.array().items(Joi.any()).required().label("Answers"),
    duration: Joi.number().label("Duration"),
    score: Joi.number().min(0).max(9).optional(),
    correct: Joi.number().min(0).optional(),
  });

  static createTestHistory = Joi.object({
    type: Joi.string().required().label("Test Type"),
    testTitle: Joi.string().required().label("Test Title"),
    duration: Joi.number().optional().label("Duration"),
    listening: Joi.number().min(0).max(9).optional().allow(null),
    reading: Joi.number().min(0).max(9).optional().allow(null),
    writing: Joi.number().min(0).max(9).optional().allow(null),
    speaking: Joi.number().min(0).max(9).optional().allow(null),
    grammar: Joi.number().min(0).max(9).optional().allow(null),
    overall: Joi.number().min(0).max(9).required().label("Overall"),
    details: Joi.object().optional(),
  });
}

module.exports = Validators;
