# Mobile testing

This framework tests **websites in mobile browsers** (Chrome on Android, Safari on iPhone). Native apps are a different topic and not covered here.

There are three levels. Each one is more realistic, and more effort, than the last.

| Level | How | Cost | Good for | Limits |
|---|---|---|---|---|
| **1. Emulation** (built in, default) | Playwright pretends to be a phone: screen size, touch, user agent, pixel density | Free, runs on every build | Responsive layouts, hidden menus, tap targets, mobile flows | Not a real device. "mobile-safari" uses Playwright's WebKit engine, which is close to, but not the same as, Safari on a real iPhone |
| **2. Real Android Chrome** (advanced) | Playwright's experimental Android support, over ADB, on an emulator or a phone | Free, manual setup | Real Chrome-on-Android behavior | Experimental; not every feature works. No iOS |
| **3. Real-device cloud** (roadmap) | BrowserStack or LambdaTest run your Playwright tests on real iPhones, iPads and Android phones | Paid, free trials | Real Safari and Chrome: keyboards, rendering, performance | Costs money; slower than emulation |

**Recommended:** emulation on every build, a real-device run nightly or before releases.

## Level 1: emulation

Devices are set in `src/core/config/projects.ts`:

| Project | Emulates | Browser engine |
|---|---|---|
| `mobile-chrome` | Pixel 7 | Chromium |
| `mobile-safari` | iPhone 15 | WebKit |
| `tablet` | iPad Pro 11 | WebKit |

```bash
npm run test:mobile                                   # all three
npx playwright test --project=mobile-safari           # just one
```

### Tags

- `@mobile`: runs only on phones and tablets (for example, the hamburger menu test)
- `@desktop`: runs only on desktop browsers (for example, a hover menu)
- No tag: runs everywhere

### Writing tests that work on both

Phones often hide navigation and filters behind buttons. Page objects handle that, so tests stay the same on every device:

```ts
await homePage.header.openMenuIfCollapsed(); // opens the hamburger menu only if it's there
```

Use `tap()` instead of `click()` in `@mobile`-only tests to exercise touch events.

### Adding a device

Pick any name from [Playwright's device list](https://github.com/microsoft/playwright/blob/main/packages/playwright-core/src/server/deviceDescriptorsSource.json) and add a line in `projects.ts`:

```ts
mobile('galaxy-s9', 'Galaxy S9+'),
```

## Level 2: real Android Chrome (advanced)

Playwright can drive Chrome on a real Android phone or emulator. Requirements: Android SDK with `adb`, a device that shows in `adb devices`, Chrome 105+, and "Enable command line on non-rooted devices" turned on in `chrome://flags`. The API is experimental and works outside the normal test runner. See [Playwright's Android docs](https://playwright.dev/docs/api/class-android).

## Level 3: real devices in the cloud

Coming on the roadmap: an optional `npm run test:cloud` that runs the same suite on real iPhones (Safari) and Android phones (Chrome) through BrowserStack or LambdaTest when credentials are set in `.env`.
