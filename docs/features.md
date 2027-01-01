# Features

What the app does today, for a quick overview. Read this before going through old issues. The code is the final source if the two disagree.

Rules for this file:
- Describe current behavior only. Change or remove outdated lines instead of adding a history.
- Keep each feature to a few lines: what the user can do, the rules that matter, where the code is, and the related issues.
- Update it in the same PR as the change. Leave out planned features; those are GitHub Issues.

Format:

```markdown
## <Feature>
- <What the user can do, and the rules that apply.>
- Code: `<folder or file>` · Issues: #<n>
```

---

## Phrases
- Add an English phrase with its meaning in a dialog. Both are required, and spaces around them are removed.
- Phrases are cards, two per row, newest first. Long text is cut off after two lines. Press a card for its details, with the full text. Each page has 10 phrases; adding or importing goes back to the first page. Phrases are kept in the account.
- Search phrases and meanings, ignoring letter case and Vietnamese accents. Adding or importing clears the search.
- Import phrases from a UTF-8 CSV file with two columns, phrase then meaning, separated by commas, semicolons or tabs. A `phrase,meaning` header is optional.
- An import goes to the top of the list and skips phrases already in it, ignoring letter case. One bad row stops the whole import.
- Edit a phrase from its details. The same rules apply as when adding, and it keeps its place in the list.
- Delete a phrase from its details, after confirming. This cannot be undone.
- Code: `src/ten-minutes/src/phrases/`, `App.tsx` · Issues: #2, #5, #11, #12, #27, #28, #29, #31

## Vocabulary
- Switch between Phrases and Vocabulary below the app name. The app opens on Phrases. Vocabulary is a separate list, and its words are studied apart from the phrases.
- Add a word with its meaning, with the same rules as a phrase. Words are cards, newest first, all on one page. Press a card for the full text.
- When adding a word, optionally give its pronunciation, part of speech and an example sentence. The word's details show the ones that were given.
- Edit a word and its details from the details dialog, with the same rules as when adding. It keeps its place in the list.
- Delete a word from its details, after confirming. This cannot be undone.
- Code: `src/ten-minutes/src/phrases/`, `App.tsx` · Issues: #46, #47, #52, #53

## Study
- Study the phrases due today, one card at a time, at most 20 in a session. Change this number, from 1 to 100, with the gear button. Overdue phrases come first and new ones last. New phrases are due at once. Press the card to see the meaning, then mark it.
- A remembered phrase is next due after 1, 3, 7, 14, then 30 days. A forgotten one comes back in the same session and starts again at 1 day.
- After a session, start another if more phrases are due, or see the next due date.
- Each mark is saved at once. Editing a phrase or word keeps its progress.
- Study vocabulary in the same way with the Study button on that list. A session has only words or only phrases, and both use the same number of cards. Pressing a word's card also shows its details.
- Code: `src/ten-minutes/src/study/`, `src/ten-minutes/src/settings/`, `App.tsx` · Issues: #4, #36, #42, #48

## Account
- The app opens with a sign-in form, and shows nothing else until you sign in with an email and password. You stay signed in after reopening the app. There is no sign-up page or password reset.
- The Account button at the top left shows the email and signs out on this device only.
- The app shows the phrases and words in the account, and every change and study mark is saved there. Another device shows them after the app is opened again or brought back to the front. Settings stay on each device.
- The phrases and words in this browser are kept apart. They are not shown, but are never changed or removed.
- The Account dialog shows how many phrases and words this browser has, and can copy the ones that are not in the account yet, with their details and study progress. An entry whose text is already in the same list of the account is skipped, ignoring letter case. The data in the browser stays.
- A change shows at once and is sent in the background. When that fails, a message says it is not saved, with a button to try again. Changes that are not sent yet are lost when the app is closed or the user signs out; the Account dialog warns about this.
- Without a connection, the lists of the account cannot be opened.
- A copy of the app that is not connected to a Supabase project works without an account and keeps everything in the browser. See decision [0003](decisions/0003-use-supabase.md).
- Code: `src/ten-minutes/src/account/`, `App.tsx` · Issues: #57, #58, #59, #67

## iPhone app
- Open https://ten-minutes-9vtp.netlify.app/ and add it to the Home Screen from Safari's Share menu. It opens as `ten-minutes`, with its own icon and without the address bar.
- The Home Screen app and Safari are signed in separately.
- Code: `src/ten-minutes/public/`, `index.html`, `netlify.toml` · Issues: #3
