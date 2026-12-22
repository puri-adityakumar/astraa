import { FOLDOUT_MARK_PATH } from "@/lib/terminal/favicon";

export function FoldoutMark({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" fill="currentColor" className={className}>
      <path d={FOLDOUT_MARK_PATH} fillRule="evenodd" />
    </svg>
  );
}
