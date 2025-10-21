"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import api from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import {
  Award, Clock, CheckCircle, XCircle, RotateCcw, Home, LogOut, User, ArrowLeft
} from "lucide-react"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import CommonHeader from "@/components/CommonHeader"
import LoadingScreen from "@/components/LoadingScreen"

/* =========================
   Hook: useGrammarTest
   ========================= */
function useGrammarTest() {
  const DEFAULT_SECONDS = 10 * 60 // 10 minutes
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState([])
  const [timeLeft, setTimeLeft] = useState(DEFAULT_SECONDS)
  const [started, setStarted] = useState(false)
  const [completed, setCompleted] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const [score, setScore] = useState(0)
  const timerRef = useRef(null)

  const fetchQuestions = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get("/grammar?count=10")
      setQuestions(Array.isArray(res.data) ? res.data : [])
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchQuestions() }, [fetchQuestions])

  const formattedTime = useMemo(() => {
    const m = Math.floor(timeLeft / 60).toString().padStart(2, "0")
    const s = (timeLeft % 60).toString().padStart(2, "0")
    return `${m}:${s}`
  }, [timeLeft])

  const start = () => {
    setStarted(true)
    setCurrent(0)
    setAnswers([])
    setTimeLeft(DEFAULT_SECONDS)
    setCompleted(false)
    setShowResults(false)
    setScore(0)
  }

  const restart = async () => {
    setStarted(false)
    setCurrent(0)
    setAnswers([])
    setTimeLeft(DEFAULT_SECONDS)
    setCompleted(false)
    setShowResults(false)
    setScore(0)
    await fetchQuestions()
  }

  const selectAnswer = (idx) => {
    setAnswers((prev) => {
      const copy = prev.slice()
      copy[current] = idx
      return copy
    })
  }

  const next = () => {
    if (current < questions.length - 1) setCurrent((c) => c + 1)
  }
  const prev = () => {
    if (current > 0) setCurrent((c) => c - 1)
  }
  const goTo = (idx) => setCurrent(idx)

  const submit = useCallback(async () => {
    if (completed) return
    setCompleted(true)
    const correct = answers.filter((ans, i) => ans === questions[i]?.correct).length
    setScore(correct)
    setShowResults(true)
    try {
      const overall = Number(((correct / (questions.length || 1)) * 9).toFixed(1))
      await api.post("/test-history", {
        type: "grammar",
        testTitle: "Grammar Test",
        overall,
        grammar: overall,
        details: { score: correct, totalQuestions: questions.length },
      })
    } catch (e) {
      console.error(e)
    }
  }, [answers, questions, completed])

  // timer
  useEffect(() => {
    if (!started || completed) return
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current)
          submit()
          return 0
        }
        return t - 1
      })
    }, 1000)
    return () => clearInterval(timerRef.current)
  }, [started, completed, submit])

  // keyboard nav
  useEffect(() => {
    if (!started || showResults) return
    const onKey = (e) => {
      if (e.key === "ArrowRight") next()
      if (e.key === "ArrowLeft") prev()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [started, showResults, current])

  const progress = useMemo(() => {
    const total = questions.length || 1
    return ((current + 1) / total) * 100
  }, [current, questions.length])

  return {
    // data
    questions, loading, current, answers, timeLeft, formattedTime,
    started, completed, showResults, score, progress,
    // actions
    start, restart, selectAnswer, next, prev, goTo, submit,
  }
}

/* =========================
   UI Bits (single-file components)
   ========================= */

function IntroCard({ count, minutes, loading, onStart }) {
  return (
    <div className="max-w-2xl mx-auto">
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-3xl">English Grammar Test</CardTitle>
          <CardDescription className="text-lg">Test your basic English grammar knowledge</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid md:grid-cols-3 gap-4 text-center">
            <Metric color="text-blue-600" bg="bg-blue-50" value={count} label="Questions" />
            <Metric color="text-green-600" bg="bg-green-50" value={minutes} label="Minutes" />
            <Metric color="text-purple-600" bg="bg-purple-50" value="Live" label="Testing" />
          </div>

          <div className="space-y-4">
            <h3 className="font-semibold">Test Instructions:</h3>
            <ul className="space-y-2 text-sm text-gray-600">
              <li>• You have {minutes} minutes to complete {count} questions</li>
              <li>• Each question has 4 multiple choice options</li>
              <li>• You can navigate between questions freely</li>
              <li>• The test will auto-submit when time expires</li>
              <li>• You’ll receive detailed explanations after completion</li>
            </ul>
          </div>

          <Button disabled={count === 0 || loading} onClick={onStart} className="w-full" size="lg">
            {loading ? "Loading…" : "Start Grammar Test"}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

function Metric({ value, label, color, bg }) {
  return (
    <div className={`p-4 ${bg} rounded-lg`}>
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
      <div className="text-sm text-gray-600">{label}</div>
    </div>
  )
}

function TestHeader({ current, total, category, time, progress }) {
  return (
    <Card className="mb-6">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Badge variant="outline">Question {current + 1} of {total}</Badge>
            {category ? <Badge variant="secondary">{category}</Badge> : null}
          </div>
          <div className="flex items-center space-x-2 text-lg font-semibold">
            <Clock className="h-5 w-5" />
            <span className={time <= 300 ? "text-red-600" : "text-gray-900"}>
              {formatTimeLabel(time)}
            </span>
          </div>
        </div>
        <Progress value={progress} className="mt-4" />
      </CardContent>
    </Card>
  )
}

function QuestionCard({ q, current, selected, onSelect }) {
  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="text-xl">{q.question}</CardTitle>
      </CardHeader>
      <CardContent>
        <RadioGroup
          key={current}
          value={selected?.toString() ?? ""}
          onValueChange={(v) => onSelect(Number(v))}
        >
          {q.options.map((opt, i) => (
            <div key={i} className="flex items-center space-x-2 p-3 rounded-lg hover:bg-gray-50">
              <RadioGroupItem value={i.toString()} id={`opt-${current}-${i}`} />
              <Label htmlFor={`opt-${current}-${i}`} className="flex-1 cursor-pointer">{opt}</Label>
            </div>
          ))}
        </RadioGroup>
      </CardContent>
    </Card>
  )
}

function Navigator({ total, current, answers, onPrev, onNext, onJump, onSubmit }) {
  return (
    <div className="flex justify-between items-center">
      <Button onClick={onPrev} disabled={current === 0} variant="outline">Previous</Button>
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: total }).map((_, idx) => {
          const state = idx === current
            ? "bg-blue-600 text-white"
            : answers[idx] !== undefined
              ? "bg-green-100 text-green-800"
              : "bg-gray-200 text-gray-600"
          return (
            <button
              key={idx}
              onClick={() => onJump(idx)}
              className={`w-8 h-8 rounded-full text-sm font-medium ${state}`}
              aria-label={`Question ${idx + 1}`}
            >
              {idx + 1}
            </button>
          )
        })}
      </div>
      {current === total - 1
        ? <Button onClick={onSubmit} className="bg-green-600 hover:bg-green-700">Submit Test</Button>
        : <Button onClick={onNext}>Next</Button>}
    </div>
  )
}

function ResultsView({ score, total, questions, answers, onRetake }) {
  const pct = Math.round((score / total) * 100)
  const badge =
    pct >= 80 ? "Excellent" :
      pct >= 60 ? "Good" :
        pct >= 40 ? "Fair" : "Needs Improvement"
  const badgeVariant = pct >= 80 ? "default" : pct >= 60 ? "secondary" : "destructive"

  return (
    <div className="max-w-4xl mx-auto">
      <Card className="mb-6">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl">Test Results</CardTitle>
          <CardDescription>Your English Grammar Test Performance</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center mb-6">
            <div className={`text-6xl font-bold ${tone(score, total)}`}>{score}/{total}</div>
            <div className="text-xl text-gray-600 mt-2">{pct}% Correct</div>
            <Badge variant={badgeVariant} className="mt-2">{badge}</Badge>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <CategoryBreakdown questions={questions} answers={answers} />
            <Recommendations score={score} total={total} />
          </div>

          <div className="flex justify-center space-x-4 mt-6">
            <Button onClick={onRetake} variant="outline">
              <RotateCcw className="h-4 w-4 mr-2" />
              Retake Test
            </Button>
            <Link href="/dashboard">
              <Button><Home className="h-4 w-4 mr-2" />Back to Dashboard</Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Detailed Answer Review</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-6">
            {questions.map((q, i) => {
              const user = answers[i]
              const ok = user === q.correct
              return (
                <div key={i} className="border rounded-lg p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h4 className="font-medium">{i + 1}. {q.question}</h4>
                      <Badge variant="outline" className="mt-1">{q.category}</Badge>
                    </div>
                    {ok ? <CheckCircle className="h-6 w-6 text-green-600" /> : <XCircle className="h-6 w-6 text-red-600" />}
                  </div>

                  <div className="space-y-2">
                    {q.options.map((opt, j) => {
                      const cls =
                        j === q.correct ? "bg-green-100 text-green-800" :
                          j === user && !ok ? "bg-red-100 text-red-800" : "bg-gray-50"
                      return (
                        <div key={j} className={`p-2 rounded ${cls}`}>
                          {opt}
                          {j === q.correct && <span className="ml-2 text-green-600">✓ Correct</span>}
                          {j === user && !ok && <span className="ml-2 text-red-600">✗ Your answer</span>}
                        </div>
                      )
                    })}
                  </div>

                  {q.explanation && (
                    <div className="mt-3 p-3 bg-blue-50 rounded">
                      <p className="text-sm text-blue-800"><strong>Explanation:</strong> {q.explanation}</p>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

/* helpers for UI */
function tone(score, total) {
  const p = (score / total) * 100
  if (p >= 80) return "text-green-600"
  if (p >= 60) return "text-yellow-600"
  return "text-red-600"
}
function formatTimeLabel(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0")
  const s = (seconds % 60).toString().padStart(2, "0")
  return `${m}:${s}`
}
function CategoryBreakdown({ questions, answers }) {
  const categories = useMemo(() => Array.from(new Set(questions.map(q => q.category))), [questions])
  return (
    <div>
      <h3 className="font-semibold mb-4">Performance by Category</h3>
      <div className="space-y-3">
        {categories.map(cat => {
          const idxs = questions.map((q, i) => q.category === cat ? i : -1).filter(i => i !== -1)
          const correct = idxs.filter(i => answers[i] === questions[i].correct).length
          return (
            <div key={cat} className="flex justify-between items-center">
              <span className="text-sm">{cat}</span>
              <span className="font-medium">{correct}/{idxs.length}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
function Recommendations({ score, total }) {
  const pct = (score / total) * 100
  return (
    <div>
      <h3 className="font-semibold mb-4">Recommendations</h3>
      <div className="space-y-2 text-sm text-gray-600">
        {pct >= 80 ? (
          <>
            <p>• Excellent grammar knowledge!</p>
            <p>• Explore advanced grammar topics</p>
            <p>• Practice complex sentence structures</p>
          </>
        ) : pct >= 60 ? (
          <>
            <p>• Good foundation in grammar</p>
            <p>• Review incorrect answers</p>
            <p>• Practice perfect tenses & conditionals</p>
          </>
        ) : (
          <>
            <p>• Revisit core grammar rules (subject-verb agreement, articles)</p>
            <p>• Study verb tenses systematically</p>
            <p>• Do daily short exercises to build accuracy</p>
          </>
        )}
      </div>
    </div>
  )
}

/* =========================
   Page
   ========================= */
export default function GrammarTestPage() {
  const {
    questions, loading, current, answers, timeLeft, formattedTime,
    started, showResults, score, progress,
    start, restart, selectAnswer, next, prev, goTo, submit,
  } = useGrammarTest()

  return (
    <div className="min-h-screen bg-gray-50">
      <CommonHeader back={showResults || !started} timeLabel={!showResults && started && formatTimeLabel(timeLeft)} showExit={!showResults && started} />

      <div className="container mx-auto px-4 py-8">
        {!started ? (
          loading ? (
            <LoadingScreen fullscreen={false} message="Loading questions..." />
          ) : (
            <IntroCard
              count={questions.length}
              minutes={10}
              loading={loading}
              onStart={start}
            />
          )
        ) : !showResults ? (
          <div className="max-w-4xl mx-auto">
            <TestHeader
              current={current}
              total={questions.length}
              category={questions[current]?.category}
              time={timeLeft}
              progress={progress}
            />
            {questions[current] && (
              <QuestionCard
                q={questions[current]}
                current={current}
                selected={answers[current]}
                onSelect={selectAnswer}
              />
            )}
            <Navigator
              total={questions.length}
              current={current}
              answers={answers}
              onPrev={prev}
              onNext={next}
              onJump={goTo}
              onSubmit={submit}
            />
          </div>
        ) : (
          <ResultsView
            score={score}
            total={questions.length}
            questions={questions}
            answers={answers}
            onRetake={restart}
          />
        )}
      </div>
    </div>
  )
}
