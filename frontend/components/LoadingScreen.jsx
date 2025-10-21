import { cn } from "@/lib/utils";

export default function LoadingScreen({ message = "Loading...", fullscreen = true }) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center",
        fullscreen ? "fixed inset-0 z-50 bg-white" : "p-8"
      )}
    >
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
      {message && <p className="mt-4 text-sm text-gray-600">{message}</p>}
    </div>
  );
}
