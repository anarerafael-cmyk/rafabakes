import Link from "next/link";
import { BackArrow } from "./ui";

export const H = ({ children }: { children: React.ReactNode }) => <h2 style={{ fontSize: 22, marginTop: 8 }}>{children}</h2>;
export const P = ({ children }: { children: React.ReactNode }) => <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: "var(--body)" }}>{children}</p>;

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="page" style={{ paddingBottom: 48 }}>
      <header style={{ display: "flex", alignItems: "center", gap: 12, paddingTop: 4 }}>
        <Link href="/" className="back" aria-label="Back to the shop"><BackArrow /></Link>
        <h1 style={{ fontSize: 30 }}>{title}</h1>
      </header>
      <p className="allergens">rafa sourdough &amp; cookies · Last updated December 15, 2026</p>
      <section className="card panel" style={{ display: "flex", flexDirection: "column", gap: 10 }}>{children}</section>
    </main>
  );
}
