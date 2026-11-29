# Security

## The rule: your figures stay with you

Trial Trail's calculators work out every figure in your browser. No calculator sends the figures
you enter to a server, and none stores them: reload the page and every field is blank again.

Each calculator also comes as one HTML file you can download and open from your own computer.
That file is designed to work entirely offline and contains no code that sends your financial
inputs to a server. For the most privacy, you can disconnect from the internet before you open it.

## What the tests check

Every change has to pass the tests (`npm test`). Three of them guard this rule.

**The source.** No file of a calculator:

- imports anything from outside the calculator's own folder, apart from Svelte and bits-ui for
  the screen;
- contains `fetch(`, `XMLHttpRequest`, `WebSocket` or `sendBeacon`;
- reads the clock. The month a run starts in is handed to the calculator, so the same figures in
  the same month always give the same result.

**The offline file, read as text.** The test builds the file and fails if:

- it has a script or a stylesheet that is not written inside the file, or more than one of
  either;
- anything in it would load from an address: a link, an image, a frame, an embedded object, a
  form, a font, an `@import` or a `url(...)` in its styles;
- its code names a way of sending or keeping data: `fetch`, `XMLHttpRequest`, `WebSocket`,
  `sendBeacon`, `EventSource`, `WebTransport`, `RTCPeerConnection`, a worker, a dynamic
  `import()`, a form submission, a change of page address, cookies or browser storage;
- its code holds a web address that is not on a short, fixed list in the test. The list holds
  only addresses that are never requested: XML namespace names, and the address Svelte names in
  its error messages;
- its security policy is not exactly the one below, or the policy's fingerprints do not match the
  file's own script and stylesheet.

The one change of address it makes is to the part after #, which switches between the introduction and the calculator and loads nothing. No figure is ever put in the address.

**The offline file, opened in a browser with the network cut.** A headless Chromium opens the file
from disk with no network, fills in every field, opens every "About this figure" panel, and shows
the result across low, baseline and high rates. The test fails if:

- the browser makes any request other than for the file itself;
- any code calls `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon`, a worker or
  `window.open`, or submits a form, even a call the security policy would refuse;
- the security policy refuses anything;
- the page throws an error, or the result it shows differs from the engine's own result for the
  same figures.

## The security policy

The offline file carries this content security policy. It tells the browser to refuse every
request the file could make:

    default-src 'none'; script-src 'sha256-...'; style-src 'sha256-...'; base-uri 'none'; form-action 'none'; style-src-attr 'unsafe-hashes' 'sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU='

- `default-src 'none'`: no connection, image, font, frame, media, worker or any other request, to
  anywhere.
- `script-src` and `style-src`, each with a fingerprint (a SHA-256 hash): only the one script and
  the one stylesheet written in the file run, byte for byte as built. No other script can run,
  and neither can code typed into an attribute.
- `base-uri 'none'` and `form-action 'none'`: no base address can be set, and no form can be sent.
- `style-src-attr` with one fingerprint: the page may set exactly one style attribute, an empty
  one. bits-ui writes it to put the page back after an "About this figure" panel closes. It holds
  no style and cannot load anything.

The policy has no reporting address, because a report would itself be a request.

## What this does not cover

- **Your own computer.** Browser extensions, other software on the computer, and anyone who can
  see the screen can read what you type. No test can reach them.
- **A changed copy.** A copy of the offline file from anywhere other than this repository's
  releases may have been altered, and a changed file can carry a changed policy. Download it from
  the releases page.
- **The page on yeetf.com.** The hosted page runs the same calculator inside YEETF's website. The
  website's own code is not in this repository, and these tests do not check it. YEETF runs no
  analytics (see yeetf.com/privacy).

## Supported versions

Fixes go into a new release. Older releases are never deleted and never changed, so each one
stays a working copy of what was published.

## Reporting a problem

If you find code in this repository or in a release that could send a figure anywhere, or a way
past the tests above, please report it privately:

- on GitHub, with "Report a vulnerability" under this repository's Security tab; or
- through the contact form at yeetf.com/contact.

Please do not open a public issue for it. There is no promised reply time (see the README), but a
report about this rule is looked at before other work.
