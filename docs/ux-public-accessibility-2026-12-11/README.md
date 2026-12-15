# Hawkeri public navigation and catalogue guidance

11 December 2026, Bangladesh time. Focused follow-up to the ecosystem UX audit, including F15 image guidance.

## Changes

- Removed the duplicate fixed five-link navigation from `MobileHeader`. It occupied the same bottom position as the layout's Home / Categories / Cart / Account navigation and caused the audit's obscured touch-target errors. Deals, Popular Picks, Stores and Brands remain available in the hamburger menu.
- Named the remaining bottom navigation, exposed its current page, and retained visible keyboard focus. Mobile header cart and menu actions have 44px targets. The expanded menu scrolls within the available viewport; its final links stay reachable above bottom navigation. Escape restores focus to the menu toggle.
- Corrected the seven measured homepage text-contrast failures: campaign index, secondary campaign label, peach/blue collection labels and descriptions, seller subtitle and seller invitation. Campaign helper labels now use at least 11px. Catalogue wishlist and add-to-cart actions have a 44px minimum target. Image-unavailable helper text has stronger contrast.
- Product image upload explains file limits, actual-item photos, plain backgrounds, square framing, correct variants and reviewing the storefront. New guidance follows the merchant language preference in Bangladeshi Bangla and English and is linked to the file input with `aria-describedby`. The suggested 1200 × 1200 dimensions are guidance, not a new upload restriction. Existing 5 MB / JPG / PNG / WebP rules match `MerchantStoreController::uploadProductImage`.

No images, prices, API payloads, permissions, inventory, upload behaviour or publication rules were changed.

## Validation

- Six browser cases: homepage, product listing and empty checkout at 390px and 1440px. All HTTP 200, no horizontal overflow and zero axe violations using WCAG 2 A/AA, 2.1 AA and 2.2 AA tags.
- The homepage included all four campaign/collection blocks using a temporary read-only snapshot of the public catalogue API. Product requests are fixture data; these checks do not establish backend integration health.
- All four bottom navigation targets measured 97.5 × 64px at 390px and passed centre hit-testing. No duplicate quick-access bar remained. Final hamburger links were reachable; Escape closed the menu and restored focus.
- Two mocked merchant edit-page cases verified English/Bangla image guidance, file-input description association and no mobile overflow. No files were uploaded or deleted.
- TypeScript passed. Focused ESLint had zero errors and two existing mount-state effect warnings in the navigation components. `git diff --check` passed.
- Reusable read-only checks: `scripts/qa/public-navigation-accessibility.cjs`. Browser dependencies are reused from the adjacent POS Web project; no packages were added. Next development overlay is excluded, because it is absent in production; application UI is not excluded.

## Boundaries

This pass covers displayed public states, empty checkout and image guidance. It does not claim end-to-end checkout, authenticated purchasing, catalogue-wide image quality, a valid image upload/delete flow, or all possible modal/filter states. Existing product cards use `object-contain` and truthful `ProductPhoto` fallbacks; those behaviours remain. Full-page screenshots may include lazy images that have not loaded outside the viewport. An upload preview, missing-image publication warning, and broader merchant product-editor recovery remain separate work.

[Browser results](results.json) · [Mobile homepage](home-390.png)
