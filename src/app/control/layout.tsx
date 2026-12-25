import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Control Panel",
  description: "Admin and Supervisor Control Panel",
};

export default function ControlLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div className="flex min-h-screen w-full flex-col">{children}</div>;
}
