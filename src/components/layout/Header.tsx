"use client";

import Link from "next/link";
import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";

export default function Header() {
  return (
    <header className="flex items-center justify-between border-b px-8 py-4">
      <Link href="/" className="font-semibold">
        LendLoop
      </Link>
      <nav className="flex items-center gap-4">
        <Show when="signed-out">
          <SignInButton mode="modal" />
          <SignUpButton mode="modal" />
        </Show>
        <Show when="signed-in">
          <Link href="/dashboard">Dashboard</Link>
          <UserButton />
        </Show>
      </nav>
    </header>
  );
}
