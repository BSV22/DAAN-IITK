# PlacementHub

Private site where IIT Kanpur seniors share placement experiences. React + Vite + Tailwind + Firebase (Auth, Firestore, Hosting). No custom backend: access is enforced by `firestore.rules`.

## Setup
1. **Firebase project**: console.firebase.google.com > Add project (Analytics not needed).
2. **Google sign-in**: Build > Authentication > Get started > Sign-in method > Google > Enable, set a support email.
3. **Authorized domains**: Authentication > Settings > Authorized domains. `localhost` and `<project>.firebaseapp.com` are there by default; add any custom domain.
4. **Firestore**: Build > Firestore Database > Create database (production mode, pick a region such as `asia-south1`).
5. **Web app**: Project settings > Your apps > Web (`</>`) > register, copy the config into `.env.local` (see `.env.example`).
6. **Install & run**: `npm install && npm run dev`
7. **Seed the first admin** (console only, clients cannot write `admins`): Firestore > Start collection `admins` > Document ID = your lowercase email (e.g. `nirajkp24@iitk.ac.in`) > add any field, e.g. `note: "owner"`.
8. **Deploy rules**: `npm i -g firebase-tools && firebase login && firebase use --add && firebase deploy --only firestore`
9. **Deploy site**: `npm run build && firebase deploy --only hosting`

## Testing the rules (Rules Playground)
Seed `admins/nirajkp24@iitk.ac.in` and `allowedUsers/friend@iitk.ac.in` first. In Rules Playground use "Authenticated" and set the provider token fields `email` and `email_verified`.

| Case | Request | Expect |
|---|---|---|
| Allowed user | get `allowedUsers/friend@iitk.ac.in`, email=friend@iitk.ac.in, verified | Allow |
| Allowed user | list `allowedUsers` | Deny |
| Not on list | get `experiences/x` (approved doc), email=other@iitk.ac.in, verified | Deny |
| Non-IITK | get `allowedUsers/me@gmail.com`, email=me@gmail.com | Deny |
| Unverified | same as allowed user but email_verified=false | Deny |
| Admin | create `allowedUsers/new@iitk.ac.in` with `addedBy`, `addedAt`, `note`, email=nirajkp24@iitk.ac.in | Allow |
| Admin | write `admins/anyone@iitk.ac.in` | Deny (console only) |
| Removal | delete `allowedUsers/friend@iitk.ac.in`, then repeat "Allowed user" read of an approved experience | Deny |
