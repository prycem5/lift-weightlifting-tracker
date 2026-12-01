import { AppDataProvider } from "@/context/AppDataContext";

export default function PwaLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <AppDataProvider>{children}</AppDataProvider>;
}