export default function Toast({ message }) {
  if (!message) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-lg bg-slate-900 text-white text-sm font-medium shadow-lg">
      {message}
    </div>
  );
}
