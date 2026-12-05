import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { CONTACT, SITE } from "@/lib/site";

export const metadata: Metadata = { title: `Terms of Use · ${SITE.appName}` };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Use" updated={SITE.legalUpdated}>
      <p>
        These terms apply when you use {SITE.appName} (“the app”), developed by {SITE.developer}. By creating an account or using the app you agree to
        them. If you don’t agree, please don’t use the app.
      </p>

      <h2>Using the app</h2>
      <ul>
        <li>You need to give a real name or a name your teammates will recognise, and an email address you can access.</li>
        <li>You are responsible for keeping access to your email account secure, since it is used to sign in.</li>
        <li>You must be at least 13 years old, or the minimum age required in your country to use online services.</li>
      </ul>

      <h2>Teams and content</h2>
      <ul>
        <li>You own what you write in the app. You give the app permission to store it and show it to the members of your team so the service can work.</li>
        <li>Anyone with a team’s invite code can join that team. Share codes only with people you trust, and remove people who should no longer have access.</li>
        <li>Team owners can remove members. Everyone in a team can add, edit, complete and delete the team’s tasks.</li>
      </ul>

      <h2>Acceptable use</h2>
      <p>Please don’t use the app to:</p>
      <ul>
        <li>store or share anything illegal, or anything that infringes other people’s rights;</li>
        <li>harass, threaten or spam other people;</li>
        <li>try to access teams or data you haven’t been invited to, or disrupt the service;</li>
        <li>store highly sensitive information such as passwords, payment card numbers or health records in tasks.</li>
      </ul>
      <p>Accounts that break these rules may be suspended or removed.</p>

      <h2>Test versions</h2>
      <p>
        Test builds (including the Android test APK) are provided for evaluation. They may contain bugs, may change without notice, and in demo mode
        keep data only on your device, so uninstalling the app or clearing its data deletes it.
      </p>

      <h2>Availability and changes</h2>
      <p>
        The app is provided “as is”. I work to keep it available and your data safe, but I can’t promise it will always be available or error-free.
        Features may change, and the app may be discontinued with reasonable notice so you can copy what you need.
      </p>

      <h2>Liability</h2>
      <p>
        To the extent allowed by law, I am not liable for indirect or consequential losses, or for lost data or profits, arising from your use of the
        app. Nothing in these terms limits rights you have under consumer protection law.
      </p>

      <h2>Ending your use</h2>
      <p>
        You can stop using the app at any time and delete your account from Settings. What happens to your data is described in the{" "}
        <Link href="/privacy">Privacy Policy</Link>.
      </p>

      <h2>Changes to these terms</h2>
      <p>If these terms change, the “Last updated” date above will change, and significant changes will be shown in the app before they apply.</p>

      <h2>Contact</h2>
      <p>Questions about these terms: {CONTACT}</p>
    </LegalPage>
  );
}
