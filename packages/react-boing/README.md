<a name="readme-top"></a>

<p align="center">
  <a href="https://aayushbharti.in/projects/boing/launch-c6db2e26.mp4">
    <img width="720" alt="Boing launch film: a dot jumps out of the logo and opens into a toast, one toast morphs from Saving changes to Changes saved, a spring curve changes its bounce, and toasts land in any corner, ending on npm i react-boing" src="https://raw.githubusercontent.com/AayushBharti/boing/main/assets/launch.gif" />
  </a>
</p>

<p align="center"><a href="https://aayushbharti.in/projects/boing/launch-c6db2e26.mp4">▶ Watch the 35-second film</a> · sound on</p>

<p align="center">
  <h3 align="center">Boing</h3>
  <p align="center">
    Spring-physics toast notifications for React
    <br />
    <a href="https://boing.aayushbharti.in/"><strong>Try it live »</strong></a>
    <br />
    <br />
    <a href="https://boing.aayushbharti.in/docs/">Docs</a>
    &middot;
    <a href="https://boing.aayushbharti.in/playground/">Playground</a>
    &middot;
    <a href="https://github.com/aayushbharti/boing/issues">Issues</a>
    &middot;
    <a href="https://github.com/aayushbharti/boing/issues/new?labels=enhancement">Request Feature</a>
  </p>
</p>

<p align="center">
  <a href="https://github.com/aayushbharti">
    <img src="https://custom-icon-badges.demolab.com/badge/made%20by%20-aayushbharti-556bf2?logo=github&logoColor=white&labelColor=101827" alt="Made by Aayush Bharti">
  </a>
  <a href="https://www.npmjs.com/package/react-boing">
    <img src="https://img.shields.io/npm/v/react-boing?color=cb3837&logo=npm" alt="npm version">
  </a>
  <a href="https://github.com/aayushbharti/boing/stargazers">
    <img src="https://img.shields.io/github/stars/aayushbharti/boing?style=flat&logo=github" alt="GitHub Stars">
  </a>
  <a href="https://github.com/aayushbharti/boing/blob/main/LICENSE">
    <img src="https://img.shields.io/github/license/aayushbharti/boing?color=dddddd&labelColor=000000" alt="License">
  </a>
  <a href="https://www.typescriptlang.org/">
    <img src="https://img.shields.io/github/languages/top/aayushbharti/boing?&logoColor=%23007ACC&label=TypeScript" alt="Top Language">
  </a>
  <a href="https://github.com/aayushbharti/boing/commits/main">
    <img src="https://img.shields.io/github/commit-activity/t/aayushbharti/boing?style=flat&logo=github" alt="Commits">
  </a>
  <a href="https://github.com/aayushbharti/boing/pulls">
    <img src="https://img.shields.io/github/issues-pr/aayushbharti/boing?color=brightgreen&label=PRs" alt="Pull Requests">
  </a>
</p>

<details>
<summary>Table of Contents</summary>

- [About](#about)
- [Features](#-features)
- [Installation](#-installation)
- [Quick Start](#-quick-start)
- [API](#-api)
- [Accessibility](#-accessibility)
- [Project Structure](#-project-structure)
- [Tech Stack](#-tech-stack)
- [Getting Started](#-getting-started)
- [Scripts](#-scripts)
- [Contributing](#-contributing)
- [Follow Me](#-follow-me)
- [Give A Star](#-give-a-star)
- [Star History](#-star-history)
- [License](#-license)

</details>

## About

**Boing** is a toast library for React where the toast moves on real springs. It arrives as a small circle, opens sideways into a pill with your message, and shrinks back before it leaves. A new call changes the toast on screen in place instead of stacking another one on top.

The package is called `react-boing`. It has zero runtime dependencies, and React 18 or newer is the only peer dependency. Styles are injected from JavaScript, so there is no stylesheet to import.

## ✨ Features

| Area | What you get |
|------|--------------|
| **Spring motion** | Size, shape and text move on springs. Interrupting a toast keeps its momentum. |
| **One toast, morphing** | A new call morphs the live toast. Only the newest caller can update it, so a late result from an older call is ignored. |
| **Toast types** | `success`, `error`, `warning`, `info` and `loading`, each with its own animated icon |
| **Promises** | `toast.promise` shows one toast that goes from loading to success or error |
| **Actions and undo** | Up to two buttons. A click handler can return a patch, and the toast morphs into it instead of closing. |
| **Progress** | A progress bar from 0 to 1 that you update in place |
| **Repeats** | Showing the same toast again adds a counter (×2) instead of a new toast |
| **Held toasts** | Choose how errors and action toasts share the screen: `replace`, `list` or `queue` |
| **Sound** | Optional built-in mallet tones made with Web Audio, no audio files. Off by default. |
| **Theming** | Six positions, light, dark or system theme, and CSS variables for colors and radius |
| **Accessibility** | Persistent live regions, Escape to dismiss, Alt+T to focus, reduced motion and right-to-left support |
| **Next.js ready** | The build ships `"use client"`, so `<Toaster />` can sit in a server component layout |

## 📦 Installation

```bash
npm i react-boing
```

## ⚡ Quick Start

Render the toaster once, near the root of your app.

```tsx
import { Toaster } from 'react-boing';

export default function App() {
  return (
    <>
      <Toaster />
      {/* the rest of your app */}
    </>
  );
}
```

Then call `toast` from anywhere.

```tsx
import { toast } from 'react-boing';

toast.success('Changes saved');
```

With the Next.js App Router you can render `<Toaster />` directly in `app/layout.tsx`. Call `toast` and `toast.configure` from client components only, and call `toast.configure` in an effect rather than during render. See the [Next.js guide](https://boing.aayushbharti.in/nextjs-toast/).

## 📖 API

Full docs live at [boing.aayushbharti.in/docs](https://boing.aayushbharti.in/docs/), and the [playground](https://boing.aayushbharti.in/playground/) builds a toast and writes the code for you.

### `<Toaster />` props

| Prop | Type | Default |
|------|------|---------|
| `position` | `'top-center' \| 'top-left' \| 'top-right' \| 'bottom-center' \| 'bottom-left' \| 'bottom-right'` | `'top-center'` |
| `theme` | `'system' \| 'light' \| 'dark'` | `'system'` |
| `labels` | `{ region?: string; dismiss?: string }` | `{ region: 'Notifications', dismiss: 'Dismiss notification' }` |
| `nonce` | `string` | none |

Pass `nonce` when your Content Security Policy blocks inline styles. Only the injected stylesheet needs it.

### Showing a toast

Every call returns an id you can use later.

```ts
toast.success('Profile updated');
toast.error('Could not connect');
toast.warning('Storage almost full');
toast.info('New version available');
toast.loading('Uploading');

// The same thing, with the type as an argument
toast.show('info', 'New version available');
```

Each call takes an optional options object as its last argument:

| Option | Type | Meaning |
|--------|------|---------|
| `description` | `string` | A second line under the title |
| `action` | `{ label, onClick }` | The main button |
| `secondary` | `{ label, onClick }` | A quieter button shown before the main one |
| `image` | `string` | Image URL shown in place of the icon, such as an avatar |
| `meta` | `string` | Small text after the title |
| `progress` | `number` | Progress bar, from 0 to 1 |
| `duration` | `number` | Time on screen in ms. `0` keeps it until dismissed. |
| `id` | `string` | Your own id for the call |
| `className` | `string` | Extra class on the toast, styled as `.boing.your-class` |

Toasts close after 5 seconds by default. Errors, loading toasts and toasts with a button stay until dismissed unless you pass a `duration`. Hovering or focusing a toast pauses its timer.

### Updating a toast

`toast.update(id, patch)` changes a live toast in place. A patch can set `title`, `description`, `type`, `duration`, `progress`, `action`, `secondary`, `meta`, `image` and `className`. Setting one of the optional fields to `null` removes it.

```ts
const id = toast.loading('Uploading photo', { progress: 0 });

toast.update(id, { progress: 0.5 });
toast.update(id, { type: 'success', title: 'Photo uploaded', progress: null });
```

### Promises

`toast.promise` shows a loading toast, then morphs it into success or error. It returns the same promise, so you still handle rejections yourself.

```ts
await toast.promise(saveSettings(), {
  loading: 'Saving settings',
  success: 'Settings saved',
  error: (err) => (err instanceof Error ? err.message : 'Could not save settings'),
});
```

You can pass a function that returns a promise instead of the promise itself. `success` can also be a function that receives the resolved value.

### Actions and undo

When `onClick` returns a patch, the toast morphs into it instead of closing. The buttons go away unless the patch includes new ones. When `onClick` returns nothing, the toast is dismissed.

```ts
toast.info('Message archived', {
  duration: 6000,
  action: {
    label: 'Undo',
    onClick: () => {
      restoreMessage();
      return { type: 'success', title: 'Message restored' };
    },
  },
});
```

A toast with a button and a duration shows a thin countdown line along its bottom edge. More on this pattern in the [undo toast guide](https://boing.aayushbharti.in/undo-toast/).

### Dismissing

```ts
toast.dismiss(id); // one toast
toast.dismiss(); // every toast
```

### Configuring

`toast.configure` sets options for the whole app. Only the keys you pass change.

```ts
toast.configure({
  position: 'bottom-right',
  theme: 'dark',
  labels: { region: 'Notifications', dismiss: 'Close' },
  held: 'list',
  sound: true,
  volume: 0.4,
  springs: {
    enter: { stiffness: 320, damping: 26 },
    morph: { stiffness: 340, damping: 27 },
  },
  icons: {
    success: ['M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18', 'M8 12l3 3l5-6'],
  },
});
```

| Key | What it does |
|-----|--------------|
| `position`, `theme` | Same values as the `<Toaster />` props |
| `labels` | Accessible names for the region and the close button. English by default. |
| `held` | How held toasts (errors, toasts with a button, or `duration: 0`) share the screen. `'replace'` (default) morphs the one toast like any other, `'list'` keeps the held toast and shows quick toasts next to it, and `'queue'` shows new toasts one after another once it is gone. |
| `sound` | `true` plays the built-in tones. Pass a function `(type) => void` to use your own sounds instead. Off by default. |
| `volume` | Volume for the built-in tones, from 0 to 1. Default `0.5`. |
| `springs` | Retunes the `enter`, `morph` and `stack` springs with `{ stiffness, damping, mass }`. Applies to toasts shown afterwards. |
| `icons` | Replaces the icon for a type with a list of SVG path strings on a 24×24 stroked canvas. The first path is the ring. |

With sound on, success rises, error falls, warning taps twice and info plays one note. Loading is silent, and progress updates make no sound. Browsers keep audio locked until the visitor clicks or presses a key, so the first tone has to follow one.

### Styling

Colors and corner radius are CSS variables on `.boing-viewport`. The color defaults use `light-dark()`, so one value covers both themes.

```css
.boing-viewport {
  --boing-radius: 8px;
  --boing-bg: #1e3a8a;
  --boing-fg: #fff;
}
```

Also available: `--boing-success`, `--boing-error`, `--boing-warning`, `--boing-info`, `--boing-size`, `--boing-pad`, `--boing-shadow` and `--boing-enter-scale`.

### Other exports

- `springEasing({ stiffness, damping, mass })` returns `{ easing, duration }`: a CSS `linear()` easing and its duration in ms, so the rest of your UI can move on the same springs.
- `chime(type, volume)` plays the built-in tone for a type on its own.

## ♿ Accessibility

- Messages go through two live regions that stay on the page. Errors are announced assertively and everything else politely.
- **Escape** dismisses every toast, unless focus is inside a dialog, menu, listbox or text field.
- **Alt+T** moves focus to the first toast button, or to the toast itself when it has none. Focus pauses the timer.
- With `prefers-reduced-motion: reduce`, springs snap to their end state and toasts fade instead of moving.
- Layout mirrors on right-to-left pages.

## 📁 Project Structure

This repo is a pnpm monorepo.

| Path | What it is |
|------|------------|
| `packages/react-boing` | The library published to npm as `react-boing` |
| `apps/docs` | The docs site, playground and guides at [boing.aayushbharti.in](https://boing.aayushbharti.in/) |
| `scripts/record-demo.mjs` | Records the demo GIF at `assets/demo.gif` |

## 🛠 Tech Stack

<details><summary><b>Boing</b> is built using the following technologies:</summary>

- [TypeScript](https://www.typescriptlang.org/): Typed superset of JavaScript.
- [React](https://react.dev/): The library's only peer dependency.
- [tsup](https://tsup.egoist.dev/): Bundles the package to ESM and CJS with type declarations.
- [Vitest](https://vitest.dev/) + [happy-dom](https://github.com/capricorn86/happy-dom): DOM tests, next to Node's built-in test runner for the core.
- [Next.js](https://nextjs.org/) 16: The docs site.
- [Tailwind CSS](https://tailwindcss.com/) 4: Docs site styling.
- [Playwright](https://playwright.dev/): Records the demo GIF.
- [pnpm](https://pnpm.io/): Workspace package manager.

</details><br/>

[![Technologies Used](https://go-skill-icons.vercel.app/api/icons?i=ts,react,nextjs,tailwind,vitest,pnpm&theme=dark&titles=true)](https://aayushbharti.in)

## 🧰 Getting Started

1. Make sure [Git](https://git-scm.com/downloads), [Node.js](https://nodejs.org/) 22.18 or newer and [pnpm](https://pnpm.io/) are installed.
2. Fork this repository and clone **your fork**:

   ```bash
   git clone https://github.com/<your-username>/boing.git
   cd boing
   ```

3. Install dependencies and start the docs site:

   ```bash
   pnpm install
   pnpm dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📜 Scripts

Run these from the repo root.

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start the docs site in development mode |
| `pnpm build` | Build the packages in `packages/` |
| `pnpm test` | Run the package tests |
| `pnpm typecheck` | Type-check every workspace |
| `pnpm record:demo` | Record `assets/demo.gif` again |

## 🔧 Contributing

Contributions are welcome. Bug reports and ideas go in [Issues](https://github.com/aayushbharti/boing/issues).

1. Fork the repo
2. Create a new branch (`git checkout -b improve-feature`)
3. Make your changes and run `pnpm test`
4. Commit your changes (`git commit -am 'Improve feature'`)
5. Push to the branch (`git push origin improve-feature`)
6. Open a Pull Request

## 🚀 Follow Me

[![Follow Me](https://img.shields.io/github/followers/aayushbharti?style=social&label=Github&maxAge=2592000)](https://github.com/aayushbharti "Follow Me")
[![LinkedIn](https://img.shields.io/badge/LinkedIn-aayushbharti-blue?style=flat&logo=linkedin&logoColor=b0c0c0&labelColor=363D44)](https://www.linkedin.com/in/iaayushbharti)
[![Tweet about this project](https://img.shields.io/twitter/url?style=social&url=https%3A%2F%2Ftwitter.com%2Fiaayushbharti)](https://twitter.com/intent/tweet?text=Check+out+Boing+-+spring-physics+toast+notifications+for+React:&url=https%3A%2F%2Fgithub.com%2Faayushbharti%2Fboing "Tweet about this project")

## ⭐ Give A Star

If you found this project useful, give it a star to help more people discover it!

## 🌟 Star History

<a href="https://star-history.com/#aayushbharti/boing&Timeline">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=aayushbharti/boing&type=Timeline&theme=dark" />
  <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=aayushbharti/boing&type=Timeline" />
  <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=aayushbharti/boing&type=Timeline" />
</picture>
</a>

## 📄 License

MIT © Aayush Bharti

<br />
<p align="right">(<a href="#readme-top">back to top</a>)</p>
