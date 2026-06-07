'use client';

import React from 'react';

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white shadow-lg rounded-lg p-6 sm:p-8 lg:p-10">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Privacy Policy
            </h1>
            <p className="text-lg text-gray-600">
              Effective Date: January 5, 2026
            </p>
          </div>

          {/* Introduction */}
          <div className="mb-8">
            <p className="text-gray-700 leading-relaxed mb-4">
              Welcome to Smart TechInfo ("we", "us", "our").
            </p>
            <p className="text-gray-700 leading-relaxed mb-4">
              Your privacy matters to us. This Privacy Policy explains how we collect, use, share, and
              protect information when you visit or interact with{' '}
              <a href="https://smarttechinfo.in/" className="text-blue-600 hover:underline">
                https://smarttechinfo.in/
              </a>{' '}
              ("Website") and use our services such as booking appliance repair, contacting us, or subscribing to
              updates.
            </p>
            <p className="text-gray-700 leading-relaxed">
              By using our Website or services, you agree to the terms of this Privacy Policy.
            </p>
          </div>

          {/* Section 1 */}
          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              1. INFORMATION WE COLLECT
            </h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              We collect information in two ways:
            </p>
            
            <div className="mb-6">
              <h3 className="text-xl font-medium text-gray-900 mb-3">
                A. Information You Provide Directly
              </h3>
              <p className="text-gray-700 leading-relaxed mb-3">
                When you interact with our Website or services, you may voluntarily provide:
              </p>
              <ul className="list-disc pl-6 space-y-2 text-gray-700">
                <li><strong>Contact Details:</strong> name, email address, phone number</li>
                <li><strong>Service Details:</strong> device/appliance information, preferred service date/time</li>
                <li><strong>Communication Content:</strong> messages, feedback, or inquiry details</li>
                <li><strong>Account Details:</strong> if you choose to create a login or booking profile</li>
              </ul>
            </div>

            <div>
              <h3 className="text-xl font-medium text-gray-900 mb-3">
                B. Automatically Collected Information
              </h3>
              <p className="text-gray-700 leading-relaxed mb-3">
                We may automatically collect some data to improve your experience:
              </p>
              <ul className="list-disc pl-6 space-y-2 text-gray-700 mb-3">
                <li>Device and browser type</li>
                <li>IP address</li>
                <li>Pages visited, date and time of visits</li>
                <li>Analytics data using cookies and similar technologies</li>
              </ul>
              <p className="text-gray-700 leading-relaxed">
                This helps us understand how users use our Website and improve performance.
              </p>
            </div>
          </section>

          {/* Section 2 */}
          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              2. HOW WE USE YOUR INFORMATION
            </h2>
            <p className="text-gray-700 leading-relaxed mb-3">
              We use the data we collect to:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-gray-700">
              <li><strong>Provide & Improve Services:</strong> process your service bookings and requests</li>
              <li><strong>Respond to Inquiries and Support:</strong> communicate with you about your requests</li>
              <li><strong>Personalize Your Experience:</strong> present relevant content and updates</li>
              <li><strong>Analytics & Website Maintenance:</strong> understand usage patterns and improve Website performance</li>
              <li><strong>Authentication & Security:</strong> protect user accounts and prevent misuse</li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              3. COOKIES & TRACKING TECHNOLOGIES
            </h2>
            <p className="text-gray-700 leading-relaxed mb-3">
              We use cookies and similar tools to:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-gray-700 mb-4">
              <li>Enhance website usability</li>
              <li>Remember preferences</li>
              <li>Collect analytics data</li>
            </ul>
            <p className="text-gray-700 leading-relaxed">
              You can manage cookies through your browser settings, but disabling cookies may affect
              how parts of the Website function.
            </p>
          </section>

          {/* Section 4 */}
          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              4. HOW WE SHARE YOUR INFORMATION
            </h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              We will never sell or rent your personal information.
            </p>
            <p className="text-gray-700 leading-relaxed mb-3">
              We may share your data only in limited and necessary situations:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-gray-700 mb-4">
              <li>With trusted service providers helping us operate the Website or services</li>
              <li>With technicians and partners to fulfill your service booking</li>
              <li>If required by law or legal process</li>
            </ul>
            <p className="text-gray-700 leading-relaxed">
              We take steps to ensure third parties handle your information securely and confidentially.
            </p>
          </section>

          {/* Section 5 */}
          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              5. DATA SECURITY
            </h2>
            <p className="text-gray-700 leading-relaxed">
              We implement reasonable technical and administrative safeguards to protect your information
              from unauthorized access, alteration, loss, or misuse. However, no method of online data
              transmission is 100% secure.
            </p>
          </section>

          {/* Section 6 */}
          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              6. CHILDREN'S PRIVACY
            </h2>
            <p className="text-gray-700 leading-relaxed">
              Our Website and services are not directed toward children under the age of 13. We do not
              knowingly collect personal information from children under 13. If you believe we have
              collected such information, please contact us so we can remove it.
            </p>
          </section>

          {/* Section 7 */}
          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              7. YOUR RIGHTS & CHOICES
            </h2>
            <p className="text-gray-700 leading-relaxed mb-3">
              You can:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-gray-700 mb-4">
              <li>Review or update your personal information</li>
              <li>Opt out of marketing communications</li>
              <li>Request deletion of your account or data (unless legally required to retain it)</li>
            </ul>
            <p className="text-gray-700 leading-relaxed">
              To exercise these choices, contact us using the details below.
            </p>
          </section>

          {/* Section 8 */}
          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              8. LINKS TO THIRD-PARTY WEBSITES
            </h2>
            <p className="text-gray-700 leading-relaxed">
              Our Website may contain links to external sites (e.g., social media or partner pages). We are
              not responsible for the privacy practices or content of these other sites.
            </p>
          </section>

          {/* Section 9 */}
          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              9. CHANGES TO THIS POLICY
            </h2>
            <p className="text-gray-700 leading-relaxed">
              We may update this Privacy Policy from time to time. We will notify you by updating the
              "Effective Date" at the top of this page. Continued use of our Website or services after
              changes means you accept the updated policy.
            </p>
          </section>

          {/* Section 10 - Contact */}
          <section className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              10. CONTACT US
            </h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              If you have questions about this Privacy Policy, data practices, or want to make a request
              regarding your information, you can contact:
            </p>
            <div className="bg-gray-50 rounded-lg p-4 space-y-3">
              <div className="flex items-center space-x-3">
                <span className="text-2xl">📧</span>
                <div>
                  <span className="font-medium text-gray-900">Email: </span>
                  <a href="mailto:smarttechinfo68@gmail.com" className="text-blue-600 hover:underline">
                    smarttechinfo68@gmail.com
                  </a>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <span className="text-2xl">📞</span>
                <div>
                  <span className="font-medium text-gray-900">Phone: </span>
                  <a href="tel:9685530890" className="text-blue-600 hover:underline">
                    9685530890
                  </a>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <span className="text-2xl">📍</span>
                <div>
                  <span className="font-medium text-gray-900">Address: </span>
                  <span className="text-gray-700">Mandav Road, Dhar, India</span>
                </div>
              </div>
            </div>
          </section>

          {/* Footer */}
          <div className="text-center pt-8 border-t border-gray-200">
            <p className="text-sm text-gray-500">
              Last updated: January 5, 2026
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}