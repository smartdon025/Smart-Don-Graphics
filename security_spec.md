# Smart Don Graphics — Firestore Security Specification

## 1. Data Invariants
1. **Inquiries (`inquiries/{inquiryId}`)**: Only the verified Studio Admin (`aliwala377@gmail.com` with `email_verified == true` or listed in `admins/{uid}`) may `get`, `list`, `update`, or `delete` customer inquiries (containing PII such as phone numbers). Customers may `create` new inquiries only with `status == 'new'`, server timestamps (`request.time`), and strictly bounded string lengths.
2. **Order Tracking (`orderTracks/{trackingCode}`)**: Split non-PII collection keyed by exact `trackingCode` (`^[A-Z0-9\-]{4,32}$`). Anyone with the exact `trackingCode` may `get` that single document; `list` and `delete` are strictly restricted to verified Studio Admins.
   - Public `create` is restricted to `stage == 'received'`, no pre-approved proof, `revisionsUsed == 0`, and `paymentStatus == 'unpaid'`.
   - Tiered `update`: Studio Admins can update all order milestone, draft proof, and payment/receipt fields. Clients holding the exact tracking code may ONLY update `proofStatus`, `clientFeedback`, `revisionsUsed`, `stage`, and `updatedAt` when a draft proof is currently `pending_review`, and may only either approve (`stage == 'ready'`, `revisionsUsed` unchanged) or request a revision while `revisionsUsed < 2` (`revisionsUsed == existing + 1`, non-empty feedback). Clients can NEVER modify `paymentStatus`, `receiptAmount`, `proofImageUrl`, `firstName`, or `designType`.
3. **Portfolio Items (`portfolioItems/{itemId}`)**: Publicly readable catalog entries (`get`, `list`). Only verified Studio Admins may write. Image URLs are validated with O(1) prefix checks (`https://`, `/assets/`, or bounded `data:image/...;base64,`).
4. **Pricing Items (`pricingItems/{priceId}`)**: Publicly readable rate card tiers; admin-only writes.
5. **Promo Deals (`promoDeals/{dealId}`) & Studio Settings (`studioSettings/{settingId}`)**: Publicly readable promotional bundles and announcement bar config (`get`, `list`); strictly admin-only writes (`create`, `update`, `delete`).
6. **Admins (`admins/{userId}`)**: Users cannot self-assign admin privileges. Only an existing verified Studio Admin can manage `admins`.
7. **Client Profiles (`clientProfiles/{userId}`)**: Strictly owner-isolated PII (`email`, `displayName`, optional `photoUrl` validated with `isValidImageSource`, `vipCode`, `brandDna`, bounded `savedStyleIds <= 40`, bounded `trackingCodes <= 20`). Only the verified account owner (`request.auth.uid == userId && email_verified == true`) or verified Studio Admin may `get` or `delete`; `list` is strictly admin-only. `uid`, `email`, and `createdAt` are immutable after creation, and no privilege/role fields exist on `clientProfiles`.

8. **App Visits (`siteVisits/{visitId}`)**: Non-PII session visit log (`dateKey`, anonymous `visitorKey`, `device`, `source`, `entryPath`, `isPwa`, server `createdAt`). Public visitors may only `create` immutable visit events with strict schema bounds and `createdAt == request.time`. Only verified Studio Admins may `get`, `list`, or `delete` visit records; `update` is completely denied.
9. **Client Reviews (`reviews/{reviewId}`)**: Tied 1-to-1 to an existing `orderTracks/{reviewId}` document that has been approved or delivered (`proofStatus == 'approved'` or `stage == 'ready'`). Public `create` always starts unapproved (`approved == false`). Only approved reviews (`approved == true`) are publicly readable; unapproved reviews and all `update`/`delete` moderation actions require a verified Studio Admin and strict `isValidClientReview` schema validation.

## 2. Adversarial Payloads Tested ("Dirty Dozen+")
1. Unauthenticated `list` or `get` on `inquiries` -> **DENIED**.
2. Unauthenticated `list` on `orderTracks` -> **DENIED**.
3. Non-admin `create` on `orderTracks` with `stage: "ready"` or `paymentStatus: "paid"` -> **DENIED**.
4. Non-admin `update` on `orderTracks` attempting to set `paymentStatus: "paid"` or `receiptAmount: "1"` -> **DENIED**.
5. Non-admin `update` on `orderTracks` attempting to exceed `revisionsUsed > 2` -> **DENIED**.
6. Non-admin `update` on `orderTracks` when `existing.proofStatus != 'pending_review'` -> **DENIED**.
7. Non-admin `delete` on `orderTracks` -> **DENIED**.
8. `orderTracks` create where `data.trackingCode != path.trackingCode` -> **DENIED**.
9. Unverified email matching admin email (`email_verified: false`) -> **DENIED**.
10. Inquiry `create` with extra ghost field `isAdmin: true` -> **DENIED**.
11. Unauthenticated write on `promoDeals` or `studioSettings` -> **DENIED**.
12. `studioSettings` create/update with `targetHref: "javascript:alert(1)"` -> **DENIED** (must start with `#` or `/`).
13. Portfolio or proof image URL exceeding 250KB or using `javascript:` scheme -> **DENIED**.
14. Non-admin self-registration into `admins/{uid}` -> **DENIED**.
15. Authenticated User A attempting `get`, `create`, or `update` on `clientProfiles/{userB}` -> **DENIED**.
16. Client `list` query on `clientProfiles` -> **DENIED**.
17. Client `update` on `clientProfiles/{uid}` attempting to spoof `email` or `uid` or append > 20 tracking codes -> **DENIED**.
18. Non-admin `get`, `list`, `update`, or `delete` on `siteVisits` -> **DENIED**.
19. `siteVisits` `create` with spoofed `createdAt`, extra PII field (`email`/`ip`), or invalid `device` enum -> **DENIED**.

