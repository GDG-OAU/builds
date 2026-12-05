Build a simple, one-page landing page for Builders Jam 2026, a student hackathon run by GDG on Campus OAU (Obafemi Awolowo University) with Novac as the partner. The page has one job: get students to register a team of three.

Stack: React 19, TypeScript, Tailwind CSS v4 (tokens in `@theme`), Hugeicons for icons. Google Sans for text, Roboto Mono for small labels. No Inter, no Lucide, no emoji as icons, no purple gradients, no glassmorphism, no dark mode.

Look (the GDG on Campus OAU design kit, same as gdgoau.com):
- White page. Ink `#202124` text, muted `#5F6368`, link blue `#1A73E8`.
- Every card and button has a 2px ink outline and a hard offset shadow (6px 6px, no blur). Shadow colours rotate across a row: blue `#4285F4`, red `#EA4335`, yellow `#FBBC04`, green `#34A853`.
- Cards are rounded 24px. Buttons are rectangles or pills with the same outline.
- Sections alternate pastel backgrounds: yellow `#FFE7A5`, blue `#C4ECF6`, green `#CCF6C5`, with a 2px ink line between sections.
- Section headings are centred: a small mono kicker pill on top (uppercase, pastel fill, ink outline), then a bold title in sentence case with the last phrase in link blue, then one short line of muted text.
- One small motif (star, arches or slashes outline) per section at most, in a corner.
- Cards lift 2px on hover. Respect reduced motion. Visible focus outlines. AA contrast. 44px tap targets.

Layout, top to bottom:
1. Header: GDG logo, then "×", then the Novac wordmark. Sign in with Google on the right. Sticky, white, ink bottom line.
2. Hero on pastel yellow, centred: a mono badge "GDG on Campus OAU • with Novac", the title "Builders Jam 2026" with "2026" in link blue, one line on the theme, then two buttons: "Register your team" (ink fill, blue shadow) and "How to enter" (white). Below them, three fact chips: the dates, "Teams of 3", "Build with the Novac API".
3. Hackathon card, centred on white: one card with the event poster image on top, a yellow date tag in the corner, a "Registration open" chip, the name, the dates and a "Register your team" link. Under it, three small stat cards: registered, teams, full teams.
4. How to enter on pastel blue: four numbered step cards in a 2 by 2 grid (numbers in coloured dots: blue, red, yellow, green):
   1. Sign in with your Google account.
   2. Create your Novac account with our link, then take a screenshot of it. Every team member needs one.
   3. Fill in your details and upload the screenshot.
   4. Start a team and send the invite link to 2 teammates, or join with a link you got.
   Under the grid, one button: "Create your Novac account".
5. Details on pastel green: a wide card "What to build", then two cards side by side: "Schedule" and "Rules".
6. Closing: a dark ink card with a yellow shadow: "Ready to build?", one line "Sign in, register and bring two friends. Teams of 3, no solo entries.", and a green "Register your team" button.
7. Footer: GDG logo and "Google Developer Group, on Campus OAU", a small outlined pill with "gdgoau.com" and "OAU, Ile-Ife", and a strip of GDG shapes in the four colours along the bottom edge.

Mobile first: 16px side gutters, one column under 640px, buttons full width on phones, no sideways scroll at 360px.

Words: plain, warm and short. No hype words, no em dashes. Leave the dates, prizes and schedule as placeholders for the organizers to fill in.
