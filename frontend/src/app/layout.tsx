import type { Metadata } from "next";
import Providers from "@/components/Providers";
import "katex/dist/katex.min.css";

export const metadata: Metadata = {
  title: "Personalized AI Assistant",
  description: "Your personal AI assistant powered by RAG",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}