import BorrowableToolList from "@/features/loans/components/BorrowableToolList";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl p-8">
      <h1 className="text-3xl font-semibold">LendLoop</h1>
      <p className="mt-2 text-lg">Borrow tools from your neighbours.</p>
      <BorrowableToolList />
    </main>
  );
}
