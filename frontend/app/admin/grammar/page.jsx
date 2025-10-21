"use client"

import { useState } from "react"
import useSWR from "swr"
import { useForm } from "react-hook-form"
import api, { fetcher } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Plus, Edit, Trash2 } from "lucide-react"
import { toast } from "react-hot-toast"
import AdminHeader from "@/components/AdminHeader"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

export default function AdminGrammarPage() {
  const empty = { question: "", options: ["", "", "", ""], correct: 0, explanation: "", category: "" }

  const { data: questions, error: fetchError, isLoading, mutate } = useSWR("/grammar/all", fetcher)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState("")
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState("all")
  const { register, handleSubmit, reset, watch, setValue } = useForm({ defaultValues: empty })

  const openAdd = () => {
    reset(empty)
    setEditing(null)
    setOpen(true)
    setError("")
  }

  const openEdit = (q) => {
    reset(q)
    setEditing(q._id)
    setOpen(true)
    setError("")
  }

  const onSubmit = handleSubmit(async (data) => {
    setError("")
    try {
      if (editing) {
        const { _id, __v, updatedAt, createdAt, ...editData } = data
        await api.put(`/grammar/${editing}`, editData)
      }
      else {
        await api.post("/grammar", data)
      }
      toast.success("Saved")
      setOpen(false)
      mutate()
    } catch (e) {
      setError(e.response?.data?.message || "Failed to save question")
    }
  })


  const [deletingId, setDeletingId] = useState(null)

  async function handleDelete(id) {
    setDeletingId(id)
    try {
      await api.delete(`/grammar/${id}`)
      await mutate()
      toast.success("Question deleted")
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to delete question")
    } finally {
      setDeletingId(null)
    }
  }


  const opts = watch("options")
  const categories = Array.from(new Set((questions || []).map((q) => q.category).filter(Boolean)))

  const filtered = (questions || []).filter(
    (q) =>
      q.question.toLowerCase().includes(search.toLowerCase()) &&
      (category == 'all' || q.category === category)
  )


  return (
    <div className="min-h-screen bg-gray-50">
      <AdminHeader />
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Grammar Questions</h1>
            <p className="text-gray-600">Manage grammar practice questions</p>
          </div>
          <Button onClick={openAdd} size="lg" className="shadow-lg">
            <Plus className="h-4 w-4 mr-2" /> Add Question
          </Button>
        </div>

        {fetchError && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>
              {fetchError.response?.data?.message || "Failed to load questions"}
            </AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {!isLoading && questions && questions.length > 0 && (
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <Input
              placeholder="Search questions"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="md:w-1/2"
            />

            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="md:w-1/4">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c} value={String(c)}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>


          </div>
        )}

        {isLoading ? (
          <p>Loading...</p>
        ) : !questions || questions.length === 0 ? (
          <p>No questions found.</p>
        ) : filtered.length === 0 ? (
          <p>No questions match the filters.</p>
        ) : (
          <div className="grid gap-6">
            {filtered.map((q) => (
              <Card key={q._id}>
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between mb-2">
                    <p className="font-medium">{q.question}</p>
                    <div className="space-x-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(q)}>
                        <Edit className="h-4 w-4" />
                      </Button>

                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="destructive" size="sm" >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This action cannot be undone. This will permanently delete.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel disabled={deletingId === q._id}>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDelete(q._id)}
                              disabled={deletingId === q._id}
                              className="bg-red-600 hover:bg-red-700"
                            >
                              {deletingId === q._id ? "Deleting..." : "Delete"}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>

                    </div>
                  </div>
                  <ul className="list-disc pl-5 space-y-1 text-sm">
                    {q.options.map((o, i) => (
                      <li key={i} className={i === q.correct ? "font-semibold" : ""}>{o}</li>
                    ))}
                  </ul>
                  <p className="mt-2 text-sm">Explanation: {q.explanation}</p>
                  <p className="mt-1 text-xs text-gray-600">Category: {q.category}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Dialog open={open} onOpenChange={setOpen} >
          <DialogContent className="max-w-lg max-h-[95vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editing ? "Edit" : "Add"} Question</DialogTitle>
              <DialogDescription>
                {editing
                  ? "Modify the selected grammar question"
                  : "Create a new grammar question"}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="question">Question</Label>
                <Input id="question" {...register("question", { required: true })} />
              </div>
              {opts.map((_, idx) => (
                <div key={idx} className="space-y-2">
                  <Label htmlFor={`option-${idx}`}>Option {idx + 1}</Label>
                  <Input
                    id={`option-${idx}`}
                    {...register(`options.${idx}`, { required: true })}
                  />
                </div>
              ))}
              <input
                type="hidden"
                {...register("correct", { valueAsNumber: true, required: true })}
              />
              <div className="space-y-2">
                <Label htmlFor="correct">Correct Answer</Label>
                <Select
                  value={watch("correct").toString()}
                  onValueChange={(val) => setValue("correct", parseInt(val))}
                >
                  <SelectTrigger id="correct">
                    <SelectValue placeholder="Select correct answer" />
                  </SelectTrigger>
                  <SelectContent>
                    {opts.map((opt, idx) => (
                      <SelectItem key={idx} value={String(idx)}>
                        {opt || `Option ${idx + 1}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="explanation">Explanation</Label>
                <Textarea
                  id="explanation"
                  {...register("explanation", { required: true })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Input id="category" {...register("category", { required: true })} />
              </div>
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">{editing ? "Save" : "Add"}</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
