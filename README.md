# Wellcare Podiatry website

The website for wellcarepodiatry.com.au as plain files, hosted on Vercel without WordPress. It started as an exact copy of the WordPress site and was then cleaned up, sped up and prepared for search engines.

## What is in here

| Path | What it is |
| --- | --- |
| `public/` | The website: 28 pages plus the "page not found" page, and every image, stylesheet, script and font they use. Pages are `public/<address>/index.html`. |
| `public/assets/` | Files made for this version: the stylesheets (`css/`), resized photos (`img/`), the pictures shown when a page is shared (`og/`), the logo mark and `site.js`. |
| `public/assets/site.js` | Small script that stands in for WordPress in the browser: sends the forms to `/api/form`, loads Google Analytics and makes the service and team cards clickable, and highlights a suburb on the contact page map. |
| `public/assets/css/site-ui.…css` | The look of the footer, of every form and a few small touches, written for this version (not from the WordPress theme). |
| `public/assets/css/contact-ui.…css` | The look of the contact page: the contact panel, the message form card and the Western Suburbs map. |
| `public/assets/img/western-suburbs.…svg` | The background of the Western Suburbs map (land, bay, rivers, council boundaries). |
| `public/sitemap.xml`, `public/robots.txt` | The list of pages for search engines. |
| `api/form.js` | Receives the appointment and contact forms and emails them to the clinic. |
| `api/_forms.json` | The field names and labels of each form. |
| `vercel.json` | Hosting settings: redirects from the old WordPress addresses, caching. |

There is no build step. What is in `public/` is exactly what gets served.

## Pages

| Page | Address | Address on WordPress (redirects here) |
| --- | --- | --- |
| Home | `/` | `/` |
| Services | `/services/` | `/services/` |
| Routine/General Care | `/services/general-foot-care/` | `/services/restorative-bliss/` |
| Diabetes Care | `/services/diabetic-foot-care/` | `/services/pediatric-dentistry/` |
| Ingrown Toenail Care | `/services/ingrown-toenail-care/` | `/services/whitening-boost/` |
| Dermatological Conditions | `/services/skin-conditions/` | `/services/wisdom-tooth-extraction/` |
| Nail Conditions | `/services/nail-conditions/` | `/services/gum-care/` |
| Foot and Ankle Pain Management | `/services/foot-and-ankle-pain/` | `/services/emergency-dentistry/` |
| Supportive Devices/Aids | `/services/orthotics-and-supportive-devices/` | `/services/ortho-solutions/` |
| Our Team | `/our-team/` | `/doctors/` |
| Fatima | `/our-team/fatima/` | `/cmsms_doctor/fatima/` |
| Fasheha | `/our-team/fasheha-bavabahurudeen/` | `/cmsms_doctor/fasheha-bavabahurudeen/` |
| Tasneem | `/our-team/tasneem-kamoni/` | `/cmsms_doctor/tasneem-kamoni/` |
| Book an Appointment | `/book-appointment/` | `/appointment-page/` |
| Contact | `/contact/` | `/contacts/` |
| Areas We Visit | `/areas/` | new |
| One page per suburb (12) | `/areas/werribee/`, `/areas/point-cook/`, … | new |

The old addresses redirect permanently, so existing links and search results keep working.

## Putting it on Vercel

This is already done: the Vercel project `wellcare-podiatry` is connected to this GitHub repository and serves the site at `https://wellcare-podiatry.vercel.app`. Every push to the branch `claude/inspiring-brahmagupta-h5my7x` is deployed there automatically, with no settings to change (framework "Other", no build step).

That address is public. Every page names `wellcarepodiatry.com.au` as its official address, so search engines are told to list the real domain, not the `vercel.app` one.

### Make the forms send email

Until this is done the forms show "our online form is not available right now" with the clinic's phone number and email, instead of sending.

1. Create an account at [resend.com](https://resend.com), add the domain `wellcarepodiatry.com.au` and add the DNS records it shows you.
2. Create an API key in Resend.
3. In Vercel open **Project → Settings → Environment Variables** and add:

   | Name | Value |
   | --- | --- |
   | `RESEND_API_KEY` | the key from Resend (required) |
   | `FORM_TO_EMAIL` | where enquiries should arrive. Default: `support@wellcarepodiatry.com.au`. Several addresses can be separated by commas. |
   | `FORM_FROM_EMAIL` | sender shown on the email. Default: `Wellcare Podiatry Website <website@wellcarepodiatry.com.au>`. Must be on the domain verified in Resend. |
   | `FORM_SUCCESS_MESSAGE` | optional: the thank-you text visitors see |
   | `FORM_WEBHOOK_URL` | optional: also send each enquiry as JSON to this address (Zapier, Make, Slack workflow and so on) |

4. Redeploy, then send a test from the Contact page and from the Book an Appointment page.

### Point the domain at Vercel

1. In Vercel open **Project → Settings → Domains** and add `wellcarepodiatry.com.au` and `www.wellcarepodiatry.com.au`. Vercel shows the DNS records it needs.
2. The domain's DNS is currently managed inside the Namecheap hosting account (nameservers `dns1/dns2.namecheaphosting.com`). Change the website records there (cPanel → Zone Editor) to the ones Vercel shows.
3. **Leave the MX and other mail records alone.** Email runs on Microsoft 365 and is not affected by moving the website.
4. **Do not cancel the Namecheap hosting while it still holds the DNS.** Cancelling it removes the DNS zone, which would stop email as well as the website. Either keep it, or first move DNS elsewhere (for example to Vercel or the domain registrar) and recreate every record there.

Vercel issues a new security certificate for the domain automatically once DNS points to it.

## Getting found on Google

The pages are prepared for search engines, but ranking also depends on things outside this repository. Once the site is live on the real domain:

1. **Google Search Console** ([search.google.com/search-console](https://search.google.com/search-console)): add `wellcarepodiatry.com.au`, verify it, and submit `https://wellcarepodiatry.com.au/sitemap.xml`. This is how Google learns about the new page addresses quickly.
2. **Google Business Profile** ([google.com/business](https://www.google.com/business/)): create or claim the profile as a business that visits customers (a service-area business), list the suburbs you visit, and use the same name, phone number and website as on this site. For "podiatrist near me" searches this matters more than anything on the website.
3. **Reviews**: ask happy clients to leave a Google review on that profile.
4. **Social accounts**: the footer icons were removed because they opened the theme maker's accounts. If the clinic has its own Facebook or Instagram page, add the links back.

**What a website can and cannot do for ranking.** No change to a website can guarantee first place. For searches with local intent ("podiatrist", "podiatrist near me") Google shows businesses close to the person searching, so:

- **In the suburbs you visit** the site is built to compete: each suburb has its own page ("Mobile Podiatrist Werribee", "Mobile Podiatrist Point Cook", …) linked from every page. The Google Business Profile and its reviews decide the map results.
- **Elsewhere in Melbourne** you compete with clinics nearer the searcher. Adding suburbs you are genuinely willing to visit (as service areas on the Business Profile, and as pages here) is what extends your reach.
- **In Sydney or other cities** a Melbourne home-visit service will not appear for local searches, and the site should not claim to serve places it does not. The way to be found everywhere is helpful articles that answer foot-health questions ("how to care for diabetic feet at home", "when to see a podiatrist for an ingrown toenail"). They need to be written or checked by your podiatrists.
- **Links from other websites** (GPs, NDIS and aged-care provider directories, local community sites, the Australian Podiatry Association listing) raise every page's standing.

## What changed compared with the WordPress site

**Removed**
- The theme's leftover demo content: nine dental blog posts, the toothpaste shop, their category and tag pages, the author page and a duplicate Contacts page. Their addresses now show the "page not found" page.
- WordPress-only features that had nothing behind them: blog search, comments, shop buttons, RSS feeds, login. `/feed/`, `/wp-admin/` and `/wp-login.php` redirect to the home page.

**Fixed**
- "Book a Visit" buttons that opened the theme maker's demo site now open `/book-appointment/`.
- Phone buttons that used a broken link now start a call (`tel:+61452284141`); email addresses are links.
- Footer menu items that pointed to pages that did not exist now point to real pages.
- The logo text read "Wellcare Podiarty"; it now reads "Wellcare Podiatry".
- On tablets the header was wider than the screen, so the menu button was off-screen and "Book a Visit" was cut off. Both are visible now.
- On phones a bar with **Call** and **Book a Visit** stays at the bottom of the screen.

**Redesigned**
- The footer is new on every page: a "Book a Visit" and phone call-out, the logo and introduction, the funding types the clinic works with, links to every page and service, phone and email, and the suburbs visited. On phones it stacks into one readable column; the old one squeezed the introduction into a narrow strip and let the email run off the screen.
- The whole of a service or team card can be clicked, not only its small button, and service cards lift slightly under the mouse.
- Headings break into lines of even length, and questions that wrap onto two lines have room between the lines.
- The floating "back to top" button fades out over the footer, where it used to cover the copyright line.
- The contact page is new. A panel with phone, email and a link to the booking page sits beside the message form. Below it, one map titled "Western Suburbs" shows all twelve suburbs as numbered areas next to a numbered list; pointing at (or tapping) a suburb in the list or on the map highlights it in both. It replaces the twelve small map pictures, which are still in `public/wp-content/uploads/`. "Other Suburbs" reads "Available on bulk request. Call or email to enquire."
- Every form (the message form and the appointment form on 13 pages) has a new look: larger fields with icons, clear labels, a styled drop-down list, a full-width send button, and coloured banners for "sent" and "could not send". What the forms ask and where they send it is unchanged.
- A form keeps its space while the page loads, so the content below it no longer jumps when the form appears.
- On computers the header stays at the top of the screen while scrolling, with a soft see-through background once the page has moved.
- Questions and answers are shown as cards with a round plus / minus button.
- The dark teal panels (homepage introduction, booking panels) have a soft gradient like the contact page.
- **Homepage:** the three feature cards and the four "who we help" cards have icons, and the plain list of suburbs is replaced by the same "Western Suburbs" map as the contact page.
- **Services page:** an eighth card at the end of the list ("Not sure which service you need?") with *Book a Visit* and the phone number.
- **Each service page:** a "Home > Services > …" trail above the title, the current service highlighted in the side list, and ticks on the bullet lists.
- **Team member pages:** a "Home > Our Team > …" trail, and the photo and details sit in one panel.
- **Booking page:** a "What happens next" section with three steps under the form.
- **"Page not found" page:** the number and message sit in a pale panel.
- Sections fade in gently as they scroll into view. Visitors whose device is set to reduce motion, and anyone with scripts switched off, see everything straight away.
- **Homepage:** a strip of four quick facts under the opening picture (home visits, 12 suburbs, funding types, clear pricing) and a "How a home visit works" section with the three booking steps.
- "Back to top" now links to the top of the page itself (`#top`), so it still works with the header fixed in place.

**Text written for the redesign** (from facts already on the site; **please read and correct anything that is not right**): the footer heading "Foot care that comes to you."; the services card ("Not sure which service you need? Tell us what is troubling your feet and we will be in touch to arrange your home visit."); and the three booking steps ("Send your request", "We get in touch", "We come to you").

**Wording to settle:** the contact page says other suburbs are "Available on bulk request"; the homepage, footer and the questions and answers say "upon request" / "on request".

**Added for search engines**
- A title and description written for each page, one main heading per page, and descriptions (alt text) on images.
- Structured data that tells search engines this is a podiatry business that visits homes, which services it offers and where, who the team are, and the questions and answers on each page.
- `sitemap.xml`, `robots.txt`, and a picture and summary for when a page is shared on social media or in a message.
- **A page for each of the 12 suburbs** (`/areas/werribee/` and so on) and an **Areas We Visit** page (`/areas/`) that links to them all. Each suburb page says which services, clients and booking steps apply there, shows the suburb on the map, lists nearby suburbs and answers common questions. They are linked from the menu ("Areas"), the footer and the suburb list beside the map, and are in `sitemap.xml`. **The wording reuses facts already on the site; the postcode and council area of each suburb were added from general knowledge. Please read one or two and correct anything that is not right.**
- The main heading of the services page now reads "Podiatry Services at Home" (was "Services") and the team page "Our Podiatry Team" (was "Our Team").
- An "Areas We Visit" section and extra questions and answers (suburbs, NDIS / Home Care Package / Medicare, cost, how to book). **These were written from facts already on the site; please read them and correct anything that is not right.**

**Made faster**
- Each page loaded 30 to 46 stylesheets (about 3.3 MB). It now loads three to five (about 0.5 to 0.7 MB) that contain only the rules the pages use.
- Scripts that did nothing on this site were removed (slider, shop, emoji).
- Photos are served in the size the screen needs and load as the visitor scrolls. The team photos went from about 500 to 700 KB each to between 7 and 72 KB, depending on the screen.
- **Google Analytics** (`GT-KDQ5LD52`) now starts when the visitor first scrolls, taps or moves the mouse, or 3.5 seconds after the page has loaded, instead of delaying the page. A visitor who leaves within a few seconds without touching the page is not counted.

**Forms** work the same for visitors, but are sent by `api/form.js` instead of the Forminator plugin. Submissions are emailed only; they are not stored anywhere.

## Editing the site

- Each page is an ordinary HTML file. The header and footer are repeated in every page, so a change to them is a find-and-replace across `public/**/index.html`. The footer is the `<footer class="wcp-footer">` block near the end of each page; its styles are in `public/assets/css/site-ui.…css`, which also holds the look of the forms (the block that starts with the comment `forms (contact and appointment, every page)`).
- **Contact page map.** The suburbs are in `public/contact/index.html`, between `<!--wcp-contact-->` and `<!--/wcp-contact-->`. Each suburb appears three times with the same number in `data-s`: a shape (`<path>`), a numbered marker (`wcp-map__pin`) and a line in the list (`wcp-areas__list`). To change the "Other Suburbs" wording, edit the sentence under that heading. Adding a suburb needs a new shape and marker position, so it is more than a text edit. The map is drawn from OpenStreetMap data; the credit line "Map data © OpenStreetMap contributors" on the map must stay.
- **Homepage map.** The same map is in `public/index.html` between `<!--wcp-home-areas-->` and `<!--/wcp-home-areas-->`; a change to a suburb has to be made in both pages. Its styles are in `public/assets/css/contact-ui.…css`, which both pages link.
- **Suburb pages.** Each is its own file, `public/areas/<suburb>/index.html`, and they all follow the same layout. To add a suburb: copy one of these folders, replace the suburb's name, postcode and council throughout (including the `<script type="application/ld+json">` block and the page title and description), then add it to `public/areas/index.html`, to the suburb lists in the footer and beside the maps, and to `public/sitemap.xml`. Their styles are in `public/assets/css/areas-ui.…css`.
- **Homepage strip and steps** are between `<!--wcp-facts-->` and `<!--wcp-home-steps-->` comments in `public/index.html`.
- **Menu.** The "Areas" item was added by hand to the menu in every page (`class="… wcp-menu-areas"`), once in the top menu and once in the phone menu.
- **Other blocks added by hand** are wrapped in comments so they are easy to find: `<!--wcp-svc-cta-->` (card at the end of `public/services/index.html`), `<!--wcp-crumbs-->` (the "Home > …" trail on service and team member pages) and `<!--wcp-steps-->` (the three steps in `public/book-appointment/index.html`). When a page's name changes, change its trail too.
- The header that stays on screen, the question cards, icons, panels and the fade-in are in the "polish" part of `site-ui.…css`; the fade-in and the header's scrolled look are switched on by `public/assets/site.js`.
- When you change a page's title, address or questions, change them in the `<script type="application/ld+json">` block at the top of that page too, and in `public/sitemap.xml` if the address changes.
- Original images live in `public/wp-content/uploads/`. Resized copies of the photos are in `public/assets/img/`; if you replace a photo, replace its resized copies as well (same file names).
- **Stylesheets** are in `public/assets/css/`. Every page links a shared one (`base.…css`), one for that page and `site-ui.…css` (footer, forms and the shared look); pages with a form link one more for the form, the homepage, contact page and area pages link `contact-ui.…css` (the map), and the area pages link `areas-ui.…css`. Their names end in a fingerprint and browsers keep them for a year, so after changing one, save it under a new name and update the links in the pages. For small additions it is simpler to add a new stylesheet and link it from the pages.
- The stylesheets contain only the rules the current pages use. If you add something new and it looks unstyled, the complete original stylesheets (and every removed page) are in this repository's history at commit `29f2ddf`, the exact copy of the WordPress site.
- Other scripts are cached by browsers for 30 days and images for 120 days.
