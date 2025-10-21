"use client"

import { useEffect, useMemo, useState } from "react"
import api from "@/lib/api"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { CheckCircle, ArrowLeft, Award, PenTool, Timer } from "lucide-react"
import CommonHeader from "@/components/CommonHeader"
import LoadingScreen from "@/components/LoadingScreen"

/* =========================
   Hook: useWritingTest
   ========================= */
function useWritingTest() {
  const [practice, setPractice] = useState(null)
  const [practiceId, setPracticeId] = useState(null)
  const [responses, setResponses] = useState([])
  const [current, setCurrent] = useState(0)
  const [response, setResponse] = useState("")
  const [timeRemaining, setTimeRemaining] = useState(0)
  const [timeTaken, setTimeTaken] = useState(0)
  const [showResults, setShowResults] = useState(false)
  const [results, setResults] = useState(null)
  const [testStarted, setTestStarted] = useState(false)

  const wordCount = useMemo(
    () => response.trim().split(/\s+/).filter(Boolean).length,
    [response]
  )

  const [submitLoading, setSubmitLoading] = useState(false)


  const fetchPractice = async () => {
    try {
      const res = await api.get("/practice/writing/random")
      if (!res.data) return
      const data = res.data
      const tasks = (data.questions || []).map((q) => ({
        id: q.id,
        prompt: q.question,
        minWords: q.minWords || 250,
        timeLimit: (q.timeLimit || 40) * 60,
      }))
      setPracticeId(data._id)
      setPractice({
        title: data.title || "Writing Practice",
        questions: tasks,
        module: data.module
      })
      setCurrent(0)
      setResponses([])
      setResponse("")
      setTimeRemaining(tasks[0]?.timeLimit || 0)
      setTimeTaken(0)
      setShowResults(false)
      setResults(null)
      setTestStarted(false)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => { fetchPractice() }, [])

  const submitTest = async (ans) => {
    try {
      setSubmitLoading(true)
      setTestStarted(false)
      const res = await api.post(`/practice/writing/${practiceId}/submit`, {
        answers: ans ?? [...responses, response],
        duration: timeTaken,
      })
      setResults(res.data)
      setShowResults(true)
    } catch (e) {
      console.error(e)
    } finally {
      setSubmitLoading(false)
    }
  }

  const nextQuestion = () => {
    const updated = [...responses, response]
    if (current < (practice?.questions.length || 0) - 1) {
      const next = current + 1
      setResponses(updated)
      setCurrent(next)
      setResponse("")
      setTimeRemaining(practice.questions[next].timeLimit)
    } else {
      submitTest(updated)
    }
  }

  useEffect(() => {
    if (!practice || showResults || !testStarted) return
    if (timeRemaining <= 0) {
      nextQuestion()
      return
    }
    const t = setInterval(() => {
      setTimeRemaining((p) => (p > 0 ? p - 1 : 0))
      setTimeTaken((p) => p + 1)
    }, 1000)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeRemaining, practice, showResults, testStarted])

  const startTest = () => setTestStarted(true)

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}:${s.toString().padStart(2, "0")}`
  }

  return {
    // data/state
    practice, response, setResponse, wordCount,
    timeRemaining, showResults, results, testStarted,
    current,
    // actions
    startTest, submitTest, fetchPractice, nextQuestion,
    // utils
    formatTime, submitLoading

  }
}

/* =========================
   Small UI components
   ========================= */

function Metric({ bg = "bg-blue-50", color = "text-blue-600", label, value }) {
  return (
    <div className={`p-4 ${bg} rounded-lg`}>
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
      <div className="text-sm text-gray-600">{label}</div>
    </div>
  )
}

function PromptCard({ title, timeMin, minWords, prompt }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>
          Time limit: {timeMin} minutes | Minimum words: {minWords}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="prose prose-sm max-w-none">
          <p className="whitespace-pre-line">{prompt}</p>
        </div>
      </CardContent>
    </Card>
  )
}

function ResponseCard({ value, onChange, minWords, wordCount }) {
  const pct = Math.min((wordCount / minWords) * 100, 100)
  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <CardTitle>Your Response</CardTitle>
          <Badge variant={wordCount >= minWords ? "default" : "secondary"}>
            {wordCount} words
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Textarea
          placeholder="Start writing your response here..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="min-h-[400px] resize-none"
        />
        <div className="mt-4">
          <Progress value={pct} className="h-2" />
          <p className="text-xs text-gray-600 mt-1">
            {wordCount >= minWords
              ? "Word count requirement met"
              : `${minWords - wordCount} more words needed`}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}

function ResultsView({ results }) {
  if (!results) return null
  const evaluations = results.evaluation || []
  const overallBand = Number(results.overallBand ?? results.score ?? 0).toFixed(1)

  return (
    <div className="container mx-auto px-4 py-8">
      <Card className="max-w-3xl mx-auto">
        <CardHeader className="text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="h-8 w-8 text-green-600" />
          </div>
          <CardTitle className="text-2xl">Writing Test Completed!</CardTitle>
          <CardDescription>AI-powered evaluation of your writing task</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center">
            <div className="text-4xl font-bold text-blue-600 mb-2">{overallBand}</div>
            <div className="text-gray-600">Overall Band Score</div>
          </div>

          {evaluations.map((fb, idx) => (
            <div key={idx} className="p-4 bg-blue-50 rounded-lg space-y-4">
              <h4 className="font-semibold">Task {idx + 1} — Band {fb.overallBand}</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <Subscore label="Task Achievement" value={fb?.taskAchievement} />
                <Subscore label="Coherence & Cohesion" value={fb?.coherenceCohesion} />
                <Subscore label="Lexical Resource" value={fb?.lexicalResource} />
                <Subscore label="Grammar & Accuracy" value={fb?.grammaticalRange} />
              </div>
              <p className="text-sm text-gray-700 whitespace-pre-line">{fb?.feedback}</p>
            </div>
          ))}

          <div className="flex gap-4">
            <Link href="/practice/writing" className="flex-1">
              <Button variant="outline" className="w-full bg-transparent">
                Try Another Test
              </Button>
            </Link>
            <Link href="/dashboard" className="flex-1">
              <Button className="w-full">Back to Dashboard</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function Subscore({ label, value }) {
  return (
    <div className="p-3 bg-gray-50 rounded-lg">
      <div className="text-xl font-bold text-blue-600">{value.band}</div>
      <div className="text-xs text-gray-600">{label}</div>
      {value.comment && (
        <p className="mt-2 text-xs text-gray-500 text-left">{value.comment}</p>
      )}
    </div>
  )
}

/* =========================
   Page
   ========================= */
export default function WritingPracticePage() {
  const {
    practice, response, setResponse, wordCount,
    timeRemaining, showResults, results, testStarted,
    current,
    startTest, nextQuestion, formatTime, submitLoading
  } = useWritingTest()

  // RESULTS
  if (showResults && results) {
    return (
      <div className="min-h-screen bg-gray-50">
        <CommonHeader />
        <ResultsView results={results} />
      </div>
    )
  }

  // START SCREEN
  if (!testStarted) {
    if (!practice) {
      return <LoadingScreen message="Loading writing practice..." />
    }
    const totalTime = practice.questions.reduce((s, q) => s + q.timeLimit, 0)
    return (
      <div className="min-h-screen bg-gray-50">
        <CommonHeader />
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-2xl mx-auto">
            <Card>
              <CardHeader className="text-center">
                <CardTitle className="text-3xl">{practice.title}</CardTitle>
                <CardDescription className="text-lg capitalize">{practice.module} Test</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-3 gap-4 text-center">
                  <Metric label="Tasks" value={practice.questions.length} />
                  <Metric bg="bg-green-50" color="text-green-600" label="Total Minutes" value={Math.floor(totalTime / 60)} />
                  <Metric bg="bg-purple-50" color="text-purple-600" label="Testing" value="Live" />
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold">Test Instructions:</h3>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li>• You will answer {practice.questions.length} tasks</li>
                    <li>• Plan your response before writing</li>
                    <li>• Stay on topic and organize your ideas clearly</li>
                    <li>• The test will auto-advance when time expires</li>
                    <li>• You'll receive AI-powered feedback after completion</li>
                  </ul>
                </div>

                <Button onClick={startTest} className="w-full" size="lg">
                  Start Writing Test
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  // IN-PROGRESS
  if (!practice) return null

  return (
    <div className="min-h-screen bg-gray-50">
      <CommonHeader back={false} timeLabel={formatTime(timeRemaining)} showExit />


      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
            <div className="flex items-center space-x-2 mb-2">
              <PenTool className="h-5 w-5 text-blue-600" />
              <h1 className="text-2xl font-bold">IELTS Writing Practice</h1>
            </div>
            <p className="text-gray-600">Task {current + 1} of {practice.questions.length}</p>
          </div>

          {(() => {
            const q = practice.questions[current]
            return (
              <div className="grid lg:grid-cols-2 gap-6">
                <PromptCard
                  title={`Task ${current + 1}`}
                  timeMin={Math.round(q.timeLimit / 60)}
                  minWords={q.minWords}
                  prompt={q.prompt}
                />
                <ResponseCard
                  value={response}
                  onChange={setResponse}
                  minWords={q.minWords}
                  wordCount={wordCount}
                />
              </div>
            )
          })()}

          <div className="mt-6 flex justify-center">
            <Button
              onClick={nextQuestion}
              className="bg-green-600 hover:bg-green-700"

              disabled={!response.trim() || wordCount < practice.questions[current].minWords || submitLoading}
            >
              {current < practice.questions.length - 1 ? "Next Task" : (submitLoading ? "Submit Writing Test" : "Please wait...")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
