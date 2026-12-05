import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { CONTACT, SITE } from "@/lib/site";

export const metadata: Metadata = { title: `Privacy Policy · ${SITE.appName}` };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated={SITE.legalUpdated}>
      <p>
        {SITE.appName} (“the app”) is a shared to-do list for small teams, developed by {SITE.developer} (“I”, “me”). This policy explains what
        information the app handles, why, and the choices you have. In short: the app only stores what it needs to run your team’s task list. There
        are no ads, no tracking and no selling of data.
      </p>

      <h2>Information the app stores</h2>
      <h3>Account</h3>
      <ul>
        <li>Your name and email address, used to sign you in and to show teammates who you are.</li>
        <li>If you sign in with Google: your name, email address and profile picture from your Google account. The app never sees your Google password.</li>
        <li>A colour assigned to your avatar.</li>
      </ul>
      <h3>Team content</h3>
      <ul>
        <li>Team names, invite codes and who belongs to each team (with their role: owner or member).</li>
        <li>Tasks: title, notes, due date and time, who it is assigned to, whether it is done, who created and completed it, and when.</li>
      </ul>
      <p>Everything you add to a team is visible to all members of that team.</p>
      <h3>On your device</h3>
      <ul>
        <li>Preferences such as theme, the last team and tab you used, and which assigned tasks you have already seen.</li>
        <li>
          In <strong>demo mode</strong> (when the app is not connected to a server, as in test builds) all data, including tasks, stays in your
          browser or phone and is never sent anywhere.
        </li>
      </ul>
      <h3>What the app does not collect</h3>
      <p>No location, contacts, photos, microphone, advertising identifiers, analytics or crash-reporting SDKs.</p>

      <h2>How the information is used</h2>
      <ul>
        <li>To sign you in and keep you signed in.</li>
        <li>To show, sync and update your team’s tasks on all members’ devices in real time.</li>
        <li>To let you invite teammates and manage who is on a team.</li>
        <li>To answer you if you contact support.</li>
      </ul>
      <p>The information is not sold, rented or used for advertising or profiling.</p>

      <h2>Where it is stored</h2>
      <p>
        When connected to a server, data is stored with Supabase (database, sign-in and real-time sync), which processes it on my behalf. Data is
        sent over encrypted connections (HTTPS), and database access rules make sure people can only read and change data of the teams they belong
        to. Sign-in emails are sent by Supabase’s email provider.
      </p>

      <h2>How long it is kept</h2>
      <ul>
        <li>Your account and team content are kept while your account exists.</li>
        <li>
          When you delete your account, your profile and team memberships are deleted straight away. Tasks you created stay with the team you
          created them for (so your teammates don’t lose their work) but no longer show your name; tasks assigned to you become unassigned.
        </li>
        <li>Backups kept by the hosting provider are overwritten on their normal schedule, usually within 30 days.</li>
      </ul>

      <h2>Your choices and rights</h2>
      <ul>
        <li>Change your name at any time in Settings.</li>
        <li>Leave a team at any time from the Team tab.</li>
        <li>
          Delete your account and data from <strong>Settings → Delete account</strong>, or ask for deletion as described on the{" "}
          <Link href="/support">Support</Link> page.
        </li>
        <li>Ask for a copy of your data, or for it to be corrected, by emailing {CONTACT}.</li>
      </ul>

      <h2>Children</h2>
      <p>The app is meant for work teams and is not directed at children under 13. If you believe a child has created an account, contact me and it will be deleted.</p>

      <h2>Changes to this policy</h2>
      <p>If this policy changes, the “Last updated” date above will change. Significant changes will be shown in the app before they take effect.</p>

      <h2>Contact</h2>
      <p>
        {SITE.developer}, {SITE.country}
        <br />
        Email: {CONTACT}
      </p>
    </LegalPage>
  );
}
