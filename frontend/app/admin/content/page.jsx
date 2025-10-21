"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import api from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  ArrowLeft, Award, Plus, Edit, Trash2, Search, Filter, Upload, X, Clock,
  FileText, Mic, BookOpen, PenTool
} from "lucide-react"
import { toast } from "react-hot-toast"
import AdminHeader from "@/components/AdminHeader"

/* =========================
   Module metadata & helpers
   ========================= */
const MODULES = ["listening", "reading", "writing", "speaking"]

const TYPE_META = {
  listening: { icon: Mic, badge: "bg-blue-100 text-blue-800", title: "Listening" },
  reading: { icon: BookOpen, badge: "bg-green-100 text-green-800", title: "Reading" },
  writing: { icon: PenTool, badge: "bg-purple-100 text-purple-800", title: "Writing" },
  speaking: { icon: Mic, badge: "bg-orange-100 text-orange-800", title: "Speaking" },
}

const initialFormByType = {
  listening: { title: "", audio: null, timeLimit: "", accessLevel: "free", questions: [{ question: "", answer: "", options: [""] }] },
  reading: { title: "", paragraph: "", timeLimit: "", accessLevel: "free", questions: [{ question: "", answer: "", options: [""] }] },
  writing: { title: "", accessLevel: "free", questions: [{ question: "", timeLimit: "", minWords: "" }] },
  speaking: { title: "", timeLimit: "", accessLevel: "free", questions: [{ question: "" }] },
}

function typeOfItem(item) { return item?.type ?? "" }
function titleOfItem(item) {
  const d = item?.data || {}
  return d.title || d.audio || d.questions?.[0]?.question || ""
}
function toDateOnly(iso) { return iso ? iso.split("T")[0] : "" }

/* =========================
   Reusable editors
   ========================= */
function QuestionsEditor({ value, onChange, kind }) {
  // kind: "mcq" (listening/reading) | "speak" (speaking) | "write" (writing)
  const addQuestion = () => {
    if (kind === "mcq")
      return onChange([...(value || []), { question: "", answer: "", options: [""] }])
    if (kind === "write")
      return onChange([...(value || []), { question: "", timeLimit: "", minWords: "" }])
    onChange([...(value || []), { question: "" }])
  }
  const removeQuestion = (idx) => onChange(value.filter((_, i) => i !== idx))
  const updateQ = (idx, patch) => onChange(value.map((q, i) => (i === idx ? { ...q, ...patch } : q)))

  const addOption = (qi) => {
    const q = value[qi]; updateQ(qi, { options: [...(q.options || []), ""] })
  }
  const updateOption = (qi, oi, v) => {
    const q = value[qi]
    const opts = (q.options || []).map((o, j) => (j === oi ? v : o))
    updateQ(qi, { options: opts })
  }
  const removeOption = (qi, oi) => {
    const q = value[qi]
    const opts = (q.options || []).filter((_, j) => j !== oi)
    updateQ(qi, { options: opts })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Questions</h3>
        <Button type="button" variant="outline" onClick={addQuestion}>
          <Plus className="h-4 w-4 mr-2" /> Add Question
        </Button>
      </div>

      {(value || []).map((q, idx) => (
        <Card key={idx} className={`border-l-4 ${kind === "mcq" ? "border-l-blue-500" : "border-l-orange-500"}`}>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Question {idx + 1}</CardTitle>
              {(value || []).length > 1 && (
                <Button type="button" variant="ghost" size="sm"
                  onClick={() => removeQuestion(idx)}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50">
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label className="text-sm font-medium">Question Text</Label>
              <Textarea
                value={q.question}
                onChange={(e) => updateQ(idx, { question: e.target.value })}
                placeholder="Enter question..."
                className="min-h-[80px]"
              />
            </div>

            {kind === "mcq" && (
              <>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Correct Answer</Label>
                  <Input
                    value={q.answer}
                    onChange={(e) => updateQ(idx, { answer: e.target.value })}
                    placeholder="Enter the correct answer..."
                  />
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">Answer Options</Label>
                    <Button type="button" variant="outline" size="sm" onClick={() => addOption(idx)} className="text-xs">
                      <Plus className="h-3 w-3 mr-1" /> Add Option
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {(q.options || []).map((opt, oi) => (
                      <div key={oi} className="flex items-center space-x-2">
                        <div className="flex-shrink-0 w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-xs font-medium">
                          {String.fromCharCode(65 + oi)}
                        </div>
                        <Input
                          value={opt}
                          onChange={(e) => updateOption(idx, oi, e.target.value)}
                          placeholder={`Option ${String.fromCharCode(65 + oi)}`}
                          className="flex-1"
                        />
                        <Button type="button" variant="ghost" size="sm"
                          onClick={() => removeOption(idx, oi)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50">
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
            {kind === "write" && (
              <div className="grid grid-cols-2 gap-4">
                <NumberInput
                  label="Time Limit (minutes)"
                  value={q.timeLimit}
                  onChange={(v) => updateQ(idx, { timeLimit: v })}
                  id={`write-time-${idx}`}
                />
                <NumberInput
                  label="Minimum Words"
                  value={q.minWords}
                  onChange={(v) => updateQ(idx, { minWords: v })}
                  id={`write-words-${idx}`}
                />
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function ModuleForm({ module, form, setForm, uploading }) {
  const f = form[module]
  const set = (patch) => setForm((prev) => ({ ...prev, [module]: { ...prev[module], ...patch } }))

  const accessSelect = (
    <div className="mb-4">
      <Label className="text-sm font-medium">Access Level</Label>
      <Select value={f.accessLevel} onValueChange={(v) => set({ accessLevel: v })}>
        <SelectTrigger id={`${module}-access`}><SelectValue placeholder="Select" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="free">Free</SelectItem>
          <SelectItem value="pro">Pro</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )

  if (module === "listening") {
    return (
      <>
        {accessSelect}
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Upload className="h-5 w-5" /> Audio & Settings</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <LabeledInput label="Title" value={f.title} onChange={(v) => set({ title: v })} id="listening-title" />
            <div className="space-y-2">
              <Label htmlFor="listening-audio" className="text-sm font-medium">Audio File</Label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400">
                <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <Input id="listening-audio" type="file" accept="audio/*"
                  onChange={(e) => set({ audio: e.target.files?.[0] || null })}
                  className="max-w-xs mx-auto" />
                <p className="text-sm text-gray-500 mt-2">Upload MP3/WAV</p>
                {uploading && <p className="text-sm text-blue-600 mt-2">Uploading...</p>}
              </div>
            </div>
            <NumberInput label="Time Limit (minutes)" value={f.timeLimit} onChange={(v) => set({ timeLimit: v })} id="listening-timeLimit" />
          </CardContent>
        </Card>
        <QuestionsEditor
          kind="mcq"
          value={f.questions}
          onChange={(qs) => set({ questions: qs })}
        />
      </>
    )
  }

  if (module === "reading") {
    return (
      <>
        {accessSelect}
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5" /> Reading Passage</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <LabeledInput label="Title" value={f.title} onChange={(v) => set({ title: v })} id="reading-title" />
            <LabeledTextarea label="Reading Passage" value={f.paragraph} onChange={(v) => set({ paragraph: v })} id="reading-paragraph" rows={8} />
            <NumberInput label="Time Limit (minutes)" value={f.timeLimit} onChange={(v) => set({ timeLimit: v })} id="reading-timeLimit" />
          </CardContent>
        </Card>
        <QuestionsEditor
          kind="mcq"
          value={f.questions}
          onChange={(qs) => set({ questions: qs })}
        />
      </>
    )
  }

  if (module === "writing") {
    return (
      <>
        {accessSelect}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><PenTool className="h-5 w-5" /> Writing Practice Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <LabeledInput label="Title" value={f.title} onChange={(v) => set({ title: v })} id="writing-title" />
          </CardContent>
        </Card>
        <QuestionsEditor
          kind="write"
          value={f.questions}
          onChange={(qs) => set({ questions: qs })}
        />
      </>
    )
  }

  // speaking
  return (
    <>
      {accessSelect}
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Mic className="h-5 w-5" /> Speaking Task Settings</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <LabeledInput label="Title" value={f.title} onChange={(v) => set({ title: v })} id="speaking-title" />
          <NumberInput label="Time Limit (minutes)" value={f.timeLimit} onChange={(v) => set({ timeLimit: v })} id="speaking-timeLimit" />
        </CardContent>
      </Card>
      <QuestionsEditor
        kind="speak"
        value={f.questions}
        onChange={(qs) => set({ questions: qs })}
      />
    </>
  )
}

/* small labeled inputs */
function LabeledInput({ id, label, value, onChange, type = "text" }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-sm font-medium">{label}</Label>
      <Input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}
function NumberInput(props) { return <LabeledInput {...props} type="number" /> }
function LabeledTextarea({ id, label, value, onChange, rows = 4 }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-sm font-medium">{label}</Label>
      <Textarea id={id} value={value} onChange={(e) => onChange(e.target.value)} rows={rows} />
    </div>
  )
}

/* =========================
   Payload builders
   ========================= */
function sanitizeOptions(opts) { return (opts || []).map((o) => o.trim()).filter(Boolean) }

function buildPayload(module, data) {
  if (module === "listening") {
    const fd = new FormData()
    fd.append("title", data.title ?? "")
    fd.append("accessLevel", data.accessLevel || "free")
    if (data.audio) fd.append("audio", data.audio)
    if (data.timeLimit) fd.append("timeLimit", String(data.timeLimit))
    fd.append("questions", JSON.stringify((data.questions || []).map((q) => ({
      question: q.question, answer: q.answer, options: sanitizeOptions(q.options),
    }))))
    return { body: fd, headers: { "Content-Type": "multipart/form-data" } }
  }
  if (module === "reading") {
    return {
      body: {
        title: data.title,
        paragraph: data.paragraph,
        timeLimit: data.timeLimit ? Number(data.timeLimit) : undefined,
        accessLevel: data.accessLevel,
        questions: (data.questions || []).map((q) => ({
          question: q.question, answer: q.answer, options: sanitizeOptions(q.options),
        })),
      },
    }
  }
  if (module === "writing") {
    return {
      body: {
        title: data.title,
        accessLevel: data.accessLevel,
        questions: (data.questions || []).map((q) => ({
          question: q.question,
          timeLimit: q.timeLimit ? Number(q.timeLimit) : undefined,
          minWords: q.minWords ? Number(q.minWords) : undefined,
        })),
      },
    }
  }
  // speaking
  return {
    body: {
      title: data.title,
      timeLimit: data.timeLimit ? Number(data.timeLimit) : undefined,
      accessLevel: data.accessLevel,
      questions: (data.questions || []).map((q) => ({ question: q.question })),
    },
  }
}

/* =========================
   Page
   ========================= */
export default function AdminContentPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [filterType, setFilterType] = useState("all")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [currentModule, setCurrentModule] = useState("listening")
  const [form, setForm] = useState(initialFormByType)
  const [contentItems, setContentItems] = useState([])
  const [editingItem, setEditingItem] = useState(null)
  const [editForm, setEditForm] = useState(null)
  const [creating, setCreating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  // fetch existing
  useEffect(() => {
    (async () => {
      try {
        const res = await Promise.all(MODULES.map((m) => api.get(`/practice/${m}`)))
        const all = res.flatMap((r, idx) =>
          (r.data || []).map((item) => ({
            id: item._id, type: MODULES[idx], data: item, lastModified: toDateOnly(item.updatedAt),
          }))
        )
        setContentItems(all)
      } catch (e) { toast.error("Failed to load content") }
    })()
  }, [])

  // list filters
  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase()
    return contentItems.filter((item) => {
      const t = typeOfItem(item)
      const title = (titleOfItem(item) || "").toLowerCase()
      const matchesSearch = title.includes(q) || t.includes(q)
      const matchesType = filterType === "all" || t === filterType
      return matchesSearch && matchesType
    })
  }, [contentItems, searchTerm, filterType])

  /* CRUD */
  async function handleCreate() {
    const mod = currentModule
    const data = form[mod]
    setCreating(true)
    if (mod === "listening" && data.audio) setUploading(true)
    try {
      const { body, headers } = buildPayload(mod, data)
      const res = await api.post(`/practice/${mod}`, body, { headers })
      setContentItems((prev) => [...prev, {
        id: res.data._id, type: mod, data: res.data, lastModified: toDateOnly(res.data.updatedAt),
      }])
      setForm(initialFormByType)
      setIsAddDialogOpen(false)
      toast.success("Content created")
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to create content")
    } finally {
      setCreating(false); setUploading(false)
    }
  }

  function openEdit(item) {
    setEditingItem(item)
    const d = item.data
    if (item.type === "listening") {
      setEditForm({
        title: d.title, audio: d.audio, timeLimit: d.timeLimit ?? "", questions: d.questions?.map(q => ({
          question: q.question, answer: q.answer || "", options: q.options?.length ? q.options : [""],
        })) || []
      })
    } else if (item.type === "reading") {
      setEditForm({
        title: d.title, paragraph: d.paragraph, timeLimit: d.timeLimit ?? "",
        questions: d.questions?.map(q => ({ question: q.question, answer: q.answer || "", options: q.options?.length ? q.options : [""] })) || []
      })
    } else if (item.type === "writing") {
      setEditForm({
        title: d.title,
        questions: d.questions?.map(q => ({
          question: q.question,
          timeLimit: q.timeLimit ?? "",
          minWords: q.minWords ?? "",
        })) || [],
      })
    } else {
      setEditForm({ title: d.title, timeLimit: d.timeLimit ?? "", questions: d.questions?.map(q => ({ question: q.question })) || [] })
    }
  }

  async function handleSaveEdit() {
    if (!editingItem) return
    const mod = editingItem.type
    const data = editForm
    setSaving(true)
    if (mod === "listening" && data.audio instanceof File) setUploading(true)
    try {
      const { body, headers } = buildPayload(mod, data)
      const res = await api.put(`/practice/${mod}/${editingItem.id}`, body, { headers })
      setContentItems((prev) =>
        prev.map((i) => i.id === editingItem.id
          ? { ...i, data: res.data, lastModified: toDateOnly(res.data.updatedAt) }
          : i)
      )
      setEditingItem(null)
      toast.success("Content updated")
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to update content")
    } finally {
      setSaving(false); setUploading(false)
    }
  }

  async function handleDelete(id, type) {
    setDeletingId(id)
    try {
      await api.delete(`/practice/${type}/${id}`)
      setContentItems((prev) => prev.filter((i) => i.id !== id))
      toast.success("Content deleted")
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to delete content")
    } finally {
      setDeletingId(null)
    }
  }

  /* render */
  return (
    <div className="min-h-screen bg-gray-50">
      <AdminHeader />
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Content Management</h1>
            <p className="text-gray-600">Manage practice questions and exercises</p>
          </div>

          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button size="lg" className="shadow-lg"><Plus className="h-5 w-5 mr-2" />Create Content</Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader className="pb-6">
                <DialogTitle className="text-2xl">Create New Content</DialogTitle>
                <DialogDescription className="text-base">Create practice exercises for IELTS preparation</DialogDescription>
              </DialogHeader>

              <Tabs value={currentModule} onValueChange={setCurrentModule} className="w-full">
                <TabsList className="grid w-full grid-cols-4 mb-8">
                  {MODULES.map((m) => {
                    const Icon = TYPE_META[m].icon
                    return (
                      <TabsTrigger key={m} value={m} className="flex items-center gap-2">
                        <Icon className="h-4 w-4" /> {TYPE_META[m].title}
                      </TabsTrigger>
                    )
                  })}
                </TabsList>

                {MODULES.map((m) => (
                  <TabsContent value={m} key={m} className="space-y-6">
                    <ModuleForm module={m} form={form} setForm={setForm} uploading={uploading} />
                  </TabsContent>
                ))}
              </Tabs>

              <Separator className="my-6" />
              <div className="flex justify-end space-x-3">
                <Button variant="outline" onClick={() => setIsAddDialogOpen(false)} disabled={creating || uploading}>Cancel</Button>
                <Button onClick={handleCreate} disabled={creating || uploading} size="lg">
                  {uploading ? "Uploading..." : creating ? "Creating..." : "Create Content"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search content by question or type..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-full md:w-48">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  {MODULES.map((m) => <SelectItem key={m} value={m}>{TYPE_META[m].title}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* List */}
        <div className="space-y-4">
          {filtered.map((item) => {
            const t = typeOfItem(item)
            const { icon: Icon, badge, title } = TYPE_META[t] || {}
            return (
              <Card key={item.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        {Icon ? <Icon className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
                        <h3 className="font-semibold text-lg">{titleOfItem(item)}</h3>
                      </div>
                      <div className="flex items-center space-x-4 text-sm text-gray-600">
                        <Badge className={badge}>{title || t}</Badge>
                        {item.data?.questions && (
                          <span className="flex items-center gap-1">
                            <FileText className="h-3 w-3" /> {item.data.questions.length} questions
                          </span>
                        )}
                        {item.data?.timeLimit && (
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" /> {item.data.timeLimit} min
                          </span>
                        )}
                        <span>Updated: {item.lastModified}</span>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <Button size="sm" variant="outline" onClick={() => openEdit(item)}>
                        <Edit className="h-4 w-4 mr-1" /> Edit
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            disabled={deletingId === item.id}
                          >
                            <Trash2 className="h-4 w-4 mr-1" /> Delete
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This action cannot be undone. This will permanently delete "{titleOfItem(item)}".
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel disabled={deletingId === item.id}>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDelete(item.id, t)}
                              disabled={deletingId === item.id}
                              className="bg-red-600 hover:bg-red-700"
                            >
                              {deletingId === item.id ? "Deleting..." : "Delete"}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {filtered.length === 0 && (
          <Card className="mt-4">
            <CardContent className="p-12 text-center">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Search className="h-8 w-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No content found</h3>
              <p className="text-gray-600 mb-4">Try adjusting your search criteria or create new content.</p>
              <Button onClick={() => setIsAddDialogOpen(true)}><Plus className="h-4 w-4 mr-2" />Create Content</Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editingItem} onOpenChange={(o) => !o && setEditingItem(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader className="pb-6">
            <DialogTitle className="text-2xl flex items-center gap-2">
              {(() => {
                if (editingItem) {
                  const Icon = TYPE_META[typeOfItem(editingItem)]?.icon || FileText;
                  return <Icon className="h-5 w-5" />;
                }
                return <FileText className="h-5 w-5" />;
              })()}
              Edit {editingItem ? TYPE_META[typeOfItem(editingItem)]?.title || typeOfItem(editingItem) : ""} Content
            </DialogTitle>
            <DialogDescription className="text-base">Update the content details and questions</DialogDescription>
          </DialogHeader>

          {editingItem && editForm && (
            <>
              {/* Reuse ModuleForm & QuestionsEditor with editForm */}
              {typeOfItem(editingItem) === "listening" && (
                <>
                  <Card>
                    <CardHeader><CardTitle className="flex items-center gap-2"><Upload className="h-5 w-5" /> Audio & Settings</CardTitle></CardHeader>
                    <CardContent className="space-y-4">
                      <LabeledInput id="edit-title" label="Title" value={editForm.title} onChange={(v) => setEditForm({ ...editForm, title: v })} />
                      <div className="space-y-2">
                        <Label htmlFor="edit-audio" className="text-sm font-medium">Audio File</Label>
                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400">
                          <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                          <Input id="edit-audio" type="file" accept="audio/*"
                            onChange={(e) => setEditForm({ ...editForm, audio: e.target.files?.[0] || editForm.audio })}
                            className="max-w-xs mx-auto" />
                          {typeof editForm.audio === "string" && <p className="text-sm text-gray-500 mt-2">Current: {editForm.audio}</p>}
                          {uploading && <p className="text-sm text-blue-600 mt-2">Uploading...</p>}
                        </div>
                      </div>
                      <NumberInput id="edit-timeLimit" label="Time Limit (minutes)" value={editForm.timeLimit} onChange={(v) => setEditForm({ ...editForm, timeLimit: v })} />
                    </CardContent>
                  </Card>
                  <QuestionsEditor
                    kind="mcq"
                    value={editForm.questions}
                    onChange={(qs) => setEditForm({ ...editForm, questions: qs })}
                  />
                </>
              )}

              {typeOfItem(editingItem) === "reading" && (
                <>
                  <Card>
                    <CardHeader><CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5" /> Reading Passage</CardTitle></CardHeader>
                    <CardContent className="space-y-4">
                      <LabeledInput id="edit-title2" label="Title" value={editForm.title} onChange={(v) => setEditForm({ ...editForm, title: v })} />
                      <LabeledTextarea id="edit-paragraph2" label="Reading Passage" value={editForm.paragraph} onChange={(v) => setEditForm({ ...editForm, paragraph: v })} rows={8} />
                      <NumberInput id="edit-timeLimit2" label="Time Limit (minutes)" value={editForm.timeLimit} onChange={(v) => setEditForm({ ...editForm, timeLimit: v })} />
                    </CardContent>
                  </Card>
                  <QuestionsEditor
                    kind="mcq"
                    value={editForm.questions}
                    onChange={(qs) => setEditForm({ ...editForm, questions: qs })}
                  />
                </>
              )}

              {typeOfItem(editingItem) === "writing" && (
                <>
                  <Card>
                    <CardHeader><CardTitle className="flex items-center gap-2"><PenTool className="h-5 w-5" /> Writing Practice Settings</CardTitle></CardHeader>
                    <CardContent className="space-y-4">
                      <LabeledInput id="edit-title3" label="Title" value={editForm.title} onChange={(v) => setEditForm({ ...editForm, title: v })} />
                    </CardContent>
                  </Card>
                  <QuestionsEditor
                    kind="write"
                    value={editForm.questions}
                    onChange={(qs) => setEditForm({ ...editForm, questions: qs })}
                  />
                </>
              )}

              {typeOfItem(editingItem) === "speaking" && (
                <>
                  <Card>
                    <CardHeader><CardTitle className="flex items-center gap-2"><Mic className="h-5 w-5" /> Speaking Task Settings</CardTitle></CardHeader>
                    <CardContent className="space-y-4">
                      <LabeledInput id="edit-title4" label="Title" value={editForm.title} onChange={(v) => setEditForm({ ...editForm, title: v })} />
                      <NumberInput id="edit-timeLimit4" label="Time Limit (minutes)" value={editForm.timeLimit} onChange={(v) => setEditForm({ ...editForm, timeLimit: v })} />
                    </CardContent>
                  </Card>
                  <QuestionsEditor
                    kind="speak"
                    value={editForm.questions}
                    onChange={(qs) => setEditForm({ ...editForm, questions: qs })}
                  />
                </>
              )}
            </>
          )}

          <Separator className="my-6" />
          <div className="flex justify-end space-x-3">
            <Button variant="outline" onClick={() => setEditingItem(null)} disabled={saving || uploading}>Cancel</Button>
            <Button onClick={handleSaveEdit} disabled={saving || uploading} size="lg">
              {uploading ? "Uploading..." : saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
