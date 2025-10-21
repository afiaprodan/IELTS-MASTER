"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2 } from "lucide-react";
import CommonHeader from "@/components/CommonHeader";

export default function PaymentSuccess() {
  return (
    <div className="flex min-h-screen flex-col">
      {/* Reuse your CommonHeader for branding consistency */}
      <CommonHeader back={false} />

      <main className="flex flex-1 items-center justify-center p-6">
        <Card className="w-full max-w-md shadow-lg rounded-2xl border">
          <CardHeader className="flex flex-col items-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
              <CheckCircle2 className="h-10 w-10 text-green-600" />
            </div>
            <CardTitle className="mt-4 text-2xl font-bold text-gray-900">
              Payment Successful
            </CardTitle>
          </CardHeader>

          <CardContent className="text-center">
            <p className="text-muted-foreground mb-6">
              Your payment was processed successfully. You now have access to
              premium features.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">

              <Link href="/dashboard" className="w-full sm:w-auto">
                <Button variant="outline" className="w-full">
                  Start Practicing
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
