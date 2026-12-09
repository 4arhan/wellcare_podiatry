# Wellcare Podiatry website (static copy)

This is a complete copy of wellcarepodiatry.com.au as plain files, so it can be hosted on Vercel without WordPress. Every page keeps the same address it had on WordPress.

## What is in here

| Path | What it is |
| --- | --- |
| `public/` | The website: 64 pages plus the "page not found" page, and every image, stylesheet, script and font they use. Pages are `public/<address>/index.html`. |
| `public/static-site.js` | Small script that stands in for WordPress in the browser: sends the forms to `/api/form`, runs the blog search, and shows a notice on shop buttons. |
| `api/form.js` | Receives the appointment and contact forms and emails them to the clinic. |
| `api/_forms.json` | The field names and labels of each form. |
| `vercel.json` | Hosting settings: redirects from old WordPress-style links, caching. |

There is no build step. What is in `public/` is exactly what gets served.

## Putting it on Vercel

1. In Vercel choose **Add New → Project** and import this GitHub repository.
2. Leave every setting as it is (framework "Other") and press **Deploy**.
3. Open the preview address Vercel gives you and check the site.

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

4. Redeploy, then send a test from the Contacts page.

### Point the domain at Vercel

1. In Vercel open **Project → Settings → Domains** and add `wellcarepodiatry.com.au` and `www.wellcarepodiatry.com.au`. Vercel shows the DNS records it needs.
2. The domain's DNS is currently managed inside the Namecheap hosting account (nameservers `dns1/dns2.namecheaphosting.com`). Change the website records there (cPanel → Zone Editor) to the ones Vercel shows.
3. **Leave the MX and other mail records alone.** Email runs on Microsoft 365 and is not affected by moving the website.
4. **Do not cancel the Namecheap hosting while it still holds the DNS.** Cancelling it removes the DNS zone, which would stop email as well as the website. Either keep it, or first move DNS elsewhere (for example to Vercel or the domain registrar) and recreate every record there, including the mail records.

Vercel issues a new security certificate for the domain automatically once DNS points to it.

## Editing the site

- Each page is an ordinary HTML file. The header and footer are repeated in every page, so a change to them is a find-and-replace across `public/**/index.html`.
- Images live in `public/wp-content/uploads/`.
- Stylesheets and scripts are cached by browsers for 30 days and images for 120 days. Links to them end in `?ver=...`; when you change one of those files, change that number in the pages that use it so visitors get the new version straight away.

## What changed compared with WordPress

- **Forms** work the same for visitors, but are sent by `api/form.js` instead of the Forminator plugin. Submissions are emailed only; they are not stored anywhere.
- **Blog comments**: the "leave a reply" form was removed from the blog posts, because there is no WordPress to receive comments.
- **Shop**: product pages are kept, but "Add to cart" shows a notice that online ordering is not available.
- **Search** box on the blog pages shows results in a panel on the same page.
- **RSS feeds, the WordPress login and admin** are gone. `/feed/`, `/wp-admin/` and `/wp-login.php` redirect to the home page.
- **Google Analytics / Site Kit tag** (`GT-KDQ5LD52`) is kept in every page.
- The media library's automatically generated thumbnail sizes that no page uses were left out. Every image a page shows, and every original upload, is included.

## Carried over exactly as on the live site (worth fixing)

These were already on the WordPress site and were copied unchanged:

- Some **"Book a Visit" buttons** open the theme maker's demo site (`dentissimo.cmsmasters.net`) instead of the clinic's appointment page.
- The **Facebook, Instagram and Twitter icons** in the footer open the theme maker's accounts, not the clinic's.
- Some **phone buttons** use a broken link (`http://+61452284141` instead of `tel:+61452284141`), so tapping them does not start a call.
- Footer menu items **Home, About Us and Price Guide** point to pages that do not exist (`/?page_id=...`). They were "not found" on WordPress; here they open the home page.
- The logo text reads **"Wellcare Podiarty"**.
- **Leftover theme demo content** is still published: nine dental blog posts under `/2024/01/`, a toothpaste shop under `/shop/` and `/product/`, their category and tag pages, and `/__trashed/` (a duplicate of the Contacts page).
