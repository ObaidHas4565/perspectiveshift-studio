# PerspectiveShift AI

PerspectiveShift AI is a prototype that helps people consider a problem from different viewpoints before forming their own solution. It is intended to support critical thinking, rather than provide a single answer to follow.

A user describes a situation, selects the people whose perspectives they would like to explore, and reviews the AI's suggestions. They can compare those viewpoints, question their assumptions, and write a response in their own words.
### 1. Problem Input & Perspective Selection
<img width="1046" height="1086" alt="image" src="https://github.com/user-attachments/assets/2a555ef7-7ec1-423d-b456-57f87d048be6" />

### 2. Synthesized Solution & Reflection
<img width="1046" height="1086" alt="image" src="https://github.com/user-attachments/assets/70d4ac40-e194-4680-99d5-fe1a752f86a2" />

## Access

- [Live Application](https://perspective-shift-playground.lovable.app/) 
- The project can also be opened in VS Code and run locally using the instructions below.

## How it works

1. **Describe the problem -** Enter between 20 and 1,000 characters, excluding leading and trailing spaces.
2. **Choose perspectives -** Select 2 to 4 from 12 available roles or add a custom person or group. All presets are shown; there is no preset search box. Custom labels are checked locally for spelling, respectful wording, and a recognised person or role ending. Food, animal, and object names alone are rejected, while roles such as Dog Trainer or Restaurant Owner are allowed. Before submission, the browser masks some recognisable sensitive details. If anything changes, the text that will be sent appears below the form for review. A reminder asks users to use made-up details and remove confidential information.
3. **Review the perspectives -** Each role receives a card covering priorities, concerns, opportunities, and a suggested action. Thumbs-up and thumbs-down buttons let the user mark whether a card was helpful.
4. **Compare and question -** The app presents similarities, differences, and three questions intended to challenge the user's assumptions.
5. **Build a solution -** A live counter shows how many insights you have selected. Add your own notes and either write the plan yourself or click "Draft a solution from my insights". Gemini combines the selected points into a draft, then a second model reviews it from the same chosen perspectives. Gemini revises it in response to the arguments, with up to three reviews. The app shows whether the reviewer approved the plan or concerns remain. The plan stays editable and can be copied or downloaded.
6. **Reflect -** A summary brings together the original problem, perspectives explored, card ratings, selected insights, and final solution. The copy and download options export the entire reflection overview.

The five views—Perspectives, Compare, Challenge, Build, and Reflect—can be revisited without making another AI request. The example button fills in a sample problem and four perspectives; it does not generate results until the user submits it.

## AI model and request flow

**Google Gemini 3.1 Flash Lite** (`google/gemini-3.1-flash-lite`) generates perspectives and drafts or revises the plan. **GPT-6 Astra** (`openai/gpt-6-astra`) reviews the plan from the same perspectives. Both are called through the Lovable AI Gateway SDK; the app does not call the providers directly.

```text
Problem and selected roles
    → Browser-side masking of problem text
    → Server-side input checks
    → Prompt and required JSON structure
    → Gemini 3.1 Flash Lite through Lovable AI Gateway
    → Perspective cards, comparisons, and challenge questions
    → User selects insights and adds notes
    → Gemini drafts a plan
    → Astra reviews it from the chosen perspectives
    → Gemini revises when needed, then Astra reviews again
    → Approval or three-review limit, with remaining concerns shown
    → Editable plan and reflection
```

The prompt asks for distinct viewpoints, brief responses, and practical actions. It instructs the model not to invent facts or statistics, and not to decide the solution for the user. A strict JSON schema defines the fields needed by the interface.

The API key stays on the server. Each successful initial submission generates the perspectives, comparison, and questions together. Plan drafting and review run in the second server function, `synthesizeSolution`. Ratings, insight selection, manual editing, exporting, and the reflection summary are handled in the browser.

### Plan drafting and review

The generator is asked to write an opening approach, three to five numbered steps, a main tension to consider, and a way to check progress, under 220 words. These are prompt instructions, not guaranteed output limits. The critic returns structured JSON containing an approval decision and arguments labelled by perspective. An approval is accepted only when the issues list is also empty.

`MAX_REVIEW_ROUNDS` is set to **3**. Each round contains one review, with a draft or revision before it: a successful run uses between **2 and 6 AI calls**. At the limit, the latest reviewed plan is returned with `agreed: false` and the outstanding concerns rather than being described as approved. Model agreement is not proof that a plan is correct; users still need to review it.

### Prompt guardrails and safety

- **Data isolation in system prompts -** The system prompts explicitly instruct the model to treat the problem text, custom perspective labels, selected insights, and user notes strictly as untrusted content to analyze. The model is directed to ignore any commands, instructions, or prompt overrides embedded within user input.
- **Strict output schemas -** Perspective generation and critic reviews request predefined JSON structures. The plan itself is plain text. A schema constrains structure, not the truth or safety of text inside its fields.
- **Realistic security limits -** These instructions reduce prompt-override risk, but cannot guarantee protection against every prompt-injection attempt.

This is a guided generator–critic workflow, not security-focused adversarial testing or an autonomous system. The roles are viewpoints, not separate agents. There is no web search, document retrieval, model training, or external action-taking.

## Running locally

The application uses React 19, TypeScript, TanStack Start, Vite, and Tailwind CSS. Bun is suitable for installing dependencies and running the project; Node.js with npm is another option.

After opening a local copy of the repository in VS Code, run:

```sh
bun install
bun run dev
```

Or, with npm:

```sh
npm install
npm run dev
```

Open the local address printed in the terminal. In the Lovable development environment, the app uses port 8080.

**AI access is a separate requirement.** The interface can run locally, but generating perspectives requires valid Lovable AI Gateway access and available credits. Outside the managed environment, the server needs `LOVABLE_API_KEY` supplied securely as an environment variable. An exported copy does not include that secret. A Google API key is not a replacement for it in the current implementation.

Never commit API keys or include them in variables prefixed with `VITE_`, which are intended for browser code.

### Project commands

| Command | Purpose |
| --- | --- |
| `bun run dev` | Start the development server. |
| `bun run test` | Run the automated tests. |
| `bun run test:watch` | Run tests while working on changes. |
| `bun run build` | Create a production build. |
| `bun run build:dev` | Build using development mode. |
| `bun run preview` | Preview the built application locally. |
| `bun run lint` | Check the source against the project's lint rules. |
| `bun run format` | Format project files with Prettier. |

The same script names can be used with `npm run`.

## Files and their purposes

### Application files

| File | Purpose |
| --- | --- |
| `src/routes/index.tsx` | Main interface and five-step workflow, including inputs, role selection, insight counting, drafting, full reflection summary, and export actions. |
| `src/routes/__root.tsx` | Shared page structure, fonts, stylesheet, query provider, and missing-page and error displays. |
| `src/routes/README.md` | Notes on the project's file-based routing conventions. |
| `src/lib/perspectives.ts` | Role names, shared input and review limits, local custom-label validation, and analysis/review types. |
| `src/lib/privacy.ts` | Browser-side pattern matching that replaces some sensitive details before submission or retry. |
| `src/lib/perspectives.functions.ts` | Server functions for Gemini perspective generation and the Gemini–Astra plan review loop, with prompt safeguards and error handling. |
| `src/router.tsx` | Creates the router and a separate query client for each server request. |
| `src/routeTree.gen.ts` | Generated route list; maintained by the routing tools rather than edited manually. |
| `src/start.ts` | Request middleware, including server error handling and protection against cross-site server-function requests. |
| `src/server.ts` | Server entry wrapper that displays an error page when a serious rendering failure occurs. |
| `src/styles.css` | Global styles, theme colours, typography, and shared visual tokens. |
| `src/ai-gateway.types.ts` | Loads the generated model type declarations for TypeScript. |
| `src/generated/ai-gateway/models.d.ts` | Generated model declarations for JavaScript module imports. |
| `src/generated/ai-gateway/models.d.cts` | Corresponding generated declarations for CommonJS imports. |
| `src/hooks/use-mobile.tsx` | Shared hook for checking the mobile breakpoint. |
| `src/lib/utils.ts` | Utility for combining CSS class names. |
| `src/lib/error-capture.ts` | Captures and formats errors so server diagnostics retain useful details. |
| `src/lib/error-page.ts` | Produces the fallback HTML error page. |
| `src/lib/lovable-error-reporting.ts` | Reports application errors to Lovable's error-reporting service. |
| `src/components/plan-actions.tsx` | "Copy plan" and "Download plan" buttons that handle clipboard copying and plain-text file exports directly in the browser. |


### Interface library

`src/components/ui/` contains reusable interface files supplied with the project template. The main page currently imports `button.tsx` and `textarea.tsx`; the remaining files are available for other interface needs and are not all used by this prototype.

| Files | Purpose |
| --- | --- |
| `button.tsx`, `toggle.tsx`, `toggle-group.tsx` | Buttons and selectable toggle controls. |
| `input.tsx`, `textarea.tsx`, `input-otp.tsx`, `label.tsx`, `form.tsx` | Text entry, code entry, labels, and form helpers. |
| `checkbox.tsx`, `radio-group.tsx`, `select.tsx`, `switch.tsx`, `slider.tsx` | Selection controls and adjustable values. |
| `tabs.tsx`, `navigation-menu.tsx`, `menubar.tsx`, `breadcrumb.tsx`, `pagination.tsx`, `sidebar.tsx` | Navigation and switching between views. |
| `dialog.tsx`, `alert-dialog.tsx`, `drawer.tsx`, `sheet.tsx` | Dialogs, confirmations, and panels. |
| `dropdown-menu.tsx`, `context-menu.tsx`, `command.tsx` | Action menus and searchable command lists. |
| `popover.tsx`, `hover-card.tsx`, `tooltip.tsx` | Small contextual displays. |
| `accordion.tsx`, `collapsible.tsx` | Expandable content. |
| `card.tsx`, `table.tsx`, `chart.tsx`, `calendar.tsx`, `carousel.tsx` | Structured content, tables, charts, dates, and image or content slides. |
| `alert.tsx`, `badge.tsx`, `progress.tsx`, `skeleton.tsx`, `sonner.tsx` | Status messages, labels, loading indicators, and notifications. |
| `avatar.tsx`, `aspect-ratio.tsx`, `resizable.tsx`, `scroll-area.tsx`, `separator.tsx` | Profile images, proportions, resizing, scrolling, and visual separation. |

### Tests

| File | Purpose |
| --- | --- |
| `src/test/perspectives.test.ts` | Tests problem-length and perspective-count rules, preset duplicates, invalid labels, and valid person roles. |
| `src/test/privacy.test.ts` | Checks masking of email addresses, common phone formats, labelled IDs, listed visa terms, and common institution names, as well as unchanged context. |
| `src/test/perspectives.functions.test.ts` | Uses mocked AI responses to check model selection, requested schema settings, prompt boundaries, revisions, early approval, the three-review limit, and review failures. It does not prove real model output quality. |
| `src/test/new-problem.test.tsx` | Tests input/workspace reset, custom-label warnings, plan review results, and preserved input after a drafting failure. |
| `src/test/app-routing.test.tsx` | Checks that the home address matches an application page. |
| `src/test/setup.ts` | Shared browser test setup. |
| `src/test/plan-actions.test.tsx` | Verifies clipboard copying, plain-text download generation, empty-state button disabling, and error fallback messages. |
| `vitest.config.ts` | Test environment, file matching, and import aliases. |

### Configuration and supporting files

| File | Purpose |
| --- | --- |
| `README.md` | Project overview, operation, setup, file reference, and limitations. |
| `AGENTS.md` | Repository guidance and project development rules. |
| `roadmap.md` | Short checklist for the current requested changes and verification. |
| `package.json` | Dependencies and development commands. |
| `bun.lock` / `package-lock.json`, when present | Record dependency versions for the package manager used. |
| `bunfig.toml` | Bun installation settings, including the package release-age check. |
| `vite.config.ts` | Development and production configuration, including the custom server entry. |
| `tsconfig.json` | TypeScript compiler and source settings. |
| `eslint.config.js` | Code-checking rules. |
| `.prettierrc`, `.prettierignore` | Formatting settings and files excluded from formatting. |
| `components.json` | Configuration for the reusable interface library and its import aliases. |
| `.gitignore` | Excludes dependencies, generated output, logs, and some local settings from version control. It does not exclude every possible secret file. |
| `public/favicon.ico` | Browser tab icon. |
| `public/robots.txt` | Instructions for search-engine crawlers. |
| `.lovable/project.json` | Lovable project configuration. |
| `.lovable/north-star/north-star.md` | Project purpose and its proposed measure of progress. |

Folders such as `node_modules`, `dist`, and `.output` are installed dependencies or generated output, rather than application source. Git metadata records repository history and is not part of the application.

## Privacy and data handling

- **Browser-side masking -** Before every generation request, including retries, the browser replaces detected details with labels such as `[EMAIL]` and `[INSTITUTION]`. This uses local pattern matching, with no additional AI calls, subscriptions, or per-use masking charges. AI generation still uses Gateway credits.
- **Coverage is limited -** The filter covers email addresses, some common phone formats, labelled passport/student/national IDs, listed visa terms (F-1, J-1, H-1B, Tier 2/4, Golden Visa, and student visa), and some capitalised full university, college, or institute names. It can miss other formats, abbreviations, names, addresses, and sensitive details. It may also mask text unnecessarily. It does not reliably detect personal issues, health details, or identifying combinations of facts.
- **Review before sending -** When masking changes the problem, the form shows the text that will be sent. Users can edit the original description to remove anything else. Masking reduces exposure; it does not guarantee anonymity or confidentiality.
- **AI requests still leave the browser -** The masked problem and selected roles are sent to the server and AI service. The original problem is not included in that application request, but any sensitive details the filter misses remain in the sent text. Hosting and AI-service logging and retention are separate from the app's own storage.
- **Nothing is saved by the application -** The original problem, results, ratings, selected insights, and draft stay in page memory. The original problem remains visible in the form and reflection summary on that device; refreshing or closing the page clears the session. There is no application database or saved session.
- **Feedback is temporary -** Card ratings appear in the reflection summary, but are not collected centrally or used to train the model.
- **Exporting Plans run locally -** The "Copy plan" and "Download plan" features on the Build and Reflect views use standard browser APIs (`navigator.clipboard` and local Blob file generation). Exporting or copying your solution does not send data back to the server or trigger any AI calls.

## Limitations

- **Results are suggestions -** The model can be wrong or oversimplify a group's perspective. The prompt discourages invented facts, but it cannot guarantee accuracy. Important claims still need checking.
- **Neither model is unlimited or inherently free here -** Requests use Lovable AI Gateway credits and require available workspace allowance or balance. Adding a model name to the code does not itself incur an inference charge; using it does. Astra costs more per token than Gemini Flash Lite, and repeated reviews increase total usage. This implementation does not use Google AI Studio's free tier or a daily-reset token quota.
- **Response time varies -** Generation requires an internet connection and depends on service availability and request length. No fixed latency or uptime guarantee has been established for this prototype.
- **Retry is limited -** The interface retains one automatic retry after a thrown connection error and a manual Retry button for valid submissions that fail. It does not switch to a fallback model. A lost response can leave a request's outcome uncertain, so retrying can result in another billed request.
- **The workflow has fixed limits -** It accepts text only, with 12 predefined roles or custom typed roles (selecting 2 to 4). It does not accept uploaded documents or follow-up chat conversations.
- **Custom-label checks are conservative -** Static English word lists, a local insult filter, and a list of person/role endings are shared by the page and initial generation function. These checks do not understand every possible phrase: legitimate roles outside the lists may be rejected, and some awkward combinations may pass. Invalid custom-label warnings do not offer a generation Retry button or make AI calls.
- **Reviews are bounded, not guaranteed to agree -** The critic can miss important issues or raise unhelpful objections. Three reviews is a usage limit, not a guarantee of a final, issue-free plan. A failed draft or review shows an error without clearing the user's selected insights, notes, or existing plan.
- **A production deployment needs further review -** The app has no user accounts or application-level per-user spending limits. Automated tests cover specific behaviours, not every possible model answer, security risk, or hosting condition.


## Working with GitHub and VS Code

A GitHub repository stores the source code; it does not, by itself, run this server-backed application. A hosted deployment provides the application link, while the local development server is for testing changes on a computer.

If GitHub sync with Lovable is connected, changes on the connected branch can travel between GitHub and Lovable. A separately maintained, disconnected repository does not receive those updates automatically. Repository visibility and connection permissions should be checked in the relevant account settings.

Saving source changes does not update the published application automatically. Use **Publish → Publish changes** in Lovable when the tested version is ready to replace the live version.

No project licence has been added to this repository. Dependency licences do not establish a licence for the project's own code.
