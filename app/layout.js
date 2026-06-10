import './globals.css'
import { Toaster } from '@/components/ui/sonner'

export const metadata = {
  title: 'DesignGit — Unlimited Design & Dev on Subscription',
  description: 'Subscribe monthly. Submit unlimited design, development, SEO & marketing requests. We deliver, you scale.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        {children}
        <Toaster richColors position="top-right" />
      </body>
    </html>
  )
}
