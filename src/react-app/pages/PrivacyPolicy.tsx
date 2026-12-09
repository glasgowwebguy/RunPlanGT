import { useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function PrivacyPolicy() {
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = 'Privacy Policy - RunPlan';
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
      <div className="max-w-4xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow-lg p-8 sm:p-12">
          {/* Header */}
          <div className="mb-8 border-b pb-6">
            <h1 className="text-4xl font-bold text-gray-900 mb-2">Privacy Policy</h1>
            <p className="text-gray-600">
              <strong>Effective Date:</strong> 26 October 2025
            </p>
            <p className="text-gray-600">
              <strong>Last Updated:</strong> 26 October 2025
            </p>
          </div>

          {/* Content */}
          <div className="prose prose-lg max-w-none">
            {/* Section 1 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">1. Who We Are</h2>
              <p className="text-gray-700 mb-4">
                RunPlan ("we", "us", or "our") is a running training plan platform operated from Scotland, United Kingdom.
                We provide personalized training plans and optional coaching services to help runners achieve their goals.
              </p>
              <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mb-4">
                <p className="text-gray-700">
                  <strong>Contact Information:</strong><br />
                  Website: <a href="https://runplan.run" className="text-blue-600 hover:underline">https://runplan.run</a><br />
                  Support Email: <a href="mailto:support@runplan.app" className="text-blue-600 hover:underline">support@runplan.app</a><br />
                  Privacy Enquiries: <a href="mailto:privacy@runplan.app" className="text-blue-600 hover:underline">privacy@runplan.app</a><br />
                  Location: Scotland, United Kingdom
                </p>
              </div>
            </section>

            {/* Section 2 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">2. Information We Collect</h2>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">2.1 Strava Data (Optional)</h3>
              <p className="text-gray-700 mb-4">
                If you choose to connect your Strava account, we access the following data through the Strava API:
              </p>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li><strong>Activity Data:</strong> Distance, pace, duration, elevation gain, heart rate (if available), activity type, date, and time</li>
                <li><strong>Scope:</strong> Read-only access (activity:read_all)</li>
                <li><strong>Storage:</strong> Your Strava activity data is stored <strong>locally on your device only</strong> and is not uploaded to our servers</li>
                <li><strong>Purpose:</strong> To match your completed activities to your planned workouts and provide adaptive training recommendations using rule-based algorithms</li>
              </ul>

              <div className="bg-green-50 border-l-4 border-green-500 p-4 mb-4">
                <p className="text-gray-700 mb-2">
                  <strong>Important Limitations:</strong>
                </p>
                <ul className="list-disc pl-6 text-gray-700 space-y-2">
                  <li>We NEVER post to Strava, modify your activities, or access your location history, followers, messages, private notes, or photos</li>
                  <li>Our access is strictly read-only for activity data only</li>
                  <li><strong>Your Strava data is NOT used for AI learning, machine learning, or AI processing of any kind</strong></li>
                  <li>Adaptive training adjustments are made using predefined rule-based algorithms only</li>
                </ul>
              </div>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">2.2 Account Information</h3>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li>Email address (for authentication and communication)</li>
                <li>Display name (optional)</li>
                <li>Training preferences (goal race, experience level, weekly mileage)</li>
                <li>Account credentials (securely hashed)</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">2.3 Training Plan Data</h3>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li>Training plans you create or modify</li>
                <li>Workout completion data</li>
                <li>Notes and customizations</li>
                <li>Exported files (PDF, CSV, iCal)</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">2.4 Coach Service Data (If Used)</h3>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li>Coach review requests and responses</li>
                <li>Payment information (processed by Stripe, not stored by us)</li>
                <li>Communication between you and your coach</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">2.5 Technical Data</h3>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li>Browser type and version</li>
                <li>Device information</li>
                <li>IP address (for security and fraud prevention)</li>
                <li>Access times and pages viewed</li>
              </ul>
            </section>

            {/* Section 3 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">3. How We Use Your Data</h2>
              <p className="text-gray-700 mb-4">We use your personal data for the following purposes:</p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">3.1 Service Provision</h3>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li>Generate personalized training plans based on your goals and experience</li>
                <li>Analyze your Strava activity data locally on your device to provide adaptive training recommendations using rule-based algorithms</li>
                <li>Match completed workouts to planned sessions</li>
                <li>Suggest plan adjustments to prevent overtraining and injury</li>
                <li>Facilitate optional coach review services</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">3.2 Communication</h3>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li>Send service-related notifications (plan updates, coach responses)</li>
                <li>Respond to your enquiries and support requests</li>
                <li>Send important updates about our service (with your consent)</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">3.3 Legal Basis for Processing (UK GDPR)</h3>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li><strong>Consent:</strong> Strava connection via OAuth authorization</li>
                <li><strong>Contract Performance:</strong> Providing training plan services you've requested</li>
                <li><strong>Legitimate Interests:</strong> Improving our service, fraud prevention, security</li>
              </ul>
            </section>

            {/* Section 4 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">4. Data Storage and Security</h2>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">4.1 Storage Infrastructure</h3>
              <p className="text-gray-700 mb-4">
                We use Firebase (Google Cloud Platform) to store your account and training plan data securely:
              </p>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li><strong>Two Separate Firebase Projects:</strong>
                  <ul className="list-circle pl-6 mt-2 space-y-1">
                    <li>Main Project: Runner accounts, training plans, authentication</li>
                    <li>Coach Dashboard: Isolated coach authentication and profiles</li>
                  </ul>
                </li>
                <li><strong>Data Location:</strong> Google Cloud Platform servers in the European Economic Area (EEA) and other jurisdictions compliant with UK GDPR</li>
                <li><strong>Strava Activity Data:</strong> Stored locally on your device only, not on our servers</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">4.2 Security Measures</h3>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li><strong>Encryption at Rest:</strong> Strava OAuth tokens are encrypted before storage</li>
                <li><strong>Encryption in Transit:</strong> All data transmitted via HTTPS/TLS</li>
                <li><strong>Access Control:</strong> Firebase security rules enforce strict access permissions</li>
                <li><strong>Authentication:</strong> Separate authentication contexts for coaches and runners</li>
                <li><strong>Backend-Only Access:</strong> Sensitive data (Strava tokens, payment info) accessible only via secure backend API</li>
              </ul>
            </section>

            {/* Section 5 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">5. Data Sharing and Third Parties</h2>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">5.1 Third-Party Services</h3>
              <p className="text-gray-700 mb-4">We share limited data with the following third-party services:</p>

              <div className="overflow-x-auto mb-4">
                <table className="min-w-full border border-gray-300">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="border border-gray-300 px-4 py-2 text-left">Service</th>
                      <th className="border border-gray-300 px-4 py-2 text-left">Purpose</th>
                      <th className="border border-gray-300 px-4 py-2 text-left">Data Shared</th>
                    </tr>
                  </thead>
                  <tbody className="text-gray-700">
                    <tr>
                      <td className="border border-gray-300 px-4 py-2">Strava</td>
                      <td className="border border-gray-300 px-4 py-2">Activity data retrieval (read-only)</td>
                      <td className="border border-gray-300 px-4 py-2">OAuth tokens (encrypted)</td>
                    </tr>
                    <tr>
                      <td className="border border-gray-300 px-4 py-2">Stripe</td>
                      <td className="border border-gray-300 px-4 py-2">Payment processing for coach services</td>
                      <td className="border border-gray-300 px-4 py-2">Email, payment details (not stored by us)</td>
                    </tr>
                    <tr>
                      <td className="border border-gray-300 px-4 py-2">Resend</td>
                      <td className="border border-gray-300 px-4 py-2">Email delivery service</td>
                      <td className="border border-gray-300 px-4 py-2">Email address, message content</td>
                    </tr>
                    <tr>
                      <td className="border border-gray-300 px-4 py-2">Firebase (Google)</td>
                      <td className="border border-gray-300 px-4 py-2">Database and authentication</td>
                      <td className="border border-gray-300 px-4 py-2">All stored user data</td>
                    </tr>
                    <tr>
                      <td className="border border-gray-300 px-4 py-2">Cloudflare</td>
                      <td className="border border-gray-300 px-4 py-2">Hosting and CDN</td>
                      <td className="border border-gray-300 px-4 py-2">IP address, request data</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">5.2 Plan Sharing</h3>
              <p className="text-gray-700 mb-4">
                <strong>Only downloaded training plans</strong> (PDF, CSV, or iCal files) that you explicitly export can be shared by you with others.
                We do not share your plans with anyone unless you request a coach review (see below).
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">5.3 Coach Access (Optional)</h3>
              <p className="text-gray-700 mb-4">
                If you request a coach review, your training plan and relevant data will be shared with your chosen coach.
                This requires your explicit consent at the time of request. Coaches are verified and bound by confidentiality obligations.
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">5.4 What We DON'T Do</h3>
              <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-4">
                <ul className="list-disc pl-6 text-gray-700 space-y-2">
                  <li>We <strong>NEVER</strong> sell your personal data to third parties</li>
                  <li>We <strong>NEVER</strong> share your data with advertisers or marketing companies</li>
                  <li>We <strong>NEVER</strong> use third-party tracking or advertising cookies</li>
                  <li>We <strong>NEVER</strong> post to your Strava account or modify your activities</li>
                  <li>We <strong>NEVER</strong> use your Strava data for AI training, machine learning, or AI processing</li>
                  <li>We <strong>NEVER</strong> share your training plans without your explicit permission</li>
                </ul>
              </div>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">5.5 Legal Disclosures</h3>
              <p className="text-gray-700 mb-4">
                We may disclose your data if required by law, court order, or government regulation, or to protect our legal rights,
                prevent fraud, or ensure user safety.
              </p>
            </section>

            {/* Section 6 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">6. Your Rights Under UK GDPR</h2>
              <p className="text-gray-700 mb-4">
                As a data subject under UK GDPR, you have the following rights:
              </p>

              <div className="space-y-4">
                <div className="border-l-4 border-blue-500 pl-4">
                  <h4 className="font-semibold text-gray-800">Right of Access</h4>
                  <p className="text-gray-700">Request a copy of all personal data we hold about you</p>
                </div>

                <div className="border-l-4 border-blue-500 pl-4">
                  <h4 className="font-semibold text-gray-800">Right to Rectification</h4>
                  <p className="text-gray-700">Request correction of inaccurate or incomplete data</p>
                </div>

                <div className="border-l-4 border-blue-500 pl-4">
                  <h4 className="font-semibold text-gray-800">Right to Erasure ("Right to be Forgotten")</h4>
                  <p className="text-gray-700">Request deletion of your personal data (subject to legal obligations)</p>
                </div>

                <div className="border-l-4 border-blue-500 pl-4">
                  <h4 className="font-semibold text-gray-800">Right to Data Portability</h4>
                  <p className="text-gray-700">Receive your data in a machine-readable format (JSON, CSV)</p>
                </div>

                <div className="border-l-4 border-blue-500 pl-4">
                  <h4 className="font-semibold text-gray-800">Right to Withdraw Consent</h4>
                  <p className="text-gray-700">Disconnect Strava or revoke permissions at any time via your account settings or Strava's app permissions page</p>
                </div>

                <div className="border-l-4 border-blue-500 pl-4">
                  <h4 className="font-semibold text-gray-800">Right to Object</h4>
                  <p className="text-gray-700">Object to processing based on legitimate interests</p>
                </div>

                <div className="border-l-4 border-blue-500 pl-4">
                  <h4 className="font-semibold text-gray-800">Right to Restriction</h4>
                  <p className="text-gray-700">Request limitation of processing in certain circumstances</p>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded p-4 mt-6">
                <h4 className="font-semibold text-gray-800 mb-2">How to Exercise Your Rights</h4>
                <p className="text-gray-700 mb-2">
                  To exercise any of these rights, please contact us at:{' '}
                  <a href="mailto:privacy@runplan.app" className="text-blue-600 hover:underline font-semibold">
                    privacy@runplan.app
                  </a>
                </p>
                <p className="text-gray-700 text-sm">
                  We will respond to your request within 30 days. You also have the right to lodge a complaint with the
                  UK Information Commissioner's Office (ICO) at{' '}
                  <a href="https://ico.org.uk" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                    ico.org.uk
                  </a>
                </p>
              </div>
            </section>

            {/* Section 7 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">7. Cookies and Tracking</h2>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">7.1 Essential Cookies</h3>
              <p className="text-gray-700 mb-4">
                We use minimal functional cookies necessary for the service to operate:
              </p>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li><strong>Authentication:</strong> Firebase authentication tokens (session management)</li>
                <li><strong>Preferences:</strong> Theme selection, distance units (miles/kilometers)</li>
                <li><strong>Security:</strong> CSRF protection tokens</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">7.2 What We DON'T Use</h3>
              <div className="bg-green-50 border-l-4 border-green-500 p-4 mb-4">
                <ul className="list-disc pl-6 text-gray-700 space-y-2">
                  <li>No advertising cookies</li>
                  <li>No third-party tracking scripts (Google Analytics, Facebook Pixel, etc.)</li>
                  <li>No social media tracking pixels</li>
                  <li>No behavioral advertising or profiling</li>
                </ul>
              </div>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">7.3 Managing Cookies</h3>
              <p className="text-gray-700 mb-4">
                You can control cookies through your browser settings. Note that disabling essential cookies may prevent
                the service from functioning properly.
              </p>
            </section>

            {/* Section 8 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">8. Data Retention</h2>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">8.1 Active Accounts</h3>
              <p className="text-gray-700 mb-4">
                We retain your data while your account is active and as needed to provide services.
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">8.2 Strava Data</h3>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li><strong>Activity data stored locally on your device</strong> is controlled by you and can be cleared through your browser</li>
                <li>OAuth access tokens stored on our servers are deleted within 30 days of disconnection or account deletion</li>
                <li>OAuth tokens are immediately invalidated upon disconnection</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">8.3 Account Deletion</h3>
              <p className="text-gray-700 mb-4">
                When you delete your account:
              </p>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li>All personal data is deleted within 30 days</li>
                <li>Training plans and account data are permanently removed</li>
                <li>Anonymized aggregated data may be retained for statistical purposes</li>
                <li>We may retain certain data longer if required by law (e.g., payment records for tax compliance)</li>
              </ul>
            </section>

            {/* Section 9 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">9. Children's Privacy</h2>
              <p className="text-gray-700 mb-4">
                RunPlan is intended for users aged 16 and over. Users under 18 require parental or guardian consent.
                We do not knowingly collect data from children under 16 without parental consent.
              </p>
              <p className="text-gray-700 mb-4">
                If we become aware that we have collected personal data from a child under 16 without parental consent,
                we will take steps to delete that information promptly. Parents or guardians can contact us at{' '}
                <a href="mailto:privacy@runplan.app" className="text-blue-600 hover:underline">
                  privacy@runplan.app
                </a>{' '}
                if they believe their child has provided us with personal information.
              </p>
            </section>

            {/* Section 10 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">10. International Users</h2>
              <p className="text-gray-700 mb-4">
                RunPlan is operated from the United Kingdom. If you access our service from outside the UK, please be aware
                that your data may be transferred to, stored, and processed in the UK or other jurisdictions where our service
                providers operate.
              </p>
              <p className="text-gray-700 mb-4">
                We ensure appropriate safeguards are in place for international data transfers, including:
              </p>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li>Standard Contractual Clauses (SCCs) approved by UK authorities</li>
                <li>Data Processing Agreements with third-party providers</li>
                <li>Compliance with UK GDPR and applicable data protection laws</li>
              </ul>
            </section>

            {/* Section 11 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">11. Changes to This Privacy Policy</h2>
              <p className="text-gray-700 mb-4">
                We may update this Privacy Policy from time to time to reflect changes in our practices, technology, legal requirements,
                or other factors. We will notify you of material changes by:
              </p>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li>Posting a notice on our website</li>
                <li>Sending an email to your registered address (for significant changes)</li>
                <li>Updating the "Last Updated" date at the top of this policy</li>
              </ul>
              <p className="text-gray-700 mb-4">
                Your continued use of RunPlan after changes are posted constitutes acceptance of the updated policy.
                We encourage you to review this policy periodically.
              </p>
            </section>

            {/* Section 12 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">12. Contact Us</h2>
              <p className="text-gray-700 mb-4">
                If you have questions, concerns, or requests regarding this Privacy Policy or our data practices, please contact us:
              </p>

              <div className="bg-gray-50 border border-gray-300 rounded p-6">
                <p className="text-gray-700 mb-2">
                  <strong>RunPlan</strong>
                </p>
                <p className="text-gray-700 mb-2">
                  Email: <a href="mailto:privacy@runplan.app" className="text-blue-600 hover:underline">privacy@runplan.app</a>
                </p>
                <p className="text-gray-700 mb-2">
                  Support: <a href="mailto:support@runplan.app" className="text-blue-600 hover:underline">support@runplan.app</a>
                </p>
                <p className="text-gray-700 mb-2">
                  Website: <a href="https://runplan.run" className="text-blue-600 hover:underline">https://runplan.run</a>
                </p>
                <p className="text-gray-700">
                  Location: Scotland, United Kingdom
                </p>
              </div>
            </section>

            {/* Strava Compliance Notice */}
            <section className="mb-8">
              <div className="bg-orange-50 border-l-4 border-orange-500 p-4">
                <h3 className="text-lg font-semibold text-gray-800 mb-2">Strava API Compliance</h3>
                <p className="text-gray-700 mb-2">
                  RunPlan complies with the Strava API Agreement and Brand Guidelines. We use Strava data solely for providing
                  training plan services and never for unauthorized purposes.
                </p>
                <p className="text-gray-700">
                  You can revoke RunPlan's access to your Strava account at any time by visiting{' '}
                  <a
                    href="https://www.strava.com/settings/apps"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline font-semibold"
                  >
                    Strava Settings → My Apps
                  </a>
                </p>
              </div>
            </section>

            {/* Footer Links */}
            <div className="mt-12 pt-6 border-t border-gray-300 text-center">
              <p className="text-gray-600 mb-4">
                For more information, please see our{' '}
                <Link to="/terms" className="text-blue-600 hover:underline font-semibold">
                  Terms of Use
                </Link>
              </p>
              <p className="text-sm text-gray-500">
                Last updated: 26 October 2025
              </p>
            </div>
          </div>
        </div>

        {/* Back to Home */}
        <div className="mt-8 text-center">
          <Link
            to="/"
            className="inline-flex items-center text-blue-600 hover:text-blue-800 font-semibold"
          >
            <svg
              className="w-5 h-5 mr-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
