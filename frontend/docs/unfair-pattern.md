# Dashboard pattern: unfair.so

The user asked for the logged-in app to copy unfair.so's dashboard design exactly, especially how it
handles a first-time user. Screenshots are in `docs/ref/unfair/`. The values below were measured in
Chrome (light theme, 1440px).

unfair.so is close to MilePay: an order is "held until you approve the delivery" (escrow). Map it like this:

| unfair.so | MilePay |
|---|---|
| Campaigns / Orders | Contracts and milestones |
| Creators | Clients (freelancer) / Freelancers (client) |
| "Held", "Paid out", "Released" | In escrow, Released |
| Lately, with Unfair agent | Lately, with MilePay (activity rail) |

## Layout (one shell for every app page)

- **Page:** background `#f4f4f4` (light). Dark mode uses the MilePay dark tokens (`hp-*`) with the same structure.
- **Left sidebar, full height, about 230px wide:**
  - The wordmark sits at the top.
  - Nav items are 36px tall, 213px wide, with 10px side padding, a 16px icon then a 16px label, radius 8px.
  - The active item has a white background and a 1px `#e8e8e8` border; inactive items have no background.
  - The bottom of the sidebar holds secondary links (Settings, Sign out), a small help card, and the account row (avatar, name, role).
  - This replaces the current top bar for the app. Below 1024px it collapses to a top bar with a menu button.
- **Main column:** about 760px of content.
  - Page title in the display font, 32px, weight 400, line height 1.2, letter spacing -0.03em.
  - Cards are white, radius 16px, with a 1px `#e8e8e8` border and no heavy shadow.
- **Right rail, about 360px wide: "Lately, with MilePay"**
  - Title 17px/600 with a small sparkle icon.
  - A group label "RECENT · 4" in 11px uppercase, muted.
  - Rows show a time (12px, muted `#6e6e6e`), a blue check circle, a title (13px/18px), and a sub line (12px/16px, muted). An optional face stack can sit before the title.
  - Then "NEXT · 1": an empty circle, a title and sub line, and a blue text link "Write ›" on the right.
  - Below 1200px the rail moves under the main column.

## First-time state (most important)

Every page has a first-time state for a user with nothing in it yet: a new freelancer or client, or an empty tab.

1. **Hero card**
   - The top part is a grey panel (`#f4f4f4`, about 250px tall) with a small realistic preview of the real UI. For example: a milestone card with a date tile, title, client, and "PKR 60,000 of 150,000 locked" with a blue progress bar. Two or three avatar photos float around it.
   - The body has 24px/32px padding and holds:
     - a title in the display font, 32px, such as "Your first contract";
     - a lead line, 15px/22px, muted, at most 440px wide and **2 lines max**;
     - **3 numbered steps**: a 20px blue circle with the number (13px/600, `rgb(0,51,255)` on `#ebefff`) and the step text at 14px/20px, with about 8px between steps;
     - buttons: a primary blue `rgb(0,51,255)` button (radius 10px, 40px tall, 20px side padding, 14px/500, white text) and an optional secondary button (white, 1px `#e8e8e8` border).
2. **"How it works" rows below the hero**
   - Three cards, each with a small preview mini card on a grey panel on one side.
   - Each has a title (18px/600, -0.01em) and one sub line (13px/18px, muted). The side alternates left and right.
3. **An optional dark card at the end:** background `#1a1a1a`, radius 16px, a white title (18px/600), a muted sub line, and a white button on the right. In MilePay use "Invite your client" or "Lock your first milestone", never an upgrade or paywall.

Once there is data, the page shows the data instead (or the hero shrinks to one compact "next step" card).

## Data pages

- **KPI strip:** one card split into 4 cells by 1px vertical lines.
  - Each cell has a label (13px, muted, with an info icon) and a value in the display font at 24px.
  - Example: In escrow, Released, Waiting for you, Tax.
- **Tables (like Creators):**
  - Header row in uppercase 11px, muted.
  - Rows about 38px tall, each with an avatar photo, a name (13px/600) and a handle line (12px, muted).
  - Numbers are tabular. The row action is a dark button on the right ("Review", "Fund"), followed by a chevron.
  - A view switch (Table / Cards) sits at the top right as a segmented control.
- **Filters:** unfair uses rounded chips, but MilePay must not. Use underlined tabs or one segmented control, and put counts as plain text after the label.

## MilePay rules that override unfair.so

- **No pills anywhere.** Turn unfair's chips ("Accepted", "Applied · $120", "B2B", "Reach") into plain text with a small icon or a coloured dot. The 20px numbered circles are fine (they're circles, not pills).
- **No dashes** in visible text.
- **Little text:** every card has one title and at most 2 short lines.
- **Work types:** never assume video. Copy and previews follow the user's work type: developer, designer, writer, video, marketer, photographer or other.
- **Fonts:** keep the MilePay fonts. Cal Sans is the display font in place of unfair's serif; the body font is the same as the homepage. Sizes and weights are as measured above.
- **Contrast:** WCAG AA in light and dark.
