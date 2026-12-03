import Link from "next/link";

// Next.js shows it for an unknown URL and for notFound(). It writes no log entry:
// a wrong URL is not a bug (openspec change 261203-1042, EP6).
export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
      <h1 className="text-2xl font-semibold">This page does not exist.</h1>
      <Link href="/" className="underline underline-offset-4">
        Go to the home page
      </Link>
    </main>
  );
}
