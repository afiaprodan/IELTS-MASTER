import { Inter } from "next/font/google"
import "react-day-picker/style.css";
import "./globals.css"
import { Toaster } from "react-hot-toast"

const inter = Inter({ subsets: ["latin"] })

export const metadata = {
  title: "IELTS Master - AI-Powered IELTS Preparation",
  description:
    "Master IELTS with personalized AI feedback, comprehensive practice tests, and detailed analytics. Achieve your target band score with our smart preparation platform.",
  keywords: "IELTS, IELTS preparation, IELTS practice, IELTS test, English test, band score, AI feedback",
  authors: [{ name: "IELTS Master Team" }],
  creator: "IELTS Master",
  publisher: "IELTS Master",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL("https://ieltsmaster.com"),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "IELTS Master - AI-Powered IELTS Preparation",
    description: "Master IELTS with personalized AI feedback, comprehensive practice tests, and detailed analytics.",
    url: "https://ieltsmaster.com",
    siteName: "IELTS Master",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "IELTS Master - AI-Powered IELTS Preparation",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "IELTS Master - AI-Powered IELTS Preparation",
    description: "Master IELTS with personalized AI feedback, comprehensive practice tests, and detailed analytics.",
    images: ["/og-image.jpg"],
    creator: "@ieltsmaster",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: "your-google-verification-code",
    yandex: "your-yandex-verification-code",
  },
  generator: 'v0.dev'
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />

        <meta name="theme-color" content="#2563eb" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body className={inter.className} suppressHydrationWarning>
        {children}
        <Toaster position="top-right" />
      </body>
    </html>
  )
}
