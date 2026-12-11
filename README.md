# لمّة (Lamma)

Private group chat app for Mido and his friends: one group, up to 20 members, admin password held only by the group owner.

- Web app: https://mido-lamma.vercel.app/
- APK: https://github.com/mido-nour-tareeq/lamma/releases/latest/download/lamma.apk
- Backend: Supabase project (tables `lamma_rooms`, `lamma_members`, `lamma_messages`, `lamma_typing`; all access through SECURITY DEFINER RPCs).
- The Android app is a thin WebView wrapper around the web app.
