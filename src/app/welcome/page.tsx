import { T } from "@/ui/i18n";
import { list } from "@/lib/db";
import { Poster, date } from "@/ui/poster";
import { ArrowUpRight } from "lucide-react";
export default async function Welcome() {
  const all = await list(),
    live = all.filter((x) => x.status === "Open");
  const schools = [
    "Delta Business School",
    "Saigon Innovation Lab",
    "Coastal University",
    "Founders Circle",
    "Metro Academy",
    "Design Collective",
  ];
  return (
    <main className="landing">
      <section className="intro">
        <div className="orbits" aria-hidden>
          {Array.from({ length: 22 }, (_, i) => (
            <i key={i} style={{ transform: "rotate(" + i * 5 + "deg)" }} />
          ))}
        </div>
        <div className="relative stack">
          <p>
            <T s={"HUSTLY.SPACE / STUDENT NETWORK"} />
          </p>
          <h1>
            <T s={"Where students"} />
            <br />
            <T s={"become"} />{" "}
            <em>
              <T s={"founders."} />
            </em>
          </h1>
          <p>
            <T
              s={
                "Find a challenge, meet your team and build a project you can show."
              }
            />
          </p>
          <div className="row flex-wrap justify-center">
            <a className="btn" href="/auth/signup">
              <T s={"Create your free account"} /> <ArrowUpRight size={17} />
            </a>
            <a className="btn alt" href="/">
              <T s={"Explore competitions"} />
            </a>
          </div>
        </div>
      </section>
      <div className="wrap wide stack">
        <section className="metrics">
          {[
            [live.length, "Live competitions"],
            [new Set(all.map((x) => x.category)).size, "Categories"],
            ["100%", "Free for students"],
          ].map(([n, label]) => (
            <div key={label}>
              <h1>{n}</h1>
              <p>
                <T s={String(label)} />
              </p>
            </div>
          ))}
        </section>
        <h2>
          <T s={"Open for applications"} />
        </h2>
        <section className="pairs">
          {live
            .sort((a, b) => b.views - a.views)
            .slice(0, 3)
            .map((c) => (
              <a className="panel stack" key={c.id} href={"/c/" + c.id}>
                <Poster item={c} />
                <h2>{c.title}</h2>
                <p>
                  {c.host} <T s={"· Apply by"} /> {date(c.deadline)}
                </p>
              </a>
            ))}
        </section>
        <div className="logos">
          <div>
            {[...schools, ...schools].map((x, i) => (
              <strong key={i}>
                <b>
                  {x
                    .split(" ")
                    .map((a) => a[0])
                    .join("")}
                </b>
                <T s={x} />
              </strong>
            ))}
          </div>
        </div>
        <div className="pairs">
          {[
            [
              "For students",
              "Explore open competitions",
              "Find your team and register",
              "Submit work and share your profile",
            ],
            [
              "For organizers",
              "Create your event page",
              "Build a registration form",
              "Review applications and score entries",
              "Publish results and award certificates",
            ],
          ].map(([title, ...steps]) => (
            <section key={title} className="panel stack">
              <h2>
                <T s={title} />
              </h2>
              {steps.map((x, i) => (
                <div key={x}>
                  <span className="chip">0{i + 1}</span> <T s={x} />
                </div>
              ))}
            </section>
          ))}
        </div>
        <h2>
          <T s={"Frequently asked questions"} />
        </h2>
        {[
          [
            "Can I join on my own?",
            "Choose an individual event or look for teammates in the competition pool.",
          ],
          [
            "Where do I find deadlines?",
            "Check the event page for registration and Rounds & submit for each round.",
          ],
          [
            "Can I host a competition?",
            "Choose Organizer when you sign up, then select Post a competition.",
          ],
        ].map(([q, a]) => (
          <details key={q}>
            <summary>
              <T s={q} />
            </summary>
            <p>
              <T s={a} />
            </p>
          </details>
        ))}
      </div>
    </main>
  );
}
