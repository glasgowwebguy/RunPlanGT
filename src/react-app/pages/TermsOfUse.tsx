import { useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function TermsOfUse() {
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = 'Terms of Use - RunPlan';
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
      <div className="max-w-4xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow-lg p-8 sm:p-12">
          {/* Header */}
          <div className="mb-8 border-b pb-6">
            <h1 className="text-4xl font-bold text-gray-900 mb-2">Terms of Use</h1>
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
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">1. Acceptance of Terms</h2>
              <p className="text-gray-700 mb-4">
                Welcome to RunPlan. By accessing or using our website at{' '}
                <a href="https://runplan.run" className="text-blue-600 hover:underline">https://runplan.run</a>{' '}
                ("Service", "Platform", or "Website"), you agree to be bound by these Terms of Use ("Terms").
                If you do not agree to these Terms, please do not use our Service.
              </p>
              <p className="text-gray-700 mb-4">
                These Terms constitute a legally binding agreement between you ("User", "you", or "your") and RunPlan
                ("we", "us", or "our"), operated from Scotland, United Kingdom.
              </p>
              <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 mb-4">
                <p className="text-gray-700">
                  <strong>Important:</strong> By creating an account or using RunPlan, you acknowledge that you have read,
                  understood, and agree to be bound by these Terms and our{' '}
                  <Link to="/privacy" className="text-blue-600 hover:underline font-semibold">
                    Privacy Policy
                  </Link>
                  .
                </p>
              </div>
            </section>

            {/* Section 2 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">2. Description of Service</h2>
              <p className="text-gray-700 mb-4">
                RunPlan is a running training plan platform that provides:
              </p>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li><strong>Personalized Training Plans:</strong> Template-based running plans tailored to your goals, experience level, and schedule</li>
                <li><strong>Strava Integration:</strong> Optional connection to analyze your completed workouts and provide adaptive training recommendations</li>
                <li><strong>Plan Customization:</strong> Tools to modify, export, and manage your training schedule</li>
                <li><strong>Coach Services:</strong> Optional paid service for professional coach review of your training plan</li>
                <li><strong>Community Features:</strong> Ability to share and browse training plans created by other users</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">2.1 Service Scope</h3>
              <p className="text-gray-700 mb-4">
                Our Service provides fitness guidance and training plan generation tools. We use pre-built templates
                customized to your parameters, combined with optional Strava data analysis to suggest plan adjustments.
              </p>
            </section>

            {/* Section 3 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">3. Eligibility and Age Requirements</h2>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">3.1 Age Restrictions</h3>
              <p className="text-gray-700 mb-4">
                You must be at least <strong>16 years old</strong> to use RunPlan. If you are under 18 years old,
                you must have permission from a parent or legal guardian to use our Service.
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">3.2 Parental Consent</h3>
              <p className="text-gray-700 mb-4">
                If you are under 18, your parent or guardian must review and agree to these Terms on your behalf.
                By using RunPlan as a minor, you represent that your parent or guardian has consented to your use of the Service.
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">3.3 Account Accuracy</h3>
              <p className="text-gray-700 mb-4">
                You agree to provide accurate, current, and complete information when creating an account and to update
                this information as necessary. You are responsible for maintaining the confidentiality of your account credentials.
              </p>
            </section>

            {/* Section 4 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">4. Strava Integration</h2>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">4.1 Optional Connection</h3>
              <p className="text-gray-700 mb-4">
                Connecting your Strava account is entirely optional. If you choose to connect, you authorize RunPlan to
                access your Strava activity data via the Strava API with <strong>read-only permissions</strong>.
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">4.2 Read-Only Access</h3>
              <div className="bg-green-50 border-l-4 border-green-500 p-4 mb-4">
                <p className="text-gray-700 mb-2">
                  <strong>Important:</strong> RunPlan has <strong>READ-ONLY</strong> access to your Strava data. We:
                </p>
                <ul className="list-disc pl-6 text-gray-700 space-y-1">
                  <li><strong>NEVER</strong> post activities to your Strava account</li>
                  <li><strong>NEVER</strong> modify or delete your existing Strava data</li>
                  <li><strong>NEVER</strong> access your location history, followers, messages, or photos</li>
                  <li>Only read activity data (distance, pace, time, elevation, heart rate)</li>
                </ul>
              </div>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">4.3 Data Usage</h3>
              <p className="text-gray-700 mb-4">
                We use your Strava activity data to:
              </p>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li>Match completed workouts to your planned training schedule</li>
                <li>Analyze training compliance, intensity, and volume</li>
                <li>Suggest adaptive adjustments to prevent overtraining and injury</li>
                <li>Provide personalized training insights</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">4.4 Revoking Access</h3>
              <p className="text-gray-700 mb-4">
                You can disconnect your Strava account at any time by:
              </p>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li>Using the "Disconnect Strava" button in your RunPlan account settings, or</li>
                <li>Visiting{' '}
                  <a
                    href="https://www.strava.com/settings/apps"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    Strava Settings → My Apps
                  </a>{' '}
                  and revoking RunPlan's access
                </li>
              </ul>
              <p className="text-gray-700 mb-4">
                When you disconnect Strava, your activity data and OAuth tokens will be deleted from our system within 30 days.
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">4.5 Strava API Agreement Compliance</h3>
              <p className="text-gray-700 mb-4">
                RunPlan complies with the Strava API Agreement and Brand Guidelines. We use Strava data solely for providing
                our training plan services. We do not guarantee Strava API availability, and service may be affected by
                Strava's rate limits or API changes.
              </p>
            </section>

            {/* Section 5 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">5. User Responsibilities</h2>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">5.1 Accurate Information</h3>
              <p className="text-gray-700 mb-4">
                You agree to provide accurate information about your fitness level, running experience, and training goals.
                Inaccurate information may result in inappropriate training recommendations.
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">5.2 Safe Training Practices</h3>
              <p className="text-gray-700 mb-4">You agree to:</p>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li>Listen to your body and adjust training as needed</li>
                <li>Seek professional medical advice before starting any training program</li>
                <li>Stop exercising and consult a doctor if you experience pain, dizziness, or discomfort</li>
                <li>Use proper running form, equipment, and safety precautions</li>
                <li>Follow local laws and regulations when training outdoors</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">5.3 Prohibited Conduct</h3>
              <p className="text-gray-700 mb-4">You agree NOT to:</p>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li>Use the Service for any unlawful purpose</li>
                <li>Attempt to gain unauthorized access to our systems or other users' accounts</li>
                <li>Reverse engineer, decompile, or disassemble any part of the Service</li>
                <li>Upload malicious code, viruses, or harmful content</li>
                <li>Harass, abuse, or harm other users or coaches</li>
                <li>Impersonate another person or entity</li>
                <li>Scrape, crawl, or systematically collect data from the Service</li>
                <li>Interfere with the proper functioning of the Service</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">5.4 Account Security</h3>
              <p className="text-gray-700 mb-4">
                You are responsible for maintaining the confidentiality of your account credentials and for all activities
                that occur under your account. Notify us immediately at{' '}
                <a href="mailto:support@runplan.app" className="text-blue-600 hover:underline">support@runplan.app</a>{' '}
                if you suspect unauthorized access.
              </p>
            </section>

            {/* Section 6 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">6. Health and Fitness Disclaimer</h2>

              <div className="bg-red-50 border-l-4 border-red-500 p-6 mb-4">
                <h3 className="text-xl font-semibold text-gray-800 mb-3">IMPORTANT HEALTH NOTICE</h3>
                <p className="text-gray-700 mb-4">
                  <strong>RunPlan provides fitness guidance and training plans, NOT medical advice.</strong>
                </p>
                <p className="text-gray-700 mb-4">
                  Before starting any exercise program, including using RunPlan's training plans, you should consult with
                  a qualified healthcare professional, especially if you:
                </p>
                <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-4">
                  <li>Have any pre-existing medical conditions (heart disease, diabetes, asthma, etc.)</li>
                  <li>Are pregnant or recently gave birth</li>
                  <li>Have a history of injuries</li>
                  <li>Are over 40 years old and new to exercise</li>
                  <li>Take any medications</li>
                  <li>Have concerns about your ability to exercise safely</li>
                </ul>
              </div>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">6.1 No Guarantees</h3>
              <p className="text-gray-700 mb-4">
                We do not guarantee that following our training plans will result in:
              </p>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li>Achieving your race goals or performance targets</li>
                <li>Injury prevention or improved health outcomes</li>
                <li>Weight loss or physical transformation</li>
                <li>Qualification for races or events</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">6.2 Individual Responsibility</h3>
              <p className="text-gray-700 mb-4">
                Training results vary based on individual fitness, genetics, nutrition, sleep, stress, and many other factors
                beyond our control. You are solely responsible for your training decisions and outcomes.
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">6.3 Risk Acknowledgment</h3>
              <p className="text-gray-700 mb-4">
                You acknowledge that running and physical exercise carry inherent risks, including but not limited to:
                muscle strain, sprains, fractures, cardiovascular events, and other injuries or health complications.
                You assume all risks associated with using our training plans.
              </p>
            </section>

            {/* Section 7 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">7. Subscription and Payments</h2>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">7.1 Free Features</h3>
              <p className="text-gray-700 mb-4">
                Basic training plan generation, Strava integration, and plan customization features are available free of charge.
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">7.2 Paid Coach Services</h3>
              <p className="text-gray-700 mb-4">
                Optional coach review services require payment. Current pricing:
              </p>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li><strong>Annual Subscription:</strong> £100 per year</li>
                <li><strong>Platform Fee:</strong> 10% of coach fees retained by RunPlan</li>
                <li><strong>Payment Processing:</strong> Handled securely via Stripe</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">7.3 Billing and Renewals</h3>
              <p className="text-gray-700 mb-4">
                Subscriptions renew automatically unless cancelled before the renewal date. You can cancel your subscription
                at any time through your account settings. Refunds are provided at our discretion on a case-by-case basis.
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">7.4 Payment Information</h3>
              <p className="text-gray-700 mb-4">
                Payment information is processed and stored by Stripe, our payment processor. We do not store your full
                credit card details on our servers. By providing payment information, you authorize us to charge the
                applicable fees to your payment method.
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">7.5 Price Changes</h3>
              <p className="text-gray-700 mb-4">
                We reserve the right to change our pricing with 30 days' notice. Changes will not affect existing subscriptions
                until renewal.
              </p>
            </section>

            {/* Section 8 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">8. Coach Services</h2>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">8.1 Coach Verification</h3>
              <p className="text-gray-700 mb-4">
                Coaches on RunPlan are verified and approved by our team. However, RunPlan does not employ coaches.
                Coaches are independent contractors who provide services directly to you.
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">8.2 Coach-User Relationship</h3>
              <p className="text-gray-700 mb-4">
                When you request a coach review:
              </p>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li>You enter into a direct relationship with the coach</li>
                <li>RunPlan facilitates the connection but is not a party to the coaching relationship</li>
                <li>The coach provides feedback based on their professional judgment</li>
                <li>You agree to share your training plan and relevant data with your chosen coach</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">8.3 No Guarantees</h3>
              <p className="text-gray-700 mb-4">
                We do not guarantee:
              </p>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li>Specific qualifications or expertise levels of coaches</li>
                <li>Quality or accuracy of coach feedback</li>
                <li>Response times for coach reviews</li>
                <li>Training results from following coach recommendations</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">8.4 Coach Conduct</h3>
              <p className="text-gray-700 mb-4">
                We expect coaches to maintain professional standards. If you experience issues with a coach, please contact us at{' '}
                <a href="mailto:support@runplan.app" className="text-blue-600 hover:underline">support@runplan.app</a>.
                We reserve the right to remove coaches who violate our standards or these Terms.
              </p>
            </section>

            {/* Section 9 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">9. Intellectual Property</h2>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">9.1 RunPlan Ownership</h3>
              <p className="text-gray-700 mb-4">
                All content, features, and functionality of RunPlan, including but not limited to:
              </p>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li>Training plan templates and algorithms</li>
                <li>Website design and user interface</li>
                <li>Software code and architecture</li>
                <li>Logos, trademarks, and branding</li>
                <li>Text, graphics, and other materials</li>
              </ul>
              <p className="text-gray-700 mb-4">
                are owned by RunPlan or our licensors and are protected by UK and international copyright, trademark, and
                intellectual property laws.
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">9.2 Limited License</h3>
              <p className="text-gray-700 mb-4">
                We grant you a limited, non-exclusive, non-transferable, revocable license to access and use RunPlan for
                personal, non-commercial purposes. You may:
              </p>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li>Create and customize training plans for your own use</li>
                <li>Export your plans in PDF, CSV, or iCal format</li>
                <li>Share your plans with the community (if you choose)</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">9.3 Restrictions</h3>
              <p className="text-gray-700 mb-4">You may NOT:</p>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li>Copy, modify, or distribute our training plan templates for commercial use</li>
                <li>Create derivative works or competing services based on RunPlan</li>
                <li>Remove or alter any copyright, trademark, or proprietary notices</li>
                <li>Use our intellectual property without written permission</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">9.4 User-Generated Content</h3>
              <p className="text-gray-700 mb-4">
                When you share training plans in the community, you grant RunPlan a non-exclusive, worldwide, royalty-free
                license to display and distribute that content on the platform. You retain ownership of your customizations,
                but our template structure remains our intellectual property.
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">9.5 Trademarks</h3>
              <p className="text-gray-700 mb-4">
                "RunPlan" and our logo are trademarks of RunPlan. "Strava" and the Strava logo are trademarks of Strava, Inc.
                All other trademarks belong to their respective owners.
              </p>
            </section>

            {/* Section 10 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">10. Limitation of Liability</h2>

              <div className="bg-yellow-50 border-l-4 border-yellow-500 p-6 mb-4">
                <h3 className="text-xl font-semibold text-gray-800 mb-3">IMPORTANT LEGAL NOTICE</h3>
                <p className="text-gray-700 mb-4">
                  TO THE FULLEST EXTENT PERMITTED BY LAW, RUNPLAN AND ITS OFFICERS, DIRECTORS, EMPLOYEES, COACHES,
                  AND AFFILIATES SHALL NOT BE LIABLE FOR:
                </p>
                <ul className="list-disc pl-6 text-gray-700 space-y-2">
                  <li><strong>Personal Injury or Health Issues:</strong> Any injuries, health complications, or medical conditions
                    arising from your use of our training plans</li>
                  <li><strong>Training Results:</strong> Failure to achieve your training goals or race performance targets</li>
                  <li><strong>Third-Party Services:</strong> Issues with Strava API, payment processing, or other third-party integrations</li>
                  <li><strong>Data Loss:</strong> Loss of training data, plans, or account information</li>
                  <li><strong>Service Interruptions:</strong> Downtime, technical issues, or service unavailability</li>
                  <li><strong>Coach Services:</strong> Actions, advice, or conduct of independent coaches</li>
                  <li><strong>Indirect Damages:</strong> Lost profits, lost data, or consequential damages</li>
                </ul>
              </div>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">10.1 Maximum Liability</h3>
              <p className="text-gray-700 mb-4">
                Our total liability to you for any claims arising from your use of RunPlan shall not exceed the amount you
                paid to RunPlan in the 12 months preceding the claim, or £100, whichever is less.
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">10.2 Assumption of Risk</h3>
              <p className="text-gray-700 mb-4">
                BY USING RUNPLAN, YOU ACKNOWLEDGE AND AGREE THAT YOU ASSUME ALL RISKS ASSOCIATED WITH PHYSICAL TRAINING
                AND EXERCISE. You release RunPlan from any liability for injuries or damages resulting from your training activities.
              </p>
            </section>

            {/* Section 11 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">11. Service Availability and Warranties</h2>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">11.1 "As Is" and "As Available"</h3>
              <p className="text-gray-700 mb-4">
                RunPlan is provided on an "AS IS" and "AS AVAILABLE" basis without warranties of any kind, either express or implied,
                including but not limited to:
              </p>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li>Warranties of merchantability</li>
                <li>Fitness for a particular purpose</li>
                <li>Non-infringement</li>
                <li>Uninterrupted or error-free operation</li>
                <li>Accuracy or reliability of content</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">11.2 Service Modifications</h3>
              <p className="text-gray-700 mb-4">
                We reserve the right to:
              </p>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li>Modify, suspend, or discontinue any feature or the entire Service</li>
                <li>Change pricing or subscription terms</li>
                <li>Update training plan templates or algorithms</li>
                <li>Impose usage limits or restrictions</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">11.3 Third-Party Dependencies</h3>
              <p className="text-gray-700 mb-4">
                Our Service depends on third-party services (Strava API, Firebase, Stripe, etc.). We are not responsible for
                outages, changes, or discontinuation of these third-party services.
              </p>
            </section>

            {/* Section 12 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">12. Termination</h2>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">12.1 Termination by You</h3>
              <p className="text-gray-700 mb-4">
                You may terminate your account at any time by:
              </p>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li>Deleting your account through account settings</li>
                <li>Contacting us at <a href="mailto:support@runplan.app" className="text-blue-600 hover:underline">support@runplan.app</a></li>
              </ul>
              <p className="text-gray-700 mb-4">
                Upon termination, your data will be deleted within 30 days according to our{' '}
                <Link to="/privacy" className="text-blue-600 hover:underline">Privacy Policy</Link>.
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">12.2 Termination by Us</h3>
              <p className="text-gray-700 mb-4">
                We may suspend or terminate your account if you:
              </p>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li>Violate these Terms or our policies</li>
                <li>Engage in abusive, fraudulent, or illegal activities</li>
                <li>Fail to pay applicable fees</li>
                <li>Pose a security risk to our Service or other users</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">12.3 Effect of Termination</h3>
              <p className="text-gray-700 mb-4">
                Upon termination:
              </p>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li>Your access to the Service will cease immediately</li>
                <li>You will lose access to your training plans and data</li>
                <li>Outstanding payment obligations remain due</li>
                <li>Provisions regarding liability, intellectual property, and dispute resolution survive termination</li>
              </ul>
            </section>

            {/* Section 13 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">13. Governing Law and Jurisdiction</h2>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">13.1 Applicable Law</h3>
              <p className="text-gray-700 mb-4">
                These Terms are governed by and construed in accordance with the laws of Scotland and the United Kingdom,
                without regard to conflict of law principles.
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">13.2 Jurisdiction</h3>
              <p className="text-gray-700 mb-4">
                Any disputes arising from these Terms or your use of RunPlan shall be subject to the exclusive jurisdiction
                of the courts of Scotland.
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">13.3 Dispute Resolution</h3>
              <p className="text-gray-700 mb-4">
                Before initiating legal proceedings, we encourage you to contact us at{' '}
                <a href="mailto:support@runplan.app" className="text-blue-600 hover:underline">support@runplan.app</a>{' '}
                to attempt to resolve disputes informally.
              </p>
            </section>

            {/* Section 14 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">14. Changes to These Terms</h2>
              <p className="text-gray-700 mb-4">
                We may update these Terms from time to time. Changes will be effective when posted on this page, with the
                "Last Updated" date revised. Material changes will be communicated via:
              </p>
              <ul className="list-disc pl-6 mb-4 text-gray-700 space-y-2">
                <li>Email notification to your registered address</li>
                <li>Prominent notice on the website</li>
                <li>In-app notification</li>
              </ul>
              <p className="text-gray-700 mb-4">
                Your continued use of RunPlan after changes are posted constitutes acceptance of the updated Terms.
                If you do not agree to the changes, you must stop using the Service and may delete your account.
              </p>
            </section>

            {/* Section 15 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">15. Miscellaneous</h2>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">15.1 Entire Agreement</h3>
              <p className="text-gray-700 mb-4">
                These Terms, together with our{' '}
                <Link to="/privacy" className="text-blue-600 hover:underline">Privacy Policy</Link>,
                constitute the entire agreement between you and RunPlan regarding the Service.
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">15.2 Severability</h3>
              <p className="text-gray-700 mb-4">
                If any provision of these Terms is found to be invalid or unenforceable, the remaining provisions will
                continue in full force and effect.
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">15.3 Waiver</h3>
              <p className="text-gray-700 mb-4">
                Our failure to enforce any right or provision of these Terms does not constitute a waiver of that right or provision.
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">15.4 Assignment</h3>
              <p className="text-gray-700 mb-4">
                You may not assign or transfer these Terms or your account without our written consent. We may assign our
                rights and obligations without restriction.
              </p>

              <h3 className="text-xl font-semibold text-gray-800 mb-3">15.5 Force Majeure</h3>
              <p className="text-gray-700 mb-4">
                We are not liable for delays or failures in performance resulting from causes beyond our reasonable control,
                including natural disasters, war, terrorism, labor disputes, or internet service provider failures.
              </p>
            </section>

            {/* Section 16 */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">16. Contact Information</h2>
              <p className="text-gray-700 mb-4">
                If you have questions about these Terms, please contact us:
              </p>

              <div className="bg-gray-50 border border-gray-300 rounded p-6">
                <p className="text-gray-700 mb-2">
                  <strong>RunPlan</strong>
                </p>
                <p className="text-gray-700 mb-2">
                  Email: <a href="mailto:support@runplan.app" className="text-blue-600 hover:underline">support@runplan.app</a>
                </p>
                <p className="text-gray-700 mb-2">
                  Legal Enquiries: <a href="mailto:legal@runplan.app" className="text-blue-600 hover:underline">legal@runplan.app</a>
                </p>
                <p className="text-gray-700 mb-2">
                  Website: <a href="https://runplan.run" className="text-blue-600 hover:underline">https://runplan.run</a>
                </p>
                <p className="text-gray-700">
                  Location: Scotland, United Kingdom
                </p>
              </div>
            </section>

            {/* Acknowledgment */}
            <section className="mb-8">
              <div className="bg-blue-50 border-l-4 border-blue-500 p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-2">Acknowledgment</h3>
                <p className="text-gray-700">
                  BY USING RUNPLAN, YOU ACKNOWLEDGE THAT YOU HAVE READ, UNDERSTOOD, AND AGREE TO BE BOUND BY THESE TERMS OF USE
                  AND OUR PRIVACY POLICY. IF YOU DO NOT AGREE, DO NOT USE OUR SERVICE.
                </p>
              </div>
            </section>

            {/* Footer Links */}
            <div className="mt-12 pt-6 border-t border-gray-300 text-center">
              <p className="text-gray-600 mb-4">
                For information about how we handle your data, please see our{' '}
                <Link to="/privacy" className="text-blue-600 hover:underline font-semibold">
                  Privacy Policy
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
