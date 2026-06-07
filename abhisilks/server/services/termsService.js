// server/services/termsService.js
const Terms = require('../models/Terms');

const DEFAULT_TERMS_CONTENT = `**AbhiSilks™ — Terms & Conditions**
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
- AbhiSilks™ reserves the right to cancel any order at its discretion.

**7. PRODUCT DESCRIPTIONS & IMAGES**

- We make every effort to display accurate colours and product details, but slight variations may occur.
- Such variations are not a valid reason for return.

**8. PAYMENT & PRICING**

- All prices are in Indian Rupees (INR) and include applicable taxes unless stated otherwise.
- AbhiSilks™ reserves the right to change prices at any time without notice.

**9. INTELLECTUAL PROPERTY**

- All content on AbhiSilks™ is owned by AbhiSilks™ and protected by copyright law.

**10. PRIVACY**

- We collect personal data to process orders and improve our services.
- We do not sell your personal data to third parties.

**11. LIMITATION OF LIABILITY**

- AbhiSilks™ is not liable for any indirect, incidental, or consequential damages.

**12. GOVERNING LAW**

These terms are governed by the laws of India. Any disputes shall be subject to the exclusive jurisdiction of the courts in Hyderabad, Telangana, India.

**13. CONTACT**

For queries, reach us at: abhisilks777@gmail.com

By accepting these terms, you confirm that you are 18 years or older, have read and understood this agreement, and agree to be bound by it.`;

const getOrCreateTerms = async () => {
  let terms = await Terms.findOne().sort({ updatedAt: -1 });
  if (!terms) {
    terms = new Terms({ version: '2.0', content: DEFAULT_TERMS_CONTENT });
    await terms.save();
  }
  return terms;
};

module.exports = { getOrCreateTerms, DEFAULT_TERMS_CONTENT };
