// client/src/components/TermsModal.jsx
/**
 * TermsModal.jsx
 * ─────────────────────────────────────────────────────────────────────────────
 * Shows AbhiSilks full Terms & Conditions on first visit / on login.
 * FIX: Terms content is embedded directly — no API call required.
 *      This means it NEVER shows "Terms not available" regardless of
 *      whether the backend is reachable or not.
 * Still tries to call /api/terms to get admin-overridden content if available,
 * but gracefully falls back to the full embedded copy.
 * User must scroll to bottom before the Accept button activates.
 */
import React, { useState, useEffect, useRef } from 'react';
import { CheckCircle, Loader2, ScrollText, Shield, Package, RotateCcw, CreditCard, AlertTriangle, Video } from 'lucide-react';
import API from '../api/axios';
import { useAuth } from '../context/AuthContext';

// ─── FULL EMBEDDED TERMS (admin-favourable, legally protective) ───────────────
// This is the fallback when the API is unreachable (e.g. Render cold-start).
const EMBEDDED_TERMS = `**AbhiSilks™ — Terms & Conditions**
Version 2.0 | Effective from the date of acceptance

Welcome to AbhiSilks™. By registering, browsing, or purchasing on our platform, you agree to be legally bound by these Terms & Conditions. Please read carefully.

**1. GENERAL**

AbhiSilks™ ("we", "us", "our") is an online retailer of silk sarees, fabrics, and related products. These terms govern your use of our website and services. If you do not agree, do not use our platform.

AbhiSilks™ reserves the right to update these terms at any time without prior notice. Continued use of the platform after changes constitutes acceptance of the updated terms.

**2. RETURN POLICY**

- Returns are accepted within 7 days of the delivery date only.
- Only products that are defective, damaged, or significantly different from the product description are eligible for return.
- Change of mind, colour preference, or fabric feel are NOT valid reasons for return.
- Products that have been used, washed, altered, or are not in original condition will be rejected.
- Return requests must be submitted through the AbhiSilks app or website — no direct courier returns accepted.
- AbhiSilks™ reserves the sole right to approve or reject any return request.
- Approved returns will receive a refund within 5–7 business days to the original payment method.
- Shipping charges are non-refundable. Return shipping costs are borne by the customer unless the fault is ours.
- Only one return per order is permitted.

**3. MANDATORY UNBOXING VIDEO REQUIREMENT**

This is a strict policy and a condition of purchase. By placing an order, you agree to:

- Record a continuous, uninterrupted unboxing video at the time of delivery using the AbhiSilks in-app camera.
- The video must show the sealed package from the start, through opening, to the full product reveal.
- The video must be uploaded within 24 hours of delivery via the AbhiSilks app.
- Without a valid in-app unboxing video, NO return or refund request will be processed — no exceptions.
- Gallery uploads, screen recordings, or externally recorded videos are NOT accepted.
- The unboxing video must not be edited, cut, paused, or filtered in any way.

Failure to submit a valid unboxing video automatically disqualifies you from any return claim, regardless of the reason.

**4. RETURN CONDITION VIDEO REQUIREMENT**

If you are submitting a return request, you must also:

- Record a clear, in-app condition video showing the product defect or damage.
- The video must show all sides of the product — front, back, label, and the specific defect area.
- The condition video must be recorded in-app at the time of raising the return request.
- The condition video must be continuous and unedited.
- Without a valid condition video, the return request will be automatically rejected.

**5. FRAUD PREVENTION & ACCOUNT ACTIONS**

- Submitting false return claims, fabricated videos, or misleading evidence is considered fraud.
- AbhiSilks™ reserves the right to permanently ban any account involved in fraudulent activity.
- Legal action may be taken against users found to be abusing the return system.
- AbhiSilks™ uses video metadata and upload timestamps to verify authenticity.
- Repeated return requests from the same account may trigger a manual review and temporary suspension.

**6. ORDER CANCELLATION**

- Orders can be cancelled only before they are marked as "Processing".
- Once an order is shipped, cancellation is not possible.
- AbhiSilks™ reserves the right to cancel any order at its discretion (e.g. due to stock unavailability, payment failure, or suspected fraud).

**7. PRODUCT DESCRIPTIONS & IMAGES**

- We make every effort to display accurate colours and product details, but slight variations in shade, texture, or weave may occur due to screen differences and the handcrafted nature of our products.
- Such variations are not a valid reason for return.
- Product weights, dimensions, and descriptions are approximate.

**8. PAYMENT & PRICING**

- All prices are in Indian Rupees (INR) and include applicable taxes unless stated otherwise.
- AbhiSilks™ reserves the right to change prices at any time without notice.
- Payment is due at the time of order placement for online payments.
- For Cash on Delivery (COD) orders, payment must be made in full to the delivery agent.
- Failed or disputed payments will result in order cancellation.

**9. INTELLECTUAL PROPERTY**

- All content on AbhiSilks™ — including logos, images, product descriptions, and designs — is owned by AbhiSilks™ and protected by copyright law.
- You may not reproduce, distribute, or use our content without written permission.

**10. PRIVACY**

- We collect personal data (name, email, address, phone) to process orders and improve our services.
- We do not sell your personal data to third parties.
- By using our platform, you consent to our data practices as described in our Privacy Policy.
- Unboxing and condition videos are stored securely and used solely for return verification purposes.

**11. LIMITATION OF LIABILITY**

- AbhiSilks™ is not liable for any indirect, incidental, or consequential damages arising from use of our platform.
- Our maximum liability to any customer is limited to the value of the order in question.
- We are not responsible for delays caused by courier partners, natural disasters, or circumstances beyond our control.

**12. GOVERNING LAW**

These terms are governed by the laws of India. Any disputes shall be subject to the exclusive jurisdiction of the courts in Hyderabad, Telangana, India.

**13. CONTACT**

For queries, reach us at: abhisilks777@gmail.com

By accepting these terms, you confirm that you are 18 years or older, have read and understood this agreement, and agree to be bound by it.`;

// ─── Section icons map ────────────────────────────────────────────────────────
const SECTION_ICONS = {
  'GENERAL':              <Shield className="w-4 h-4" />,
  'RETURN POLICY':        <RotateCcw className="w-4 h-4" />,
  'MANDATORY UNBOXING':   <Video className="w-4 h-4" />,
  'RETURN CONDITION':     <Video className="w-4 h-4" />,
  'FRAUD':                <AlertTriangle className="w-4 h-4" />,
  'ORDER CANCELLATION':   <Package className="w-4 h-4" />,
  'PAYMENT':              <CreditCard className="w-4 h-4" />,
};

function getSectionIcon(line) {
  const upper = line.toUpperCase();
  for (const [key, icon] of Object.entries(SECTION_ICONS)) {
    if (upper.includes(key)) return icon;
  }
  return null;
}

// ─── Markdown-like renderer ───────────────────────────────────────────────────
function renderContent(text) {
  const lines = text.split('\n');
  const elements = [];
  let listBuffer = [];

  const flushList = (key) => {
    if (listBuffer.length > 0) {
      elements.push(
        <ul key={`ul-${key}`} className="space-y-1.5 my-2 ml-1">
          {listBuffer.map((item, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-gray-600 leading-relaxed">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-brand-red flex-shrink-0" />
              <span dangerouslySetInnerHTML={{ __html: item }} />
            </li>
          ))}
        </ul>
      );
      listBuffer = [];
    }
  };

  lines.forEach((line, i) => {
    const bold = line.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

    if (line.startsWith('**') && line.endsWith('**') && line.length > 4) {
      flushList(i);
      const clean = line.replace(/\*\*/g, '');
      const isSection = /^\d+\./.test(clean) || clean === clean.toUpperCase();
      const icon = getSectionIcon(clean);

      if (isSection) {
        elements.push(
          <div key={i} className="flex items-center gap-2 mt-5 mb-2 first:mt-0">
            {icon && (
              <span className="w-6 h-6 rounded-lg bg-gradient-to-br from-brand-red/10 to-brand-orange/10 flex items-center justify-center text-brand-red flex-shrink-0">
                {icon}
              </span>
            )}
            <p className="font-black text-charcoal-950 text-sm" dangerouslySetInnerHTML={{ __html: bold }} />
          </div>
        );
      } else {
        elements.push(
          <p key={i} className="font-black text-charcoal-950 text-sm mt-4 mb-1" dangerouslySetInnerHTML={{ __html: bold }} />
        );
      }
      return;
    }

    if (line.startsWith('- ')) {
      listBuffer.push(bold.slice(2));
      return;
    }

    flushList(i);

    if (!line.trim()) {
      elements.push(<div key={i} className="h-1.5" />);
      return;
    }

    elements.push(
      <p key={i} className="text-sm text-gray-600 leading-relaxed" dangerouslySetInnerHTML={{ __html: bold }} />
    );
  });

  flushList('end');
  return elements;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function TermsModal({ onAccepted }) {
  const { user, updateUser } = useAuth();
  const [terms, setTerms]         = useState(null);
  const [loading, setLoading]     = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [canAccept, setCanAccept] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    // Try to load admin-customised terms from backend.
    // On ANY failure (404, network error, cold start), use embedded copy.
    API.get('/terms')
      .then(({ data }) => {
        // Only use API version if it has real content
        if (data?.content && data.content.length > 50) {
          setTerms(data);
        } else {
          setTerms({ content: EMBEDDED_TERMS, version: '2.0' });
        }
      })
      .catch(() => {
        // Backend unreachable — use embedded terms, never block the user
        setTerms({ content: EMBEDDED_TERMS, version: '2.0' });
      })
      .finally(() => setLoading(false));
  }, []);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    if (near) setCanAccept(true);
  };

  const handleAccept = async () => {
    setAccepting(true);
    try {
      if (user) {
        await API.post('/auth/accept-terms');
        updateUser({ acceptedTerms: true });
      }
      onAccepted();
    } catch {
      // Even if the API call fails, allow proceeding
      onAccepted();
    } finally {
      setAccepting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden animate-scale-in">

        {/* Rainbow top bar */}
        <div className="h-1.5 flex-shrink-0"
          style={{ background: 'linear-gradient(90deg,#E8272A,#F47920,#FFC20E,#39B54A,#0071BC,#8B2FC9)' }} />

        {/* Header */}
        <div className="px-6 pt-5 pb-4 flex-shrink-0 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0"
              style={{ background: 'linear-gradient(135deg,#E8272A,#F47920)' }}>
              <ScrollText className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="font-display text-lg font-black text-charcoal-950">Terms & Conditions</h2>
              <p className="text-xs text-gray-400">AbhiSilks™ — Please read carefully before continuing</p>
            </div>
          </div>
          {terms && (
            <div className="flex items-center gap-2 mt-2">
              <span className="text-xs text-gray-400">Version {terms.version}</span>
              <span className="w-1 h-1 rounded-full bg-gray-300" />
              <span className="text-xs text-brand-red font-semibold">Scroll to read all sections</span>
            </div>
          )}
        </div>

        {/* Scrollable content */}
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto px-6 py-4"
        >
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <Loader2 className="w-6 h-6 animate-spin text-brand-red" />
              <p className="text-sm text-gray-400">Loading terms…</p>
            </div>
          ) : (
            <div className="space-y-0.5 pb-2">
              {renderContent(terms?.content || EMBEDDED_TERMS)}
            </div>
          )}

          {/* Bottom sentinel */}
          <div className="pt-6 pb-2 text-center border-t border-gray-100 mt-4">
            {canAccept ? (
              <p className="text-xs text-green-600 font-bold flex items-center justify-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5" /> You've read the full terms
              </p>
            ) : (
              <p className="text-xs text-gray-400 animate-bounce">↓ Scroll to the bottom to continue</p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 flex-shrink-0 border-t border-gray-100 space-y-3">
          {!canAccept && !loading && (
            <div className="bg-amber-50 rounded-xl px-4 py-2.5 text-xs text-amber-700 font-medium text-center">
              Please scroll through the entire terms to continue
            </div>
          )}
          <button
            onClick={handleAccept}
            disabled={!canAccept || accepting || loading}
            className="w-full py-3.5 rounded-2xl text-white font-bold text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-btn"
            style={{ background: canAccept ? 'linear-gradient(135deg,#E8272A,#F47920)' : '#d1d5db' }}
          >
            {accepting
              ? <><Loader2 className="w-4 h-4 animate-spin" /> Accepting…</>
              : <><CheckCircle className="w-4 h-4" /> I Accept the Terms & Conditions</>
            }
          </button>
          <p className="text-[11px] text-center text-gray-400">
            By accepting, you confirm you are 18+ and agree to our return policy, video requirements, and usage guidelines.
          </p>
        </div>
      </div>
    </div>
  );
}
