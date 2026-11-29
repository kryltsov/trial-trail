# Releasing

1. Set "version" and "releaseDate" in package.json. Run npm test and npm run check.
2. npm run build:release. It writes release/mortgage-vs-super-vX.Y.Z.html and prints its SHA-256.
3. Commit, tag vX.Y.Z, push the tag.
4. On GitHub, create the release from the tag, attach the file, and put its SHA-256 in the notes.
5. Keep a copy of the file outside GitHub too.

A release is never deleted or edited. ASIC's instrument asks the provider to keep a working copy of
each calculator for 7 years after it was last made available (section 7(1)(i)), and each release,
with its file, is that copy.
