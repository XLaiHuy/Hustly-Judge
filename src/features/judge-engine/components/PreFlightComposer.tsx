import { useRef, useState, useEffect } from "react";
import { Paperclip, Link2, ArrowUp } from "lucide-react";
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
function Thumb({ file }: { file: File }) {
  const [url, set] = useState("");
  useEffect(() => {
    const u = URL.createObjectURL(file);
    set(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return url ? <img width={42} height={42} alt={file.name} src={url} /> : null;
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
    <div className="jrow">
      {(["demoUrl", "repoUrl", "slideOrDriveUrl"] as const).map((k) =>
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
    [links, set] = useState(false),
    [warning, warn] = useState("");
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
      <div className="jrow">
        {v.file && (
          <button
            type="button"
            onClick={() => update({ ...v, file: undefined })}
          >
            {v.file.name} ×
          </button>
        )}
        {v.images.map((f, i) => (
          <button
            key={i}
            type="button"
            onClick={() =>
              update({ ...v, images: v.images.filter((x) => x !== f) })
            }
          >
            <Thumb file={f} /> ×
          </button>
        ))}
        {!links &&
          (["demoUrl", "repoUrl", "slideOrDriveUrl"] as const).map(
            (k) =>
              v[k] && (
                <button key={k} type="button" onClick={() => set(true)}>
                  {v[k].slice(0, 35)}
                </button>
              ),
          )}
      </div>
      <textarea
        rows={3}
        aria-label={t("Bản nháp", "Draft")}
        placeholder={
          chat
            ? t("Trả lời hoặc đặt câu hỏi tiếp…", "Answer or ask a follow-up…")
            : t(
                "Dán tóm tắt, thả tài liệu hoặc đặt câu hỏi…",
                "Paste a summary, drop files or ask a question…",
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
      <div className="jrow">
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
        <button type="button" onClick={() => set(!links)}>
          <Link2 size={16} />
          {links ? t("Xong", "Done") : t("Gắn link", "Add links")}
        </button>
        <button
          className="primary send"
          aria-label={t("Gửi", "Send")}
          disabled={busy}
        >
          <ArrowUp size={19} />
        </button>
      </div>
    </form>
  );
}
