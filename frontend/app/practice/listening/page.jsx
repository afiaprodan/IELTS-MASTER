"use client"

import { useState, useRef, useEffect } from "react"
import api from "@/lib/api"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Play, Pause, RotateCcw, Volume2, Clock, CheckCircle, ArrowLeft, ArrowRight, Award, Headphones } from "lucide-react"
import CommonHeader from "@/components/CommonHeader"
import LoadingScreen from "@/components/LoadingScreen"

/* =========================
   Hook: useListeningTest
   ========================= */
function useListeningTest() {
  const [testData, setTestData] = useState(null)
  const [currentSection, setCurrentSection] = useState(0)
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [answers, setAnswers] = useState({})
  const [isPlaying, setIsPlaying] = useState(false)
  const [audioTime, setAudioTime] = useState(0)
  const [testStarted, setTestStarted] = useState(false)
  const [timeRemaining, setTimeRemaining] = useState(0)
  const [isCompleted, setIsCompleted] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const [practiceId, setPracticeId] = useState(null)
  const [results, setResults] = useState(null)
  const audioRef = useRef(null)

  const fetchTest = async () => {
    try {
      const res = await api.get("/practice/listening/random")
      if (res.data) {
        const data = res.data
        setPracticeId(data._id)
        const sectionDuration = (data.timeLimit || 5) * 60
        const section = {
          id: 1,
          title: data.title || "Listening Practice",
          audioUrl: data.audio,
          module: data.module,
          duration: sectionDuration,
          questions:
            data.questions?.map((q) => ({
              id: q.id,
              type: q.options && q.options.length ? "multiple-choice" : "fill-blank",
              question: q.question,
              options: q.options,
              answer: q.answer,
            })) || [],
        }
        setTestData({ title: data.title, sections: [section] })
        setTimeRemaining(sectionDuration)
        setCurrentSection(0)
        setCurrentQuestion(0)
        setAnswers({})
        setIsPlaying(false)
        setAudioTime(0)
        setTestStarted(false)
        setIsCompleted(false)
        setShowResults(false)
        setResults(null)
        if (audioRef.current) {
          audioRef.current.pause()
          audioRef.current.currentTime = 0
        }
      }
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => { fetchTest() }, [])

  const section = testData?.sections[currentSection] || { questions: [], duration: 0 }
  const question = section.questions[currentQuestion] || {}
  const progress = section.questions.length ? ((currentQuestion + 1) / section.questions.length) * 100 : 0

  const startTest = () => setTestStarted(true)

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    const updateTime = () => setAudioTime(audio.currentTime)
    const handlePlay = () => setIsPlaying(true)
    const handlePause = () => setIsPlaying(false)
    audio.addEventListener("timeupdate", updateTime)
    audio.addEventListener("play", handlePlay)
    audio.addEventListener("pause", handlePause)
    audio.addEventListener("ended", handlePause)
    return () => {
      audio.removeEventListener("timeupdate", updateTime)
      audio.removeEventListener("play", handlePlay)
      audio.removeEventListener("pause", handlePause)
      audio.removeEventListener("ended", handlePause)
    }
  }, [section.audioUrl, testStarted])

  const togglePlayPause = () => {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) audio.play()
    else audio.pause()
  }

  const restartAudio = () => {
    const audio = audioRef.current
    if (!audio) return
    audio.currentTime = 0
    audio.play()
  }

  const handleAnswerChange = (value) => {
    setAnswers((prev) => ({ ...prev, [question.id]: value === "" ? undefined : value }))
  }

  const nextQuestion = () => {
    if (currentQuestion < section.questions.length - 1) setCurrentQuestion((prev) => prev + 1)
    else setIsCompleted(true)
  }

  const prevQuestion = () => { if (currentQuestion > 0) setCurrentQuestion((prev) => prev - 1) }

  const calculateScore = () => {
    let correct = 0
    section.questions.forEach((q) => {
      const ans = answers[q.id]
      if (q.options && q.options.length) {
        if (ans === q.answer) correct++
      } else if (ans && ans.toLowerCase().trim() === String(q.answer).toLowerCase().trim()) {
        correct++
      }
    })
    return { correct, bandScore: (correct / section.questions.length) * 9 }
  }

  const submitTest = async () => {
    const { correct, bandScore } = calculateScore()
    const rounded = Math.round(bandScore * 10) / 10
    try {
      await api.post(`/practice/listening/${practiceId}/submit`, {
        answers: section.questions.map((q) => answers[q.id] ?? null),
        duration: section.duration - timeRemaining,
        score: rounded,
        correct,
      })
    } catch (e) {
      console.error(e)
    }
    setResults({ correct, bandScore: rounded })
    setShowResults(true)
  }

  useEffect(() => {
    if (!testStarted || showResults) return
    if (timeRemaining <= 0) {
      submitTest()
      return
    }
    const interval = setInterval(() => {
      setTimeRemaining((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(interval)
  }, [testStarted, timeRemaining, showResults])

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }

  const retakeTest = () => {
    setShowResults(false)
    setTestData(null)
    fetchTest()
  }

  return {
    // data/state
    testData, section, question, progress,
    currentQuestion, setCurrentQuestion,
    answers, handleAnswerChange,
    isCompleted, showResults, results,
    testStarted, timeRemaining,
    // audio
    audioRef, isPlaying, audioTime, togglePlayPause, restartAudio,
    // actions
    startTest, nextQuestion, prevQuestion, submitTest, retakeTest,
    // utils
    formatTime,
  }
}


/* =========================
   Component: StartScreen
   ========================= */
function StartScreen({ testTitle, section, onStart }) {
  console.log(section, "Test")
  if (!section) return null
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader className="text-center">
              <CardTitle className="text-3xl">{testTitle}</CardTitle>
              <CardDescription className="text-lg capitalize">{section.module} Test</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid md:grid-cols-3 gap-4 text-center">
                <InfoTile color="blue" label="Questions" value={section.questions.length} />
                <InfoTile color="green" label="Minutes" value={Math.floor(section.duration / 60)} />
                <InfoTile color="purple" label="Testing" value="Live" />
              </div>

              <div className="space-y-4">
                <h3 className="font-semibold">Test Instructions:</h3>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li>• You have {Math.floor(section.duration / 60)} minutes to complete {section.questions.length} questions</li>
                  <li>• Questions may be multiple choice or fill in the blank</li>
                  <li>• You can navigate between questions freely</li>
                  <li>• The test will auto-submit when time expires</li>
                  <li>• You'll receive detailed feedback after completion</li>
                </ul>
              </div>

              <Button disabled={section.questions.length === 0} onClick={onStart} className="w-full" size="lg">
                Start Listening Test
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

function InfoTile({ color, label, value }) {
  const tone = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    purple: "bg-purple-50 text-purple-600",
  }[color]
  const [bg, text] = tone.split(" ")
  return (
    <div className={`p-4 rounded-lg ${bg}`}>
      <div className={`text-2xl font-bold ${text}`}>{value}</div>
      <div className="text-sm text-gray-600">{label}</div>
    </div>
  )
}

/* =========================
   Component: AudioPlayer
   ========================= */
function AudioPlayer({ audioRef, audioUrl, isPlaying, audioTime, durationFallback, onRestart, onToggle, formatTime }) {
  const duration = Math.floor(audioRef.current?.duration || durationFallback || 0)
  const pct = duration ? (audioTime / duration) * 100 : 0

  return (
    <Card className="sticky top-4">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Volume2 className="h-5 w-5" />
          <span>Audio Player</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <audio ref={audioRef} src={audioUrl} className="hidden" />
        <div>
          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>{formatTime(parseInt(audioTime))}</span>
            <span>{formatTime(duration)}</span>
          </div>
          <Progress value={pct} className="h-2" />
        </div>

        <div className="flex items-center justify-center space-x-4">
          <Button variant="outline" size="sm" onClick={onRestart}>
            <RotateCcw className="h-4 w-4" />
          </Button>
          <Button size="lg" onClick={onToggle} className="w-16 h-16 px-0 rounded-full">
            {isPlaying ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6" />}
          </Button>
        </div>

        <Alert>
          <AlertDescription>You can play the audio multiple times. Take notes while listening.</AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  )
}

/* =========================
   Component: QuestionCard
   ========================= */
function QuestionCard({ index, question, value, onChange, onPrev, onNext, onSubmit, isCompleted, total }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Question {index + 1}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <p className="text-lg font-medium mb-4">{question.question}</p>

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
            <RadioGroup value={value ?? ""} onValueChange={onChange}>
              {question.options?.map((option, idx) => (
                <div key={idx} className="flex items-center space-x-2">
                  <RadioGroupItem value={option} id={`option-${idx}`} />
                  <Label htmlFor={`option-${idx}`}>{option}</Label>
                </div>
              ))}
            </RadioGroup>
          )}
        </div>

        <div className="flex justify-between pt-6 border-t">
          <Button variant="outline" onClick={onPrev} disabled={index === 0}>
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

/* =========================
   Component: ResultsView
   ========================= */
function ResultsView({ section, answers, results }) {
  const { correct = 0, bandScore = 0 } = results || {}

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <Card className="max-w-2xl mx-auto">
          <CardHeader className="text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <CardTitle className="text-2xl">Test Completed!</CardTitle>
            <CardDescription>Here are your results for {section.title}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-center">
              <div className="text-4xl font-bold text-blue-600 mb-2">{bandScore}</div>
              <div className="text-gray-600">Band Score</div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-center">
              <ScoreTile tone="green" label="Correct" value={correct} />
              <ScoreTile tone="red" label="Incorrect" value={section.questions.length - correct} />
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold">Answer Review:</h3>
              {section.questions.map((q, index) => {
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
              <a href="/practice/listening" className="flex-1">
                <Button variant="outline" className="w-full bg-transparent">Try Another Test</Button>
              </a>
              <Link href="/dashboard" className="flex-1">
                <Button className="w-full">Back to Dashboard</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function ScoreTile({ tone = "green", label, value }) {
  const color = tone === "green" ? "text-green-600" : "text-red-600"
  return (
    <div className="p-4 bg-gray-50 rounded-lg">
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
      <div className="text-sm text-gray-600">{label}</div>
    </div>
  )
}

/* =========================
   Page (default export)
   ========================= */
export default function ListeningPracticePage() {
  const {
    testData, section, question, progress,
    currentQuestion, answers, handleAnswerChange,
    isCompleted, showResults, results,
    testStarted, timeRemaining,
    audioRef, isPlaying, audioTime, togglePlayPause, restartAudio,
    startTest, nextQuestion, prevQuestion, submitTest, retakeTest,
    formatTime,
  } = useListeningTest()

  if (showResults && section) {
    return (
      <div className="min-h-screen bg-gray-50">
        <CommonHeader />
        <ResultsView section={section} answers={answers} results={results} onRetake={retakeTest} />
      </div>
    )
  }

  if (!testStarted) {
    if (!testData) {
      return <LoadingScreen message="Loading listening practice..." />
    }
    return (
      <div className="min-h-screen bg-gray-50">
        <CommonHeader />
        <StartScreen testTitle={testData.title} section={section} onStart={startTest} />
      </div>
    )
  }

  // In-progress
  return (
    <div className="min-h-screen bg-gray-50">
      <CommonHeader back={false} timeLabel={formatTime(timeRemaining)} showExit />
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
            <div className="flex items-center space-x-2 mb-2">
              <Headphones className="h-5 w-5 text-blue-600" />
              <h1 className="text-2xl font-bold">{testData?.title}</h1>
            </div>
            <p className="text-gray-600">{section.title}</p>
            <div className="mt-4">
              <div className="flex justify-between text-sm text-gray-600 mb-2">
                <span>Question {currentQuestion + 1} of {section.questions.length}</span>
                <span>{Math.round(progress)}% Complete</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1">
              <AudioPlayer
                audioRef={audioRef}
                audioUrl={section.audioUrl}
                isPlaying={isPlaying}
                audioTime={audioTime}
                durationFallback={section.duration}
                onRestart={restartAudio}
                onToggle={togglePlayPause}
                formatTime={formatTime}
              />
            </div>

            <div className="lg:col-span-2">
              <QuestionCard
                index={currentQuestion}
                total={section.questions.length}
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
    </div>
  )
}
