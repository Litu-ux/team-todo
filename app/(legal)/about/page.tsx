import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: `About · ${SITE.appName}` };

const OSS: { name: string; license: string; url: string }[] = [
  { name: "Next.js", license: "MIT", url: "https://github.com/vercel/next.js" },
  { name: "React", license: "MIT", url: "https://github.com/facebook/react" },
  { name: "Tailwind CSS", license: "MIT", url: "https://github.com/tailwindlabs/tailwindcss" },
  { name: "TanStack Query", license: "MIT", url: "https://github.com/TanStack/query" },
  { name: "Framer Motion", license: "MIT", url: "https://github.com/motiondivision/motion" },
  { name: "Vaul", license: "MIT", url: "https://github.com/emilkowalski/vaul" },
  { name: "date-fns", license: "MIT", url: "https://github.com/date-fns/date-fns" },
  { name: "Lucide icons", license: "ISC", url: "https://github.com/lucide-icons/lucide" },
  { name: "Supabase JS", license: "MIT", url: "https://github.com/supabase/supabase-js" },
  { name: "Capacitor", license: "MIT", url: "https://github.com/ionic-team/capacitor" },
  { name: "Inter typeface", license: "SIL Open Font License 1.1", url: "https://github.com/rsms/inter" },
];

export default function AboutPage() {
  return (
    <LegalPage title="About">
      <p>
        <strong>{SITE.appName}</strong> is a simple shared to-do list for small teams: add a task, set a due date, assign it to a teammate and mark it
        done.
      </p>
      <ul>
        <li>Version {SITE.version}</li>
        <li>Made by {SITE.developer}</li>
      </ul>
      <p>
        <Link href="/privacy">Privacy Policy</Link> · <Link href="/terms">Terms of Use</Link> · <Link href="/support">Help & Support</Link>
      </p>

      <h2>Open-source software</h2>
      <p>The app is built with these open-source projects. Thank you to their authors.</p>
      <ul>
        {OSS.map((o) => (
          <li key={o.name}>
            <a href={o.url} target="_blank" rel="noreferrer">
              {o.name}
            </a>{" "}
            · {o.license}
          </li>
        ))}
      </ul>
    </LegalPage>
  );
}
