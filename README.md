# GorBaano Fashion Design Academy

GorBaano is a responsive fashion-design admission website with an integrated
administration dashboard. Students can review course information, fees and the
syllabus, then submit an online admission application. Authorized staff can
manage applications, payments, pricing, links and notifications from the admin
panel.

## Live Website

- Website: [https://gorbaano-original.vercel.app]([https://gorbaano-original.vercel.app](https://gorbaano.vercel.app/))
- Admin panel: [https://gorbaano-original.vercel.app/admin.html]([https://gorbaano-original.vercel.app/admin.html](https://gorbaano.vercel.app/admin.html))

## Main Features

### Public Website

- Responsive design for desktop, tablet and mobile
- Animated loading screen, navigation and scroll effects
- Fashion-design course overview
- Semester syllabus section
- Monthly and admission fee display
- Online student admission form
- Form validation for student information
- WhatsApp contact integration
- Printable application receipt
- Contact and social-media sections
- Supabase-backed application storage

### Admin Panel

- Secure Supabase email/password authentication
- Admin authorization through the `admins` table
- Dashboard application statistics
- View and search student applications
- Filter applications by status
- Update status to Pending, Contacted, Approved or Rejected
- Add and delete student applications
- Update payment status to Unpaid, Partial or Paid
- Record amount, payment method and transaction reference
- Edit monthly course fees and admission fees
- Publish fee changes to the public website
- Realtime notification for new applications
- Manage website and social-media URLs
- Export application information as CSV
- Responsive admin interface

## Technologies

- HTML5
- CSS3
- Vanilla JavaScript
- Supabase Database
- Supabase Authentication
- Supabase Realtime
- Vercel deployment
- Git and GitHub

## Project Structure

```text
GorBaano/
├── index.html
├── style.css
├── script.js
├── admin.html
├── admin.css
├── admin.js
├── supabase-config.js
├── vercel.json
├── GorBaano-GB-Logo-Ultra-HD-4096.png
├── DEPLOYMENT.md
└── assets/
    ├── images/
    └── video/
```

## Run Locally

Do not open the HTML file directly with `file://`. Run a local server so that
browser and Supabase features work correctly.

### Using VS Code Live Server

1. Open the project folder in VS Code.
2. Install the **Live Server** extension.
3. Right-click `index.html`.
4. Select **Open with Live Server**.

### Using Python

```powershell
cd path\to\GorBaano
python -m http.server 3000
```

Then open:

```text
http://localhost:3000
http://localhost:3000/admin.html
```

## Supabase Configuration

The browser client is initialized in `supabase-config.js`:

```javascript
const SUPABASE_URL = "https://YOUR-PROJECT.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_YOUR_KEY";
```

Only use a frontend-safe Supabase publishable key in this file.

Never include any of the following in frontend code:

- Supabase secret key
- `service_role` key
- Database password
- Personal access token

### Database Tables

| Table | Purpose |
|---|---|
| `applications` | Student applications, statuses and payments |
| `course_fees` | Current monthly and admission fees |
| `managed_links` | Administrator-managed website URLs |
| `admins` | Authorized Supabase administrator user IDs |

Row Level Security must remain enabled for all exposed tables.

## Administrator Account

Create or manage the administrator through:

```text
Supabase Dashboard → Authentication → Users
```

The corresponding user UUID must also exist in the `admins` table. Passwords
are controlled by Supabase Authentication and must never be written into
`admin.js`.

## Deploy on Vercel

1. Upload all project files directly to the root of a GitHub repository.
2. Confirm that `index.html` is visible at the repository root.
3. Import the repository from the Vercel dashboard.
4. Choose **Framework Preset: Other**.
5. Keep the root directory as `./`.
6. Leave Build Command, Output Directory and Install Command blank.
7. Click **Deploy**.

After deployment, configure Supabase:

```text
Authentication → URL Configuration

Site URL:
https://gorbaano-original.vercel.app

Redirect URL:
https://gorbaano-original.vercel.app/**
```

## Customization Checklist

Before the final public launch, replace:

- Placeholder phone and WhatsApp numbers
- Placeholder contact email
- Academy address
- Instagram, Facebook and YouTube URLs
- Placeholder course images
- Placeholder hero video

## Security Notes

- Never commit a secret or service-role key.
- Keep Row Level Security enabled.
- Only authorized records in `admins` may access admin data.
- Enable leaked-password protection in Supabase Authentication settings.
- Export application CSV backups periodically.
- Verify payment information before marking an application as Paid.

## Author

Developed for **GorBaano Fashion Design Academy**.

## License

This project is intended for GorBaano Fashion Design Academy. Add a license
file if you plan to distribute it publicly.
