import {
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
  type ReactNode,
} from "react";
import { Paperclip, Link2, ArrowUp, FileText, X } from "lucide-react";
import { useCopy } from "../i18n";
export type Draft = {
  draftText: string;
  demoUrl: string;
  repoUrl: string;
  slideOrDriveUrl: string;
  file?: File;
  images: File[];
};
export const blank: Draft = {
  draftText: "",
  demoUrl: "",
  repoUrl: "",
  slideOrDriveUrl: "",
  images: [],
};
export const docs = ".pdf,.docx,.txt";
const linkKeys = ["demoUrl", "repoUrl", "slideOrDriveUrl"] as const;
function Thumb({ file }: { file: File }) {
  const [url, set] = useState("");
  useEffect(() => {
    const u = URL.createObjectURL(file);
    set(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return url ? <img width={30} height={30} alt="" src={url} /> : null;
}
function Chip({
  name,
  icon,
  remove,
  edit,
}: {
  name: string;
  icon: ReactNode;
  remove: () => void;
  edit?: () => void;
}) {
  const t = useCopy();
  return (
    <div className="composer-chip">
      {icon}
      {edit ? (
        <button type="button" className="chip-name" title={name} onClick={edit}>
          {name}
        </button>
      ) : (
        <span className="chip-name" title={name}>
          {name}
        </span>
      )}
      <button
        type="button"
        className="chip-remove"
        aria-label={t("Xóa ", "Remove ") + name}
        onClick={remove}
      >
        <X size={14} />
      </button>
    </div>
  );
}
export function LinkFields({
  value: v,
  update,
  github,
}: {
  value: Draft;
  update: (d: Draft) => void;
  github: boolean;
}) {
  const t = useCopy();
  return (
    <div className="jrow link-fields">
      {linkKeys.map((k) =>
        k === "repoUrl" && !github ? null : (
          <label key={k}>
            {k === "repoUrl"
              ? "GitHub"
              : k === "demoUrl"
                ? t("Link demo", "Demo URL")
                : t("Slide / Drive công khai", "Public slides / Drive")}
            <input
              type="url"
              placeholder="https://"
              value={v[k]}
              onChange={(e) => update({ ...v, [k]: e.target.value })}
            />
          </label>
        ),
      )}
    </div>
  );
}
export function PreFlightComposer({
  value: v,
  update,
  github,
  run,
  busy,
  chat,
}: {
  value: Draft;
  update: (d: Draft) => void;
  github: boolean;
  run: () => void;
  busy: boolean;
  chat: boolean;
}) {
  const t = useCopy(),
    input = useRef<HTMLInputElement>(null),
    textarea = useRef<HTMLTextAreaElement>(null),
    [links, set] = useState(false),
    [warning, warn] = useState("");
  const hasChips = Boolean(
    v.file ||
    v.images.length ||
    (!links && (v.demoUrl || v.repoUrl || v.slideOrDriveUrl)),
  );
  useLayoutEffect(() => {
    const el = textarea.current;
    if (!el || CSS.supports("field-sizing", "content")) return;
    el.style.height = "auto";
    el.style.height = el.scrollHeight + "px";
  }, [v.draftText]);
  function attach(files: FileList) {
    const next = { ...v, images: [...v.images] };
    warn("");
    for (const f of Array.from(files)) {
      if (
        f.size <= 4 * 1024 * 1024 &&
        /^image\/(png|jpeg|webp)$/.test(f.type) &&
        next.images.length < 4
      )
        next.images.push(f);
      else if (
        !next.file &&
        f.size <= 5000000 &&
        /\.(pdf|docx|txt)$/i.test(f.name)
      )
        next.file = f;
      else
        warn(
          t(
            "Tối đa 1 tài liệu 5 MB và 4 ảnh 4 MB mỗi ảnh.",
            "Up to one 5 MB document and four 4 MB images.",
          ),
        );
    }
    update(next);
  }
  return (
    <form
      className="composer"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        attach(e.dataTransfer.files);
      }}
      onSubmit={(e) => {
        e.preventDefault();
        run();
      }}
    >
      {hasChips && (
        <div className="jrow composer-chips">
          {v.file && (
            <Chip
              name={v.file.name}
              icon={<FileText size={17} />}
              remove={() => update({ ...v, file: undefined })}
            />
          )}
          {v.images.map((f, i) => (
            <Chip
              key={i}
              name={f.name}
              icon={<Thumb file={f} />}
              remove={() =>
                update({ ...v, images: v.images.filter((x) => x !== f) })
              }
            />
          ))}
          {!links &&
            linkKeys.map(
              (k) =>
                v[k] && (
                  <Chip
                    key={k}
                    name={v[k]}
                    icon={<Link2 size={16} />}
                    edit={() => set(true)}
                    remove={() => update({ ...v, [k]: "" })}
                  />
                ),
            )}
        </div>
      )}
      <textarea
        ref={textarea}
        rows={1}
        onKeyDown={(e) => {
          if (
            e.key === "Enter" &&
            !e.shiftKey &&
            !e.nativeEvent.isComposing &&
            e.keyCode !== 229
          ) {
            e.preventDefault();
            if (!busy && !e.repeat) e.currentTarget.form?.requestSubmit();
          }
        }}
        disabled={busy}
        aria-label={
          chat
            ? t("Câu hỏi tiếp theo", "Follow-up question")
            : t("Bản nháp", "Draft")
        }
        placeholder={
          chat
            ? t("Trả lời hoặc đặt câu hỏi tiếp…", "Answer or ask a follow-up…")
            : t(
                "Dán bản tóm tắt hoặc kéo tài liệu vào đây…",
                "Paste a summary or drop your files here…",
              )
        }
        onPaste={(e) => {
          if (e.clipboardData.files.length) {
            e.preventDefault();
            attach(e.clipboardData.files);
          }
        }}
        value={v.draftText}
        onChange={(e) => update({ ...v, draftText: e.target.value })}
      />
      {links && <LinkFields value={v} update={update} github={github} />}
      {warning && <p role="alert">{warning}</p>}
      <div className="jrow composer-toolbar">
        <input
          hidden
          type="file"
          multiple
          ref={input}
          accept={docs + ",image/png,image/jpeg,image/webp"}
          onChange={(e) => {
            if (e.target.files) attach(e.target.files);
            e.target.value = "";
          }}
        />
        <button type="button" onClick={() => input.current?.click()}>
          <Paperclip size={15} />
          {t("Đính kèm", "Attach")}
        </button>
        <button type="button" aria-expanded={links} onClick={() => set(!links)}>
          <Link2 size={16} />
          {links ? t("Xong", "Done") : t("Thêm liên kết", "Add links")}
        </button>
        <button
          className="primary send"
          aria-label={t("Gửi", "Send")}
          disabled={busy || (chat && !v.draftText.trim())}
        >
          <ArrowUp size={19} />
        </button>
      </div>
    </form>
  );
}
