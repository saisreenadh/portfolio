import './globals.css'
import { GeistSans } from 'geist/font/sans'

const title = 'Sreenadh Yandapalli'
const description =
  'I previously worked on Grok at xAI, and studied Computer Science at Stanford. I enjoy working on applied AI, infrastructure, and product.'

export const metadata = {
  title,
  description,
  authors: [{ name: 'Sreenadh Yandapalli' }],
  // Text shown when the link is shared (iMessage, Slack, X, LinkedIn, ...)
  openGraph: { title, description, type: 'website', siteName: title },
  twitter: { card: 'summary', title, description },
}

// Browser UI color on mobile (matches the light background)
export const viewport = { themeColor: '#fafafa' }

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={GeistSans.variable}>
      <body>{children}</body>
    </html>
  )
}
