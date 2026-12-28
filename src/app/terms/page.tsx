export const metadata = {
  title: "Terms & Privacy — ViTenant 2.0",
};

export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold text-white mb-2">Terms &amp; Privacy Policy</h1>
      <p className="text-slate-500 text-sm mb-10">Last updated: February 2026</p>

      <div className="space-y-10 text-slate-300 text-sm leading-relaxed">
        {/* Section 1 */}
        <section>
          <h2 className="text-lg font-semibold text-white mb-3">1. What is ViTenant 2.0?</h2>
          <p>
            ViTenant 2.0 is a student-run platform designed exclusively for VIT students to find
            roommates and off-campus accommodation anonymously. We are not affiliated with or
            endorsed by Vellore Institute of Technology.
          </p>
        </section>

        {/* Section 2 */}
        <section>
          <h2 className="text-lg font-semibold text-white mb-3">2. Data We Collect</h2>
          <ul className="list-disc list-inside space-y-1.5 text-slate-400">
            <li>Your VIT email address (used solely for authentication).</li>
            <li>Your chosen anonymous alias (publicly visible inside the platform).</li>
            <li>
              Optional profile information: NRI status, profile photo URL (not shown publicly —
              used internally only).
            </li>
            <li>Room listings and join requests you create or submit.</li>
            <li>Messages sent between users through the in-app chat system.</li>
          </ul>
          <p className="mt-3">
            We do <span className="text-white font-medium">not</span> collect your real name,
            phone number, or any financial information.
          </p>
        </section>

        {/* Section 3 */}
        <section>
          <h2 className="text-lg font-semibold text-white mb-3">3. Anonymity Guarantee</h2>
          <p>
            Your VIT email is never displayed to other users. All public-facing interactions use
            your chosen alias only. We are architecturally designed so that no other user can
            identify you from the information shown on the platform.
          </p>
          <p className="mt-2">
            However, anonymous communication does not exempt you from responsible use. Any
            misuse (harassment, spam, false listings) may result in account termination.
          </p>
        </section>

        {/* Section 4 */}
        <section>
          <h2 className="text-lg font-semibold text-white mb-3">4. How We Use Your Data</h2>
          <ul className="list-disc list-inside space-y-1.5 text-slate-400">
            <li>To provide and operate the platform (authentication, listings, chat).</li>
            <li>To match room seekers with room posters.</li>
            <li>To send transactional emails (e.g., join request and acceptance notifications) — no marketing emails.</li>
          </ul>
          <p className="mt-3">
            We do <span className="text-white font-medium">not</span> sell, rent, or share your
            personal data with any third party for commercial purposes.
          </p>
        </section>

        {/* Section 5 */}
        <section>
          <h2 className="text-lg font-semibold text-white mb-3">5. User Responsibilities</h2>
          <p>By using ViTenant 2.0 you agree to:</p>
          <ul className="list-disc list-inside space-y-1.5 text-slate-400 mt-2">
            <li>Only post listings for real, legitimate accommodation.</li>
            <li>Not impersonate another student or create fake accounts.</li>
            <li>Not use the chat system to harass, threaten, or spam other users.</li>
            <li>Not post any content that is illegal, discriminatory, or harmful.</li>
          </ul>
        </section>

        {/* Section 6 */}
        <section>
          <h2 className="text-lg font-semibold text-white mb-3">6. No Endorsement or Verification</h2>
          <p>
            ViTenant 2.0 does <span className="text-white font-medium">not</span> verify, endorse, or
            guarantee any room listing, roommate, or accommodation arrangement made through the
            platform. All transactions, agreements, and arrangements are strictly between the
            individual users involved.
          </p>
          <p className="mt-2">
            We strongly recommend meeting in a safe, public location before finalising any
            housing arrangement.
          </p>
        </section>

        {/* Section 7 */}
        <section>
          <h2 className="text-lg font-semibold text-white mb-3">7. Data Retention &amp; Deletion</h2>
          <p>
            You may delete your account at any time from{" "}
            <a href="/profile" className="text-blue-400 hover:underline">
              Settings → Privacy
            </a>
            . This permanently removes your account, all listings, join requests, and messages
            from our database.
          </p>
        </section>

        {/* Section 8 */}
        <section>
          <h2 className="text-lg font-semibold text-white mb-3">8. Disclaimer of Warranty</h2>
          <p>
            ViTenant 2.0 is provided &ldquo;as is&rdquo; without any warranty of any kind. We make
            no guarantees about uptime, data loss, or the accuracy of any listing. Use the
            platform at your own risk.
          </p>
        </section>

        {/* Section 9 */}
        <section>
          <h2 className="text-lg font-semibold text-white mb-3">9. Changes to This Policy</h2>
          <p>
            We may update this policy occasionally. Continued use of ViTenant 2.0 after any changes
            constitutes your acceptance of the new terms.
          </p>
        </section>

        {/* Section 10 */}
        <section>
          <h2 className="text-lg font-semibold text-white mb-3">10. Contact</h2>
          <p>
            For any privacy concerns or questions, use the{" "}
            <a href="/feedback" className="text-blue-400 hover:underline">
              feedback form
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
