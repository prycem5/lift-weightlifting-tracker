"use client";

import { useEffect, useState } from "react";
import { PwaGate } from "@/components/pwaGate";
import { QRCodeSVG } from "qrcode.react";
import Image from "next/image";

type OS = "iPhone" | "Android";

const installGuides = {
  iPhone: [
    "Open Safari and navigate to this page.",
    "Tap the share icon.",
    "Choose 'Add to Home Screen'.",
    "Confirm to install LIFT.",
  ],
  Android: [
    "Open Chrome and navigate to this page.",
    "Tap the menu icon.",
    "Choose 'Add to Home Screen'.",
    "Confirm to install LIFT.",
  ],
};

const getGuide = (os: OS) => {
  return installGuides[os];
};

export default function Home() {
  const [osType, setOsType] = useState<OS>("Android");

  useEffect(() => {
    if (typeof navigator !== "undefined") {
      const platform = navigator.userAgent.toLowerCase();
      const frame = requestAnimationFrame(() => {
        setOsType(platform.includes("iphone") ? "iPhone" : "Android");
      });
      return () => cancelAnimationFrame(frame);
    }
  }, []);

  return (
    <>
      <PwaGate />
      <div className="h-dvh overflow-y-auto bg-app text-primary">
        <main className="mx-auto flex min-h-dvh max-w-6xl flex-col gap-10 px-5 py-8">
          <section className="flex flex-col items-center gap-6 rounded-2xl border border-border-subtle bg-surface p-6 md:hidden">
            <div className="relative h-64 w-64">
              <Image src="/icon.png" alt="LIFT Logo" fill className="object-contain" priority sizes="256px" />
            </div>
            <p className="max-w-md pb-4 text-sm leading-7 text-secondary">
              Track your sets easily across your mobile devices.
            </p>
            <div className="w-full rounded-2xl border border-border-subtle bg-elevated p-5">
              <p className="text-sm font-semibold text-accent">
                Install on {osType}
              </p>
              <ol className="mt-4 list-inside list-decimal space-y-5 text-lg leading-6 text-secondary">
                {getGuide(osType).map((step, index) => (
                  <li key={index}>{step}</li>
                ))}
              </ol>
            </div>
          </section>

          <section className="hidden w-full items-center justify-center rounded-2xl border border-border-subtle bg-surface p-8 md:flex">
            <div className="flex max-w-3xl flex-col justify-center gap-6">
              <div className="flex flex-col items-center justify-center gap-4">
                <h1 className="text-center text-4xl font-bold leading-tight text-primary md:text-5xl">
                  LIFT LIVES ON YOUR PHONE.
                </h1>
                <p className="max-w-2xl text-center text-sm leading-7 text-secondary">
                  LIFT is intended for mobile devices, please use your phone to
                  add it to your home screen.
                </p>
              </div>
              <div className="mt-4 flex flex-col items-center gap-4 rounded-2xl border border-border-subtle bg-elevated p-8">
                <div className="rounded-2xl bg-white p-4 text-black">
                  <QRCodeSVG
                    value={process.env.NEXT_PUBLIC_APP_URL || "https://your-lift-domain.com"}
                    size={180}
                    bgColor="white"
                    fgColor="currentColor"
                    level="M"
                  />
                </div>
                <p className="text-center text-sm leading-6 text-secondary">
                  Scan the QR code to add LIFT to your mobile home screen.
                </p>
              </div>
              <hr className="border-border-subtle" />
              <div className="flex w-full flex-row items-center justify-center gap-8">
                <p className="text-sm leading-6 text-secondary">
                  <b>Track sets and reps</b> across <br />
                  your mobile devices with ease.
                </p>

                <p className="text-sm leading-6 text-secondary">
                  <b>Personal records</b> <br />
                  saved automatically.
                </p>
              </div>
            </div>
          </section>
        </main>
      </div>
    </>
  );
}
