import './globals.css'

export const metadata = {
  title: 'Nassat | ناسات',
  description: 'A social platform for Sudanese people',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
