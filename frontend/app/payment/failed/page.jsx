"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle } from "lucide-react";
import CommonHeader from "@/components/CommonHeader";
import { useState } from "react";
import ProModal from "@/components/ProModal";
import { ArrowLeft } from "lucide-react"
export default function PaymentFailed() {
  const [subscriptionModal, setSubscriptionModal] = useState(false)
  return (
    <div className="flex min-h-screen flex-col">
      {/* Reuse your CommonHeader for consistency */}
      <CommonHeader back={false} />

      <main className="flex flex-1 items-center justify-center p-6">
        <Card className="w-full max-w-md shadow-lg rounded-2xl border">
          <CardHeader className="flex flex-col items-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
              <AlertTriangle className="h-10 w-10 text-red-600" />
            </div>
            <CardTitle className="mt-4 text-2xl font-bold text-gray-900">
              Payment Failed
            </CardTitle>
          </CardHeader>

          <CardContent className="text-center">
            <p className="text-muted-foreground mb-6">
              Something went wrong with your payment. Please try again or
              contact support if the issue continues.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link href="/dashboard" className="w-full sm:w-auto">
                <Button variant="outline" className="w-full">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Dashboard
                </Button>
              </Link>
              <div className="w-full sm:w-auto">
                <Button onClick={() => setSubscriptionModal(true)} className="w-full">Try Again</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>

      <ProModal onOpenChange={setSubscriptionModal} open={subscriptionModal} />
    </div>
  );
}
