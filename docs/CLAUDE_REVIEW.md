# Independent review brief

Share this file and the repository with Claude. The prompt below requests an evidence-based review of the ForgeX submission.

## Copyable prompt

Act as an independent product and full-stack reviewer for KindBridge, a ForgeX AI for Social Good hackathon prototype.

Read README.md, docs/PLAN.md and docs/QA_REPORT.md, then inspect the implementation and tests. Run `npm test` and `npm run build` if your environment permits. Use an isolated database for any workflow testing so existing records remain intact.

Evaluate the following areas

1. **Submission fit** — Does the product address local in-kind donation needs and explain its AI contribution accurately?
2. **Core journey** — Can a donor discover needs, review inventory, compare allocations, submit an offer and see a coordinator-confirmed receipt?
3. **Business rules** — Check compatibility, missing details, expiry, reservation limits, cancellation, partial receipts, duplicate references and package quantities.
4. **Coordinator experience** — Review request creation, publication confirmation, offer decisions, handover scheduling and receipt handling.
5. **Product design** — Evaluate visual consistency, hierarchy, mobile layouts, accessibility and language switching. Identify concrete usability issues.
6. **Documentation** — Check that setup, demo instructions, AI configuration, data and limitations match the code.
7. **Readiness** — Separate issues that could disrupt the demo from improvements suitable for later.

Return findings in severity order. For each finding, include the file and line or screen, observed evidence, impact and a practical fix. State which tests or browser checks you actually ran. Flag unverified claims and avoid inventing results.

Finish with a short submission-readiness assessment and the three most valuable changes to make before presenting.

## Review checklist

- Check the local interpreter and the configured provider path separately.
- Verify that the demo uses fictional data and simulated handovers.
- Use a fresh `DB_PATH` for any mutable demonstration.
- Check mobile and desktop layouts, keyboard navigation and reduced motion where available.
- Confirm that the README accurately describes incomplete localization and the shared demo personas.
