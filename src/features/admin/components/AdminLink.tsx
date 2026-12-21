"use client";

import Link from "next/link";
import { useIsAdmin } from "../hooks/useIsAdmin";

export default function AdminLink() {
  const isAdmin = useIsAdmin();
  if (!isAdmin) {
    return null;
  }
  return (
    <Link href="/admin" className="text-sm font-medium underline">
      Open the admin page
    </Link>
  );
}
