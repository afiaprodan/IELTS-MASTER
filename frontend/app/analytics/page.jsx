"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import api from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  ArrowLeft,
  Award,
  TrendingUp,
  TrendingDown,
  Minus,
  Target,
  Clock,
  BookOpen,
  Headphones,
  PenTool,
  Mic,
  Calendar,
  AlertTriangle,
} from "lucide-react"
import CommonHeader from "@/components/CommonHeader"

function getErrorMessage(err) {
  if (!err) return "Unknown error"
  const r = err.response
  if (r?.data) {
    const d = r.data
    if (typeof d === "string") return d
    if (d.message) return d.message
    if (d.error) return d.error
    if (Array.isArray(d.errors)) return d.errors.join(", ")
  }
  return err.message || String(err)
}

function AnalyticsPage() {

  const [overallStats, setOverallStats] = useState({
    currentBand: 0,
    targetBand: 0,
    testsCompleted: 0,
    studyHours: 0,
    studyStreak: 0,
    improvement: 0,
  })
  const [modulePerformance, setModulePerformance] = useState([])
  const [testHistory, setTestHistory] = useState([])
  const [areasToImprove, setAreasToImprove] = useState([])
  const { toast } = useToast()

  useEffect(() => {
    async function fetchAnalytics() {
      try {
        const res = await api.get("/analytics")
        const data = res.data || {}
        const iconMap = { Listening: Headphones, Reading: BookOpen, Writing: PenTool, Speaking: Mic }
        const colorMap = { Listening: "bg-blue-500", Reading: "bg-green-500", Writing: "bg-purple-500", Speaking: "bg-orange-500" }
        setOverallStats(data.overallStats || {})
        setModulePerformance((data.modulePerformance || []).map((m) => ({ ...m, icon: iconMap[m.module], color: colorMap[m.module] })))
        setTestHistory(data.testHistory || [])
        setAreasToImprove(data.areasToImprove || [])
      } catch (e) {
        const msg = getErrorMessage(e)
        toast({ variant: "destructive", title: "Failed to load analytics", description: msg })
      }
    }
    fetchAnalytics()
  }, [toast])

  const getTrendIcon = (trend) => {
    switch (trend) {
      case "up":
        return <TrendingUp className="h-4 w-4 text-green-600" />
      case "down":
        return <TrendingDown className="h-4 w-4 text-red-600" />
      default:
        return <Minus className="h-4 w-4 text-gray-600" />
    }
  }

  const getPriorityColor = (priority) => {
    switch (priority) {
      case "High":
        return "bg-red-100 text-red-800"
      case "Medium":
        return "bg-yellow-100 text-yellow-800"
      case "Low":
        return "bg-green-100 text-green-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const ImprovementIcon = overallStats.improvement >= 0 ? TrendingUp : TrendingDown
  const improvementColor = overallStats.improvement >= 0 ? "text-green-600" : "text-red-600"

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <CommonHeader />

      <div className="container mx-auto px-4 py-8">
        {/* Page Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Performance Analytics</h1>
            <p className="text-gray-600">Track your IELTS preparation progress and identify areas for improvement</p>
          </div>

        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Current Band Score</p>
                  <p className="text-3xl font-bold text-gray-900">{overallStats.currentBand}</p>
                  <div className="flex items-center mt-1">
                    <ImprovementIcon className={`h-4 w-4 mr-1 ${improvementColor}`} />
                    <span className={`text-sm ${improvementColor}`}>
                      {overallStats.improvement >= 0 ? "+" : ""}
                      {overallStats.improvement}
                    </span>
                  </div>
                </div>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Target className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Target Band Score</p>
                  <p className="text-3xl font-bold text-gray-900">{overallStats.targetBand}</p>
                  <p className="text-sm text-gray-500 mt-1">
                    {Math.max((overallStats.targetBand || 0) - (overallStats.currentBand || 0), 0)} points to go
                  </p>
                </div>
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <Award className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Tests Completed</p>
                  <p className="text-3xl font-bold text-gray-900">{overallStats.testsCompleted}</p>
                  <p className="text-sm text-gray-500 mt-1">{overallStats.studyHours} study hours</p>
                </div>
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <BookOpen className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Study Streak</p>
                  <p className="text-3xl font-bold text-gray-900">{overallStats.studyStreak}</p>
                  <p className="text-sm text-gray-500 mt-1">days in a row</p>
                </div>
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                  <Clock className="h-6 w-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Detailed Analytics */}
        <Tabs defaultValue="modules" className="space-y-6">
          <TabsList>
            <TabsTrigger value="modules">Module Performance</TabsTrigger>
            <TabsTrigger value="history">Test History</TabsTrigger>
            <TabsTrigger value="improve">Areas to Improve</TabsTrigger>
          </TabsList>

          <TabsContent value="modules" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {modulePerformance.map((module) => {
                const Icon = module.icon
                return (
                  <Card key={module.module}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <div className={`w-8 h-8 ${module.color} rounded-lg flex items-center justify-center`}>
                            <Icon className="h-4 w-4 text-white" />
                          </div>
                          <CardTitle className="text-lg">{module.module}</CardTitle>
                        </div>
                        {getTrendIcon(module.trend)}
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-2xl font-bold">{Number(module.currentScore || 0).toFixed(1)}</span>
                          <Badge variant="outline">
                            {module.trend === "up" && "+"}
                            {module.currentScore - module.previousScore}
                          </Badge>
                        </div>
                        <Progress value={module.progress} className="h-2" />
                        <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                          <div>
                            <p className="font-medium">{module.testsCompleted}</p>
                            <p>Tests completed</p>
                          </div>
                          <div>
                            <p className="font-medium">{module.averageTime}</p>
                            <p>Average time</p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </TabsContent>

          <TabsContent value="history" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Recent Test Results</CardTitle>
                <CardDescription>Your performance history across all modules</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {testHistory.map((test, index) => (
                    <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                          <Calendar className="h-5 w-5 text-gray-600" />
                        </div>
                        <div>
                          <p className="font-medium">{test.testTitle || test.type}</p>
                          <p className="text-sm text-gray-600">{test.date}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-6 text-sm">
                        <div className="text-center">
                          <p className="font-medium">L</p>
                          <p className="text-gray-600">{Number(test.listening).toFixed(1)}</p>
                        </div>
                        <div className="text-center">
                          <p className="font-medium">R</p>
                          <p className="text-gray-600">{Number(test.reading).toFixed(1)}</p>
                        </div>
                        <div className="text-center">
                          <p className="font-medium">W</p>
                          <p className="text-gray-600">{Number(test.writing).toFixed(1)}</p>
                        </div>
                        <div className="text-center">
                          <p className="font-medium">S</p>
                          <p className="text-gray-600">{Number(test.speaking).toFixed(1)}</p>
                        </div>
                        <div className="text-center">
                          <p className="font-medium">Overall</p>
                          <p className="text-lg font-bold">{Number(test.overall).toFixed(1)}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="improve" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Areas for Improvement</CardTitle>
                <CardDescription>Focus on these areas to boost your overall score</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {areasToImprove.map((area, index) => (
                    <div key={index} className="p-4 border rounded-lg">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          <AlertTriangle className="h-5 w-5 text-orange-500 mt-0.5" />
                          <div>
                            <h3 className="font-medium">{area.area}</h3>
                            <p className="text-sm text-gray-600 mt-1">Current score: {Number(area.currentScore).toFixed(1)}</p>
                          </div>
                        </div>
                        <Badge className={getPriorityColor(area.priority)}>{area.priority}</Badge>
                      </div>
                      <p className="text-sm text-gray-700 mb-3">{area.suggestion}</p>
                      <Button size="sm" variant="outline">
                        Practice Now
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

export default AnalyticsPage
