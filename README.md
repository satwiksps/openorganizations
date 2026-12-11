<div align="center">
  <a href="https://openorganizations.site/">
    <img src="static/readme-banner.svg" width="100%" alt="OpenOrganizations — Find your open source community" />
  </a>

  <h3>⭐ Please star this repo ⭐</h3>

  <h5>Find a community. Explore its history. Make contribution.</h5>

  <p>
    <strong>
      <a href="https://openorganizations.site/">Explore organizations</a>
      &nbsp;|&nbsp;
      <a href="https://openorganizations.site/programs/">Programs</a>
      &nbsp;|&nbsp;
      <a href="https://openorganizations.site/proposals/">Proposals</a>
      &nbsp;|&nbsp;
      <a href="https://openorganizations.site/sources/">Sources</a>
    </strong>
  </p>

<p>
  <a href="https://github.com/satwiksps/openorganizations/actions/workflows/ci.yml"><img src="https://github.com/satwiksps/openorganizations/actions/workflows/ci.yml/badge.svg" alt="Build status" /></a>&nbsp;
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0-64748b?style=flat&amp;labelColor=334155" alt="GPL-3.0 license" /></a>&nbsp;
  <img src="https://img.shields.io/github/stars/satwiksps/openorganizations?style=flat&amp;color=d99048&amp;labelColor=334155" alt="GitHub stars" />&nbsp;
  <a href="https://github.com/satwiksps/openorganizations/issues"><img src="https://img.shields.io/github/issues/satwiksps/openorganizations?style=flat&amp;label=open%20issues&amp;color=236570&amp;labelColor=334155" alt="Open issues" /></a>&nbsp;
</p>

</div>

## What is this?

**OpenOrganizations** brings open-source communities, program history, and public proposals into one searchable directory. Find a community that matches your interests, explore its history, and discover your next contribution.


  <p>
    <a href="https://openorganizations.site/?program=gsoc" title="Google Summer of Code"><img src="static/programs/gsoc.png" height="28" alt="GSoC" /></a>
    &nbsp;&nbsp;
    <a href="https://openorganizations.site/?program=lfx" title="LFX"><img src="static/programs/lfx.png" height="28" alt="LFX" /></a>
    &nbsp;&nbsp;
    <a href="https://openorganizations.site/?program=sob" title="Summer of Bitcoin"><img src="static/programs/sob.png" height="28" alt="Summer of Bitcoin" /></a>
    &nbsp;&nbsp;
    <a href="https://openorganizations.site/?program=esoc" title="ESoC"><img src="static/programs/esoc.webp" height="28" alt="ESoC" /></a>
    &nbsp;&nbsp;
    <a href="https://openorganizations.site/?program=outreachy" title="Outreachy"><img src="static/programs/outreachy.png" height="28" alt="Outreachy" /></a>
    &nbsp;&nbsp;
    <a href="https://openorganizations.site/?program=c4gt" title="C4GT"><img src="static/programs/c4gt.png" height="28" alt="C4GT" /></a>
    &nbsp;&nbsp;
    <a href="https://openorganizations.site/?program=sok" title="Season of KDE"><img src="static/programs/sok.png" height="28" alt="Season of KDE" /></a>
  </p>
  
  <p><a href="https://openorganizations.site/social/openorganizations-demo-1080p-v3.mp4">Watch the 19-second demo in Full HD ↗</a></p>
</div>


> This is fully opensource project. Feel free to contribute.

## What you can explore?

- **Find communities by technology:** Search organizations and explore communities across supported programs.
- **Compare program history:** See how organizations have participated over time.
- **Learn from public proposals:** Explore examples of how contributors describe projects and plan their work.
- **Look inside umbrella organizations:** Discover the smaller communities within larger organizations.

## What to do?

Choose a program, shortlist communities that interest you, and explore their projects and contribution guidelines. Browse public proposals to understand how an idea becomes a project plan.

> **Before you apply:** Check each program’s official website for current dates, eligibility criteria, and application requirements.

## Development and data maintenance

Use Node 22 (see `.nvmrc`) and the pinned pnpm version in `package.json`. Run `pnpm install --frozen-lockfile`, `pnpm test`, and `pnpm build`. Production builds are offline and validate community profiles and all logo paths before generating pages.

- Multiple selected years require participation in **every** year, within the selected program, term and application-status scope. Year counts preview adding that year to the intersection. Technology/topic selections use OR within a facet.
- `pnpm logos:cache` refreshes official community profiles and ownership sources, then normalizes logos. Run it with the development server stopped. Review the generated `.reference/logo-audit/report.json` and run `node scripts/logo-contact-sheets.mjs` for visual review. `data/logo-overrides.json` records rejected generic images and avatar fallbacks. Logo refreshes are manual; do not automatically publish new image candidates without review.
- `data/community-profiles.json` preserves source URLs and check dates. Named contacts come from published Apache committee rosters or repository ownership files. A contributor ranking is never treated as a maintainer list. Missing rosters are displayed explicitly.
- GitHub commit activity is requested in the visitor’s browser only after “Load activity”. It covers one selected repository, excludes merge commits per GitHub’s statistics API, and handles preparation, rate limits, network timeouts and absent data. No token is exposed to visitors.
- The weekly refresh uses `--retain-missing-source` for the unavailable Summer of Bitcoin upstream. Only HTTP 404/410 permits retaining the validated snapshot, unchanged, with a GitHub Actions warning. Other errors still fail and roll back the refresh. Remove this exception once a reviewed replacement upstream is available.

### Contributor journey

The home directory stays focused on browsing. `/start/` matches visitors against 21 curated project starter kits; `/projects/<id>/` contains prerequisites, official setup/test links, codebase entry points, and on-demand community signals. `/issues/` loads public GitHub issues and distinguishes project labels from independently reviewed difficulty. Unassigned issues are not presented as guaranteed available; linked-PR lookup explicitly covers the first 100 timeline events.

`/workspace/` stores up to 100 projects locally with progress, notes, blockers, links, and checklists. Exports/imports use a validated versioned JSON format. Import replacement and removals have an in-session undo. Storage failures are shown and never silently reported as persisted. `/compare/` compares up to three projects and supports shareable project IDs without including private notes. `/learn/` has eight lessons and drafting exercises; `/examples/` contains sourced editorial explanations of real merged PRs.

- Starter content lives in `data/starter-kits.json`; contribution examples live in `data/contribution-examples.json`. Edit these reviewed records directly. `pnpm data:starter-check` checks their official guide links; inspect the result before committing. It does not test every project installation or establish maintainer approval.
- Production builds validate starter identities, source dates/URLs, and review records offline. `scripts/refine-starter-kits.mjs` checks code-area paths against public repository trees and selected setup links. Never treat a successful HTTP request as proof of technical correctness.
- A maintainer can prepare a public correction or review request at `/maintainers/`. No message is submitted by the website. A directory reviewer must inspect a public team/ownership source and explicit approval of the proposed kit. Self-declared identity is not sufficient.
- To publish an actual review, record `review.status: maintainer-reviewed`, `reviewer`, `verifiedBy`, `reviewedAt`, `identityEvidence`, `approvalUrl`, and `verificationUrl`, then set `contentHash` using `kitContentHash()` from `scripts/starter-review.mjs`. Record the evidence in the repository review. Content changes invalidate that hash; obtain a new review or reset to `editorial`. All initial kits are editorial, without endorsement claims.
- Issue/community responses are cached for ten minutes in session storage and requested only on interaction. Public GitHub rate limits apply. Failed resources remain explicit; no access token is shipped. Issue filtering is over loaded pages, and more pages can be requested.
- Reference material and downloaded evidence in `.reference/` are ignored and excluded from the distributable source archive. Do not publish private notes, workspace exports, or raw account data in source files.

### Advertising review

After deployment, run `pnpm check:live` against the public domain. It checks HTTP responses, canonical pages, the publisher identity, and discovery of contributor content. To check a local production preview against the same expectations, run `pnpm check:live http://127.0.0.1:9000`. Google makes the approval decision in AdSense. [Google's site review process](https://support.google.com/adsense/answer/12169212)

Run `pnpm build`, `pnpm exec playwright install chromium`, and `pnpm test:ui` to exercise the production site at desktop and phone widths. The suite runs an isolated preview on port 9175, with fresh browser storage and controlled GitHub responses.

The account-verification meta tag and generated `ads.txt` identify the publisher. They do not establish approval. Google’s dashboard must supply the account-specific review result. The contributor guide, source attribution, contact page, functional navigation and useful profiles support a complete visitor experience; they cannot guarantee approval.

Live advertising remains gated by the existing environment configuration and consent integration. Before enabling ads, connect the actual consent provider to `openorganizations:ads-consent` / `window.__ooAdsConsent`, and check the live deployment, publisher ID and applicable Google consent requirements. Do not treat a local preview as a successful AdSense review. References: [Google’s site-readiness guidance](https://support.google.com/adsense/answer/7299563) and [application review guidance](https://support.google.com/adsense/answer/81904).

<sub>Inspired by <a href="https://www.gsocorganizations.dev/">GSoC Organizations</a> &nbsp;|&nbsp; Made by <a href="https://github.com/satwiksps">satwiksps</a></sub>
