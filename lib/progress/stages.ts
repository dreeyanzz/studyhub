/**
 * Preset progressive multi-stage labels across Auth, Seeker, Host, and Admin ([O1]).
 * Kept in a plain (non-`'use client'`) module so Server Components such as
 * `reservation-status-view.tsx` can pass stages to client submit buttons without
 * hitting Next.js client-reference serialization.
 */
export const PROGRESSIVE_STAGES = {
  authSignIn: ['Signing in…', 'Verifying session…', 'Almost there…'],
  authSignUp: ['Creating account…', 'Verifying session…', 'Almost there…'],
  authOAuth: ['Connecting to Google…', 'Verifying session…', 'Almost there…'],
  authChooseRole: ['Saving your role…', 'Preparing your portal…', 'Almost there…'],
  seekerHold: ['Locking seat…', 'Preparing checkout…', 'Almost there…'],
  seekerCheckout: ['Preparing checkout…', 'Opening Stripe Sandbox…', 'Almost there…'],
  seekerConfirm: ['Processing payment…', 'Finalizing reservation…', 'Almost there…'],
  seekerCancel: ['Releasing seat…', 'Updating reservation…', 'Almost there…'],
  seekerReview: ['Saving review…', 'Updating Space rating…', 'Almost there…'],
  hostCreateSpace: [
    'Saving details…',
    'Uploading photos…',
    'Submitting for verification…',
    'Finalizing…',
  ],
  hostSave: ['Saving details…', 'Updating Space…', 'Finalizing…'],
  hostPhotos: ['Uploading photos…', 'Refreshing gallery…', 'Finalizing…'],
  hostWalkIn: ['Updating seat state…', 'Recording walk-in…', 'Finalizing…'],
  hostCheckIn: ['Verifying booking token…', 'Marking seat Occupied…', 'Finalizing…'],
  adminDecision: ['Applying decision…', 'Updating Space status…', 'Finalizing…'],
  adminModeration: ['Applying decision…', 'Updating review status…', 'Finalizing…'],
  adminRefund: ['Processing refund…', 'Updating payment record…', 'Finalizing…'],
} as const
