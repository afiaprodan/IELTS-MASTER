"use client"
import { useState } from "react"
import { setCookie } from "cookies-next"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Award, Eye, EyeOff, Shield } from "lucide-react"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import api from "@/lib/api"
import { toast } from "react-hot-toast"

const schema = z.object({
    email: z.string().email(),
    password: z.string().min(6),
})

function AdminLoginPage() {
    const [showPassword, setShowPassword] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState("")
    const router = useRouter()

    const form = useForm({ resolver: zodResolver(schema), defaultValues: { email: "", password: "" } })

    const onSubmit = async (values) => {
        setIsLoading(true)
        setError("")
        try {
            const { data } = await api.post("/auth/login/admin", values)

            const expires = new Date();
            expires.setDate(expires.getDate() + 7);

            setCookie("admin_auth", data.token, { expires });
            toast.success("Admin login successful")
            router.push("/admin/dashboard")
        } catch (err) {
            const message = err.response?.data?.message || "Invalid admin credentials"
            setError(message)
            toast.error(message)
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center p-4">
            <div className="w-full max-w-md">
                <div className="text-center mb-8">
                    <Link href="/" className="inline-flex items-center space-x-2">
                        <Award className="h-8 w-8 text-blue-400" />
                        <span className="text-2xl font-bold text-white">IELTS Master</span>
                    </Link>
                    <div className="flex items-center justify-center space-x-2 mt-2">
                        <Shield className="h-5 w-5 text-blue-400" />
                        <span className="text-blue-400 font-medium">Admin Portal</span>
                    </div>
                </div>

                <Card className="border-0 shadow-2xl bg-white/95 backdrop-blur">
                    <CardHeader className="text-center">

                    </CardHeader>
                    <CardContent>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">


                            <div className="space-y-2">
                                <Label htmlFor="email">Admin Email</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="admin@ieltsmaster.com"
                                    {...form.register("email")}
                                />
                                {form.formState.errors.email && (
                                    <p className="text-sm text-red-500">
                                        {form.formState.errors.email.message}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="password">Password</Label>
                                <div className="relative">
                                    <Input
                                        id="password"
                                        type={showPassword ? "text" : "password"}
                                        placeholder="Enter admin password"
                                        {...form.register("password")}
                                    />
                                    {form.formState.errors.password && (
                                        <p className="text-sm text-red-500">
                                            {form.formState.errors.password.message}
                                        </p>
                                    )}
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                        onClick={() => setShowPassword(!showPassword)}
                                    >
                                        {showPassword ? (
                                            <EyeOff className="h-4 w-4 text-gray-400" />
                                        ) : (
                                            <Eye className="h-4 w-4 text-gray-400" />
                                        )}
                                    </Button>
                                </div>
                            </div>

                            {error && (
                                <Alert variant="destructive">
                                    <AlertDescription>{error}</AlertDescription>
                                </Alert>
                            )}

                            <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700" disabled={isLoading}>
                                {isLoading ? "Signing in..." : "Sign In to Admin Panel"}
                            </Button>
                        </form>

                        <div className="mt-6 text-center">
                            <p className="text-sm text-gray-600">
                                Not an admin?{" "}
                                <Link href="/login" className="text-blue-600 hover:underline">
                                    User login
                                </Link>
                            </p>
                        </div>


                    </CardContent>
                </Card>
            </div>
        </div>
    )
}

export default AdminLoginPage
