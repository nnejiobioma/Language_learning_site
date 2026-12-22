import { Outfit, Plus_Jakarta_Sans } from 'next/font/google';
import '../styles/tokens.css';
import './globals.css';
import './landing.css';
import { AuthProvider } from '../context/AuthContext';
import { GameProvider } from '../context/GameContext';
import { ThemeProvider } from '../context/ThemeContext';
import CookieBanner from '../components/CookieBanner';

// Self-hosted by next/font and exposed as CSS variables (used in styles/tokens.css)
const outfit = Outfit({ subsets: ['latin'], variable: '--font-outfit', display: 'swap' });
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta', display: 'swap' });

export const metadata = {
  title: 'FliksLingo — Master World Languages with Gamified Learning',
  description: 'Learn Spanish, French, German, Japanese, Mandarin Chinese, Nigerian Pidgin, and Yoruba with interactive gamified quizzes, speech pronunciation, streak tracking, and cultural insights.',
  keywords: 'Spanish, French, German, Japanese, Mandarin Chinese, Nigerian Pidgin, Yoruba, Multi-language learning app, Next.js, Firebase',
};

// Inline script to prevent FOUC (flash of unstyled/wrong theme)
const themeInitScript = `
  (function() {
    try {
      function getCookie(name) {
        var m = document.cookie.match(new RegExp('(^|; )' + name + '=([^;]+)'));
        return m ? decodeURIComponent(m[2]) : null;
      }
      var cookiePref = getCookie('flikslingo_theme');
      var pref = cookiePref || localStorage.getItem('theme-preference') || 'system';
      var sysDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      var isDark = pref === 'dark' || (pref === 'system' && sysDark);
      var root = document.documentElement;
      if (isDark) {
        root.classList.add('dark');
        root.classList.remove('light');
        root.setAttribute('data-theme', 'dark');
        root.style.colorScheme = 'dark';
      } else {
        root.classList.add('light');
        root.classList.remove('dark');
        root.setAttribute('data-theme', 'light');
        root.style.colorScheme = 'light';
      }
    } catch (e) {}
  })();
`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${outfit.variable} ${jakarta.variable}`} suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="icon" href="/images/mascot.jpg" />
      </head>
      <body>
        <ThemeProvider>
          <AuthProvider>
            <GameProvider>
              {children}
              <CookieBanner />
            </GameProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
