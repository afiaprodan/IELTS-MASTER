"use client"
import { useEffect, useState } from "react"
import Link from "next/link"
import { Award } from "lucide-react"
import api from "@/lib/api"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export default function VerifyEmailPage({ params }) {
  const { token } = params
  const [message, setMessage] = useState("Verifying...")

  useEffect(() => {
    const verify = async () => {
      try {
        await api.get(`/auth/verify-email/${token}`)
        setMessage("Email verified successfully")
      } catch (err) {
        const msg = err.response?.data?.message || "Verification failed"
        setMessage(msg)
      }
    }
    if (token) verify()
  }, [token])

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center space-x-2">
            <Award className="h-8 w-8 text-blue-600" />
            <span className="text-2xl font-bold text-gray-900">IELTS Master</span>
          </Link>
        </div>

        <Card className="border-0 shadow-lg">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">{message}</CardTitle>

          </CardHeader>
          <CardContent className="justify-center flex">

            <Link href={"/login"}>
              <Button type="submit" className="w-fit" >
                Go to login
              </Button>
            </Link>



          </CardContent>
        </Card>
      </div>
    </div>

  )
}
