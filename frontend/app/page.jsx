import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Award, BookOpen, Headphones, PenTool, Mic, Star, ArrowRight, Play } from "lucide-react"
import { getCookie } from "cookies-next"
import { cookies } from "next/headers"

export default async function HomePage() {
  const userAuth = await getCookie('auth', { cookies })

  console.log(userAuth)

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Award className="h-8 w-8 text-blue-600" />
            <span className="text-2xl font-bold text-gray-900">IELTS Master</span>
          </div>
          <nav className="hidden md:flex items-center space-x-6">
            <Link href="#features" className="text-gray-600 hover:text-blue-600 transition-colors">
              Features
            </Link>
            <Link href="#testimonials" className="text-gray-600 hover:text-blue-600 transition-colors">
              Testimonials
            </Link>

          </nav>
          <div className="flex items-center space-x-4">
            {userAuth ? (
              <Link href="/dashboard">
                <Button>Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="outline">Login</Button>
                </Link>
                <Link href="/signup">
                  <Button>Get Started</Button>
                </Link>
              </>
            )}

          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto text-center">
          <div className="max-w-4xl mx-auto">
            <Badge className="mb-4 bg-blue-100 text-blue-800 border-blue-200">🎯 AI-Powered IELTS Preparation</Badge>
            <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6 leading-tight">
              Master IELTS with
              <span className="text-blue-600 block">Smart Practice</span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
              Get personalized feedback, track your progress, and achieve your target band score with our comprehensive
              IELTS preparation platform.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/signup">
                <Button size="lg" className="px-8 py-3 text-lg">
                  Start Free Trial
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link href="/mock-test">
                <Button size="lg" variant="outline" className="px-8 py-3 text-lg bg-transparent">
                  <Play className="mr-2 h-5 w-5" />
                  Try Mock Test
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-4 bg-white">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Everything You Need to Succeed</h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Comprehensive tools and resources designed to help you achieve your target IELTS band score.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <Card className="text-center hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Headphones className="h-6 w-6 text-blue-600" />
                </div>
                <CardTitle>Listening Practice</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Interactive listening exercises with authentic audio materials and instant feedback.
                </p>
              </CardContent>
            </Card>

            <Card className="text-center hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <BookOpen className="h-6 w-6 text-green-600" />
                </div>
                <CardTitle>Reading Comprehension</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Diverse reading passages with various question types to improve your comprehension skills.
                </p>
              </CardContent>
            </Card>

            <Card className="text-center hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <PenTool className="h-6 w-6 text-purple-600" />
                </div>
                <CardTitle>Writing Tasks</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Task 1 and Task 2 practice with AI-powered feedback and band score predictions.
                </p>
              </CardContent>
            </Card>

            <Card className="text-center hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Mic className="h-6 w-6 text-orange-600" />
                </div>
                <CardTitle>Speaking Practice</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Record your responses and get detailed feedback on pronunciation and fluency.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 px-4 bg-blue-600 text-white">
        <div className="container mx-auto">
          <div className="grid md:grid-cols-3 gap-8 text-center">
            <div>
              <div className="text-4xl font-bold mb-2">50,000+</div>
              <div className="text-blue-100">Students Trained</div>
            </div>
            <div>
              <div className="text-4xl font-bold mb-2">8.5</div>
              <div className="text-blue-100">Average Band Score</div>
            </div>
            <div>
              <div className="text-4xl font-bold mb-2">95%</div>
              <div className="text-blue-100">Success Rate</div>
            </div>
          </div>
        </div>
      </section>

      {/* Professional Sections */}
      <section className="py-20 px-4 bg-white">
        <div className="container mx-auto grid md:grid-cols-2 gap-8 items-center">
          <img
            src="https://images.pexels.com/photos/3184325/pexels-photo-3184325.jpeg"
            alt="Expert Tutors"
            className="rounded-lg shadow-md"
          />
          <div>
            <h2 className="text-3xl font-bold mb-4">Learn from Experts</h2>
            <p className="text-gray-600 mb-4">
              Experienced IELTS instructors and AI-powered feedback guide you every step of the way.
            </p>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 bg-gray-50">
        <div className="container mx-auto grid md:grid-cols-2 gap-8 items-center">
          <div>
            <h2 className="text-3xl font-bold mb-4">Flexible Study Plans</h2>
            <p className="text-gray-600 mb-4">
              Access practice materials anytime, anywhere, and fit your study around your schedule.
            </p>
          </div>
          <img
            src="https://images.pexels.com/photos/3861964/pexels-photo-3861964.jpeg"
            alt="Flexible Learning"
            className="rounded-lg shadow-md"
          />
        </div>
      </section>

      {/* Testimonials Section */}
      <section id="testimonials" className="py-20 px-4 bg-gray-50">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">What Our Students Say</h2>
            <p className="text-xl text-gray-600">Real success stories from IELTS Master students</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-5 w-5 text-yellow-400 fill-current" />
                  ))}
                </div>
                <p className="text-gray-600 mb-4">
                  "IELTS Master helped me improve from 6.5 to 8.0 in just 2 months. The AI feedback was incredibly
                  detailed and helpful."
                </p>
                <div className="flex items-center">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                    <span className="text-blue-600 font-semibold">S</span>
                  </div>
                  <div>
                    <div className="font-semibold">Sarah Chen</div>
                    <div className="text-sm text-gray-500">Band Score: 8.0</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-5 w-5 text-yellow-400 fill-current" />
                  ))}
                </div>
                <p className="text-gray-600 mb-4">
                  "The mock tests were exactly like the real exam. I felt completely prepared and confident on test
                  day."
                </p>
                <div className="flex items-center">
                  <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center mr-3">
                    <span className="text-green-600 font-semibold">M</span>
                  </div>
                  <div>
                    <div className="font-semibold">Mohammed Ali</div>
                    <div className="text-sm text-gray-500">Band Score: 7.5</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-5 w-5 text-yellow-400 fill-current" />
                  ))}
                </div>
                <p className="text-gray-600 mb-4">
                  "The writing feedback was amazing. It helped me understand exactly what examiners look for in
                  high-scoring essays."
                </p>
                <div className="flex items-center">
                  <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center mr-3">
                    <span className="text-purple-600 font-semibold">P</span>
                  </div>
                  <div>
                    <div className="font-semibold">Priya Sharma</div>
                    <div className="text-sm text-gray-500">Band Score: 8.5</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-gradient-to-r from-blue-600 to-indigo-700 text-white">
        <div className="container mx-auto text-center">
          <h2 className="text-4xl font-bold mb-4">Ready to Achieve Your Target Band Score?</h2>
          <p className="text-xl mb-8 text-blue-100">
            Join thousands of successful IELTS candidates who chose IELTS Master
          </p>
          <Link href="/signup">
            <Button size="lg" className="bg-white text-blue-600 hover:bg-gray-100 px-8 py-3 text-lg">
              Start Your Journey Today
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12 px-4">
        <div className="container mx-auto">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <Award className="h-6 w-6 text-blue-400" />
                <span className="text-xl font-bold">IELTS Master</span>
              </div>
              <p className="text-gray-400">Your trusted partner for IELTS success with AI-powered preparation tools.</p>
            </div>
            <div></div>
            <div>
              <h3 className="font-semibold mb-4">Practice</h3>
              <ul className="space-y-2 text-gray-400">
                <li>
                  <Link href="/practice/listening" className="hover:text-white">
                    Listening
                  </Link>
                </li>
                <li>
                  <Link href="/practice/reading" className="hover:text-white">
                    Reading
                  </Link>
                </li>
                <li>
                  <Link href="/practice/writing" className="hover:text-white">
                    Writing
                  </Link>
                </li>
                <li>
                  <Link href="/practice/speaking" className="hover:text-white">
                    Speaking
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Resources</h3>
              <ul className="space-y-2 text-gray-400">
                <li>
                  <Link href="/mock-test" className="hover:text-white">
                    Mock Tests
                  </Link>
                </li>
                <li>
                  <Link href="/analytics" className="hover:text-white">
                    Analytics
                  </Link>
                </li>
                <li>
                  <Link href="/grammar" className="hover:text-white">
                    Grammar
                  </Link>
                </li>
                <li>
                  <Link href="/history" className="hover:text-white">
                    Test History
                  </Link>
                </li>
              </ul>
            </div>

          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2024 IELTS Master. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
