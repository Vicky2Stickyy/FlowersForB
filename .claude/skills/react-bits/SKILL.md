---
name: react-bits
description: Find and add animated React components from React Bits (reactbits.dev) - text animations, scroll reveals, cursor and hover effects, cards, navigation, galleries, buttons, and animated backgrounds. Use when building or improving a React website or app and the user wants React Bits, an animated headline, an eye-catching background, or a ready-made interactive component.
---

# React Bits

React Bits is a library of animated React components by David Haz. It has no skill of its own, so this guide was written for it. Component code is not stored here: it is fetched from the public repository when a project needs it.

## Use

1. Check the project uses React. For plain HTML sites, do not port a component; build a similar effect another way.
2. Search [catalog.md](catalog.md) and choose by what the page needs. One or two effects per page is usually enough.
3. Fetch it into the project, matching its language and styling:

   ```sh
   node "<skill>/scripts/get.mjs" SplitText src/components/react-bits JS-CSS
   ```

   Variants: `JS-CSS`, `JS-TW`, `TS-CSS`, `TS-TW` (TW is Tailwind).
4. Read the fetched code, then install the npm packages the script lists with the project's package manager.
5. Match the colours, type and speed to the brand. The defaults look like a demo.

## Check before finishing

- **Reduced motion:** do not assume a component handles `prefers-reduced-motion`. Check, and add a still version if it does not.
- **Speed:** components needing `three`, `ogl` or similar are heavy. Load them lazily, use at most one per page, and test at phone size.
- **Reading:** headline text must stay readable to screen readers and visible if scripts fail.
- **Server rendering:** in Next.js or TanStack Start, render components that use `window` or canvas on the client only.
- **Demo content:** replace every placeholder image, link and name.
- **Outside services:** some components load fonts, images or scripts from other sites by default, such as `CircularGallery` and `TextPressure`. Host these with the site instead. `GridScan` can load face-tracking code; do not enable its camera feature unless the user asks for it.

## Licence

MIT with the Commons Clause. Components may be used in commercial and client websites. They may not be sold, sublicensed or redistributed themselves, alone, bundled or ported. So add only what a site uses, keep the licence file the script writes, and never copy the library into a template, a kit or this skill.
