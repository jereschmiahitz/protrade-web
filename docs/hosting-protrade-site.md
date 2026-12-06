# Putting protrade.work online (Cloudflare Pages, about 45 minutes)

The marketing website lives in this repository (`sites/protrade/`). These steps put it online at
**https://protrade.work** (and **www.protrade.work**). The app at
app.protrade.work keeps working the whole time.

**Why the domain's DNS moves to Cloudflare:** Cloudflare can serve a bare domain like `protrade.work`
(no `app.` or `www.` in front) only when Cloudflare runs the domain's DNS. Namecheap stays the place you
*own* and renew the domain; only the "phone book" for it moves. Cloudflare copies your existing records,
so the app, Resend emails and the rest keep working.

Have open: **dash.cloudflare.com** (same account as the app) and **Namecheap**.

## A. Write down what's there now (3 min)

1. Namecheap: **Domain List**, **Manage** next to protrade.work, **Advanced DNS**.
2. Take a screenshot of the **Host Records** list and the **Mail Settings** section (it says either
   **Private Email** or **Email Forwarding**).
   You'll compare with it in step B4. Leave this tab open.

## B. Add protrade.work to Cloudflare (10 min)

1. Cloudflare dashboard home: **Add a domain** (or **Add** → **Connect a domain**).
2. Type `protrade.work`. Choose **Quick scan for DNS records**. Continue.
3. Pick the **Free** plan.
4. Cloudflare shows the records it found. Compare with your screenshot from A2. Make sure these are there
   (add any that are missing with **Add record**, copying from Namecheap):
   - the **CNAME** `app` → `protrade-a0a.pages.dev`
   - every **TXT** and **MX** record from Resend (names like `resend._domainkey`, `send`, `_dmarc`)
   - anything else you see at Namecheap except the URL redirect / parking records.
   For the TXT and MX records, the cloud icon is grey ("DNS only"); that's right. Leave `app` as it is.
5. **Your email records.** Look at **Mail Settings** in your screenshot from A2:
   - **Private Email** (a real mailbox you log in to at privateemail.com): Cloudflare must have **all** of these.
     Add any that are missing with **Add record** (cloud icon grey, "DNS only"):

     | Type | Name | Value | Priority |
     |---|---|---|---|
     | MX | `@` | `mx1.privateemail.com` | 10 |
     | MX | `@` | `mx2.privateemail.com` | 10 |
     | TXT | `@` | `v=spf1 include:spf.privateemail.com ~all` | |
     | TXT | `privateemail._domainkey` (older mailboxes: `default._domainkey`) | the long DKIM value (see below) | |
     | CNAME | `mail` | `privateemail.com` | |
     | CNAME | `autodiscover` | `privateemail.com` | |
     | CNAME | `autoconfig` | `privateemail.com` | |

     The **DKIM value** is the long text starting `v=DKIM1`. With Private Email turned on in Mail Settings,
     Namecheap often doesn't list it under Host Records, so Cloudflare's scan can miss it. Get it from the
     Private Email dashboard: Namecheap → **Private Email** → **Manage** → **DKIM** (copy the record name and value).
     Without it, mail you send may land in spam.
     **Only one `v=spf1` TXT record at `@`.** If Cloudflare shows two (for example an old email-forwarding one),
     keep the Private Email one and delete the other. Resend doesn't need anything here: its SPF lives on `send`.
     Only one `_dmarc` TXT record too; if there are two, keep the one you see at Namecheap now.
   - **Email Forwarding** (no mailbox, mail just forwards to another inbox): **don't** copy Namecheap's
     forwarding records (MX `eforward1…5.registrar-servers.com` and a TXT starting
     `v=spf1 include:spf.efwd.registrar-servers.com`); delete them if Cloudflare copied them. Step E replaces them.
6. Continue. Cloudflare shows **two nameservers** (like `ada.ns.cloudflare.com` and `bob.ns.cloudflare.com`).
   Keep this page open.

## C. Switch Namecheap to Cloudflare's nameservers (5 min, then wait)

1. Namecheap: **Domain List**, **Manage** next to protrade.work, **Domain** tab.
2. **Nameservers**: change **Namecheap BasicDNS** to **Custom DNS**.
3. Type the two Cloudflare nameservers from B6, one per line. Save with the green check.
4. Back in Cloudflare, click **Check nameservers now** (or **Done, check nameservers**).
   It usually turns **Active** within an hour (Cloudflare emails you). The app keeps working while you wait.

## D. Connect the website (10 min)

1. Cloudflare: **Workers & Pages** → **Create** → **Pages** tab → **Import an existing Git repository**.
2. **GitHub**. If it asks which repositories Cloudflare may see, add **`jereschmiahitz/protrade-web`** (called proapps-web before 6 Dec)
   (keep `protrade` too). Select **protrade-web**, then **Begin setup**:
   - **Project name:** `protrade-site`
   - **Production branch:** `main`
   - **Framework preset:** None
   - **Build command:** `sh scripts/build.sh protrade`
   - **Build output directory:** `dist/protrade`
   - **Root directory:** leave empty
3. **Save and Deploy**. After about a minute it says **Success**. Click the `….pages.dev` link: you should see
   the ProTrade homepage.
4. Project **Settings** → **Builds**: **Preview branches** = **None**. **Build watch paths**, **Include**:
   ```
   sites/protrade/*
   shared/*
   scripts/*
   ```
   (Changes to the ProApps site or the docs then don't rebuild this one.)
5. Once step C says **Active**: project **Custom domains** → **Set up a custom domain** → `protrade.work` →
   **Activate domain**. Cloudflare adds the record itself. The certificate takes a few minutes.

## E. Check your email still works (5 min)

**If you use Private Email:** nothing to set up. **Don't turn on Cloudflare Email Routing**: it replaces the MX
records with Cloudflare's, and Private Email would stop receiving mail (the two can't be used together).
Your mail is info@protrade.work (a Private Email mailbox) with support@ as an alias that lands in it. Both stay
exactly as they are: the alias lives inside Private Email, not in DNS, so moving the DNS doesn't touch it.
Once step C says **Active**, send a test email to info@ and one to support@ from another account (both should
arrive in the info@ inbox), then reply from Private Email to check sending works too.

**If you used Namecheap Email Forwarding instead** (no mailbox), it stops once Cloudflare runs the DNS, so set the
same thing up in Cloudflare (free):

1. Cloudflare → protrade.work → **Email** → **Email Routing** → **Get started**.
2. **Custom address:** `support`, **Action:** Send to an email, **Destination:** your own inbox. Save.
3. Cloudflare emails your inbox a link: click **Verify email address**.
4. Cloudflare asks to **Add records and enable**: yes. (If it says an MX or SPF record is in the way, it's one
   of Namecheap's old forwarding records from B5: delete it and try again.)
5. Send a test email to support@protrade.work from another address. It should arrive in your inbox.

Either way, Resend keeps sending app emails from no-reply@protrade.work: its records live on `send` and
`resend._domainkey`, which neither of these touches.

## F. www.protrade.work

The simplest way, and what's set up now: in the Pages project → **Custom domains**, add `www.protrade.work`
as a second domain next to `protrade.work`. Cloudflare adds the `www` record itself, and both addresses show
the site.

Optional, a little better for Google: make www forward to the main address, so there's only one address.
Keep the www custom domain and its record, then:

1. Cloudflare dashboard (account level, left menu) → **Bulk Redirects** → **Create Bulk Redirect List**:
   name `www_to_apex`, content type **Redirect**. Add a URL redirect:
   - **Source URL:** `www.protrade.work`
   - **Target URL:** `https://protrade.work`
   - **Status:** 301
   - Edit parameters: tick **Preserve query string**, **Subpath matching**, **Preserve path suffix**,
     **Include subdomains**
2. **Create Bulk Redirect Rule**, choose the list `www_to_apex`, **Save and Deploy**.

(Without a www record at all, you'd add one first: Type `A`, Name `www`, IPv4 `192.0.2.1`, Proxied.)

## G. Check

1. Open **https://protrade.work** on your phone and computer: the homepage with the computer and phone pictures.
2. Open **www.protrade.work**: it shows the site (or lands on protrade.work if you did the optional redirect).
3. Open **https://app.protrade.work**: the app works as before. Log in once to be sure.
4. Email your protrade.work address (step E) and have the app send you something (e.g. Forgot my password) to
   check Resend.
5. Tell me, and I'll check the security settings from here.

**If something goes wrong with the app or email after step C:** in Namecheap set Nameservers back to
**Namecheap BasicDNS**; everything returns to how it was within an hour or so.
