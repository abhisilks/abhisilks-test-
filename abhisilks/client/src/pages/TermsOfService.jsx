import { ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const LAST_UPDATED = '5 June 2026';

export default function TermsOfService() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-white pb-16">
      <div className="sticky top-0 z-10 bg-white border-b flex items-center gap-3 px-4 py-3">
        <button onClick={() => navigate(-1)}><ChevronLeft className="w-6 h-6" /></button>
        <h1 className="font-bold text-lg">Terms of Service</h1>
      </div>

      <article className="max-w-lg mx-auto px-6 py-6 text-gray-700">
        <p className="text-xs text-gray-400 mb-6">Last updated: {LAST_UPDATED}</p>

        <Section title="1. Acceptance of terms">
          <p>By using AbhiSilks, you agree to these terms. If you disagree, please do not use the app.</p>
        </Section>

        <Section title="2. Products and pricing">
          <p>All products are handwoven and handcrafted. Slight variations in colour and texture are natural characteristics of handloom fabric and are not defects.</p>
          <p>Prices are in Indian Rupees (₹) and inclusive of applicable taxes. We reserve the right to change prices at any time. Orders placed before a price change will be honoured at the original price.</p>
        </Section>

        <Section title="3. Orders and payment">
          <p>An order is confirmed only after payment is successful. We reserve the right to cancel an order if the product is unavailable or payment cannot be verified.</p>
          <p>Payments are processed securely by Razorpay. We do not store card details.</p>
        </Section>

        <Section title="4. Returns and refunds">
          <p>You may return a product within 7 days of delivery if it is defective or significantly different from the listing. Returns require an unboxing video recorded at the time of opening.</p>
          <p>Refunds are processed to the original payment method within 5–7 business days after return approval.</p>
          <p>Custom orders cannot be returned unless defective.</p>
        </Section>

        <Section title="5. Delivery">
          <p>Delivery timelines are estimates. AbhiSilks is not responsible for delays caused by courier partners, natural events, or incorrect addresses provided by the buyer.</p>
        </Section>

        <Section title="6. Prohibited uses">
          <p>You may not use AbhiSilks to:</p>
          <ul className="list-disc pl-4 space-y-1">
            <li>Resell products without prior written consent</li>
            <li>Abuse or harass our staff or weavers</li>
            <li>Submit fraudulent orders or chargebacks</li>
            <li>Attempt to access systems or data you are not authorised to access</li>
          </ul>
        </Section>

        <Section title="7. Intellectual property">
          <p>All photographs, designs, and branding belong to AbhiSilks. Do not reproduce without permission.</p>
        </Section>

        <Section title="8. Governing law">
          <p>These terms are governed by the laws of India. Disputes are subject to the exclusive jurisdiction of courts in India.</p>
        </Section>

        <Section title="9. Contact">
          <p>Questions: <strong>hello@abhisilks.com</strong></p>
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
