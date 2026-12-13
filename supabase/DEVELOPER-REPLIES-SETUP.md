# Developer replies

1. Run the complete updated `supabase/developer-letters.sql` in the Supabase SQL Editor. It adds reply storage and preserves existing letters. It is safe to run again.
2. Deploy the updated app and API files together. Keep the existing `SUPABASE_URL`, `SUPABASE_SECRET_KEY` (or `SUPABASE_SERVICE_ROLE_KEY`), and `DEVELOPER_DASHBOARD_KEY` server environment variables. No new key is needed. The two `VITE_SUPABASE_*` client variables are still required for player sign-in.
3. Open the developer dashboard with the existing dashboard key. Each received letter now has a reply box and **SEND REPLY** button.
4. Players open the paper-and-pencil button on the main menu to see **YOUR INBOX**. It loads their letters and developer replies; **REFRESH** checks for new replies.

Players use the same saved anonymous sign-in as the leaderboard. They must return in the same browser profile; clearing site data or moving to another device does not transfer that identity or its inbox.

Both database tables keep Row Level Security enabled and deny direct reads and writes to browser roles. The API verifies the player's Supabase session and filters inbox reads to that user. Replies require the developer dashboard key and are attached to the original letter, so the caller cannot change the recipient.
