# Community price estimates

The app automatically shares saved prices when Supabase is configured. This
includes existing local prices and later edits from every calculator. Users
need no account and no setup step to share. On the Prices page, they can check
**Disable automatic anonymous price sharing** to stop future uploads and
request deletion of reports for that browser ID.

Each browser has one random, persistent ID, and each ID can have one current
report per material. Reports older than 30 days are excluded. Estimates are
published only when at least five reports are within 20% of the raw median;
the displayed estimate is the median of those in-range reports. Personal
prices remain local overrides.

## Setup

1. Create a Supabase project.
2. Run [`schema.sql`](./schema.sql) in the Supabase SQL Editor.
3. Copy the project URL and its public publishable/anon key into
   [`js/community-config.js`](../js/community-config.js):

   ```js
   window.COMMUNITY_PRICE_CONFIG = {
     supabaseUrl: 'https://your-project.supabase.co',
     anonKey: 'your-public-publishable-or-anon-key'
   };
   ```

4. Serve the app over localhost or HTTPS. Once the config is present, saved
   prices will sync automatically and estimates will load on the Prices page.

Only the public publishable/anon key belongs in the browser config. Never put a
service-role key there.

## Important limitations

The five-report consensus and 20% outlier filter reduce the effect of isolated
bad prices; they do not prove that reports come from different people. This
anonymous setup has no CAPTCHA, verified accounts, or server-side rate limit.
A coordinated group or bot that submits enough matching reports can still
manipulate an estimate. Stronger bot resistance would require an additional
server-side control such as CAPTCHA verification or authenticated submissions.

Reports contain material IDs, prices, and a random browser ID. They do not
include account details or IP addresses in the table. The browser ID is
pseudonymous, not a guarantee of anonymity.
