"use client";
import { CheckCheck, Settings, Trophy, Users, Folder } from "lucide-react";
import { useDemo } from "./shell";
import { send, useForm } from "./fields";
import { useT, translate } from "./i18n";
function relative(created: string, vi: boolean) {
  if (!created) return "";
  const minutes = Math.max(
    0,
    Math.floor((Date.now() - Date.parse(created)) / 60000),
  );
  return new Intl.RelativeTimeFormat(vi ? "vi" : "en", {
    numeric: "auto",
  }).format(
    minutes >= 1440
      ? -Math.floor(minutes / 1440)
      : minutes >= 60
        ? -Math.floor(minutes / 60)
        : -minutes,
    minutes >= 1440 ? "day" : minutes >= 60 ? "hour" : "minute",
  );
}
function title(message: string, vi: boolean) {
  if (!vi) return message;
  return message
    .replace(/^Registered · /, "Đã đăng ký · ")
    .replace(/^New application · /, "Đơn đăng ký mới · ")
    .replace(" wants to join ", " muốn gia nhập ")
    .replace(" applied for ", " đã ứng tuyển vị trí ")
    .replace(" · Score ", " · Điểm ")
    .replace(" · Advancing", " · Qua vòng")
    .replace(" · Approved", " · Đã duyệt")
    .replace(" · Rejected", " · Đã từ chối")
    .replace(" · ACCEPTED", " · Được nhận")
    .replace(" · REJECTED", " · Bị từ chối")
    .replace(" · Accept", " · Được nhận")
    .replace(" · Decline", " · Từ chối")
    .replace(
      / · (1st Prize|2nd Prize|Finalist|Participant)$/,
      (_, label) => " · " + translate(label, true),
    )
    .replace(" due ", " đến hạn vào ")
    .replace("Final presentation", "Thuyết trình chung kết")
    .replace("Registration ·", "Đăng ký ·");
}
export default function Notifications({ notes, setNotes, settings }: any) {
  const { vi } = useDemo(),
    t = useT(),
    { run, alert, busy } = useForm();
  function mark(note?: any) {
    run(async () => {
      await send(
        "notifications",
        note ? { id: note.id } : { all: true },
        "PATCH",
      );
      setNotes((rows: any[]) =>
        rows.map((n) => (!note || n.id === note.id ? { ...n, read: true } : n)),
      );
      if (note) location.assign(note.href);
    });
  }
  return (
    <section className="popover inbox panel" aria-label={t("Notifications")}>
      <div className="row">
        <h2 className="grow">{t("Notifications")}</h2>
        <button
          className="row"
          disabled={busy || !notes.some((n: any) => !n.read)}
          onClick={() => mark()}
        >
          <CheckCheck size={16} />
          {t("Mark all as read")}
        </button>
        <button aria-label={t("Notification settings")} onClick={settings}>
          <Settings size={17} />
        </button>
      </div>
      {alert}
      {!notes.length && <p>{t("You're all caught up.")}</p>}
      {notes.map((n: any) => {
        const Icon =
          n.kind === "Project" ? Folder : n.kind === "Team" ? Users : Trophy;
        return (
          <button
            key={n.id}
            className="notice row"
            disabled={busy}
            onClick={() => mark(n)}
          >
            <span
              className={
                "note-thumb poster p" + (Number(n.entityId?.split("-")[1]) || 1)
              }
            >
              {n.cover ? (
                <img src={n.cover} alt="" />
              ) : (
                <b>
                  {n.entityId?.startsWith("demo-")
                    ? [
                        "",
                        "ORBIT",
                        "SHIFT",
                        "PITCH",
                        "OCEAN",
                        "PIXEL",
                        "CITIES",
                      ][Number(n.entityId.slice(-1))]
                    : "HS"}
                </b>
              )}
              <i>
                <Icon size={11} />
              </i>
            </span>
            <span className="grow min-w-0">
              <strong>{title(n.message || "", vi)}</strong>
              <small>
                <b>{t(n.kind || "Competition")}</b> {relative(n.createdAt, vi)}
              </small>
            </span>
            {!n.read && <i aria-label={t("Unread")} className="unread" />}
          </button>
        );
      })}
    </section>
  );
}
