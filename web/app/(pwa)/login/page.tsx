"use client";

import { PwaGate } from "@/components/pwaGate";
import { LoginForm } from "@/components/loginForm";
import Image from "next/image";


export default function LoginPage() {
  return (
    <>
      <PwaGate />
      <main className="flex h-dvh w-full flex-col items-center justify-center overflow-y-auto bg-app px-4 py-8">
        <div className="flex flex-col items-center justify-center pb-5">
          <div className="relative h-48 w-48">
            <Image src="/icon.png" alt="LIFT Logo" fill className="object-contain" priority sizes="192px" />
          </div>
          <p className="mt-4 text-[17px] text-secondary">Let&apos;s get to work.</p>
        </div>
        <LoginForm />
      </main>
    </>

  );
}