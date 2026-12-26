# EDIT HQ 2.0

All upcoming platform improvements belong to the existing EDIT HQ product and the 2.0 version line.

## Release principles

- Preserve existing user accounts, projects, messages, settings, and access rules.
- Extend existing workflows instead of creating parallel or duplicate features.
- Keep the managed creative-agency workflow: project intake, editor approval and assignment, communication, quality review, and delivery.
- Keep the current light-purple, dark-purple, white, and black visual direction.
- Test builds, role permissions, chat continuity, project lifecycle, notifications, and delivery release before production.
- Database changes must be backward-compatible, reviewed against the live schema, and verified with test queries.
- Do not promote a change to production until the preview and regression checks pass.

## Existing capabilities to preserve

- Client and editor accounts, editor applications, and admin approval.
- Project submission with multiple source links, budget negotiation, assignment, and deadline tracking.
- Project-specific chat and direct admin conversations.
- Preview and clean delivery links with admin release controls.
- Notifications, activity history, editor ratings/reviews, and dispute reporting.
- Admin user controls, platform fee settings, profile settings, role-change requests, and sign-out in Settings.
- Responsive left-side navigation and mobile chat layout.

## 2.0 improvement focus

1. Make direct conversations reliably unique per user pair and preserve one continuous message history.
2. Improve unread-message/read-state and notification clarity without creating duplicate notification systems.
3. Strengthen project timeline, status visibility, and delivery accountability.
4. Improve editor performance summaries and admin analytics using existing project and review records.
5. Audit database permissions, RLS policies, and privileged RPC functions before expanding access.
6. Keep mobile and desktop experiences consistent and accessible.

This file defines the versioning and regression requirements; it does not claim that every planned improvement has shipped.
