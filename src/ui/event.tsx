"use client";
import { T } from "@/ui/i18n";

import { useForm, send } from "./fields";
import { colors, fonts, motions, effects } from "@/lib/catalog";
import { Upload } from "./apply";
import Detail from "./detail";
export default function Event({ item, owner, edit }: any) {
  const { v, change, field, run, alert } = useForm({
    color: colors[0],
    font: "Inter",
    motion: "None",
    effect: "None",
    ...item.themeConfig,
    title: item.title,
  });
  return (
    <main
      className={"event fx" + effects.indexOf(v.effect)}
      style={
        {
          "--accent": v.color,
          "--heading": v.font === "Inter" ? "Inter Variable" : v.font,
        } as React.CSSProperties
      }
    >
      <div className="wrap stack">
        {owner && !edit && (
          <div className="row">
            <a className="btn alt" href="?edit=true">
              <T s={"Customize event page"} />
            </a>
            <a href={"/organizer/competitions/" + item.id}>
              <T s={"Dashboard"} />
            </a>
          </div>
        )}
        {edit && (
          <section className="panel stack">
            <h2>
              <T s={"Event page"} />
            </h2>
            {field("title", "Title", "textarea")}
            <div>
              {colors.map((x) => (
                <button
                  key={x}
                  className="chip w-9 h-9"
                  aria-label={x}
                  style={{ background: x }}
                  onClick={() => change("color", x)}
                />
              ))}
            </div>
            {field("color", "Theme color")}
            {field("cover", "Cover photo URL")}
            <Upload
              accept="image/png,image/jpeg,image/webp"
              label="Cover photo"
              onChange={(x: string) => change("cover", x)}
            />
            {field("font", "Heading font", fonts)}
            {field("motion", "Entrance motion", motions)}
            {field("effect", "Background effect", effects)}
            {alert}
            <button
              className="btn"
              onClick={() =>
                run(async () => {
                  await send(
                    "competitions",
                    { action: "theme", id: item.id, theme: v, title: v.title },
                    "PATCH",
                  );
                  location.assign(location.pathname);
                })
              }
            >
              <T s={"Save theme"} />
            </button>
          </section>
        )}
        <div
          key={v.motion}
          className={"stack motion" + motions.indexOf(v.motion)}
        >
          {v.cover && (
            <img
              className="w-full rounded-2xl object-cover max-h-80"
              src={v.cover}
              alt="Event cover"
            />
          )}
          <Detail item={{ ...item, title: v.title }} />
        </div>
      </div>
    </main>
  );
}
