"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import api from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  ArrowLeft,
  Award,
  Search,
  Eye,
  Calendar,
  Clock,
  Headphones,
  BookOpen,
  PenTool,
  Mic,
  Filter,
  AlertCircle,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import CommonHeader from "@/components/CommonHeader"
import LoadingScreen from "@/components/LoadingScreen"

/* =========================
   Utilities
   ========================= */
const fmtDate = new Intl.DateTimeFormat(undefined, { year: "numeric", month: "short", day: "2-digit" })
const fmtTime = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" })

function formatDurationMaybe(value) {
  if (value == null) return "-"
  // accept strings like "35m" or numbers (seconds)
  if (typeof value === "string") return value
  const n = Number(value)
  if (!Number.isFinite(n)) return String(value)
  const h = Math.floor(n / 3600)
  const m = Math.floor((n % 3600) / 60)
  const s = n % 60
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${m}:${String(s).padStart(2, "0")}`
}

function iconFor(type = "") {
  const t = String(type).toLowerCase()
  if (t.includes("listening")) return Headphones
  if (t.includes("reading")) return BookOpen
  if (t.includes("writing")) return PenTool
  if (t.includes("speaking")) return Mic
  return Award
}

function scoreTone(score) {
  const n = Number(score)
  if (Number.isNaN(n)) return "text-gray-600"
  if (n >= 7) return "text-green-600"
  if (n >= 6) return "text-blue-600"
  if (n >= 5) return "text-orange-600"
  return "text-red-600"
}

/* =========================
   Hook: useHistory
   ========================= */
function useHistory() {
  const [searchTerm, setSearchTerm] = useState("")
  const [filterType, setFilterType] = useState("all")
  const [sortBy, setSortBy] = useState("date")
  const [tests, setTests] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const [reviewOpen, setReviewOpen] = useState(false)
  const [selectedTest, setSelectedTest] = useState(null)
  const debounceRef = useRef(null)
  const abortRef = useRef(null)

  const fetchTests = useCallback(async (opts) => {
    const { q = searchTerm, type = filterType, sort = sortBy } = opts || {}
    if (abortRef.current) abortRef.current.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setLoading(true)
    setError(null)
    try {
      const res = await api.get("/test-history", {
        params: { type, search: q, sortBy: sort },
        signal: controller.signal,
      })
      setTests(Array.isArray(res.data) ? res.data : [])
    } catch (e) {
      if (e.name !== "CanceledError" && e.name !== "AbortError") {
        console.error(e)
        setError("Failed to load history. Please try again.")
      }
    } finally {
      setLoading(false)
    }
  }, [searchTerm, filterType, sortBy])

  // initial + when filter/sort change
  useEffect(() => { fetchTests() }, [filterType, sortBy, fetchTests])

  // debounced search
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => fetchTests({ q: searchTerm }), 300)
    return () => clearTimeout(debounceRef.current)
  }, [searchTerm, fetchTests])

  const openReview = useCallback(async (id) => {
    try {
      const res = await api.get(`/test-history/${id}`)
      setSelectedTest(res.data)
      setReviewOpen(true)
    } catch (e) {
      console.error(e)
    }
  }, [])

  const closeReview = useCallback(() => {
    setReviewOpen(false)
    setSelectedTest(null)
  }, [])

  return {
    // state
    searchTerm, setSearchTerm,
    filterType, setFilterType,
    sortBy, setSortBy,
    tests, loading, error,
    reviewOpen, selectedTest,
    // actions
    openReview, closeReview,
  }
}

/* =========================
   UI Bits
   ========================= */

function FiltersBar({ searchTerm, setSearchTerm, filterType, setFilterType, sortBy, setSortBy }) {
  return (
    <Card className="mb-6">
      <CardContent className="p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search tests by title, type, or date..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-full md:w-48">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="All Tests" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Tests</SelectItem>
              <SelectItem value="listening">Listening</SelectItem>
              <SelectItem value="reading">Reading</SelectItem>
              <SelectItem value="writing">Writing</SelectItem>
              <SelectItem value="speaking">Speaking</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-full md:w-48">
              <SelectValue placeholder="Sort by Date" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="date">Sort by Date</SelectItem>
              <SelectItem value="score">Sort by Score</SelectItem>
              <SelectItem value="type">Sort by Type</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  )
}

function TestCard({ test, onReview }) {
  const Icon = iconFor(test.type)
  const created = new Date(test.createdAt)
  const id = test._id || test.id

  return (
    <Card key={id} className="hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
              <Icon className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-semibold text-lg">{test.testTitle || test.type}</h3>
              <div className="flex items-center gap-4 text-sm text-gray-600">
                <div className="flex items-center space-x-1">
                  <Calendar className="h-3 w-3" />
                  <span>{fmtDate.format(created)}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Clock className="h-3 w-3" />
                  <span>{fmtTime.format(created)}</span>
                </div>
                <Badge variant="outline">{formatDurationMaybe(test.duration)}</Badge>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-6">
            {/* Subscores (desktop) */}
            <div className="hidden md:flex space-x-4 text-sm">
              {test.listening != null && (
                <div className="text-center">
                  <div className="text-gray-600">L</div>
                  <div className={`font-semibold ${scoreTone(test.listening)}`}>{Number(test.listening || 0).toFixed(1)}</div>
                </div>
              )}
              {test.reading != null && (
                <div className="text-center">
                  <div className="text-gray-600">R</div>
                  <div className={`font-semibold ${scoreTone(test.reading)}`}>{Number(test.reading || 0).toFixed(1)}</div>
                </div>
              )}
              {test.writing != null && (
                <div className="text-center">
                  <div className="text-gray-600">W</div>
                  <div className={`font-semibold ${scoreTone(test.writing)}`}>{Number(test.writing || 0).toFixed(1)}</div>
                </div>
              )}
              {test.speaking != null && (
                <div className="text-center">
                  <div className="text-gray-600">S</div>
                  <div className={`font-semibold ${scoreTone(test.speaking)}`}>{Number(test.speaking || 0).toFixed(1)}</div>
                </div>
              )}
            </div>

            {/* Overall */}
            <div className="text-center">
              <div className="text-sm text-gray-600">Overall</div>
              <div className={`text-2xl font-bold ${scoreTone(test.overall)}`}>{Number(test.overall || 0).toFixed(1)}</div>
            </div>

            <div className="flex space-x-2">
              <Button size="sm" variant="outline" className="bg-transparent" onClick={() => onReview(id)}>
                <Eye className="h-4 w-4 mr-1" />
                Review
              </Button>
            </div>
          </div>
        </div>

        {/* Mobile subscores */}
        <div className="md:hidden mt-4 pt-4 border-t">
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {test.listening != null && (
              <span>
                <span className="text-gray-600">Listening: </span>
                <span className={`font-semibold ${scoreTone(test.listening)}`}>{test.listening}</span>
              </span>
            )}
            {test.reading != null && (
              <span>
                <span className="text-gray-600">Reading: </span>
                <span className={`font-semibold ${scoreTone(test.reading)}`}>{test.reading}</span>
              </span>
            )}
            {test.writing != null && (
              <span>
                <span className="text-gray-600">Writing: </span>
                <span className={`font-semibold ${scoreTone(test.writing)}`}>{test.writing}</span>
              </span>
            )}
            {test.speaking != null && (
              <span>
                <span className="text-gray-600">Speaking: </span>
                <span className={`font-semibold ${scoreTone(test.speaking)}`}>{test.speaking}</span>
              </span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function ReviewDialog({ open, onOpenChange, test }) {
  if (!test) return null

  const Section = ({ present, icon: Icon, title, value, tone }) =>
    present ? (
      <div className="text-center p-4 bg-gray-50 rounded-lg">
        <Icon className={`h-6 w-6 mx-auto mb-2 ${tone.includes("green") ? "text-blue-600" : ""}`} />
        <div className="font-semibold">{title}</div>
        <div className={`text-xl font-bold ${tone}`}>{value}</div>
      </div>
    ) : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Test Review: {test.testTitle || test.type}</DialogTitle>
          <DialogDescription>
            Detailed review of your test performance on {fmtDate.format(new Date(test.createdAt))}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div className="text-center p-6 bg-blue-50 rounded-lg">
            <div className="text-3xl font-bold text-blue-600 mb-2">{test.overall}</div>
            <div className="text-gray-600">Overall Band Score</div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Section present={test.listening != null} icon={Headphones} title="Listening" value={test.listening} tone={scoreTone(test.listening)} />
            <Section present={test.reading != null} icon={BookOpen} title="Reading" value={test.reading} tone={scoreTone(test.reading)} />
            <Section present={test.writing != null} icon={PenTool} title="Writing" value={test.writing} tone={scoreTone(test.writing)} />
            <Section present={test.speaking != null} icon={Mic} title="Speaking" value={test.speaking} tone={scoreTone(test.speaking)} />
          </div>

          {test.details && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Performance Analysis</h3>

              {test.details.listening && (
                <div className="p-4 border rounded-lg">
                  <h4 className="font-medium mb-2 flex items-center">
                    <Headphones className="h-4 w-4 mr-2 text-blue-600" />
                    Listening Analysis
                  </h4>
                  <div className="text-sm text-gray-600 space-y-1">
                    {test.details.listening.analysis?.map((p, i) => <p key={i}>• {p}</p>)}
                  </div>
                </div>
              )}

              {test.details.reading && (
                <div className="p-4 border rounded-lg">
                  <h4 className="font-medium mb-2 flex items-center">
                    <BookOpen className="h-4 w-4 mr-2 text-green-600" />
                    Reading Analysis
                  </h4>
                  <div className="text-sm text-gray-600 space-y-1">
                    {test.details.reading.analysis?.map((p, i) => <p key={i}>• {p}</p>)}
                  </div>
                </div>
              )}

              {test.details.writing && (
                <div className="p-4 border rounded-lg">
                  <h4 className="font-medium mb-2 flex items-center">
                    <PenTool className="h-4 w-4 mr-2 text-purple-600" />
                    Writing Analysis
                  </h4>
                  <div className="text-sm text-gray-600 space-y-1">
                    {test.details.writing.analysis?.map((p, i) => <p key={i}>• {p}</p>)}
                  </div>
                </div>
              )}

              {test.details.speaking && (
                <div className="p-4 border rounded-lg">
                  <h4 className="font-medium mb-2 flex items-center">
                    <Mic className="h-4 w-4 mr-2 text-orange-600" />
                    Speaking Analysis
                  </h4>
                  <div className="text-sm text-gray-600 space-y-1">
                    {test.details.speaking.analysis?.map((p, i) => <p key={i}>• {p}</p>)}
                  </div>
                </div>
              )}
            </div>
          )}

          {test.details?.recommendations && (
            <div className="p-4 bg-yellow-50 rounded-lg">
              <h4 className="font-medium mb-2 flex items-center">
                <AlertCircle className="h-4 w-4 mr-2 text-yellow-600" />
                Recommendations for Improvement
              </h4>
              <ul className="text-sm text-gray-700 space-y-1">
                {test.details.recommendations.map((r, i) => <li key={i}>• {r}</li>)}
              </ul>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

/* =========================
   Page
   ========================= */
export default function HistoryPage() {
  const {
    searchTerm, setSearchTerm,
    filterType, setFilterType,
    sortBy, setSortBy,
    tests, loading, error,
    reviewOpen, selectedTest,
    openReview, closeReview,
  } = useHistory()

  const list = useMemo(() => tests ?? [], [tests])

  return (
    <div className="min-h-screen bg-gray-50">
      <CommonHeader />

      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Test History</h1>
          <p className="text-gray-600">Review your past test attempts and track your progress over time</p>
        </div>

        <FiltersBar
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          filterType={filterType}
          setFilterType={setFilterType}
          sortBy={sortBy}
          setSortBy={setSortBy}
        />

        {/* Loading */}
        {loading && (
          <Card>
            <CardContent className="p-12">
              <LoadingScreen fullscreen={false} message="Loading your test history..." />
            </CardContent>
          </Card>
        )}

        {/* Error */}
        {!loading && error && (
          <Card>
            <CardContent className="p-12 text-center">
              <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="h-8 w-8 text-red-500" />
              </div>
              <p className="text-red-600 font-medium mb-1">Couldn’t load test history</p>
              <p className="text-gray-600">{error}</p>
            </CardContent>
          </Card>
        )}

        {/* List */}
        {!loading && !error && (
          <>
            <div className="space-y-4">
              {list.map((t) => (
                <TestCard key={t._id || t.id} test={t} onReview={openReview} />
              ))}
            </div>

            {list.length === 0 && (
              <Card className="mt-4">
                <CardContent className="p-12 text-center">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Search className="h-8 w-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No tests found</h3>
                  <p className="text-gray-600 mb-4">Try adjusting your search criteria or take your first practice test.</p>
                  <Link href="/dashboard">
                    <Button>Start Practicing</Button>
                  </Link>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>

      <ReviewDialog
        open={reviewOpen}
        onOpenChange={(o) => (o ? null : closeReview())}
        test={selectedTest}
      />
    </div>
  )
}
