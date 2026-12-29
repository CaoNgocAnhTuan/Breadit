import PageHeader from "@/components/PageHeader";
import Link from "next/link";

export default function SettingsPage() {
  return (
    <div className="min-h-screen">
      <PageHeader title="Settings" back="/" />
      <div className="divide-y divide-borderGray text-body">
        <Link href="/settings/blocked" className="flex items-center justify-between px-4 py-3 hover:bg-white/5">
          <span className="font-bold">Blocked accounts</span>
          <span className="text-title text-textGray" aria-hidden>
            ›
          </span>
        </Link>
        <Link href="/" className="block px-4 py-3 text-textGray hover:text-white">
          ← Back to home
        </Link>
      </div>
    </div>
  );
}
