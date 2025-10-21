"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

import { useRouter } from "next/navigation";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { LogOut, Award, ArrowLeft } from "lucide-react"

function AdminHeader({ back = true, admin = false }) {

  const router = useRouter();
  return (
    <header className="bg-white border-b">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Award className="h-8 w-8 text-blue-600" />
          <span className="text-2xl font-bold text-gray-900">IELTS Master</span>
          <Badge variant="secondary">Admin</Badge>
        </div>
        {back && (

          <Link href="/admin/dashboard">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />Back to Dashboard
            </Button>
          </Link>
        )}
        {admin && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" className="rounded-full">
                <Avatar className="cursor-pointer">
                  <AvatarFallback>AD</AvatarFallback>
                </Avatar>
              </button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => router.push("/admin/logout")}>
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

        )}

      </div>
    </header>
  )
}

export default AdminHeader

