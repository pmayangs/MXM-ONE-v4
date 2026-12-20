import type { ReactNode } from "react";
export const metadata = { title: "MXM ONE", description: "MAXIMUM Group’s asset and project workspace" };
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body style={{ margin: 0, background: "#090b0e" }}>{children}</body></html>;
}
