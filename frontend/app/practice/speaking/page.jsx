"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import api from "@/lib/api"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CheckCircle, ArrowLeft, Mic, Square, Volume2 } from "lucide-react"
import CommonHeader from "@/components/CommonHeader"
import useAudioRecorder from "@/hooks/useAudioRecorder" // 👈 use the JS hook
import LoadingScreen from "@/components/LoadingScreen"

/* =========================
   Hook: useSpeakingTest
   ========================= */
function useSpeakingTest() {
  const [testData, setTestData] = useState(null)
  const [practiceId, setPracticeId] = useState(null)

  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [recordings, setRecordings] = useState({})
  const [answers, setAnswers] = useState({})
  const [timeRemaining, setTimeRemaining] = useState(0)
  const [testStarted, setTestStarted] = useState(false)
  const [isCompleted, setIsCompleted] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const [results, setResults] = useState(null)
  const [error, setError] = useState(null)

  // 🎤 Unified recorder (handles HTTPS checks, fallbacks, STT)
  const [rec, recApi] = useAudioRecorder({
    enableSTT: true,
    sttLang: "en-US",
    timesliceMs: 1000,
    constraints: {
      channelCount: 1,
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  })

  const isRecording = rec.isRecording
  const combinedError = error || rec.unsupportedReason || rec.error || null

  // keep the current question index stable when stop() resolves
  const currentQuestionRef = useRef(currentQuestion)
  useEffect(() => { currentQuestionRef.current = currentQuestion }, [currentQuestion])

  const keyFor = (idx) => `q${idx + 1}`

  // When a new recording blob appears, stash it + transcript for the active question
  useEffect(() => {
    if (!rec.blob) return
    const key = keyFor(currentQuestionRef.current)
    setRecordings(prev => ({ ...prev, [key]: rec.blob }))
    if (rec.transcript?.trim()) {
      setAnswers(prev => ({ ...prev, [key]: rec.transcript.trim() }))
    }
  }, [rec.blob, rec.transcript])

  const fetchPractice = async () => {
    try {
      const res = await api.get("/practice/speaking/random")
      if (!res.data) return
      const data = res.data
      setPracticeId(data._id)
      const minutes = data.timeLimit || 5
      setTestData({
        title: data.title || "IELTS Speaking Practice Test",
        timeLimit: minutes,
        module: data.module,
        questions: data.questions || [],
      })
      setTimeRemaining(minutes * 60)
      setCurrentQuestion(0)
      setRecordings({})
      setAnswers({})
      setIsCompleted(false)
      setShowResults(false)
      setResults(null)
      setError(null)
      setTestStarted(false)
      recApi.reset() // clear last recording/transcript
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => { fetchPractice() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // countdown
  useEffect(() => {
    if (!testStarted || showResults || !testData) return
    if (timeRemaining <= 0) {
      stopRecording()
      submitTest()
      return
    }
    const t = setInterval(() => setTimeRemaining(p => (p > 0 ? p - 1 : 0)), 1000)
    return () => clearInterval(t)
  }, [testStarted, showResults, testData, timeRemaining]) // eslint-disable-line react-hooks/exhaustive-deps

  // cleanup on unmount
  useEffect(() => () => { stopRecording(true) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const progress = useMemo(() => {
    const total = testData?.questions?.length || 0
    return total ? ((currentQuestion + 1) / total) * 100 : 0
  }, [currentQuestion, testData])

  // Recording controls now call the hook API
  const startRecording = async () => {
    try {
      await recApi.start()
      setError(null)
    } catch (e) {
      console.error("start error", e)
      setError("Unable to start recording.")
    }
  }

  const stopRecording = async (silent = false) => {
    try {
      const { blob: finalBlob, transcript: finalText } = await recApi.stop();
      console.log("Final", finalText)
      if (!silent) {
        // store into your state using the *current* question index ref
        const key = keyFor(currentQuestionRef.current);
        if (finalBlob) {
          setRecordings(prev => ({ ...prev, [key]: finalBlob }));
        }
        if (finalText?.trim()) {
          setAnswers(prev => ({ ...prev, [key]: finalText.trim() }));
        }
      }
    } catch { }
  };
  const nextQuestion = () => {
    if (!testData?.questions) return
    if (isRecording) stopRecording()
    if (currentQuestion < testData.questions.length - 1) {
      setCurrentQuestion(p => p + 1)
      recApi.reset() // clear preview for the next question
    } else {
      setIsCompleted(true)
    }
  }

  const [isSubmitting, setSubmitting] = useState(false)

  const submitTest = async () => {
    try {
      setSubmitting(true)
      if (isRecording) await stopRecording()
      const ordered = Object.keys(answers)
        .sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)))
        .map(k => answers[k] || "")

      const res = await api.post(`/practice/speaking/${practiceId}/submit`, {
        answers: ordered,
        duration: (testData?.timeLimit || 0) * 60 - timeRemaining,
      })
      setResults(res.data)
      setShowResults(true)
      setSubmitting(false)
    } catch (e) {
      setSubmitting(false)
      console.error(e)
    }
  }

  const retakeTest = async () => {
    await stopRecording()
    await fetchPractice()
  }

  const startTest = () => setTestStarted(true)

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}:${s.toString().padStart(2, "0")}`
  }

  return {
    // data/state
    testData, practiceId,
    currentQuestion, isRecording, recordings, answers,
    timeRemaining, testStarted, isCompleted, showResults, results,
    error: combinedError,
    progress,
    // actions
    startTest, startRecording, stopRecording, nextQuestion, submitTest, retakeTest,
    // utils
    keyFor, formatTime,
    isSubmitting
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

function RecordPanel({ isRecording, error, hasRecording, onToggle }) {
  return (
    <div className="flex flex-col items-center space-y-4">
      <div className="flex items-center space-x-4">
        <Button
          size="lg"
          onClick={onToggle}
          className={`w-20 h-20 rounded-full ${isRecording ? "bg-red-500 hover:bg-red-600 animate-pulse" : "bg-blue-500 hover:bg-blue-600"}`}
        >
          {isRecording ? <Square className="h-8 w-8" /> : <Mic className="h-8 w-8" />}
        </Button>
      </div>

      <p className="text-center text-gray-600">
        {isRecording ? "Recording... Click to stop" : "Click to start recording your response"}
      </p>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {hasRecording && !isRecording && (
        <Alert>
          <Volume2 className="h-4 w-4" />
          <AlertDescription>Response recorded successfully!</AlertDescription>
        </Alert>
      )}
    </div>
  )
}

function ResultsView({ feedback, onRetake }) {
  if (!feedback) return null
  return (
    <div className="container mx-auto px-4 py-8">
      <Card className="max-w-3xl mx-auto">
        <CardHeader className="text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="h-8 w-8 text-green-600" />
          </div>
          <CardTitle className="text-2xl">Speaking Test Completed!</CardTitle>
          <CardDescription>AI analysis of your speaking performance</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center">
            <div className="text-4xl font-bold text-blue-600 mb-2">{feedback.overallBand}</div>
            <div className="text-gray-600">Overall Band Score</div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <Stat label="Fluency & Coherence" value={feedback.fluency} />
            <Stat label="Lexical Resource" value={feedback.lexicalResource} />
            <Stat label="Grammar & Accuracy" value={feedback.grammaticalRange} />
            <Stat label="Pronunciation" value={feedback.pronunciation} />
          </div>

          <div className="p-4 bg-blue-50 rounded-lg">
            <h4 className="font-semibold mb-2">AI Feedback:</h4>
            <p className="text-sm text-gray-700 whitespace-pre-line">{feedback.feedback}</p>
          </div>

          <div className="flex gap-4">
            <Button variant="outline" className="flex-1 bg-transparent" onClick={onRetake}>
              Retake Test
            </Button>
            <Link href="/dashboard" className="flex-1">
              <Button className="w-full">Back to Dashboard</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
function Stat({ label, value }) {
  return (
    <div className="p-3 bg-gray-50 rounded-lg text-center">
      <div className="text-xl font-bold text-blue-600">{value}</div>
      <div className="text-xs text-gray-600">{label}</div>
    </div>
  )
}

/* =========================
   Page
   ========================= */
export default function SpeakingPracticePage() {
  const {
    testData,
    currentQuestion, isRecording, recordings,
    timeRemaining, testStarted, isCompleted, showResults, results, error,
    progress,
    startTest, startRecording, stopRecording, nextQuestion, submitTest, retakeTest,
    keyFor, formatTime, isSubmitting
  } = useSpeakingTest()

  const recBlob = recordings[keyFor(currentQuestion)];

  const audioUrl = useMemo(() => {
    if (!recBlob) return null;
    const u = URL.createObjectURL(recBlob);
    return u;
    // eslint-disable-next-line
  }, [recBlob]);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  // RESULTS
  if (showResults && results) {
    return (
      <div className="min-h-screen bg-gray-50">
        <CommonHeader />
        <ResultsView feedback={results} onRetake={retakeTest} />
      </div>
    )
  }

  // START
  if (!testStarted) {
    if (!testData) {
      return <LoadingScreen message="Loading speaking practice..." />
    }
    return (
      <div className="min-h-screen bg-gray-50">
        <CommonHeader />
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-2xl mx-auto">
            <Card>
              <CardHeader className="text-center">
                <CardTitle className="text-3xl">{testData.title}</CardTitle>
                <CardDescription className="text-lg capitalize">{testData.module} Test</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-3 gap-4 text-center">
                  <Metric label="Questions" value={testData.questions.length} />
                  <Metric bg="bg-green-50" color="text-green-600" label="Minutes" value={testData.timeLimit} />
                  <Metric bg="bg-purple-50" color="text-purple-600" label="Recording" value="Live" />
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold">Test Instructions:</h3>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li>• You have {testData.timeLimit} minutes to answer {testData.questions.length} questions</li>
                    <li>• Ensure your microphone is enabled</li>
                    <li>• Record your response for each question</li>
                    <li>• Use the Next button to move forward</li>
                    <li>• You'll receive AI-powered feedback after completion</li>
                  </ul>
                </div>

                <Button onClick={startTest} className="w-full" size="lg">
                  Start Speaking Test
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  // IN-PROGRESS
  const hasRecording = !!recordings[keyFor(currentQuestion)]



  return (
    <div className="min-h-screen bg-gray-50">
      <CommonHeader back={false} showExit timeLabel={formatTime(timeRemaining)} />

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto">
          <div className="mb-6">
            <div className="flex items-center space-x-2 mb-2">
              <Mic className="h-5 w-5 text-blue-600" />
              <h1 className="text-2xl font-bold">{testData?.title}</h1>
            </div>
            <p className="text-gray-600">Question {currentQuestion + 1}</p>
            <div className="mt-4">
              <div className="flex justify-between text-sm text-gray-600 mb-2">
                <span>Question {currentQuestion + 1} of {testData?.questions?.length || 0}</span>
                <span>{Math.round(progress)}% Complete</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Question {currentQuestion + 1}</CardTitle>
              <CardDescription>Speak clearly and record your response</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="p-6 bg-gray-50 rounded-lg">
                <h3 className="font-semibold text-lg mb-4">
                  {testData?.questions?.[currentQuestion]?.question || "Question"}
                </h3>
              </div>

              <RecordPanel
                isRecording={isRecording}
                error={error}
                hasRecording={hasRecording}
                onToggle={() => (isRecording ? stopRecording() : startRecording())}
              />

              {hasRecording && audioUrl && (
                <audio className="w-full mt-2" controls src={audioUrl} />
              )}

              <div className="flex justify-between pt-6 border-t">
                <div />
                {isCompleted ? (
                  <Button disabled={isSubmitting} onClick={submitTest} className="bg-green-600 hover:bg-green-700">
                    {isSubmitting ? "Please wait..." : "Submit Test"}
                  </Button>
                ) : (
                  <Button onClick={async () => {
                    if (isRecording) await stopRecording()
                    nextQuestion()
                  }}>
                    Next
                    <ArrowLeft className="h-4 w-4 ml-2 rotate-180" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
