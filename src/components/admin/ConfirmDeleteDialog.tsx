type ConfirmDeleteDialogProps = {
  title: string;
  description: string;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ConfirmDeleteDialog({
  title,
  description,
  isDeleting,
  onCancel,
  onConfirm,
}: ConfirmDeleteDialogProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 py-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#2A2A2A] bg-[#171717] p-6 shadow-[0_20px_80px_rgba(0,0,0,0.45)]">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full border border-rose-500/40 bg-rose-500/10 text-xl text-rose-400">
            !
          </div>
          <div>
            <h2
              id="confirm-delete-title"
              className="text-xl font-semibold text-white"
            >
              {title}
            </h2>
            <p className="mt-1 text-sm text-[#A3A3A3]">{description}</p>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            onClick={onCancel}
            className="flex h-11 items-center justify-center rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-4 text-sm font-semibold text-white transition hover:border-[#FF7A00] hover:text-[#FF7A00]"
            type="button"
            disabled={isDeleting}
          >
            Отмена
          </button>
          <button
            onClick={onConfirm}
            className="flex h-11 items-center justify-center rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 text-sm font-semibold text-rose-400 transition hover:border-rose-400 hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-70"
            type="button"
            disabled={isDeleting}
          >
            {isDeleting ? "Удаляем..." : "Удалить"}
          </button>
        </div>
      </div>
    </div>
  );
}
