import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/session";
import Logout from "@/components/Logout";
import Image from "@/components/Image";

// Below xl the sidebar is a 64px column of icons; title and aria-label give each link its name.
const navLink = "flex justify-center xl:justify-start p-2 xl:p-3 rounded hover:bg-[#181818]";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  
  if (!session || session.user.role !== "ADMIN") {
    redirect("/");
  }

  return (
    <div className="flex h-screen bg-black text-white">
      {/* Admin Sidebar */}
      <div className="w-16 xl:w-64 shrink-0 border-r border-borderGray px-2 py-4 xl:px-4 flex flex-col gap-6">
        <div className="flex items-center justify-center xl:justify-start gap-2 mb-4">
          <span className="text-2xl">🛡️</span>
          <h1 className="hidden xl:block text-xl font-bold text-red-400">Admin</h1>
        </div>

        <nav className="flex flex-col gap-2 flex-1">
          <Link href="/admin-console/users" title="Manage Users" aria-label="Manage Users" className={navLink}>
            <Image path="icons/profile.svg" alt="" w={24} h={24} className="xl:hidden" />
            <span className="hidden xl:inline">Manage Users</span>
          </Link>
          <Link href="/admin-console/reports" title="Reported Content" aria-label="Reported Content" className={navLink}>
            <Image path="icons/infoMore.svg" alt="" w={24} h={24} className="xl:hidden" />
            <span className="hidden xl:inline">Reported Content</span>
          </Link>
        </nav>

        <div className="mt-auto border-t border-borderGray pt-4">
          <Link href="/" title="Back to App" aria-label="Back to App" className="flex justify-center p-2 xl:p-3 rounded hover:bg-[#181818] mb-2">
            <Image path="icons/home.svg" alt="" w={24} h={24} className="xl:hidden" />
            <span className="hidden xl:inline">Back to App</span>
          </Link>
          <div className="flex justify-center py-3">
            <Logout username={session.user.username} />
          </div>
        </div>
      </div>

      {/* Admin Content */}
      <div className="flex-1 min-w-0 overflow-y-auto p-4 xl:p-8">
        {children}
      </div>
    </div>
  );
}
