"use client";

type DeleteConfirmModalProps = {
  isOpen: boolean;
  itemType: "channel" | "post" | "reply" | "user";
  onCancel: () => void;
  onConfirm: () => void;
};

export default function DeleteConfirmModal({
  isOpen,
  itemType,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  const title = `Delete ${itemType}`;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center px-4 transition-all duration-200 ease-out ${
        isOpen
          ? "bg-slate-950/35 opacity-100"
          : "bg-slate-950/0 opacity-0"
      }`}
    >
      <button
        type="button"
        aria-label={`Close delete ${itemType} confirmation dialog`}
        className="absolute inset-0 cursor-default"
        onClick={onCancel}
      />

      <div
        className={`relative z-10 w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-900/20 transition-all duration-200 ease-out sm:p-8 ${
          isOpen
            ? "translate-y-0 scale-100 opacity-100"
            : "-translate-y-2 scale-95 opacity-0"
        }`}
      >
        <div className="space-y-6">
          <div className="space-y-3">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-950">
              {title}
            </h2>
            <p className="text-sm leading-6 text-slate-600">
              You are about to delete this {itemType}. This action cannot be
              undone. Are you sure you want to continue?
            </p>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
