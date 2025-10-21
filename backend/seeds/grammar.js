require("dotenv").config();
const mongoose = require("mongoose");
const GrammarQuestion = require("../models/GrammarQuestionModel");

const questions = [
  { question: "Choose the correct form: 'I _____ to the store yesterday.'", options: ["go", "went", "gone", "going"], correct: 1, explanation: "'Went' is the past tense of 'go' and is correct for actions completed in the past.", category: "Past Tense" },
  { question: "Which sentence is grammatically correct?", options: ["She don't like coffee.", "She doesn't like coffee.", "She not like coffee.", "She no like coffee."], correct: 1, explanation: "'Doesn't' is the correct negative form for third person singular in present tense.", category: "Present Tense" },
  { question: "Complete the sentence: 'If I _____ rich, I would travel the world.'", options: ["am", "was", "were", "will be"], correct: 2, explanation: "In hypothetical conditional sentences, we use 'were' for all persons.", category: "Conditionals" },
  { question: "Choose the correct article: '_____ university is located in the city center.'", options: ["A", "An", "The", "No article"], correct: 2, explanation: "'The' is used when referring to a specific university that both speaker and listener know about.", category: "Articles" },
  { question: "Which preposition is correct: 'I'm interested _____ learning Spanish.'", options: ["in", "on", "at", "for"], correct: 0, explanation: "'Interested in' is the correct prepositional phrase.", category: "Prepositions" },
  { question: "Choose the correct form: 'She has _____ working here for five years.'", options: ["be", "been", "being", "was"], correct: 1, explanation: "'Has been' is the present perfect continuous form, indicating an action that started in the past and continues to the present.", category: "Perfect Tenses" },
  { question: "Which sentence uses the passive voice correctly?", options: ["The book was written by the author.", "The book wrote by the author.", "The book is wrote by the author.", "The book writing by the author."], correct: 0, explanation: "'Was written' is the correct past passive form.", category: "Passive Voice" },
  { question: "Complete: 'I wish I _____ speak French fluently.'", options: ["can", "could", "will", "would"], correct: 1, explanation: "'Could' is used in wish statements to express regret about present abilities.", category: "Modal Verbs" },
  { question: "Choose the correct comparative form: 'This book is _____ than that one.'", options: ["more interesting", "most interesting", "interestinger", "more interested"], correct: 0, explanation: "'More interesting' is the correct comparative form for adjectives with more than two syllables.", category: "Comparatives" },
  { question: "Which sentence is correct?", options: ["There is many people in the park.", "There are many people in the park.", "There have many people in the park.", "There has many people in the park."], correct: 1, explanation: "'There are' is used with plural countable nouns like 'people'.", category: "Subject-Verb Agreement" },
  { question: "Select the correct pronoun: 'Everyone should bring _____ own lunch.'", options: ["their", "his or her", "they", "them"], correct: 1, explanation: "Traditional grammar requires 'his or her' to agree with the singular 'everyone'.", category: "Pronouns" },
  { question: "Choose the correct tense: 'By this time tomorrow, we _____ the project.'", options: ["complete", "will complete", "will have completed", "completed"], correct: 2, explanation: "Future perfect is used for actions that will be finished before a specific time in the future.", category: "Future Tense" },
  { question: "She is the _____ of the three sisters.", options: ["tall", "taller", "tallest", "more tall"], correct: 2, explanation: "'Tallest' is the superlative form used when comparing three or more items.", category: "Comparatives" },
  { question: "Identify the error: 'He don't know the answer.'", options: ["Subject-verb agreement", "Tense", "Pronoun", "Preposition"], correct: 0, explanation: "'Don't' should be 'doesn't' to agree with third person singular subject.", category: "Grammar Errors" },
  { question: "I look forward to _____ from you.", options: ["hear", "hearing", "to hear", "to hearing"], correct: 1, explanation: "'Look forward to' is followed by a gerund, so 'hearing' is correct.", category: "Gerunds" },
  { question: "I'll call you _____ I arrive.", options: ["when", "while", "during", "since"], correct: 0, explanation: "'When' is used to indicate the time something happens.", category: "Conjunctions" },
  { question: "You _____ smoke in here.", options: ["mustn't", "don't have to", "might", "could"], correct: 0, explanation: "'Mustn't' expresses prohibition.", category: "Modal Verbs" },
  { question: "Which sentence is correct?", options: ["Its raining.", "It's raining.", "Its' raining.", "Its raining?"], correct: 1, explanation: "'It's' is the contraction of 'it is'.", category: "Apostrophes" },
  { question: "Neither John nor his friends _____ going to the party.", options: ["is", "are", "was", "be"], correct: 1, explanation: "When 'nor' is used, the verb agrees with the nearest subject, which is plural 'friends'.", category: "Subject-Verb Agreement" },
  { question: "She never is late for work.", options: ["Correct", "She is never late for work", "She is late never for work", "Never she is late for work"], correct: 1, explanation: "Adverbs of frequency usually come before the main verb and after the verb 'to be'.", category: "Word Order" },
  { question: "The man _____ called yesterday wants to buy the car.", options: ["which", "who", "whom", "whose"], correct: 1, explanation: "'Who' is the correct relative pronoun for the subject of the verb 'called'.", category: "Relative Clauses" },
  { question: "If it _____ tomorrow, we'll stay home.", options: ["rains", "rained", "will rain", "rain"], correct: 0, explanation: "The if-clause in a first conditional uses present simple tense.", category: "Conditionals" },
  { question: "I have lived here _____ 2010.", options: ["for", "since", "from", "by"], correct: 1, explanation: "'Since' is used with a specific starting point in time.", category: "Prepositions" },
  { question: "The package _____ delivered tomorrow.", options: ["will be", "is being", "has been", "was"], correct: 0, explanation: "Future passive voice uses 'will be' + past participle.", category: "Passive Voice" },
  { question: "She bought a _____ dress.", options: ["red beautiful silk", "beautiful red silk", "silk red beautiful", "beautiful silk red"], correct: 1, explanation: "The correct adjective order is opinion, size, age, shape, color, origin, material, purpose.", category: "Adjective Order" },
  { question: "Which sentence uses comma correctly?", options: ["Let's eat Grandma", "Let's eat, Grandma", "Lets eat, Grandma", "Let's eat, Grandma!"], correct: 1, explanation: "A comma after 'eat' addresses 'Grandma'; without it, the meaning changes.", category: "Punctuation" },
  { question: "She _____ in London for two years before moving to Paris.", options: ["lived", "has lived", "had lived", "was living"], correct: 2, explanation: "Past perfect describes an action completed before another past action.", category: "Past Perfect" },
  { question: "This is the _____ movie I've ever seen.", options: ["bad", "worse", "worst", "baddest"], correct: 2, explanation: "'Worst' is the superlative form of 'bad'.", category: "Superlatives" },
  { question: "The book is _____ the table.", options: ["in", "on", "at", "above"], correct: 1, explanation: "Objects resting on a surface use the preposition 'on'.", category: "Prepositions" },
  { question: "She adopted _____ European child.", options: ["a", "an", "the", "no article"], correct: 0, explanation: "'European' begins with a consonant sound 'y', so 'a' is used.", category: "Articles" },
  { question: "Choose the correct past perfect form: 'By the time we arrived, the movie _____." , options: ["started", "had started", "has started", "was starting"], correct: 1, explanation: "Past perfect indicates an action completed before another past action.", category: "Past Perfect" },
  { question: "Which sentence uses the correct comparative adjective?", options: ["This task is more easier than that.", "This task is easier than that.", "This task is easiest than that.", "This task is easyer than that."], correct: 1, explanation: "Comparative of 'easy' is 'easier'.", category: "Comparatives" },
  { question: "Fill in the blank: 'She suggested _____ to the museum.'", options: ["go", "to go", "going", "gone"], correct: 2, explanation: "'Suggest' is followed by a gerund.", category: "Gerunds" },
  { question: "Choose the correct sentence.", options: ["Neither of the answers are correct.", "Neither of the answers is correct.", "Neither answers is correct.", "Neither answers are correct."], correct: 1, explanation: "'Neither' with singular verb.", category: "Subject-Verb Agreement" },
  { question: "Which of the following is a tag question?", options: ["She is coming, isn't she?", "She is coming.", "Is she coming?", "She is coming or not?"], correct: 0, explanation: "Tag question adds a short question to a statement.", category: "Question Tags" },
  { question: "Select the correct form: 'He said that he _____ finish the work by Monday.'", options: ["will", "would", "shall", "should"], correct: 1, explanation: "In reported speech, 'will' changes to 'would'.", category: "Reported Speech" },
  { question: "Choose the correct word: 'There are _____ apples in the basket.'", options: ["much", "many", "few", "little"], correct: 1, explanation: "'Many' is used with countable plural nouns.", category: "Quantifiers" },
  { question: "Complete the sentence: '_____ is known about the accident.'", options: ["Few", "A few", "Little", "Many"], correct: 2, explanation: "'Little' is used with uncountable nouns to mean almost none.", category: "Quantifiers" },
  { question: "Identify the correct use of the infinitive.", options: ["She made me to laugh.", "She made me laugh.", "She made me laughing.", "She made me laughed."], correct: 1, explanation: "'Make' is followed by a bare infinitive.", category: "Infinitives" },
  { question: "Choose the correct punctuation: 'It's a beautiful day, _____?'", options: ["isn't it", "isn't it?", "is it", "is it?"], correct: 1, explanation: "Tag question ends with a comma before the question and a question mark.", category: "Punctuation" }
];

mongoose
  .connect(process.env.MONGO_URL)
  .then(async () => {
    await GrammarQuestion.deleteMany({});
    await GrammarQuestion.insertMany(questions);
    console.log("Seeded grammar questions");
    process.exit();
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
