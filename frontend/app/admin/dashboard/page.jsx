"use client"

import { useState } from "react"
import useSWR from "swr"

import { fetcher } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import { Users, BookOpen, TrendingUp, Search, Plus, LogOut, Award, Headphones, PenTool, Mic, ListChecks } from "lucide-react"

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import Link from "next/link"
import AdminHeader from "@/components/AdminHeader"

function AdminDashboardPage() {
  const [searchTerm, setSearchTerm] = useState("")

  const { data: statsData } = useSWR("/admin/stats", fetcher)
  const { data: usersData } = useSWR("/admin/users", fetcher)
  const { data: testCounts } = useSWR("/admin/tests", fetcher)

  const stats = [
    {
      title: "Total Users",
      value: String(statsData?.totalUsers || 0),
      icon: Users,
      color: "text-blue-600",
    },
    {
      title: "Active Users",
      value: String(statsData?.activeUsers || 0),
      icon: BookOpen,
      color: "text-green-600",
    },
    {
      title: "Avg. Band Score",
      value: Number(statsData?.averageBandScore || 0).toFixed(1),
      icon: TrendingUp,
      color: "text-purple-600",
    },
  ]

  const formattedUsers = (usersData || []).map((u) => ({
    name: `${u.firstName} ${u.lastName || ""}`.trim(),
    email: u.email,
    joinDate: u.createdAt?.split("T")[0],
    status: u.status || "Active",
  }))

  const filteredUsers = formattedUsers
    .filter(
      (u) =>
        u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .slice(0, 4)

  const testModules = [
    { name: "Listening Tests", key: "listening", icon: Headphones, color: "bg-blue-500" },
    { name: "Reading Tests", key: "reading", icon: BookOpen, color: "bg-green-500" },
    { name: "Writing Tests", key: "writing", icon: PenTool, color: "bg-purple-500" },
    { name: "Speaking Tests", key: "speaking", icon: Mic, color: "bg-orange-500" },

  ]

  const grammarModules = [{ name: "Grammar Questions", key: "grammar", icon: ListChecks, color: "bg-red-500" },]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <AdminHeader back={false} admin />

      <div className="container mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin Dashboard</h1>
          <p className="text-gray-600">Manage your IELTS platform, users, and content</p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {stats.map((stat, index) => {
            const Icon = stat.icon
            return (
              <Card key={index}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                      <p className="text-3xl font-bold">{stat.value}</p>
                    </div>
                    <div className={`w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center`}>
                      <Icon className={`h-6 w-6 ${stat.color}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Content Management */}
          <div className="lg:col-span-2 flex flex-col gap-10">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Test Content Management</CardTitle>
                    <CardDescription>Manage IELTS test modules and questions</CardDescription>
                  </div>
                  <Link href="/admin/content">
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Content
                    </Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-4">
                  {testModules.map((module, index) => {
                    const Icon = module.icon
                    return (
                      <Card key={index} className="hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center space-x-3">
                              <div className={`w-10 h-10 ${module.color} rounded-lg flex items-center justify-center`}>
                                <Icon className="h-5 w-5 text-white" />
                              </div>
                              <div>
                                <h3 className="font-semibold">{module.name}</h3>
                                <p className="text-sm text-gray-600">{testCounts?.[module.key] || 0} tests</p>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Grammar Test Management</CardTitle>
                    <CardDescription>Manage grammar questions</CardDescription>
                  </div>
                  <Link href="/admin/grammar">
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Question
                    </Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-4">
                  {grammarModules.map((module, index) => {
                    const Icon = module.icon
                    return (
                      <Card key={index} className="hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center space-x-3">
                              <div className={`w-10 h-10 ${module.color} rounded-lg flex items-center justify-center`}>
                                <Icon className="h-5 w-5 text-white" />
                              </div>
                              <div>
                                <h3 className="font-semibold">{module.name}</h3>
                                <p className="text-sm text-gray-600">{testCounts?.[module.key] || 0} tests</p>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* User Management */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Recent Users</CardTitle>
                <CardDescription>Latest user registrations</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 mb-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search users..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  {filteredUsers.map((user, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="text-xs">
                            {user.name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h4 className="font-medium text-sm">{user.name}</h4>
                          <p className="text-xs text-gray-600">{user.email}</p>
                          <p className="text-xs text-gray-500">{user.joinDate}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant={user.status === "Active" ? "default" : "secondary"} className="text-xs">
                          {user.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>

                <Link href="/admin/users">
                  <Button variant="outline" className="w-full mt-4 bg-transparent">
                    View All Users
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function AdminDashboardPageWrapper() {
  return (

    <AdminDashboardPage />

  )
}
