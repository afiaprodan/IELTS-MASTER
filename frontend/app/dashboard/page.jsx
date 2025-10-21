"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import useSWR from "swr"
import Link from "next/link"
import { useRouter } from "next/navigation"
import api, { fetcher } from "@/lib/api"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger
} from "@/components/ui/dialog"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from "@/components/ui/alert-dialog"
import {
  BookOpen, Headphones, Mic, PenTool, TrendingUp, CalendarIcon, Clock, Award, Target,
  BarChart3, Play, LogOut, Plus, CheckSquare, Edit, Trash2, User, TriangleAlert, ListChecks
} from "lucide-react"

import { useToast } from "@/hooks/use-toast"
import { Alert, AlertDescription } from "@/components/ui/alert"
import useUser from "@/hooks/use-user"
import LoadingScreen from "@/components/LoadingScreen"
import CommonHeader from "@/components/CommonHeader"
import ProModal from "@/components/ProModal"

// ---------- helpers ----------

function getErrorMessage(err) {
  if (!err) return "Unknown error"
  const r = (err).response
  if (r?.data) {
    const d = r.data
    if (typeof d === "string") return d
    if (d.message) return d.message
    if (d.error) return d.error
    if (Array.isArray(d.errors)) return d.errors.join(", ")
  }
  return err.message || String(err)
}

function ErrorBanner({ message }) {
  if (!message) return null
  return (
    <Alert variant="destructive" className="mb-4">
      <TriangleAlert className="h-4 w-4" />
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  )
}

// tiny stat card
function StatCard({ label, value, icon: Icon, tint }) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">{label}</p>
            <p className="text-3xl font-bold" style={{ color: tint }}>{value}</p>
          </div>
          <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ backgroundColor: `${tint}22` }}>
            <Icon className="h-6 w-6" style={{ color: tint }} />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// practice module card
function ModuleCard({ icon: Icon, name, lastScore, testsCompleted, color, href }) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-3">
            <div className={`w-10 h-10 ${color} rounded-lg flex items-center justify-center`}>
              <Icon className="h-5 w-5 text-white" />
            </div>
            <div>
              <h3 className="font-semibold">{name}</h3>
              <p className="text-sm text-gray-600">Last: {Number(lastScore || 0).toFixed(1)} | Tests: {testsCompleted}</p>
            </div>
          </div>
        </div>
        <Link href={href}>
          <Button className="w-full mt-3" size="sm">
            <Play className="h-4 w-4 mr-2" />
            Practice Now
          </Button>
        </Link>
      </CardContent>
    </Card>
  )
}

function RecentTestItem({ test }) {
  return (

    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
      <div className="flex-1">
        <h4 className="font-medium text-sm">{test.testTitle || test.type}</h4>
        <p className="text-xs text-gray-600">{new Date(test.createdAt).toLocaleDateString()}</p>
      </div>
      <div className="text-right">
        <Badge variant="secondary" className="mb-1">
          {Number(test.overall || 0).toFixed(1)}
        </Badge>
        <p className="text-xs text-gray-600 capitalize">{test.type}</p>
      </div>
    </div>
  )
}

// add-todo dialog (kept inline to stay single-file)
function AddTodoDialog({
  open, onOpenChange, onSubmit, busy,
  newTodo, setNewTodo, newPriority, setNewPriority, newCompleted, setNewCompleted
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New Task</DialogTitle>
          <DialogDescription>Add a new item to your study to-do list</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="todo">Task Description</Label>
            <Textarea id="todo" placeholder="Enter your study task..." value={newTodo} onChange={(e) => setNewTodo(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="priority">Priority</Label>
            <Select value={newPriority} onValueChange={setNewPriority}>
              <SelectTrigger id="priority"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="low">low</SelectItem>
                <SelectItem value="medium">medium</SelectItem>
                <SelectItem value="high">high</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox id="new-completed" checked={newCompleted} onCheckedChange={(v) => setNewCompleted(Boolean(v))} />
            <Label htmlFor="new-completed">Mark as complete</Label>
          </div>
          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button onClick={onSubmit} disabled={busy}>{busy ? "Adding..." : "Add Task"}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function TodoItem({
  item, onToggle, onDelete, onStartEdit,
  editingId, saveId, deleteId, editState
}) {
  const isEditing = editingId === item._id
  return (
    <div className={`flex items-start space-x-3 p-3 rounded-lg border ${item.completed ? "bg-gray-50 opacity-75" : "bg-white"}`}>
      <button
        onClick={() => onToggle(item)}
        className={`mt-0.5 w-4 h-4 rounded border-2 flex items-center justify-center ${item.completed ? "bg-green-500 border-green-500 text-white" : "border-gray-300 hover:border-green-400"}`}
      >
        {item.completed && <CheckSquare className="h-3 w-3" />}
      </button>

      <div className="flex-1">
        {isEditing ? (
          <div className="space-y-2">
            <Input value={editState.text} onChange={(e) => editState.setText(e.target.value)} className="text-sm" />
            <div>
              <Label htmlFor={`edit-priority-${item._id}`}>Priority</Label>
              <Select value={editState.priority} onValueChange={editState.setPriority}>
                <SelectTrigger id={`edit-priority-${item._id}`} className="w-[180px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">low</SelectItem>
                  <SelectItem value="medium">medium</SelectItem>
                  <SelectItem value="high">high</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox id={`edit-completed-${item._id}`} checked={editState.completed}
                onCheckedChange={(v) => editState.setCompleted(Boolean(v))} />
              <Label htmlFor={`edit-completed-${item._id}`}>Completed</Label>
            </div>
            <div className="flex space-x-2">
              <Button size="sm" onClick={() => editState.onSave(item._id)} disabled={saveId === item._id}>
                {saveId === item._id ? "Saving..." : "Save"}
              </Button>
              <Button size="sm" variant="outline" onClick={editState.onCancel}>Cancel</Button>
            </div>
          </div>
        ) : (
          <>
            <p className={`text-sm ${item.completed ? "line-through text-gray-500" : "text-gray-900"}`}>{item.text}</p>
            <div className="flex items-center space-x-2 mt-1">
              <Badge
                variant={item.priority === "high" ? "destructive" : item.priority === "medium" ? "default" : "secondary"}
                className="text-xs"
              >
                {item.priority}
              </Badge>
            </div>
          </>
        )}
      </div>

      {!isEditing && (
        <div className="flex space-x-1">
          <Button size="sm" variant="ghost" onClick={() => onStartEdit(item)} className="h-6 w-6 p-0">
            <Edit className="h-3 w-3" />
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-red-600 hover:text-red-700">
                <Trash2 className="h-3 w-3" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete task?</AlertDialogTitle>
                <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => onDelete(item._id)} className="bg-red-600 hover:bg-red-700" disabled={deleteId === item._id}>
                  {deleteId === item._id ? "Deleting..." : "Delete"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      )}
    </div>
  )
}

// ---------- page ----------

function DashboardPage() {
  const { user, isLoading } = useUser()
  const { toast } = useToast()
  const router = useRouter()

  const [examDate, setExamDate] = useState()
  const [errorMessage, setErrorMessage] = useState(null)

  // todo state
  const [newTodo, setNewTodo] = useState("")
  const [newPriority, setNewPriority] = useState("medium")
  const [newCompleted, setNewCompleted] = useState(false)
  const [isAddTodoOpen, setIsAddTodoOpen] = useState(false)
  const [isAdding, setIsAdding] = useState(false)
  const [editingTodo, setEditingTodo] = useState(null)
  const [editText, setEditText] = useState("")
  const [editPriority, setEditPriority] = useState("medium")
  const [editCompleted, setEditCompleted] = useState(false)
  const [savingId, setSavingId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  const { data: modules, error: modulesError } = useSWR("/modules", fetcher)
  const { data: todoItems = [], error: todosError, mutate: mutateTodos } = useSWR("/todo", fetcher)
  const { data: tests = [], error: historyError } = useSWR("/test-history", fetcher)

  const recentTests = useMemo(() => tests.slice(0, 4), [tests])

  const stats = useMemo(() => {
    if (!tests.length) return { currentBand: 0, testsCompleted: 0, studyStreak: 0 }
    const mean = tests.reduce((acc, t) => acc + (t.overall || 0), 0) / tests.length
    const dates = new Set(tests.map((t) => new Date(t.createdAt).toDateString()))
    let streak = 0
    const d = new Date()
    while (dates.has(d.toDateString())) { streak += 1; d.setDate(d.getDate() - 1) }
    return { currentBand: Number(mean.toFixed(1)), testsCompleted: tests.length, studyStreak: streak }
  }, [tests])

  const [showPro, setShowPro] = useState(false)

  useEffect(() => {
    if (user && user.subscription !== "pro") {
      if (!sessionStorage.getItem("proModalShown")) {
        setShowPro(true)
        sessionStorage.setItem("proModalShown", "1")
      }
    }
  }, [user])

  const handleUpgradeClick = () => setShowPro(true)

  const handleMockTestClick = () => {
    if (user?.subscription === "pro") router.push("/mock-test")
    else setShowPro(true)
  }

  useEffect(() => {
    if (modulesError) {
      const msg = getErrorMessage(modulesError)
      setErrorMessage(msg)
      toast({ variant: "destructive", title: "Failed to load modules", description: msg })
    }
  }, [modulesError, toast])

  useEffect(() => {
    if (todosError) {
      const msg = getErrorMessage(todosError)
      setErrorMessage(msg)
      toast({ variant: "destructive", title: "Failed to load to-dos", description: msg })
    }
  }, [todosError, toast])

  useEffect(() => {
    if (historyError) {
      const msg = getErrorMessage(historyError)
      setErrorMessage(msg)
      toast({ variant: "destructive", title: "Failed to load history", description: msg })
    }
  }, [historyError, toast])

  useEffect(() => {
    if (modules && todoItems && tests) setErrorMessage(null)
  }, [modules, todoItems, tests])

  useEffect(() => {
    if (user?.examDate) setExamDate(new Date(user.examDate))
  }, [user])

  const daysUntilExam = useMemo(() => {
    if (!examDate) return null
    const diffDays = Math.ceil((examDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
    return diffDays > 0 ? diffDays : 0
  }, [examDate])
  const iconMap = { Headphones, BookOpen, PenTool, Mic, ListChecks }



  // ----- todos actions -----

  const addTodoItem = useCallback(async () => {
    if (!newTodo.trim()) return
    setIsAdding(true)
    try {
      const res = await api.post("/todo", { text: newTodo, priority: newPriority, completed: newCompleted })
      mutateTodos([...todoItems, res.data], false)
      setNewTodo(""); setNewPriority("medium"); setNewCompleted(false)
      setIsAddTodoOpen(false)
      toast({ title: "Task added" })
    } catch (e) {
      const msg = getErrorMessage(e)
      toast({ variant: "destructive", title: "Add failed", description: msg })
    } finally {
      setIsAdding(false)
    }
  }, [newTodo, newPriority, newCompleted, toast, mutateTodos, todoItems])

  const toggleTodoItem = useCallback(async (item) => {
    try {
      const res = await api.put(`/todo/${item._id}`, { completed: !item.completed })
      mutateTodos(todoItems.map((t) => (t._id === item._id ? res.data : t)), false)
    } catch (e) {
      const msg = getErrorMessage(e)
      toast({ variant: "destructive", title: "Update failed", description: msg })
    }
  }, [toast, mutateTodos, todoItems])

  const startEditingTodo = useCallback((item) => {
    setEditingTodo(item._id)
    setEditText(item.text)
    setEditPriority(item.priority)
    setEditCompleted(item.completed)
  }, [])

  const saveEditTodo = useCallback(async (id) => {
    setSavingId(id)
    try {
      const res = await api.put(`/todo/${id}`, { text: editText, priority: editPriority, completed: editCompleted })
      mutateTodos(todoItems.map((t) => (t._id === id ? res.data : t)), false)
      setEditingTodo(null); setEditText("")
      toast({ title: "Task updated" })
    } catch (e) {
      const msg = getErrorMessage(e)
      toast({ variant: "destructive", title: "Save failed", description: msg })
    } finally {
      setSavingId(null)
    }
  }, [editText, editPriority, editCompleted, toast, mutateTodos, todoItems])

  const deleteTodoItem = useCallback(async (id) => {
    setDeletingId(id)
    try {
      await api.delete(`/todo/${id}`)
      mutateTodos(todoItems.filter((i) => i._id !== id), false)
      toast({ title: "Task deleted" })
    } catch (e) {
      const msg = getErrorMessage(e)
      toast({ variant: "destructive", title: "Delete failed", description: msg })
    } finally {
      setDeletingId(null)
    }
  }, [toast, mutateTodos, todoItems])

  if (isLoading) return <LoadingScreen />

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <CommonHeader back={false} />

      <div className="container mx-auto px-4 py-8">
        <ErrorBanner message={errorMessage} />

        {/* Welcome */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Welcome back, {user?.firstName || "Student"}!</h1>
          <p className="text-gray-600">Continue your IELTS preparation journey. {stats.currentBand > 6.5 ? "You're doing great!" : "You need to work more!"}</p>
          {user?.subscription !== "pro" && (
            <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg flex items-center justify-between">
              <span className="text-sm text-yellow-800">Upgrade to Pro to unlock the full mock test and premium content.</span>
              <Button size="sm" onClick={handleUpgradeClick}>Upgrade to Pro</Button>
            </div>
          )}
          {examDate && (
            <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <div className="flex items-center space-x-2">
                <CalendarIcon className="h-5 w-5 text-blue-600" />
                <span className="font-semibold text-blue-900">
                  Exam Date: {examDate.toLocaleDateString()} ({daysUntilExam} days remaining)
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard label="Current Band" value={stats.currentBand} icon={TrendingUp} tint="#2563eb" />
          <StatCard label="Target Band" value={user?.targetBand ?? "-"} icon={Target} tint="#16a34a" />
          <StatCard label="Tests Completed" value={stats.testsCompleted} icon={BarChart3} tint="#7c3aed" />
          <StatCard label="Study Streak" value={`${stats.studyStreak} days`} icon={CalendarIcon} tint="#f59e0b" />
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Practice modules */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Practice Modules</CardTitle>
                <CardDescription>Continue practicing individual IELTS modules</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-4">
                  {(modules || []).map((m) => (
                    <ModuleCard key={m.name} {...m} icon={iconMap[m.icon]} />
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Quick actions */}
            <Card className="mt-6">
              <CardHeader><CardTitle>Quick Actions</CardTitle></CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-3 gap-4">
                  <Button
                    className="w-full h-16 text-left justify-start bg-transparent"
                    variant="outline"
                    onClick={handleMockTestClick}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <Clock className="h-5 w-5 text-blue-600" />
                      </div>
                      <div><div className="font-semibold">Full Mock Test</div></div>
                    </div>
                  </Button>
                  <Link href="/analytics">
                    <Button className="w-full h-16 text-left justify-start bg-transparent" variant="outline">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                          <BarChart3 className="h-5 w-5 text-green-600" />
                        </div>
                        <div><div className="font-semibold">View Analytics</div></div>
                      </div>
                    </Button>
                  </Link>
                  <Link href="/grammar">
                    <Button className="w-full h-16 text-left justify-start bg-transparent" variant="outline">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                          <BookOpen className="h-5 w-5 text-purple-600" />
                        </div>
                        <div><div className="font-semibold">Grammar Test</div></div>
                      </div>
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Exam calendar (summary) */}
            {examDate && (
              <Card>
                <CardHeader>
                  <CardTitle>Exam Calendar</CardTitle>
                  <CardDescription>Schedule your IELTS exam date</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                    <p className="text-sm font-medium text-blue-900">Exam scheduled for: {examDate.toLocaleDateString()}</p>
                    <p className="text-sm text-blue-700">{daysUntilExam} days remaining</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* To-do list */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Study To-Do List</CardTitle>
                    <CardDescription>Track your study goals</CardDescription>
                  </div>
                  <AddTodoDialog
                    open={isAddTodoOpen}
                    onOpenChange={setIsAddTodoOpen}
                    onSubmit={addTodoItem}
                    busy={isAdding}
                    newTodo={newTodo}
                    setNewTodo={setNewTodo}
                    newPriority={newPriority}
                    setNewPriority={setNewPriority}
                    newCompleted={newCompleted}
                    setNewCompleted={setNewCompleted}
                  />
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {todoItems.length === 0 ? (
                    <p className="text-sm text-gray-500">No todo yet</p>
                  ) : (
                    todoItems.map((item) => (
                      <TodoItem
                        key={item._id}
                        item={item}
                        onToggle={toggleTodoItem}
                        onDelete={deleteTodoItem}
                        onStartEdit={startEditingTodo}
                        editingId={editingTodo}
                        saveId={savingId}
                        deleteId={deletingId}
                        editState={{
                          text: editText, setText: setEditText,
                          priority: editPriority, setPriority: setEditPriority,
                          completed: editCompleted, setCompleted: setEditCompleted,
                          onSave: saveEditTodo,
                          onCancel: () => setEditingTodo(null),
                        }}
                      />
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Recent tests */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Tests</CardTitle>
                <CardDescription>Your latest practice sessions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recentTests.map((t, i) => <RecentTestItem key={i} test={t} />)}
                </div>
                <Link href="/history">
                  <Button variant="outline" className="w-full mt-4 bg-transparent">View All Tests</Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      <ProModal open={showPro} onOpenChange={setShowPro} />
    </div>
  )
}

export default function DashboardPageWrapper() {
  return <DashboardPage />
}
