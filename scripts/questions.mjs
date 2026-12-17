import assert from "node:assert/strict";
export async function questions(org, student) {
  const date = (n) =>
    new Date(Date.now() + n * 86400000).toISOString().slice(0, 16);
  const title = "Survey " + Date.now();
  const fields = [
    "Short answer",
    "Paragraph",
    "Multiple choice",
    "Checkboxes",
    "Dropdown",
    "File upload",
    "Date",
    "Linear scale (1-5)",
  ];
  await org.goto("/create-competition");
  await org.waitForLoadState("networkidle");
  for (const [label, x] of Object.entries({
    "Title*": title,
    "Organization*": "Orbit",
    "Description*": "Build a demo",
    "Start date*": date(2),
    "End date*": date(10),
    "Application start*": date(-1),
    "Application deadline*": date(1),
  }))
    await org.getByLabel(label, { exact: true }).fill(x);
  for (const [label, x] of [
    ["Category*", "Technology & Engineering"],
    ["Sub-category*", "AI"],
    ["Competition Type*", "Hackathon"],
    ["Host type*", "University"],
    ["Open to*", "Everyone"],
  ])
    await org.getByLabel(label).first().selectOption(x);
  await org.getByRole("button", { name: "Next", exact: true }).click();
  await org.getByLabel("Template").selectOption("Individual competition");
  for (const [i, type] of fields.entries()) {
    await org.getByText("+ Add Question", { exact: true }).click();
    await org
      .getByLabel("Question", { exact: true })
      .last()
      .fill("Field " + i);
    await org.getByLabel("Question type").last().selectOption(type);
    if ([2, 3, 4].includes(i))
      await org
        .getByLabel("Choices")
        .last()
        .fill("Green " + i + ", Blue " + i);
    await org.getByLabel("Required", { exact: true }).last().check();
  }
  await org.getByLabel("Email me each submission").check();
  await org.getByText("Review & create").click();
  await org.getByText("Publish competition").click();
  await org.waitForURL("**/c/*");
  const id = org.url().split("/").pop();
  await student.goto("/competition/" + id + "/apply");
  await student.getByText("About you", { exact: true }).waitFor();
  await student.getByRole("button", { name: "Next" }).click();
  await student.getByLabel("Field 0").fill("Sample");
  await student.getByLabel("Field 1").fill("Sample paragraph");
  await student.getByLabel("Green 2").check();
  await student.getByLabel("Blue 3").check();
  await student.getByLabel("Field 4").selectOption("Blue 4");
  await student.getByLabel("Field 5").setInputFiles({
    name: "sample.pdf",
    mimeType: "application/pdf",
    buffer: await org.pdf({ pageRanges: "1" }),
  });
  await student.getByLabel("Field 6").fill(date(0).slice(0, 10));
  await student.getByLabel("Field 7").selectOption("4");
  await student.getByText("Submit application").click();
  await student.waitForURL("**/your-activities");
  assert.equal(await student.getByText(title, { exact: false }).count(), 1);
  console.log("Wizard and all eight individual questions OK");
}
