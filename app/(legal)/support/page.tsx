import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { CONTACT, SITE } from "@/lib/site";

export const metadata: Metadata = { title: `Help & Support · ${SITE.appName}` };

const FAQ: { q: string; a: string }[] = [
  {
    q: "How do I add a task?",
    a: "Tap the + button. Type the task and press Enter. You can type dates and people as you go, for example “Send report tomorrow 4pm @sam”. The panel stays open so you can add the next one straight away.",
  },
  {
    q: "How do I assign a task or change its due date?",
    a: "Tap the task to open it and change Assignee or Due date. On a phone you can also swipe a task to the left for quick Date and Assign buttons.",
  },
  {
    q: "How do I complete a task, and undo it?",
    a: "Tap the circle next to it, or swipe it to the right. Tap Undo in the message that appears. Completed tasks are listed under Done, where tapping the circle again reopens them.",
  },
  {
    q: "How do I invite teammates?",
    a: "Open the Team tab and tap Invite to share a link, or read out the invite code. Teammates enter the code after signing in.",
  },
  {
    q: "Why can’t I see a task a teammate added?",
    a: "“Mine” only shows tasks assigned to you. Switch to “All” to see every open task in the team. If you belong to several teams, tap the team name at the top to switch.",
  },
  {
    q: "Does it work offline?",
    a: "Yes. Tasks you have already loaded stay readable, and changes you make offline are sent when you are back online.",
  },
  {
    q: "I’m using the Android test app. Where is my data?",
    a: "Test builds run in demo mode: data is stored only on your phone. Uninstalling the app or clearing its storage deletes it.",
  },
];

export default function SupportPage() {
  return (
    <LegalPage title="Help & Support">
      <p>Need help, found a bug or have an idea? Email {CONTACT}. Please include your phone model and what you were doing when the problem happened.</p>

      <h2>Common questions</h2>
      <div className="mt-2 divide-y divide-line rounded-card border border-line">
        {FAQ.map(({ q, a }) => (
          <details key={q} className="group px-4">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-3 font-medium">
              {q}
              <span aria-hidden className="text-muted transition-transform group-open:rotate-45">
                +
              </span>
            </summary>
            <p className="!mt-0 pb-4 text-muted">{a}</p>
          </details>
        ))}
      </div>

      <h2 id="delete">Delete your account and data</h2>
      <p>You can delete your account at any time:</p>
      <ul>
        <li>
          <strong>In the app:</strong> open <strong>Settings → Delete account</strong> and confirm. This takes effect immediately.
        </li>
        <li>
          <strong>By email:</strong> if you can no longer sign in, email {CONTACT} from the address you signed up with and ask for your account to be
          deleted. It will be done within 30 days and you will get a confirmation.
        </li>
      </ul>
      <p>What is deleted:</p>
      <ul>
        <li>Your profile (name, email, avatar) and your membership of every team.</li>
        <li>Your sign-in account.</li>
      </ul>
      <p>What stays:</p>
      <ul>
        <li>
          Tasks you created stay in the team they belong to so your teammates keep their work, but they no longer show your name. Tasks assigned to you
          become unassigned.
        </li>
        <li>Hosting-provider backups are overwritten within about 30 days.</li>
      </ul>
      <p>To delete a whole team and all its tasks, its owner can email {CONTACT}.</p>
    </LegalPage>
  );
}
