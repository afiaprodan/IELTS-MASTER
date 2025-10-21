"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import api from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import {
  CheckCircle, Award, Play, Headphones, BookOpen, PenTool, Mic,
  Timer, ArrowRight, Pause, Volume2, ArrowLeft, RotateCcw, Square,
} from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import CommonHeader from "@/components/CommonHeader"
import useAudioRecorder from "@/hooks/useAudioRecorder"
import LoadingScreen from "@/components/LoadingScreen"
import useUser from "@/hooks/use-user"
import ProModal from "@/components/ProModal"

/* =========================
   Hook: useMockTest
   ========================= */
function useMockTest() {
  const [mockTestData, setMockTestData] = useState({
    title: "IELTS Full Mock Test",
    sections: [
      { id: "listening", title: "Listening", duration: 1800, icon: Headphones, description: "Listening practice", color: "bg-blue-500", questions: [], audio: "" },
      { id: "reading", title: "Reading", duration: 3600, icon: BookOpen, description: "Reading practice", color: "bg-green-500", questions: [], passage: "" },
      { id: "writing", title: "Writing", duration: 3600, icon: PenTool, description: "Writing task", color: "bg-purple-500", tasks: [] },
      { id: "speaking", title: "Speaking", duration: 900, icon: Mic, description: "Speaking practice", color: "bg-orange-500", parts: [] },
    ],
  })
  const [currentSection, setCurrentSection] = useState(null)
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [answers, setAnswers] = useState({})
  const [sectionTimes, setSectionTimes] = useState({})
  const [timeRemaining, setTimeRemaining] = useState(0)
  const [isStarted, setIsStarted] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const [results, setResults] = useState(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const speakingStopRef = useRef(async () => { })
  const registerSpeakingStop = (fn) => { speakingStopRef.current = fn }

  // Fetch all modules
  useEffect(() => {
    const fetchPractices = async () => {
      setIsLoading(true)
      try {
        const modules = ["listening", "reading", "writing", "speaking"]
        const responses = await Promise.all(modules.map((m) => api.get(`/practice/${m}/random`)))

        setMockTestData((prev) => ({
          ...prev,
          sections: prev.sections.map((sec, i) => {
            const data = responses[i]?.data || {}
            switch (sec.id) {
              case "listening":
              case "reading":
                return {
                  ...sec,
                  practiceId: data._id,
                  duration: data.timeLimit ? data.timeLimit * 60 : sec.duration,
                  questions:
                    data.questions?.map((q) => ({
                      id: q.id,
                      type: q.options && q.options.length ? "multiple-choice" : "fill-blank",
                      question: q.question,
                      options: q.options,
                      answer: q.answer,
                    })) || [],
                  passage: data.paragraph || "",
                  audio: data.audio || "",
                }
              case "writing":
                return {
                  ...sec,
                  practiceId: data._id,
                  duration:
                    data.questions?.reduce(
                      (sum, q) => sum + (q.timeLimit || 0) * 60,
                      0
                    ) || sec.duration,
                  tasks:
                    (data.questions || []).map((q) => ({
                      id: q.id,
                      title: data.title || `Task ${q.id}`,
                      prompt: q.question,
                      minWords: q.minWords || 250,
                      timeLimit: (q.timeLimit || 40) * 60,
                    })) || [],
                }
              case "speaking":
                return {
                  ...sec,
                  practiceId: data._id,
                  duration: data.timeLimit ? data.timeLimit * 60 : sec.duration,
                  parts: [{
                    id: 1,
                    title: data.title || "Part 1",
                    questions: (data.questions || []).map((q) => q.question),
                  }],
                }
              default:
                return sec
            }
          }),
        }))
      } catch (e) {
        console.error(e)
      } finally {
        setIsLoading(false)
      }
    }
    fetchPractices()
  }, [])

  // Timer
  useEffect(() => {
    if (!isStarted || showResults) return
    const sec = mockTestData.sections[currentSection]
    if (timeRemaining <= 0) {
      if (sec?.id === "writing" && currentQuestion < (sec.tasks?.length || 0) - 1) {
        nextQuestion()
      } else {
        completeCurrentSection()
      }
      return
    }
    const t = setInterval(() => {
      setTimeRemaining((s) => s - 1)
      if (sec?.id) {
        setSectionTimes((prev) => ({ ...prev, [sec.id]: (prev[sec.id] || 0) + 1 }))
      }
    }, 1000)
    return () => clearInterval(t)
  }, [timeRemaining, isStarted, showResults, currentSection, currentQuestion, mockTestData.sections])

  const startTest = () => {
    setIsStarted(true)
    setCurrentSection(0)
    setCurrentQuestion(0)
    setSectionTimes({})
    const first = mockTestData.sections[0]
    const init = first?.id === "writing" ? first.tasks?.[0]?.timeLimit || 0 : first?.duration || 0
    setTimeRemaining(init)
  }

  const completeCurrentSection = async () => {
    const sec = mockTestData.sections[currentSection]
    if (sec?.id === "speaking") {
      try { await speakingStopRef.current() } catch (e) { console.error(e) }
    }
    setIsPlaying(false)
    if (currentSection !== null && currentSection < mockTestData.sections.length - 1) {
      const next = currentSection + 1
      setCurrentSection(next)
      setCurrentQuestion(0)
      const nextSec = mockTestData.sections[next]
      const init = nextSec.id === "writing" ? nextSec.tasks?.[0]?.timeLimit || 0 : nextSec.duration
      setTimeRemaining(init)
    } else {
      setShowResults(true)
    }
  }

  const handleAnswerChange = (questionId, value) => {
    const sectionId = mockTestData.sections[currentSection].id
    setAnswers((prev) => ({ ...prev, [`${sectionId}_${questionId}`]: value }))
  }

  const nextQuestion = async () => {
    const sec = mockTestData.sections[currentSection]
    if (sec.id === "speaking") {
      try { await speakingStopRef.current() } catch (e) { console.error(e) }
    }
    const total =
      sec.id === "speaking"
        ? sec.parts?.[0]?.questions?.length || 1
        : sec.questions?.length || sec.tasks?.length || sec.parts?.length || 1
    if (currentQuestion < total - 1) {
      const nextIdx = currentQuestion + 1
      setCurrentQuestion(nextIdx)
      if (sec.id === "writing") {
        const nextTask = sec.tasks?.[nextIdx]
        setTimeRemaining(nextTask?.timeLimit || 0)
      }
    } else await completeCurrentSection()
  }

  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = seconds % 60
    return h > 0 ? `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}` : `${m}:${s.toString().padStart(2, "0")}`
  }

  // Submit all objective sections once finished
  useEffect(() => {
    if (!showResults || results) return
    const submit = async () => {
      const sectionResults = {}
      let total = 0
      let count = 0
      for (const sec of mockTestData.sections) {
        let moduleAnswers = []
        if (sec.id === "listening" || sec.id === "reading") {
          sec.questions?.forEach((q) => moduleAnswers.push(answers[`${sec.id}_${q.id}`] || ""))
        } else if (sec.id === "writing") {
          sec.tasks?.forEach((t) => moduleAnswers.push(answers[`${sec.id}_${t.id}`] || ""))
        } else if (sec.id === "speaking") {
          const questions = sec.parts?.[0]?.questions || []
          if (questions.length) {
            questions.forEach((_, i) => moduleAnswers.push(answers[`${sec.id}_${i + 1}`] || ""))
          } else {
            moduleAnswers.push(answers[`${sec.id}_response`] || "")
          }
        }
        if (!moduleAnswers.length) continue
        try {
          const res = await api.post(`/practice/${sec.id}/${sec.practiceId}/submit`, {
            answers: moduleAnswers,
            duration: sectionTimes[sec.id],
          })
          const score = res.data.score || res.data.overallBand || 0
          sectionResults[sec.id] = score
          total += score
          count++
        } catch (e) {
          console.error(e)
        }
      }
      const overall = count ? Math.round((total / count) * 10) / 10 : 0
      setResults({ ...sectionResults, overall })
    }
    submit()
  }, [showResults, results, answers, mockTestData.sections, sectionTimes])

  const progress = useMemo(() => {
    const sec = mockTestData.sections[currentSection] || {}
    const total =
      sec.id === "speaking"
        ? sec.parts?.[0]?.questions?.length || 1
        : sec.questions?.length || sec.tasks?.length || sec.parts?.length || 1
    return ((currentQuestion + 1) / total) * 100
  }, [currentSection, currentQuestion, mockTestData.sections])

  return {
    // data
    mockTestData, currentSection, currentQuestion, answers, timeRemaining, isStarted, showResults, results, isPlaying, isLoading,
    // actions
    setIsPlaying, startTest, nextQuestion, handleAnswerChange, completeCurrentSection, registerSpeakingStop,
    // utils
    formatTime, progress,
  }
}

/* =========================
   Small UI components
   ========================= */

function SectionTile({ color, Icon, title, description, duration }) {
  return (
    <Card className="text-center">
      <CardContent className="p-4">
        <div className={`w-12 h-12 ${color} rounded-full flex items-center justify-center mx-auto mb-3`}>
          <Icon className="h-6 w-6 text-white" />
        </div>
        <h3 className="font-semibold mb-1">{title}</h3>
        <p className="text-sm text-gray-600 mb-2">{description}</p>
        <Badge variant="outline">{duration}</Badge>
      </CardContent>
    </Card>
  )
}
function ScoreTile({ color, Icon, title, score }) {
  return (
    <Card className="text-center">
      <CardContent className="p-4">
        <div className={`w-12 h-12 ${color} rounded-full flex items-center justify-center mx-auto mb-3`}>
          <Icon className="h-6 w-6 text-white" />
        </div>
        <h3 className="font-semibold mb-1">{title}</h3>
        <div className="text-2xl font-bold text-blue-600">{score}</div>
      </CardContent>
    </Card>
  )
}

/* =========================
   Section Views
   ========================= */
function ListeningView({ section, isPlaying, setIsPlaying, timeLabel, progress, valueFor, onChange, onNext, formatTime }) {
  const q = section.questions?.[valueFor.idx]
  const audioRef = useRef(null)
  const [audioTime, setAudioTime] = useState(0)

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    if (isPlaying) audio.play()
    else audio.pause()
  }, [isPlaying])

  useEffect(() => {
    const audio = audioRef.current
    if (audio) {
      audio.pause()
      audio.currentTime = 0
    }
  }, [section.audio])

  const duration = Math.floor(audioRef.current?.duration || 0)
  const pct = duration ? (audioTime / duration) * 100 : 0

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
  }, [section?.audio])

  const restartAudio = () => {
    const audio = audioRef.current
    if (!audio) return
    audio.currentTime = 0
    audio.play()
  }


  return (
    <div className="min-h-screen bg-gray-50">
      <CommonHeader back={false} showExit timeLabel={timeLabel} />

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
            <h1 className="text-2xl font-bold mb-2">{section.title} Section</h1>
            <Progress value={progress} className="h-2" />
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2"><Volume2 className="h-5 w-5" /><span>Audio Player</span></CardTitle>
              </CardHeader>
              <CardContent>
                <audio ref={audioRef} src={section.audio} className="hidden" />
                <div>
                  <div className="flex justify-between text-sm text-gray-600 mb-2">
                    <span>{formatTime(parseInt(audioTime))}</span>
                    <span>{formatTime(duration)}</span>
                  </div>
                  <Progress value={pct} className="h-2" />
                </div>

                <div className="flex items-center justify-center my-2 gap-x-4">
                  <Button variant="outline" size="sm" onClick={restartAudio}>
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                  <Button size="lg" onClick={() => setIsPlaying(!isPlaying)} className="w-16 h-16 px-0 rounded-full">
                    {isPlaying ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6" />}
                  </Button>
                </div>

                <Alert>
                  <AlertDescription>You can play the audio multiple times. Take notes while listening.</AlertDescription>
                </Alert>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader><CardTitle>Question {valueFor.idx + 1}</CardTitle></CardHeader>
              <CardContent className="space-y-6">
                <p className="text-lg font-medium">{q?.question}</p>
                {q?.type === "fill-blank" ? (
                  <div className="space-y-2">
                    <Label htmlFor="answer">Your Answer</Label>
                    <Input
                      id="answer"
                      placeholder="Type your answer here..."
                      value={valueFor.value || ""}
                      onChange={(e) => onChange(q.id.toString(), e.target.value)}
                    />
                  </div>
                ) : (
                  <RadioGroup value={valueFor.value || ""} onValueChange={(v) => onChange(q.id.toString(), v)}>
                    {q?.options?.map((opt, i) => (
                      <div key={i} className="flex items-center space-x-2">
                        <RadioGroupItem value={opt} id={`lopt-${i}`} />
                        <Label htmlFor={`lopt-${i}`}>{opt}</Label>
                      </div>
                    ))}
                  </RadioGroup>
                )}
                <div className="flex justify-end">
                  <Button onClick={onNext}>Next <ArrowRight className="h-4 w-4 ml-2" /></Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}

function ReadingView({ section, timeLabel, progress, valueFor, onChange, onNext }) {
  const q = section.questions?.[valueFor.idx]
  return (
    <div className="min-h-screen bg-gray-50">
      <CommonHeader back={false} showExit timeLabel={timeLabel} />

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="mb-6">
            <h1 className="text-2xl font-bold mb-2">{section.title} Section</h1>
            <Progress value={progress} className="h-2" />
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader><CardTitle>Reading Passage</CardTitle></CardHeader>
              <CardContent>
                <div className="prose prose-sm max-w-none">
                  <p className="text-gray-700 hitespace-pre-line max-h-[500px] overflow-y-auto leading-relaxed ">{section.passage}</p>
                </div>
              </CardContent>
            </Card>

            <Card className="">
              <CardHeader><CardTitle>Question {valueFor.idx + 1}</CardTitle></CardHeader>
              <CardContent className="space-y-6">
                <p className="text-lg font-medium">{q?.question}</p>
                {q?.type === "fill-blank" ? (
                  <div className="space-y-2">
                    <Label htmlFor="answer">Your Answer</Label>
                    <Input
                      id="answer"
                      placeholder="Type your answer here..."
                      value={valueFor.value || ""}
                      onChange={(e) => onChange(q.id.toString(), e.target.value)}
                    />
                  </div>
                ) : (
                  <RadioGroup value={valueFor.value || ""} onValueChange={(v) => onChange(q.id.toString(), v)}>
                    {q?.options?.map((opt, i) => (
                      <div key={i} className="flex items-center space-x-2">
                        <RadioGroupItem value={opt} id={`lopt-${i}`} />
                        <Label htmlFor={`lopt-${i}`}>{opt}</Label>
                      </div>
                    ))}
                  </RadioGroup>
                )}
                <div className="flex justify-end">
                  <Button onClick={onNext}>Next <ArrowRight className="h-4 w-4 ml-2" /></Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}

function WritingView({ section, timeLabel, progress, valueFor, onChange, onNext }) {
  const task = section.tasks?.[valueFor.idx]
  const wordCount = (valueFor.value || "").trim().split(/\s+/).filter(Boolean).length
  const pct = task?.minWords ? Math.min((wordCount / task.minWords) * 100, 100) : 0
  const isLast = valueFor.idx >= (section.tasks?.length || 0) - 1
  return (
    <div className="min-h-screen bg-gray-50">
      <CommonHeader back={false} showExit timeLabel={timeLabel} />

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
            <h1 className="text-2xl font-bold mb-2">{section.title} Section - {task?.title}</h1>
            <Progress value={progress} className="h-2" />
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>{task?.title}</CardTitle>
                <CardDescription>Minimum words: {task?.minWords}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="prose prose-sm max-w-none">
                  <p className="text-gray-700 leading-relaxed">{task?.prompt}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Your Response</CardTitle>
                <CardDescription>Word count: {wordCount} / {task?.minWords}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <Textarea
                  placeholder="Start writing your response here..."
                  className="min-h-[300px] resize-none"
                  value={valueFor.value || ""}
                  onChange={(e) => onChange(task.id.toString(), e.target.value)}
                />
                <div>
                  <Progress value={pct} className="h-2" />
                  <p className="text-xs text-gray-600 mt-1">
                    {wordCount >= (task?.minWords || 0)
                      ? "Word count requirement met"
                      : `${(task?.minWords || 0) - wordCount} more words needed`}
                  </p>
                </div>
                <div className="flex justify-end pt-2">
                  <Button
                    onClick={onNext}
                    disabled={wordCount < (task?.minWords || 0) || !valueFor.value.trim()}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {isLast ? "Finish Writing Section" : "Next Task"}
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}

function SpeakingView({ section, timeLabel, progress, valueFor, onTranscript, onNext, registerStop }) {
  const part = section.parts?.[0]
  const question = part?.questions?.[valueFor.idx]
  const [_recordings, setRecordings] = useState({})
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
  const combinedError = rec.unsupportedReason || rec.error || null
  const currentQuestionRef = useRef(valueFor.idx)
  useEffect(() => { currentQuestionRef.current = valueFor.idx }, [valueFor.idx])
  const keyFor = (idx) => `q${idx + 1}`

  useEffect(() => {
    if (!rec.blob) return
    const key = keyFor(currentQuestionRef.current)
    setRecordings((prev) => ({ ...prev, [key]: rec.blob }))
  }, [rec.blob])

  useEffect(() => {
    if (!rec.transcript?.trim()) return
    onTranscript?.(currentQuestionRef.current + 1, rec.transcript.trim())
  }, [rec.transcript, onTranscript])

  useEffect(() => {
    recApi.reset()
  }, [valueFor.idx])

  useEffect(() => {
    registerStop?.(async () => {
      if (rec.isRecording) await recApi.stop()
    })
  }, [registerStop, rec.isRecording, recApi])

  useEffect(() => () => {
    if (rec.isRecording) recApi.stop()
  }, [])

  const toggleRecording = async () => {
    if (isRecording) await recApi.stop()
    else await recApi.start()
  }

  const handleNext = async () => {
    if (isRecording) await recApi.stop()
    await onNext()
  }

  const displayTranscript = rec.isRecording ? rec.transcript : (valueFor.value || rec.transcript || "")

  return (
    <div className="min-h-screen bg-gray-50">
      <CommonHeader back={false} showExit timeLabel={timeLabel} />

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
            <h1 className="text-2xl font-bold mb-2">Speaking Section</h1>
            <Progress value={progress} className="h-2" />
          </div>

          <Card>
            <CardHeader><CardTitle>{part?.title || "Part 1"}</CardTitle></CardHeader>
            <CardContent className="space-y-6">
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="font-medium">{question}</p>
              </div>

              <div className="flex flex-col items-center space-y-4 py-6">
                <Button
                  size="lg"
                  onClick={toggleRecording}
                  className={`w-20 h-20 rounded-full ${isRecording ? "bg-red-500 hover:bg-red-600 animate-pulse" : ""}`}
                >
                  {isRecording ? <Square className="h-8 w-8" /> : <Mic className="h-8 w-8" />}
                </Button>
                <p className="text-sm text-gray-600">
                  {isRecording ? "Recording... Click to stop" : "Click to start recording your response"}
                </p>
                {combinedError && (
                  <Alert variant="destructive">
                    <AlertDescription>{combinedError}</AlertDescription>
                  </Alert>
                )}
              </div>

              {displayTranscript && (
                <div className="space-y-2">
                  <Label>Your Answer</Label>
                  <Textarea readOnly value={displayTranscript} className="min-h-[100px]" />
                </div>
              )}

              <div className="flex justify-end">
                <Button onClick={handleNext}>
                  {valueFor.idx < (part?.questions?.length || 1) - 1
                    ? "Next"
                    : "Complete Speaking"}
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

function ResultsView({ data, results }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <CommonHeader />

      <div className="container mx-auto px-4 py-8">
        <Card className="max-w-4xl mx-auto">
          <CardHeader className="text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <CardTitle className="text-2xl">Mock Test Completed!</CardTitle>
            <CardDescription>Your complete IELTS performance analysis</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-center">
              <div className="text-5xl font-bold text-blue-600 mb-2">{results.overall}</div>
              <div className="text-gray-600">Overall Band Score</div>
            </div>

            <div className="grid md:grid-cols-4 gap-4">
              {data.sections.map((sec) => (
                <ScoreTile
                  key={sec.id}
                  color={sec.color}
                  Icon={sec.icon}
                  title={sec.title}
                  score={results[sec.id] || 0}
                />
              ))}
            </div>

            <div className="flex gap-4">
              <Link href="/analytics" className="flex-1">
                <Button variant="outline" className="w-full bg-transparent">View Detailed Analytics</Button>
              </Link>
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

/* =========================
   Page
   ========================= */
export default function MockTestPage() {
  const { user, isLoading: userLoading } = useUser()
  const [showPro, setShowPro] = useState(false)
  const {
    mockTestData, currentSection, currentQuestion, answers, timeRemaining,
    isStarted, showResults, results, isPlaying, isLoading,
    setIsPlaying, startTest, nextQuestion, handleAnswerChange,
    formatTime, progress, registerSpeakingStop,
  } = useMockTest()

  if (userLoading || isLoading) return <LoadingScreen message="Preparing mock test..." />

  if (user?.subscription !== "pro") {
    return (
      <div className="min-h-screen bg-gray-50">
        <CommonHeader />
        <div className="container mx-auto px-4 py-8">
          <Card className="max-w-md mx-auto text-center">
            <CardHeader>
              <CardTitle>Pro Subscription Required</CardTitle>
              <CardDescription>The full mock test is available for Pro users only.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => setShowPro(true)}>Subscribe to Pro</Button>
            </CardContent>
          </Card>
        </div>
        <ProModal open={showPro} onOpenChange={setShowPro} />
      </div>
    )
  }

  // RESULTS
  if (showResults) {
    if (!results) return <LoadingScreen message="Scoring results..." />
    return <ResultsView data={mockTestData} results={results} />
  }

  // START SCREEN
  if (!isStarted) {
    return (
      <div className="min-h-screen bg-gray-50">
        <CommonHeader />

        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <Card>
              <CardHeader className="text-center">
                <CardTitle className="text-3xl mb-2">{mockTestData.title}</CardTitle>
                <CardDescription className="text-lg">Complete IELTS practice test with all four sections</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {mockTestData.sections.map((s) => (
                    <SectionTile
                      key={s.id}
                      color={s.color}
                      Icon={s.icon}
                      title={s.title}
                      description={s.description}
                      duration={formatTime(s.duration)}
                    />
                  ))}
                </div>
                <div className="text-center">
                  <Button size="lg" onClick={startTest} className="px-8">
                    <Play className="h-5 w-5 mr-2" />
                    Start Mock Test
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  // ACTIVE SECTION
  const section = mockTestData.sections[currentSection]
  const valueFor = {
    idx: currentQuestion,
    value:
      (section.id === "writing"
        ? answers[`${section.id}_${section.tasks?.[currentQuestion]?.id}`]
        : section.id === "speaking"
          ? answers[`${section.id}_${currentQuestion + 1}`]
          : answers[`${section.id}_${section.questions?.[currentQuestion]?.id}`]) || "",
  }

  if (section.id === "listening") {
    return (
      <ListeningView
        section={section}
        isPlaying={isPlaying}
        setIsPlaying={setIsPlaying}
        timeLabel={formatTime(timeRemaining)}
        progress={progress}
        valueFor={valueFor}
        onChange={(qid, v) => handleAnswerChange(qid, v)}
        onNext={nextQuestion}
        formatTime={formatTime}
      />
    )
  }

  if (section.id === "reading") {
    return (
      <ReadingView
        section={section}
        timeLabel={formatTime(timeRemaining)}
        progress={progress}
        valueFor={valueFor}
        onChange={(qid, v) => handleAnswerChange(qid, v)}
        onNext={nextQuestion}
      />
    )
  }

  if (section.id === "writing") {
    return (
      <WritingView
        section={section}
        timeLabel={formatTime(timeRemaining)}
        progress={progress}
        valueFor={valueFor}
        onChange={(qid, v) => handleAnswerChange(qid, v)}
        onNext={nextQuestion}
      />
    )
  }

  if (section.id === "speaking") {
    return (
      <SpeakingView
        section={section}
        timeLabel={formatTime(timeRemaining)}
        progress={progress}
        valueFor={valueFor}
        onTranscript={(qid, t) => handleAnswerChange(qid.toString(), t)}
        onNext={nextQuestion}
        registerStop={registerSpeakingStop}
      />
    )
  }

  return null
}
