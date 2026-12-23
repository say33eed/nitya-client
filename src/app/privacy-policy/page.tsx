import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Privacy Policy | nitya' };

const sections = [
  {
    title: 'Information we collect',
    body: 'nitya is an academic grocery marketplace demonstration. We process account names, email addresses, profile images, account roles and authentication information. When you shop, we store cart items, orders, delivery names, phone numbers, addresses and payment records. Passwords are handled by Better Auth using password hashing.',
  },
  {
    title: 'How information is used',
    body: 'We use information to authenticate accounts, manage carts and orders, arrange delivery, process payment results, provide account recovery and operate the customer, store manager and administrator dashboards. Assigned store managers can access information needed to fulfill their store orders; administrators can access records needed to manage the platform.',
  },
  {
    title: 'Google sign-in and Gmail',
    body: 'Google sign-in provides account identity information when you choose to sign in with Google. Our separate Gmail integration uses the authorized project sender account and the gmail.send permission solely to send password recovery emails. Recipient email addresses and reset links are transmitted to Gmail for delivery. We do not request permission to read, modify or delete mailbox contents. Customers do not need to grant Gmail access to receive reset emails. Google user data is not sold or used for advertising.',
  },
  {
    title: 'Payments and external services',
    body: 'Online payments use SSLCommerz sandbox for demonstration; do not enter real payment card information. Payment details are entered on the payment provider page. nitya stores order amounts, transaction identifiers and payment status. MongoDB Atlas stores application records, Cloudinary hosts uploaded product images, and Vercel and Render host the application. These providers process information needed to deliver their respective services.',
  },
  {
    title: 'AI grocery assistant',
    body: 'When you use the assistant, your submitted questions, recent conversation messages and product catalogue information may be sent to Google Gemini to generate grocery suggestions. Do not include passwords, payment details, addresses or other sensitive personal information in your messages. Google processes submitted content under its applicable API terms and privacy practices.',
  },
  {
    title: 'Storage, security and retention',
    body: 'We use session cookies for authentication and browser storage for application preferences. Access controls restrict account and order operations by role. Credentials for external APIs are kept on the backend. Application records are retained as needed to operate and evaluate this demonstration; no fixed automatic deletion schedule is promised. No online service can guarantee absolute security.',
  },
  {
    title: 'Your choices and contact',
    body: 'You can update your profile and saved delivery details in the dashboard. You may request access, correction or deletion of your information by contacting the project operator. The authorized Gmail sender can revoke the application’s access through Google Account settings. Revocation may disable password recovery email delivery. This policy may be updated as the demonstration changes.',
  },
];

export default function PrivacyPolicyPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12 lg:py-16">
      <article className="rounded-[18px] border border-border bg-surface p-5 sm:p-8 lg:p-12">
        <header className="mb-8 border-b border-border pb-8">
          <p className="mb-3 text-xs font-medium uppercase tracking-widest text-secondary-text">
            nitya / Legal
          </p>
          <h1>Privacy Policy</h1>
          <p className="mt-4 text-sm text-secondary-text">Effective December 23, 2026</p>
          <p className="mt-4 leading-relaxed text-secondary-text">
            How nitya handles information when you use our grocery marketplace demonstration.
          </p>
        </header>
        <div className="space-y-8">
          {sections.map((section) => (
            <section key={section.title} className="space-y-3">
              <h2 className="text-xl font-medium">{section.title}</h2>
              <p className="leading-relaxed text-secondary-text">{section.body}</p>
            </section>
          ))}
          <p className="break-words text-sm text-secondary-text">
            Contact:{' '}
            <a className="underline underline-offset-4" href="mailto:md.say3dmia@gmail.com">
              md.say3dmia@gmail.com
            </a>
          </p>
          <p className="text-sm leading-relaxed text-secondary-text">
            Our use of information received from Google APIs adheres to the{' '}
            <a
              className="underline underline-offset-4"
              href="https://developers.google.com/terms/api-services-user-data-policy"
            >
              Google API Services User Data Policy
            </a>
            , including its Limited Use requirements.
          </p>
        </div>
      </article>
    </main>
  );
}
