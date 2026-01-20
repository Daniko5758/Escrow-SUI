import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import SuiProvider from "../components/SuiProvider";

const inter = Inter({ subsets: ["latin"] });

const space = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space",
});

export const metadata: Metadata = {
  title: "SUI Freelance Marketplace",
  description:
    "A decentralized freelance marketplace built on SUI blockchain with progressive escrow system",
  keywords: [
    "freelance",
    "blockchain",
    "SUI",
    "marketplace",
    "smart contracts",
    "escrow",
  ],
  authors: [{ name: "SUI Marketplace Team" }],
  openGraph: {
    title: "SUI Freelance Marketplace",
    description: "A decentralized freelance marketplace built on SUI blockchain",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "SUI Freelance Marketplace",
    description: "A decentralized freelance marketplace built on SUI blockchain",
  },
  robots: { index: true, follow: true },
  viewport: { width: "device-width", initialScale: 1 },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" type="image/x-icon" href="/favicon.ico" />
        <meta name="theme-color" content="#0A0C12" />
        <meta name="color-scheme" content="dark" />
      </head>

      {/* Apply global fonts + expose --font-space */}
      <body className={`${inter.className} ${space.variable} antialiased`}>
        <div className="app-bg">
          <SuiProvider>
            <div className="min-h-screen flex flex-col">
              {/* Global Loading Overlay (controlled via window.showGlobalLoading) */}
              <div id="global-loading" className="hidden">
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
                  <div className="panel p-6">
                    <div className="flex items-center gap-4">
                      <div className="loading-spinner" />
                      <div className="space-y-1">
                        <div className="font-semibold tracking-tight">
                          Processing transaction
                        </div>
                        <div className="text-sm muted">
                          Confirm in your wallet to continue…
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Main */}
              <main className="flex-1">
                <div className="container-app py-8">{children}</div>
              </main>

              {/* Toast Container */}
              <div
                id="toast-container"
                className="fixed top-4 right-4 z-50 space-y-2"
              />

              {/* Footer (now neon) */}
              <footer className="footer-neon mt-auto border-t border-white/10 bg-white/5 backdrop-blur-xl">
                <div className="container-app py-10">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {/* Brand */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-11 rounded-2xl border border-white/10 bg-black flex items-center justify-center shadow-[0_0_24px_rgba(96,165,250,0.35)]">
                          <img
                            src="/sui-sui-logo.svg"
                            alt="SUI Logo"
                            className="h-6 w-6 object-contain"
                          />
                        </div>

                        <div>
                          {/* Use Space Grotesk for brand title */}
                          <div className="font-semibold neon-title">
                            SUI Freelance Marketplace
                          </div>
                          <div className="text-xs muted">
                            Built for on-chain work agreements.
                          </div>
                        </div>
                      </div>

                      <p className="text-sm muted max-w-md">
                        Decentralized freelance marketplace on Sui with milestone
                        escrow, transparent status, and arbiter dispute resolution.
                      </p>
                    </div>

                    {/* Product */}
                    <div className="space-y-3">
                      <div className="font-semibold">Platform</div>
                      <div className="flex flex-col gap-2 text-sm">
                        <a className="muted hover:text-white transition" href="#">
                          How it works
                        </a>
                        <a className="muted hover:text-white transition" href="#">
                          Smart contracts
                        </a>
                        <a className="muted hover:text-white transition" href="#">
                          Documentation
                        </a>
                      </div>
                    </div>

                    {/* Community */}
                    <div className="space-y-3">
                      <div className="font-semibold">Community</div>
                      <div className="flex items-center flex-wrap gap-2">
                        <a className="btn btn-ghost btn-sm" href="#">
                          Twitter
                        </a>
                        <a className="btn btn-ghost btn-sm" href="#">
                          GitHub
                        </a>
                        <a className="btn btn-ghost btn-sm" href="#">
                          LinkedIn
                        </a>
                      </div>

                      <div className="badge flex items-center gap-2">
                        <div className="h-6 w-6">
                          <img
                            src="/sui-sui-logo.svg"
                            alt="SUI Logo"
                            className="h-6 w-6 object-contain"
                          />
                        </div>
                        <span className="text-xs muted">
                          © {new Date().getFullYear()} SUI Freelance Marketplace
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </footer>
            </div>
          </SuiProvider>
        </div>

        {/* Global Scripts: loading + toast helpers */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.showGlobalLoading = () => {
                document.getElementById('global-loading')?.classList.remove('hidden');
              };

              window.hideGlobalLoading = () => {
                document.getElementById('global-loading')?.classList.add('hidden');
              };

              window.showToast = (message, type = 'info') => {
                const container = document.getElementById('toast-container');
                if (!container) return;

                const tone = {
                  success: { border: 'rgba(34,197,94,0.35)', bg: 'rgba(34,197,94,0.10)' },
                  error:   { border: 'rgba(244,63,94,0.35)', bg: 'rgba(244,63,94,0.10)' },
                  warning: { border: 'rgba(245,158,11,0.35)', bg: 'rgba(245,158,11,0.10)' },
                  info:    { border: 'rgba(56,189,248,0.35)', bg: 'rgba(56,189,248,0.10)' }
                }[type] || { border: 'rgba(56,189,248,0.35)', bg: 'rgba(56,189,248,0.10)' };

                const toast = document.createElement('div');
                toast.style.border = '1px solid ' + tone.border;
                toast.style.background = tone.bg;
                toast.style.backdropFilter = 'blur(14px)';
                toast.style.borderRadius = '14px';
                toast.style.padding = '12px 14px';
                toast.style.color = 'rgba(232,236,244,1)';
                toast.style.boxShadow = '0 18px 60px rgba(0,0,0,0.55)';
                toast.style.maxWidth = '360px';
                toast.style.transform = 'translateY(-6px)';
                toast.style.opacity = '0';
                toast.style.transition = 'all .2s ease';

                const title = document.createElement('div');
                title.style.fontWeight = '700';
                title.style.fontSize = '12px';
                title.style.letterSpacing = '0.06em';
                title.style.opacity = '0.9';
                title.textContent = String(type).toUpperCase();

                const body = document.createElement('div');
                body.style.fontSize = '13px';
                body.style.opacity = '0.88';
                body.style.marginTop = '4px';
                body.textContent = message;

                toast.appendChild(title);
                toast.appendChild(body);

                container.appendChild(toast);

                requestAnimationFrame(() => {
                  toast.style.opacity = '1';
                  toast.style.transform = 'translateY(0px)';
                });

                setTimeout(() => {
                  toast.style.opacity = '0';
                  toast.style.transform = 'translateY(-6px)';
                  setTimeout(() => {
                    if (toast.parentNode === container) container.removeChild(toast);
                  }, 220);
                }, 4200);
              };
            `,
          }}
        />
      </body>
    </html>
  );
}
