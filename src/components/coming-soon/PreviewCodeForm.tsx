"use client";

import { useActionState } from "react";
import { useT } from "@/components/TextsProvider";
import { Button } from "@/components/ui/Button";
import { unlockPreview, type UnlockState } from "@/lib/coming-soon-actions";

const initial: UnlockState = { error: false };

export function PreviewCodeForm() {
  const t = useT();
  const [state, action, pending] = useActionState(unlockPreview, initial);

  return (
    <form action={action} className="w-full">
      <label
        htmlFor="preview-code"
        className="mb-2 block text-[12.5px] text-muted"
      >
        {t("kommersnart.codeLabel")}
      </label>
      <div className="flex gap-2">
        <input
          id="preview-code"
          name="code"
          required
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={t("kommersnart.codePlaceholder")}
          aria-invalid={state.error || undefined}
          aria-describedby={state.error ? "preview-code-error" : undefined}
          className="font-mono-num min-w-0 flex-1 rounded-[9px] border border-line bg-bg-soft px-3 py-3 text-[15px] text-text outline-none placeholder:text-faint focus:border-blue"
        />
        <Button type="submit" disabled={pending}>
          {pending ? t("kommersnart.codePending") : t("kommersnart.codeSubmit")}
        </Button>
      </div>
      {state.error ? (
        <p id="preview-code-error" role="alert" className="mt-2 text-[13px] text-loss-text">
          {t("kommersnart.codeInvalid")}
        </p>
      ) : null}
    </form>
  );
}
