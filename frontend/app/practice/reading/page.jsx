"use client"

import { useState, useEffect, useMemo } from "react"
import api from "@/lib/api"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, ArrowLeft, ArrowRight, Award, BookOpen, Timer } from "lucide-react"
import { Input } from "@/components/ui/input"
import CommonHeader from "@/components/CommonHeader"
import LoadingScreen from "@/components/LoadingScreen"

/* =========================
   Hook: useReadingTest
   ========================= */
function useReadingTest() {
  const [testData, setTestData] = useState(null)
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [answers, setAnswers] = useState({})
  const [timeRemaining, setTimeRemaining] = useState(0)
  const [isCompleted, setIsCompleted] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const [practiceId, setPracticeId] = useState(null)
  const [results, setResults] = useState(null)
  const [testStarted, setTestStarted] = useState(false)

  const fetchTest = async () => {
    try {
      const res = await api.get("/practice/reading/random")
      if (!res.data) return
      const data = res.data
      setPracticeId(data._id)
      const limit = (data.timeLimit || 60) * 60
      const passage = {
        id: 1,
        title: data.title || "Reading Practice",
        text: data.paragraph,
        module: data.module,
        questions:
          data.questions?.map((q) => ({
            id: q.id,
            type: q.options && q.options.length ? "multiple-choice" : "fill-blank",
            question: q.question,
            options: q.options,
            answer: q.answer,
          })) || [],
      }
      setTestData({ title: data.title || "IELTS Reading Practice Test", passages: [passage], timeLimit: limit })
      setTimeRemaining(limit)
      setCurrentQuestion(0)
      setAnswers({})
      setIsCompleted(false)
      setShowResults(false)
      setResults(null)
      setTestStarted(false)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => { fetchTest() }, [])

  const passage = testData?.passages?.[0] || { questions: [], text: "", title: "" }
  const question = passage.questions[currentQuestion] || {}
  const progress = useMemo(() => (
    passage.questions.length ? ((currentQuestion + 1) / passage.questions.length) * 100 : 0
  ), [currentQuestion, passage.questions.length])

  const handleAnswerChange = (value) => {
    setAnswers((prev) => ({ ...prev, [question.id]: value === "" ? undefined : value }))
  }

  const nextQuestion = () => {
    if (currentQuestion < passage.questions.length - 1) setCurrentQuestion((p) => p + 1)
    else setIsCompleted(true)
  }

  const prevQuestion = () => { if (currentQuestion > 0) setCurrentQuestion((p) => p - 1) }

  const submitTest = async () => {
    try {
      const res = await api.post(`/practice/reading/${practiceId}/submit`, {
        answers: passage.questions.map((q) => answers[q.id] ?? null),
        duration: testData.timeLimit - timeRemaining,
      })
      setResults(res.data)
      setShowResults(true)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    if (!testData || showResults || !testStarted) return
    if (timeRemaining <= 0) {
      submitTest()
      return
    }
    const t = setInterval(() => setTimeRemaining((p) => (p > 0 ? p - 1 : 0)), 1000)
    return () => clearInterval(t)
  }, [timeRemaining, showResults, testData, testStarted])

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }

  const startTest = () => setTestStarted(true)

  return {
    // data/state
    testData, passage, question, progress,
    currentQuestion, answers, isCompleted, showResults, results,
    testStarted, timeRemaining,
    // actions
    handleAnswerChange, nextQuestion, prevQuestion, submitTest, startTest,
    // utils
    formatTime,
    fetchTest
  }
}


function Metric({ bg = "bg-blue-50", color = "text-blue-600", label, value }) {
  return (
    <div className={`p-4 ${bg} rounded-lg`}>
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
      <div className="text-sm text-gray-600">{label}</div>
    </div>
  )
}

function PassageCard({ title, text }) {
  return (
    <Card className="h-fit">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="prose prose-sm max-w-none">
          <p className="text-gray-700 leading-relaxed whitespace-pre-line max-h-[500px] overflow-y-auto">{text}</p>
        </div>
      </CardContent>
    </Card>
  )
}

function QuestionCard({
  idx,
  total,
  question,
  value,
  onChange,
  onPrev,
  onNext,
  onSubmit,
  isCompleted,
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Question {idx + 1}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <p className="text-lg font-medium mb-4">{question.question}</p>

          {/* Radio-only per your current API, but type is kept for future text input support */}
          {question.type === "fill-blank" ? (
            <div className="space-y-2">
              <Label htmlFor="answer">Your Answer</Label>
              <Input
                id="answer"
                placeholder="Type your answer here..."
                value={value ?? ""}
                onChange={(e) => onChange(e.target.value)}
              />
            </div>
          ) : (
            <RadioGroup value={value || ""} onValueChange={onChange}>
              {question.options?.map((option, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <RadioGroupItem value={option} id={`option-${index}`} />
                  <Label htmlFor={`option-${index}`}>{option}</Label>
                </div>
              ))}
            </RadioGroup>
          )}
        </div>

        <div className="flex justify-between pt-6 border-t">
          <Button variant="outline" onClick={onPrev} disabled={idx === 0}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Previous
          </Button>

          {isCompleted ? (
            <Button onClick={onSubmit} className="bg-green-600 hover:bg-green-700">
              Submit Test
            </Button>
          ) : (
            <Button onClick={onNext}>
              Next
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function ResultsView({ passage, results, answers }) {
  if (!results) return null
  const score = Math.round(results.score * 10) / 10;

  return (
    <div className="container mx-auto px-4 py-8">
      <Card className="max-w-2xl mx-auto">
        <CardHeader className="text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="h-8 w-8 text-green-600" />
          </div>
          <CardTitle className="text-2xl">Reading Test Completed!</CardTitle>
          <CardDescription>Here are your results for {passage.title}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center">
            <div className="text-4xl font-bold text-blue-600 mb-2">{score}</div>
            <div className="text-gray-600">Band Score</div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-center">
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">{results.correct}</div>
              <div className="text-sm text-gray-600">Correct</div>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-red-600">{results.total - results.correct}</div>
              <div className="text-sm text-gray-600">Incorrect</div>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold">Answer Review:</h3>
            {passage.questions.map((q, index) => {
              const rawAns = answers[q.id]
              const userAnswer = rawAns === undefined ? "No answer" : rawAns
              const isCorrect = q.options && q.options.length
                ? rawAns === q.answer
                : String(rawAns).toLowerCase().trim() === String(q.answer).toLowerCase().trim()

              return (
                <div key={q.id} className="p-3 border rounded-lg">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="font-medium">Q{index + 1}: {q.question}</p>
                      <p className="text-sm text-gray-600 mt-1">
                        Your answer:{" "}
                        <span className={isCorrect ? "text-green-600" : "text-red-600"}>{userAnswer}</span>
                      </p>
                      {!isCorrect && (
                        <p className="text-sm text-green-600">Correct answer: {q.answer}</p>
                      )}
                    </div>
                    <Badge variant={isCorrect ? "default" : "destructive"}>
                      {isCorrect ? "Correct" : "Incorrect"}
                    </Badge>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="flex gap-4">
            <a href="/practice/reading" className="flex-1">
              <Button variant="outline" className="w-full bg-transparent">Try Another Test</Button>
            </a>
            <Link href="/dashboard" className="flex-1">
              <Button className="w-full">Back to Dashboard</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

/* =========================
   Page
   ========================= */
export default function ReadingPracticePage() {
  const {
    testData, passage, question, progress,
    currentQuestion, answers, isCompleted, showResults, results,
    testStarted, timeRemaining,
    handleAnswerChange, nextQuestion, prevQuestion, submitTest, startTest,
    formatTime,
  } = useReadingTest()

  // RESULTS
  if (showResults && results) {
    return (
      <div className="min-h-screen bg-gray-50">
        <CommonHeader />
        <ResultsView passage={passage} results={results} answers={answers} />
      </div>
    )
  }

  // START SCREEN
  if (!testStarted) {
    if (!testData) {
      return <LoadingScreen message="Loading reading practice..." />
    }
    return (
      <div className="min-h-screen bg-gray-50">
        <CommonHeader />
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-2xl mx-auto">
            <Card>
              <CardHeader className="text-center">
                <CardTitle className="text-3xl">{testData.title}</CardTitle>
                <CardDescription className="text-lg capitalize">{passage.module} Test</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-3 gap-4 text-center">
                  <Metric label="Questions" value={passage.questions.length} />
                  <Metric bg="bg-green-50" color="text-green-600" label="Minutes" value={Math.floor(testData.timeLimit / 60)} />
                  <Metric bg="bg-purple-50" color="text-purple-600" label="Testing" value="Live" />
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold">Test Instructions:</h3>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li>• You have {Math.floor(testData.timeLimit / 60)} minutes to complete {passage.questions.length} questions</li>
                    <li>• Questions are multiple choice (fill-in supported later)</li>
                    <li>• You can navigate between questions freely</li>
                    <li>• The test will auto-submit when time expires</li>
                    <li>• You'll receive detailed feedback after completion</li>
                  </ul>
                </div>

                <Button disabled={passage.questions.length === 0} onClick={startTest} className="w-full" size="lg">
                  Start Reading Test
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  // TEST IN PROGRESS
  return (
    <div className="min-h-screen bg-gray-50">
      <CommonHeader back={false} timeLabel={formatTime(timeRemaining)} showExit />


      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="mb-6">
            <div className="flex items-center space-x-2 mb-2">
              <BookOpen className="h-5 w-5 text-blue-600" />
              <h1 className="text-2xl font-bold">{testData.title}</h1>
            </div>
            <p className="text-gray-600">{passage.title}</p>
            <div className="mt-4">
              <div className="flex justify-between text-sm text-gray-600 mb-2">
                <span>Question {currentQuestion + 1} of {passage.questions.length}</span>
                <span>{Math.round(progress)}% Complete</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <PassageCard title={passage.title} text={passage.text} />
            <QuestionCard
              idx={currentQuestion}
              total={passage.questions.length}
              question={question}
              value={answers[question.id]}
              onChange={handleAnswerChange}
              onPrev={prevQuestion}
              onNext={nextQuestion}
              onSubmit={submitTest}
              isCompleted={isCompleted}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
