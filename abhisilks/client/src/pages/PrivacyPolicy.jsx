import { ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const LAST_UPDATED = '5 June 2026';

export default function PrivacyPolicy() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-white pb-16">
      <div className="sticky top-0 z-10 bg-white border-b flex items-center gap-3 px-4 py-3">
        <button onClick={() => navigate(-1)}><ChevronLeft className="w-6 h-6" /></button>
        <h1 className="font-bold text-lg">Privacy Policy</h1>
      </div>

      <article className="prose prose-sm max-w-lg mx-auto px-6 py-6 text-gray-700">
        <p className="text-xs text-gray-400 mb-6">Last updated: {LAST_UPDATED}</p>

        <Section title="1. What data we collect">
          <p>When you use AbhiSilks, we collect:</p>
          <ul>
            <li><strong>Account information</strong> — name, email address, phone number</li>
            <li><strong>Order information</strong> — items purchased, delivery address, payment status</li>
            <li><strong>Device information</strong> — device type, operating system (for app compatibility)</li>
            <li><strong>Usage data</strong> — pages visited, search queries, time spent (for improving the app)</li>
            <li><strong>Photos</strong> — only when you choose to use the try-on or review features</li>
          </ul>
        </Section>

        <Section title="2. How we use it">
          <ul>
            <li>To process and deliver your orders</li>
            <li>To send order status updates via WhatsApp or SMS</li>
            <li>To improve our product recommendations</li>
            <li>To prevent fraud</li>
            <li>To comply with Indian law (GST, consumer protection)</li>
          </ul>
          <p>We do <strong>not</strong> use your data for advertising to third parties.</p>
        </Section>

        <Section title="3. Who we share it with">
          <p>We operate as a sovereign data business. Your data stays with us. We share only what is strictly required:</p>
          <ul>
            <li><strong>Delivery partners</strong> — your name and address to ship your order</li>
            <li><strong>Payment gateway (Razorpay)</strong> — only your transaction details, never your full card number</li>
            <li><strong>WhatsApp / Meta</strong> — only your phone number to send delivery updates, if you opt in</li>
          </ul>
          <p>We never sell your data to anyone.</p>
        </Section>

        <Section title="4. Your rights">
          <ul>
            <li><strong>Access</strong> — request a copy of all data we hold about you</li>
            <li><strong>Correction</strong> — update incorrect information from your account settings</li>
            <li><strong>Deletion</strong> — request deletion of your account and data</li>
            <li><strong>Opt-out</strong> — unsubscribe from marketing messages at any time</li>
          </ul>
        </Section>

        <Section title="5. Data security">
          <p>All data is encrypted in transit (HTTPS) and at rest. Passwords are hashed using bcrypt. We do not store card numbers.</p>
        </Section>

        <Section title="6. Children">
          <p>AbhiSilks is not directed at children under 18. We do not knowingly collect data from minors.</p>
        </Section>

        <Section title="7. Contact us">
          <p>For any privacy concerns: <strong>hello@abhisilks.com</strong></p>
          <p>AbhiSilks, India</p>
        </Section>
      </article>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="mb-6">
      <h2 className="text-base font-bold text-gray-900 mb-2">{title}</h2>
      <div className="text-sm text-gray-600 space-y-2">{children}</div>
    </div>
  );
}
