"use client"

import { useState, useEffect, useRef, useMemo } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import Link from "next/link"
import { format } from "date-fns"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"

import {
  User as UserIcon,
  Calendar as CalendarIcon,
  Target,
  Settings,
  Camera,
  Save,
  Loader2,
  Crown,
} from "lucide-react"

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

import { cn } from "@/lib/utils"
import { toast } from "@/hooks/use-toast"
import api from "@/lib/api"
import useUser from "@/hooks/use-user"
import LoadingScreen from "@/components/LoadingScreen"
import { profileSchema, serializeProfileData } from "./schema"
import CommonHeader from "@/components/CommonHeader"
import ProModal from "@/components/ProModal" // Make sure this path matches your project
import { startSubscription } from "@/lib/subscribe" // still available if you use it inside ProModal

/* ---------- Pricing helpers (optional: if you show any prices here later) ---------- */
const PRICES = {
  BDT: { proMonthly: 499, currency: "BDT", locale: "en-BD" },
  USD: { proMonthly: 4.99, currency: "USD", locale: "en-US" },
}

function formatMoney(amount, code) {
  const { currency, locale } = PRICES[code]
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "USD" ? 2 : 0,
  }).format(amount)
}

export default function ProfilePage() {
  const [isEditing, setIsEditing] = useState(false)
  const [proModalOpen, setProModalOpen] = useState(false)
  const { user, isLoading, mutate } = useUser()
  const [uploadingImage, setUploadingImage] = useState(false)
  const fileInputRef = useRef(null)

  const form = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      dateOfBirth: undefined,
      targetBand: "",
      examDate: undefined,
      studyGoals: "",
    },
  })

  // Allow any "Upgrade" button to open the Pro modal via a window event (clean decoupling)
  useEffect(() => {
    const open = () => setProModalOpen(true)
    window.addEventListener("OPEN_PRO_MODAL", open)
    return () => window.removeEventListener("OPEN_PRO_MODAL", open)
  }, [])

  useEffect(() => {
    if (user) {
      form.reset({
        firstName: user.firstName || "",
        lastName: user.lastName || "",
        email: user.email || "",
        phone: user.phone || "",
        dateOfBirth: user.dateOfBirth ? new Date(user.dateOfBirth) : undefined,
        targetBand: user.targetBand || "",
        examDate: user.examDate ? new Date(user.examDate) : undefined,
        studyGoals: user.studyGoals || "",
      })
    }
  }, [user, form])

  const onSubmit = async (data) => {
    try {
      await api.put("/user", serializeProfileData(data))
      toast({ title: "Profile Updated", description: "Your profile has been successfully updated." })
      mutate()
      setIsEditing(false)
    } catch {
      toast({ title: "Error", description: "Failed to update profile.", variant: "destructive" })
    }
  }

  const compressImage = (file) => {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement("canvas")
        const MAX_SIZE = 512
        const scale = Math.min(1, MAX_SIZE / Math.max(img.width, img.height))
        canvas.width = img.width * scale
        canvas.height = img.height * scale
        const ctx = canvas.getContext("2d")
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(new File([blob], file.name, { type: file.type }))
            else reject(new Error("Compression failed"))
          },
          file.type,
          0.7
        )
      }
      img.onerror = reject
      img.src = URL.createObjectURL(file)
    })
  }

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingImage(true)
    try {
      const compressed = await compressImage(file)
      const formData = new FormData()
      formData.append("avatar", compressed)
      await api.post("/user/avatar", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      toast({ title: "Profile Image Updated", description: "Your profile picture has been updated." })
      mutate()
    } catch {
      toast({ title: "Error", description: "Failed to upload image.", variant: "destructive" })
    } finally {
      setUploadingImage(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  const handleCancelEdit = () => {
    if (user) {
      form.reset({
        firstName: user.firstName || "",
        lastName: user.lastName || "",
        email: user.email || "",
        phone: user.phone || "",
        dateOfBirth: user.dateOfBirth ? new Date(user.dateOfBirth) : undefined,
        targetBand: user.targetBand || "",
        examDate: user.examDate ? new Date(user.examDate) : undefined,
        studyGoals: user.studyGoals || "",
      })
    }
    setIsEditing(false)
  }

  if (isLoading) return <LoadingScreen />

  return (
    <div className="min-h-screen bg-gray-50">
      <CommonHeader />

      <div className="container mx-auto px-4 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Profile Settings</h1>
          <p className="text-gray-600">Manage your personal information and IELTS preparation goals</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left column: Profile Overview + Subscription */}
          <div className="lg:col-span-1 space-y-6">
            {/* Profile Overview */}
            <Card>
              <CardContent className="p-6 text-center relative">
                <div className="relative inline-block mb-4">
                  <Avatar className="w-24 h-24">
                    {user?.avatar && <AvatarImage src={user.avatar} />}
                    <AvatarFallback className="text-2xl">
                      {user?.firstName?.[0]}
                      {user?.lastName?.[0]}
                    </AvatarFallback>
                  </Avatar>
                  {uploadingImage && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full">
                      <Loader2 className="h-6 w-6 animate-spin text-white" />
                    </div>
                  )}
                  <Button
                    size="sm"
                    className="absolute -bottom-2 -right-2 rounded-full w-8 h-8 p-0"
                    variant="secondary"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingImage}
                    aria-label="Upload profile image"
                  >
                    {uploadingImage ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                  </Button>
                  <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageChange} className="hidden" />
                </div>

                <Badge
                  className="mb-4 absolute top-4 right-4"
                  variant={user?.subscription === "pro" ? "default" : "secondary"}
                >
                  {user?.subscription === "pro" ? "Pro User" : "Free User"}
                </Badge>

                <h3 className="text-xl font-semibold mb-1">
                  {form.watch("firstName")} {form.watch("lastName")}
                </h3>
                <p className="text-gray-600 mb-4">{form.watch("email")}</p>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Target Band Score</span>
                    <Badge variant="default">{form.watch("targetBand") || "—"}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Exam Date</span>
                    <span className="text-sm font-medium">
                      {form.watch("examDate") ? format(form.watch("examDate"), "MMM dd, yyyy") : "Not set"}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Subscription Section */}
            <SubscriptionSection user={user} mutate={mutate} />
          </div>

          {/* Right column: Profile Form */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Personal Information</CardTitle>
                    <CardDescription>Update your personal details and study preferences</CardDescription>
                  </div>
                  {!isEditing && (
                    <Button onClick={() => setIsEditing(true)}>
                      <Settings className="h-4 w-4 mr-2" />
                      Edit Profile
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    {/* Personal Information */}
                    <div className="space-y-4">
                      <div className="flex items-center space-x-2 mb-4">
                        <UserIcon className="h-5 w-5 text-gray-600" />
                        <h3 className="text-lg font-semibold">Personal Details</h3>
                      </div>

                      <div className="grid md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="firstName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>First Name</FormLabel>
                              <FormControl>
                                <Input {...field} disabled={!isEditing} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="lastName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Last Name</FormLabel>
                              <FormControl>
                                <Input {...field} disabled={!isEditing} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <div className="grid md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="email"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Email Address</FormLabel>
                              <FormControl>
                                <Input {...field} disabled={!isEditing} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="phone"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Phone Number</FormLabel>
                              <FormControl>
                                <Input {...field} disabled={!isEditing} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name="dateOfBirth"
                        render={({ field }) => (
                          <FormItem className="flex flex-col">
                            <FormLabel>Date of Birth</FormLabel>
                            <Popover>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <Button
                                    variant="outline"
                                    disabled={!isEditing}
                                    className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}
                                  >
                                    {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}
                                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                  </Button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0" align="start">
                                <Calendar
                                  mode="single"
                                  selected={field.value}
                                  onSelect={field.onChange}
                                  disabled={(date) => date > new Date() || date < new Date("1900-01-01")}
                                  initialFocus
                                />
                              </PopoverContent>
                            </Popover>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <Separator />

                    {/* IELTS Goals */}
                    <div className="space-y-4">
                      <div className="flex items-center space-x-2 mb-4">
                        <Target className="h-5 w-5 text-gray-600" />
                        <h3 className="text-lg font-semibold">IELTS Goals & Preparation</h3>
                      </div>

                      <div className="grid md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="targetBand"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Target Band Score</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value} disabled={!isEditing}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select target band score" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {["6.0", "6.5", "7.0", "7.5", "8.0", "8.5", "9.0"].map((b) => (
                                    <SelectItem key={b} value={b}>
                                      {b}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="examDate"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Planned Exam Date</FormLabel>
                              <Popover>
                                <PopoverTrigger asChild>
                                  <FormControl>
                                    <Button
                                      variant="outline"
                                      disabled={!isEditing}
                                      className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}
                                    >
                                      {field.value ? format(field.value, "PPP") : <span>Pick exam date</span>}
                                      <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                    </Button>
                                  </FormControl>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="start">
                                  <Calendar
                                    mode="single"
                                    selected={field.value}
                                    onSelect={field.onChange}
                                    disabled={(date) => date < new Date()}
                                    initialFocus
                                  />
                                </PopoverContent>
                              </Popover>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name="studyGoals"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Study Goals & Focus Areas</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="Describe your study goals, focus areas, and what you want to achieve..."
                                className="min-h-[100px]"
                                disabled={!isEditing}
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    {/* Action Buttons */}
                    {isEditing && (
                      <div className="flex justify-end space-x-2 pt-4">
                        <Button type="button" variant="outline" onClick={handleCancelEdit}>
                          Cancel
                        </Button>
                        <Button type="submit">
                          <Save className="h-4 w-4 mr-2" />
                          Save Changes
                        </Button>
                      </div>
                    )}
                  </form>
                </Form>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Pro Upgrade Modal (opens when "Upgrade to Pro" is clicked) */}
      <ProModal open={proModalOpen} onOpenChange={setProModalOpen} />
    </div>
  )
}

/* ===================== Subscription Section ===================== */

function SubscriptionSection({ user, mutate }) {
  const [busy, setBusy] = useState(null)

  const isPro = user?.subscription === "pro"
  const nextBillingDate = user?.subscriptionExpiresAt ? new Date(user.subscriptionExpiresAt) : null

  const handleCancel = async () => {
    setBusy("cancel")
    try {
      await api.post("/subscription/cancel")
      toast({ title: "Subscription Cancelled", description: "You are now on the free plan." })
      mutate()
    } catch {
      toast({ title: "Error", description: "Could not cancel subscription.", variant: "destructive" })
    } finally {
      setBusy(null)
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Crown className="h-4 w-4 text-primary" />
              Subscription
            </CardTitle>
            <CardDescription>Manage your plan</CardDescription>
          </div>
          <Badge variant={isPro ? "default" : "secondary"}>{isPro ? "Pro" : "Free"}</Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="rounded-xl border bg-muted/30 p-3 text-sm">
          <div className="flex items-center justify-between">
            <div className="font-medium">{isPro ? "IELTS Pro" : "Free"}</div>
            <div className="text-xs text-muted-foreground capitalize">Status: {isPro ? "active" : "inactive"}</div>
          </div>

          <div className="mt-2 text-xs text-muted-foreground">
            {isPro ? (
              nextBillingDate ? (
                <>Next billing date: {format(nextBillingDate, "PPP")}.</>
              ) : (
                <>Active (next billing date not available).</>
              )
            ) : (
              <>You’re on the free plan.</>
            )}
          </div>
        </div>

        {/* Actions */}
        {!isPro ? (
          <Button
            className="w-full"
            onClick={() => window.dispatchEvent(new CustomEvent("OPEN_PRO_MODAL"))}
          >
            Upgrade to Pro
          </Button>
        ) : (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button className="w-full" variant="outline" disabled={busy === "cancel"}>
                {busy === "cancel" ? (
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" /> Cancelling…
                  </span>
                ) : (
                  "Cancel subscription"
                )}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Cancel Pro subscription?</AlertDialogTitle>
                <AlertDialogDescription>
                  You’ll keep access until the end of your current period
                  {nextBillingDate ? ` (${format(nextBillingDate, "PPP")})` : ""}. You can re-upgrade anytime.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep Pro</AlertDialogCancel>
                <AlertDialogAction onClick={handleCancel}>Confirm Cancel</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </CardContent>
    </Card>
  )
}
