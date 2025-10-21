"use client"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  ArrowLeft,
  Award,
  Clock,
  User as UserIcon,
  LogOut,
  Crown,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useRouter } from "next/navigation"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import useUser from "@/hooks/use-user"

function CommonHeader({
  timeLabel = null,
  showExit = false,
  back = true,
  pro = false, // default false
}) {
  const { user } = useUser()
  const initials = `${user?.firstName?.[0] || ""}${user?.lastName?.[0] || ""}`

  const router = useRouter()

  // check if user is pro from backend if not passed explicitly
  const isPro = pro || user?.subscription === "pro"

  return (
    <header className="bg-white border-b">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Award className="h-8 w-8 text-blue-600" />
          <span className="text-2xl font-bold text-gray-900">IELTS Master</span>
          {isPro && (
            <Badge className="flex items-center gap-1 bg-gradient-to-r from-yellow-400 to-yellow-600 text-white shadow-sm">
              <Crown className="h-3.5 w-3.5" />
              Pro
            </Badge>
          )}
        </div>

        <div className="flex items-center space-x-4">
          {back && (
            <Link href="/dashboard">
              <Button variant="outline">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
          )}

          {timeLabel && (
            <Badge variant="outline" className="flex items-center space-x-1">
              <Clock className="h-3 w-3" />
              <span>{timeLabel}</span>
            </Badge>
          )}

          {showExit && (
            <Link href="/dashboard">
              <Button variant="outline">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Exit
              </Button>
            </Link>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger>
              <Avatar className="cursor-pointer">
                {user?.avatar && <AvatarImage src={user.avatar} />}
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => router.push("/profile")}>
                <UserIcon className="h-4 w-4 mr-2" />
                Profile Settings
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                onSelect={() => {
                  sessionStorage.removeItem("proModalShown")
                  router.push("/logout")
                }}
              >
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}

export default CommonHeader
