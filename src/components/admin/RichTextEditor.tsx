"use client";

import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "@tiptap/markdown";
import { Placeholder } from "@tiptap/extensions";
import {
  Bold,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Undo2,
} from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * WYSIWYG-redigerare för admin. Läser och sparar markdown, så fälten i
 * databasen och renderingen på sajten (react-markdown) är oförändrade.
 * Citat (> text) är faktarutan på sajten. Fliken Markdown visar källan för
 * den som vill skriva eller klistra in markdown direkt.
 */
export function RichTextEditor({
  value,
  onChange,
  placeholder,
  minHeight = 320,
  className,
}: {
  value: string;
  onChange: (markdown: string) => void;
  placeholder?: string;
  /** Skrivytans minsta höjd i px. */
  minHeight?: number;
  className?: string;
}) {
  const [mode, setMode] = useState<"visual" | "source">("visual");
  // Senaste markdown som redigeraren själv skickat ut — så att ett nytt
  // value utifrån (t.ex. byte av sida) kan skiljas från ens egna ändringar.
  const emitted = useRef(value);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
        underline: false,
        link: { openOnClick: false, autolink: true },
      }),
      Markdown,
      Placeholder.configure({ placeholder: placeholder ?? "Skriv här …" }),
    ],
    content: value,
    contentType: "markdown",
    onUpdate: ({ editor }) => {
      const md = editor.getMarkdown();
      emitted.current = md;
      onChange(md);
    },
  });

  useEffect(() => {
    if (!editor || value === emitted.current) return;
    emitted.current = value;
    editor.commands.setContent(value, { contentType: "markdown", emitUpdate: false });
  }, [editor, value]);

  return (
    <div className={cn("rte overflow-hidden", className)}>
      <div className="flex flex-wrap items-center gap-1 border-b border-line-soft px-3 py-2.5">
        {editor && mode === "visual" ? <Toolbar editor={editor} /> : null}
        <div className="ml-auto flex gap-[3px] rounded-[9px] border border-line-soft bg-bg-soft p-[3px]">
          {(
            [
              { key: "visual", label: "Redigera" },
              { key: "source", label: "Markdown" },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setMode(t.key)}
              aria-pressed={mode === t.key}
              className={cn(
                "rounded-[7px] px-3 py-1 text-[12.5px] font-semibold",
                mode === t.key ? "bg-panel-2 text-text" : "bg-transparent text-muted hover:text-text"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {mode === "visual" ? (
        <EditorContent
          editor={editor}
          className="rte-content px-[22px] py-[18px]"
          style={{ minHeight }}
        />
      ) : (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          spellCheck={false}
          style={{ minHeight }}
          className="font-mono-num block w-full resize-y border-0 bg-transparent p-[18px] text-[13.5px] leading-[1.75] text-text-soft outline-none"
        />
      )}
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      link: e.isActive("link"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });

  function toggleLink() {
    if (state.link) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    const prev = (editor.getAttributes("link").href as string | undefined) ?? "https://";
    const href = window.prompt("Länkadress", prev);
    if (!href || href === "https://") return;
    editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
  }

  const c = () => editor.chain().focus();
  const tools = [
    { label: "Rubrik H2", Icon: Heading2, active: state.h2, run: () => c().toggleHeading({ level: 2 }).run() },
    { label: "Rubrik H3", Icon: Heading3, active: state.h3, run: () => c().toggleHeading({ level: 3 }).run() },
    { label: "Fet", Icon: Bold, active: state.bold, run: () => c().toggleBold().run() },
    { label: "Kursiv", Icon: Italic, active: state.italic, run: () => c().toggleItalic().run() },
    { label: "Punktlista", Icon: List, active: state.bullet, run: () => c().toggleBulletList().run() },
    { label: "Numrerad lista", Icon: ListOrdered, active: state.ordered, run: () => c().toggleOrderedList().run() },
    { label: "Faktaruta", Icon: Quote, active: state.quote, run: () => c().toggleBlockquote().run() },
    { label: state.link ? "Ta bort länk" : "Länk", Icon: Link2, active: state.link, run: toggleLink },
  ];

  return (
    <>
      {tools.map(({ label, Icon, active, run }) => (
        <button
          key={label}
          type="button"
          title={label}
          aria-label={label}
          aria-pressed={active}
          onClick={run}
          className={cn(
            "flex size-8 items-center justify-center rounded-[7px] border transition-colors",
            active
              ? "border-line-hover bg-panel-2 text-text"
              : "border-transparent text-text-soft hover:bg-hover2 hover:text-text"
          )}
        >
          <Icon aria-hidden className="size-4" strokeWidth={2} />
        </button>
      ))}
      <span aria-hidden className="mx-1 h-5 w-px bg-line" />
      <button
        type="button"
        title="Ångra"
        aria-label="Ångra"
        disabled={!state.canUndo}
        onClick={() => c().undo().run()}
        className="flex size-8 items-center justify-center rounded-[7px] text-text-soft hover:bg-hover2 hover:text-text disabled:opacity-35 disabled:hover:bg-transparent"
      >
        <Undo2 aria-hidden className="size-4" strokeWidth={2} />
      </button>
      <button
        type="button"
        title="Gör om"
        aria-label="Gör om"
        disabled={!state.canRedo}
        onClick={() => c().redo().run()}
        className="flex size-8 items-center justify-center rounded-[7px] text-text-soft hover:bg-hover2 hover:text-text disabled:opacity-35 disabled:hover:bg-transparent"
      >
        <Redo2 aria-hidden className="size-4" strokeWidth={2} />
      </button>
    </>
  );
}
