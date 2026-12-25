import { generate } from "./generator.js";
process.on("message", async ({ file, dir, settings }) => {
  try {
    await generate(
      file,
      dir,
      settings,
      (stage) => process.send({ stage }),
      true,
    );
    process.send({ ok: true });
  } catch (e) {
    process.send({ error: e.message });
  }
  process.disconnect();
});
