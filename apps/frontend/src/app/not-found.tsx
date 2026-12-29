import Link from "next/link";
import { buttonClass } from "@/lib/ui";

// Our own "not found": Next's page turns white when the computer uses a light theme.
export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-title font-bold">Page not found</h1>
      <p className="text-body text-textGray">This page does not exist, or you cannot see it.</p>
      <Link href="/" className={buttonClass("white", 36)}>
        Go to Home
      </Link>
    </div>
  );
}
