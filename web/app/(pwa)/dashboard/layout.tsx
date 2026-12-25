import { AppDataProvider } from "@/context/AppDataContext";

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <AppDataProvider>{children}</AppDataProvider>;
}
