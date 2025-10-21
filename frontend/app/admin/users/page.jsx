"use client"

import { useState, useEffect, useMemo } from "react"
import api from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Users,
  Search,
  Award,
  Eye,
  Trash2,
  Clock,
  CheckCircle,
  AlertCircle,
  BookOpen,
  Headphones,
  PenTool,
  Mic,
} from "lucide-react"
import LoadingScreen from "@/components/LoadingScreen"
import AdminHeader from "@/components/AdminHeader"
import { useToast } from "@/hooks/use-toast"

function initials(name) {
  return (name || "")
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

/* ---------- User Details Modal (kept simple) ---------- */
function UserDetailsModal({ user }) {
  if (!user) return null
  return (
    <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="flex items-center space-x-3">
          <Avatar className="h-12 w-12">
            <AvatarFallback className="text-lg">{initials(user.name)}</AvatarFallback>
          </Avatar>
          <div>
            <h2 className="text-2xl font-bold">{user.name}</h2>
            <p className="text-gray-600">{user.email}</p>
          </div>
        </DialogTitle>
      </DialogHeader>

      <Tabs defaultValue="profile" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="progress">Progress</TabsTrigger>
          <TabsTrigger value="history">Test History</TabsTrigger>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader><CardTitle className="text-lg">Personal Information</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <Row k="Full Name" v={user.name} />
                <Row k="Email" v={user.email} />
                <Row k="Phone" v={user.phone || "-"} />
                <Row k="Date of Birth" v={user.dateOfBirth || "-"} />
                <Row k="Join Date" v={user.joinDate || "-"} />
                <Row k="Last Active" v={user.lastActive || "-"} />
                <div className="flex justify-between">
                  <span className="text-gray-600">Status:</span>
                  <Badge variant={user.status === "Active" ? "default" : "secondary"}>{user.status || "Active"}</Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-lg">IELTS Goals</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <Row k="Current Band" v={<span className="text-blue-600">{Number(user.currentBand).toFixed(1) ?? 0}</span>} />
                <Row k="Target Band" v={<span className="text-green-600">{user.targetBand ?? "-"}</span>} />
                <Row k="Exam Date" v={user.examDate || "-"} />
                {user.studyGoals && (
                  <div className="pt-2">
                    <span className="text-gray-600">Study Goals:</span>
                    <p className="font-medium mt-1">{user.studyGoals}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="progress" className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader><CardTitle className="text-lg">Skill Progress</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <Skill name="Listening" icon={Headphones} color="text-blue-600" value={user?.progress?.listening ?? 0} />
                <Skill name="Reading" icon={BookOpen} color="text-green-600" value={user?.progress?.reading ?? 0} />
                <Skill name="Writing" icon={PenTool} color="text-purple-600" value={user?.progress?.writing ?? 0} />
                <Skill name="Speaking" icon={Mic} color="text-orange-600" value={user?.progress?.speaking ?? 0} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-lg">Study Statistics</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <StatBlock icon={Clock} title="Study Hours" subtitle="Total time spent" tint="blue" value={`${user.studyHours ?? 0}h`} />
                <StatBlock icon={CheckCircle} title="Tests Completed" subtitle="Practice & mock tests" tint="green" value={user.testsCompleted ?? 0} />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-lg">Recent Test Results</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {(user?.testHistories ?? []).map((t, i) => (
                  <div key={i} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <Award className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <p className="font-medium">{t.testTitle || t.type}</p>
                        <p className="text-sm text-gray-600">{t.date || (t.createdAt ? new Date(t.createdAt).toLocaleDateString() : "")}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-lg">{Number(t.overall).toFixed(1)}</p>
                      <p className="text-sm text-gray-600">{t.duration}s</p>
                    </div>
                  </div>
                ))}
                {(user?.testHistories ?? []).length === 0 && (
                  <p className="text-sm text-gray-500">No tests yet.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tasks" className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-lg">Current To-Do List</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {(user?.todos ?? []).map((todo, i) => (
                  <div key={i} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      {todo.completed ? (
                        <CheckCircle className="h-5 w-5 text-green-600" />
                      ) : (
                        <AlertCircle className="h-5 w-5 text-orange-600" />
                      )}
                      <div>
                        <p className={`font-medium line-clamp-1 ${todo.completed ? "line-through text-gray-500" : ""}`}>{todo.text}</p>
                        <Badge
                          variant={
                            todo.priority === "High" ? "destructive" : todo.priority === "Medium" ? "default" : "secondary"
                          }
                          className="text-xs mt-1"
                        >
                          {todo.priority}
                        </Badge>
                      </div>
                    </div>
                    <Badge variant={todo.completed ? "default" : "secondary"}>
                      {todo.completed ? "Completed" : "Pending"}
                    </Badge>
                  </div>
                ))}
                {(user?.todos ?? []).length === 0 && (
                  <p className="text-sm text-gray-500">No tasks yet.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </DialogContent>
  )
}

/* tiny subcomponents */
function Row({ k, v }) {
  return (
    <div className="flex justify-between">
      <span className="text-gray-600">{k}:</span>
      <span className="font-medium">{v}</span>
    </div>
  )
}

function Skill({ name, icon: Icon, color, value }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Icon className={`h-4 w-4 ${color}`} />
          <span>{name}</span>
        </div>
        <span className="text-sm font-medium">{value}%</span>
      </div>
      <Progress value={value} className="h-2" />
    </div>
  )
}

function StatBlock({ icon: Icon, title, subtitle, tint = "blue", value }) {
  const t = tint === "blue" ? "text-blue-600" : "text-green-600"
  const bg = tint === "blue" ? "bg-blue-50" : "bg-green-50"
  return (
    <div className={`flex items-center justify-between p-3 rounded-lg ${bg}`}>
      <div className="flex items-center space-x-3">
        <Icon className={`h-8 w-8 ${t}`} />
        <div>
          <p className="font-medium">{title}</p>
          <p className="text-sm text-gray-600">{subtitle}</p>
        </div>
      </div>
      <span className={`text-2xl font-bold ${t}`}>{value}</span>
    </div>
  )
}

/* ---------------------- Page ---------------------- */

export default function AdminUsersPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")

  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const { toast } = useToast()
  const [deleteId, setDeleteId] = useState(null)

  // debounced search value
  const [debounced, setDebounced] = useState("")
  useEffect(() => {
    const t = setTimeout(() => setDebounced(searchTerm), 250)
    return () => clearTimeout(t)
  }, [searchTerm])

  useEffect(() => {
    const ac = new AbortController()
    async function fetchUsers() {
      setLoading(true)
      setError(null)
      try {
        const res = await api.get("/admin/users", { signal: ac.signal })
        const formatted = (res.data || []).map((u) => ({
          id: u._id,
          name: `${u.firstName || ""} ${u.lastName || ""}`.trim() || u.email,
          email: u.email,
          phone: u.phone,
          dateOfBirth: u.dateOfBirth,
          joinDate: u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "-",
          lastActive: u.lastActive ? new Date(u.lastActive).toLocaleDateString() : "-",
          status: (u.status || "Active").replace(/^\w/, (c) => c.toUpperCase()),
          currentBand: u.currentBand ?? 0,
          targetBand: u.targetBand,
          examDate: u.examDate ? new Date(u.examDate).toLocaleDateString() : undefined,
          studyGoals: u.studyGoals,
          progress: u.progress || { listening: 0, reading: 0, writing: 0, speaking: 0 },
          testHistories: u.testHistories || [],
          todos: u.todos || [],
          studyHours: u.studyHours ?? 0,
          testsCompleted: u.testsCompleted ?? 0,
        }))
        setUsers(formatted)
      } catch (e) {
        if (e.name === "CanceledError") return
        const msg = e?.response?.data?.message || e?.message || "Failed to load users."
        setError(msg)
      } finally {
        setLoading(false)
      }
    }
    fetchUsers()
    return () => ac.abort()
  }, [])

  const filteredUsers = useMemo(() => {
    const q = debounced.trim().toLowerCase()
    return users.filter((u) => {
      const matchesSearch = !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
      const matchesStatus = statusFilter === "all" || (u.status || "").toLowerCase() === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [users, debounced, statusFilter])

  const activeCount = useMemo(() => users.filter((u) => (u.status || "").toLowerCase() === "active").length, [users])
  const avgBand = useMemo(() => {
    if (!users.length) return 0
    const sum = users.reduce((acc, u) => acc + (Number(u.currentBand) || 0), 0)
    return (sum / users.length).toFixed(1)
  }, [users])
  const totalTests = useMemo(() => users.reduce((acc, u) => acc + (Number(u.testsCompleted) || 0), 0), [users])

  const handleDelete = async (id) => {
    setDeleteId(id)
    try {
      await api.delete(`/admin/users/${id}`)
      setUsers((prev) => prev.filter((u) => u.id !== id))
      toast({ title: "User deleted" })
    } catch (e) {
      const msg = e?.response?.data?.message || e.message || "Failed to delete user"
      toast({ title: "Error", description: msg, variant: "destructive" })
    } finally {
      setDeleteId(null)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <AdminHeader />

      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">User Management</h1>
          <p className="text-gray-600">Manage and monitor user accounts and progress</p>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search users by name or email..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {error && (
              <Alert variant="destructive" className="mt-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <StatCardSimple title="Total Users" value={loading ? "…" : users.length} icon={Users} tint="blue" />
          <StatCardSimple title="Active Users" value={loading ? "…" : activeCount} icon={CheckCircle} tint="green" />
          <StatCardSimple title="Avg. Band Score" value={loading ? "…" : avgBand} icon={Award} tint="purple" />
          <StatCardSimple title="Total Tests" value={loading ? "…" : totalTests} icon={BookOpen} tint="orange" />
        </div>

        {/* Users List */}
        <Card>
          <CardHeader>
            <CardTitle>Users {loading ? "" : `(${filteredUsers.length})`}</CardTitle>
            <CardDescription>Manage user accounts and view detailed information</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <LoadingScreen fullscreen={false} message="Loading users..." />
            ) : filteredUsers.length === 0 ? (
              <p className="text-sm text-gray-500">No users match your filters.</p>
            ) : (
              <div className="space-y-4">
                {filteredUsers.map((u) => (
                  <div key={u.id} className="flex items-center justify-between p-4 border rounded-lg hover:shadow-md transition-shadow">
                    <div className="flex items-center space-x-4">
                      <Avatar className="h-12 w-12">
                        <AvatarFallback>{initials(u.name)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <h3 className="font-semibold">{u.name}</h3>
                        <p className="text-sm text-gray-600">{u.email}</p>
                        <div className="flex items-center space-x-4 mt-1">
                          <span className="text-xs text-gray-500">Joined: {u.joinDate}</span>
                          <Badge variant={u.status === "Active" ? "default" : "secondary"} className="text-xs">
                            {u.status}
                          </Badge>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="text-right mr-4 hidden md:block">
                        <p className="text-sm font-medium">Band: {Number(u.currentBand).toFixed(1)}</p>
                        <p className="text-xs text-gray-600">{u.testsCompleted} tests completed</p>
                      </div>

                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm">
                            <Eye className="h-4 w-4 mr-2" />
                            View Details
                          </Button>
                        </DialogTrigger>
                        <UserDetailsModal user={u} />
                      </Dialog>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="destructive" size="icon">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete user?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDelete(u.id)}
                              className="bg-red-600 hover:bg-red-700"
                              disabled={deleteId === u.id}
                            >
                              {deleteId === u.id ? "Deleting..." : "Delete"}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>

                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

/* tiny stat card */
function StatCardSimple({ title, value, icon: Icon, tint }) {
  const map = {
    blue: "text-blue-600 bg-blue-100",
    green: "text-green-600 bg-green-100",
    purple: "text-purple-600 bg-purple-100",
    orange: "text-orange-600 bg-orange-100",
  }
  const [text, bg] = (map[tint] || map.blue).split(" ")
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">{title}</p>
            <p className="text-3xl font-bold">{value}</p>
          </div>
          <div className={`w-12 h-12 ${bg} rounded-lg flex items-center justify-center`}>
            <Icon className={`h-6 w-6 ${text}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
